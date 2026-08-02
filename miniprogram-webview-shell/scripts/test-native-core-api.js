#!/usr/bin/env node

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const scriptArguments = process.argv.slice(2);
const stabilityOnly = scriptArguments.includes("--stability-only") || scriptArguments.includes("--local-guards");
const baseUrlArgument = scriptArguments.find((value) => value.startsWith("--base-url="))?.slice("--base-url=".length) || "";
const backendRootArgument = scriptArguments.find((value) => !value.startsWith("--")) || "";
const backendRoot = path.resolve(backendRootArgument);
const envPath = path.join(backendRoot, "backend/.env.authz.local");
const baseUrl = String(baseUrlArgument || "http://127.0.0.1:5102").replace(/\/$/, "");
const selectedContext = {
  lessonDate: "2026-07-13",
  startTime: "10:00",
  endTime: "11:00"
};

const createWorkspaceTeacherSession = ({
  token,
  teacherId,
  teacherName,
  schoolId,
  schoolName,
}) => ({
  token,
  sessionKind: "WORKSPACE_TEACHER",
  teacher: { id: teacherId, name: teacherName },
  school: { id: schoolId, name: schoolName },
  account: { id: `account-${teacherId}`, status: "ACTIVE" },
  verification: { id: `verification-${teacherId}`, status: "APPROVED" },
  workspace: {
    id: `workspace-${teacherId}`,
    name: `${teacherName} Workspace`,
    type: "INDEPENDENT_TEACHER",
    status: "ACTIVE",
  },
  membership: {
    id: `membership-${teacherId}`,
    role: "OWNER",
    status: "ACTIVE",
  },
});

const testTeacherRequestRedirectLock = async () => {
  const storage = new Map();
  let relaunchCount = 0;
  let sessionClearCount = 0;
  let requestHandler = null;
  global.wx = {
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, value),
    removeStorageSync: (key) => {
      if (key === "teacherNativeSession") sessionClearCount += 1;
      storage.delete(key);
    },
    reLaunch: () => { relaunchCount += 1; },
    request: (options) => requestHandler(options)
  };
  delete require.cache[require.resolve("../utils/teacher-request")];
  const requestModule = require("../utils/teacher-request");

  requestHandler = () => { throw new Error("request should not start without a session"); };
  requestModule.resetTeacherRequestStateForTest();
  const missingSessionResults = await Promise.allSettled([
    requestModule.teacherRequest({ path: "/Teacher/Profile" }),
    requestModule.teacherRequest({ path: "/Teacher/Profile" })
  ]);
  if (missingSessionResults.some((result) => result.status !== "rejected" || result.reason?.code !== "SESSION_EXPIRED")) {
    throw new Error("missing-session calls did not both reject with SESSION_EXPIRED");
  }
  if (relaunchCount !== 1) throw new Error(`missing-session redirects: expected 1, received ${relaunchCount}`);
  if (sessionClearCount !== 1) throw new Error(`missing-session clears: expected 1, received ${sessionClearCount}`);

  requestModule.saveTeacherSession(createWorkspaceTeacherSession({
    token: "synthetic-token-a",
    teacherId: "teacher-a",
    teacherName: "Teacher A",
    schoolId: "school-a",
    schoolName: "School A",
  }));
  const concurrentRequests = [];
  requestHandler = (options) => concurrentRequests.push(options);
  const concurrent401 = [1, 2, 3].map(() => requestModule.teacherRequest({ path: "/Teacher/Profile" }));
  concurrentRequests.reverse().forEach(({ success }) => success({ statusCode: 401, data: { message: "expired" } }));
  const concurrentResults = await Promise.allSettled(concurrent401);
  if (concurrentResults.some((result) => result.status !== "rejected" || result.reason?.code !== "SESSION_EXPIRED")) {
    throw new Error("concurrent 401 calls did not all reject with SESSION_EXPIRED");
  }
  if (relaunchCount !== 2) throw new Error(`concurrent-401 redirects: expected 2 total, received ${relaunchCount}`);
  if (sessionClearCount !== 2) throw new Error(`concurrent-401 clears: expected 2 total, received ${sessionClearCount}`);

  requestModule.saveTeacherSession(createWorkspaceTeacherSession({
    token: "synthetic-token-b",
    teacherId: "teacher-a",
    teacherName: "Teacher A",
    schoolId: "school-a",
    schoolName: "School A",
  }));
  requestHandler = ({ success }) => success({ statusCode: 404, data: { message: "missing" } });
  const notFound = await requestModule.teacherRequest({ path: "/Teacher/Missing" }).catch((error) => error);
  if (notFound?.code !== "SERVER_ERROR" || notFound?.statusCode !== 404) {
    throw new Error("404 did not remain a SERVER_ERROR with statusCode 404");
  }
  if (!requestModule.getTeacherSession() || relaunchCount !== 2) throw new Error("404 unexpectedly cleared the teacher session");

  requestHandler = ({ fail }) => fail({ errMsg: "request:fail timeout" });
  const offline = await requestModule.teacherRequest({ path: "/Teacher/Profile" }).catch((error) => error);
  if (offline?.code !== "NETWORK_ERROR" || offline?.statusCode !== 0) {
    throw new Error("wx.request failure did not remain a NETWORK_ERROR");
  }
  if (!requestModule.getTeacherSession() || relaunchCount !== 2) throw new Error("network failure unexpectedly cleared the teacher session");

  const delayed = [];
  requestHandler = (options) => delayed.push(options);
  const oldTokenRequest = requestModule.teacherRequest({ path: "/Teacher/Profile" });
  requestModule.saveTeacherSession(createWorkspaceTeacherSession({
    token: "synthetic-token-c",
    teacherId: "teacher-c",
    teacherName: "Teacher C",
    schoolId: "school-c",
    schoolName: "School C",
  }));
  delayed[0].success({ statusCode: 401, data: { message: "old token expired" } });
  const oldTokenResult = await oldTokenRequest.catch((error) => error);
  if (oldTokenResult?.code !== "SESSION_EXPIRED"
    || requestModule.getTeacherSession()?.token !== "synthetic-token-c"
    || relaunchCount !== 2) {
    throw new Error("late old-token 401 cleared or redirected the new session");
  }

  requestHandler = ({ success }) => success({ statusCode: 401, data: { message: "new token expired" } });
  const newTokenResult = await requestModule.teacherRequest({ path: "/Teacher/Profile" }).catch((error) => error);
  if (newTokenResult?.code !== "SESSION_EXPIRED" || requestModule.getTeacherSession() || relaunchCount !== 3) {
    throw new Error("current-token 401 did not clear and redirect exactly once");
  }
};

const testPageRequestGuards = () => {
  const guardedPages = ["webview", "classes", "growth", "profile"];
  guardedPages.forEach((pageName) => {
    const source = fs.readFileSync(path.join(__dirname, `../pages/${pageName}/index.js`), "utf8");
    if (!source.includes("onHide()") || !source.includes("onUnload()")) {
      throw new Error(`${pageName} page does not cancel hidden-page work`);
    }
    if (!source.includes("LoadGeneration") || !source.includes("LoadPromise")
      || !source.includes("ActiveGeneration") || !source.includes("ReloadAfterPending")) {
      throw new Error(`${pageName} page does not suppress duplicate or stale requests`);
    }
    if (!(source.includes("Promise === pending") || source.includes("Promise !== pending")) || !source.includes("Promise = null")) {
      throw new Error(`${pageName} page does not release its active request guard`);
    }
    const onHideBody = source.match(/onHide\(\) \{([\s\S]*?)\n  \},/)?.[1] || "";
    if (onHideBody.includes("LoadPromise = null")) {
      throw new Error(`${pageName} page drops an in-flight request when hidden`);
    }
    if (!source.includes("_destroyed") || !source.includes("_navigationLocked") || !source.includes("navigateOnce")
      || !source.includes("_lateHideRecoveryTimer") || !source.includes("getCurrentPages")) {
      throw new Error(`${pageName} page is missing destroyed-page or navigation protection`);
    }
  });
  const homeSource = fs.readFileSync(path.join(__dirname, "../pages/webview/index.js"), "utf8");
  if (!homeSource.includes("restoreGeneration") || !homeSource.includes("_restorePromise")
    || !homeSource.includes("await this.restoreSession()")) {
    throw new Error("home page does not guard or restart session restoration");
  }
  const profileSource = fs.readFileSync(path.join(__dirname, "../pages/profile/index.js"), "utf8");
  const profileTemplate = fs.readFileSync(path.join(__dirname, "../pages/profile/index.wxml"), "utf8");
  if (!profileSource.includes("this.loadStats(session, generation)")
    || !profileSource.includes("this.loadMinorDataCompliance(generation)")
    || !profileSource.includes("/Workspace/MinorData/Declaration")
    || !profileSource.includes("syntheticAcceptance: Boolean(overview?.syntheticAcceptance)")
    || !profileSource.includes("canConfirmOrHandle: Boolean(overview?.canConfirmOrHandle)")) {
    throw new Error("profile statistics and minor-data status are not part of the profile single-flight request");
  }
  if (!profileSource.includes("confirmMinorDataDeclaration")
    || !profileSource.includes("evidenceType: basis.value")
    || !profileSource.includes("isEffectiveWorkspaceDeclaration")
    || !profileSource.includes("isExpiredWorkspaceDeclaration")
    || !profileSource.includes('data: { action: "REVOKE", declarationId: expiredDeclarationId }')
    || !profileTemplate.includes("确认有效未成年人数据授权声明")
    || !profileTemplate.includes("我有权管理所录入学员的教学数据")
    || !profileTemplate.includes("不满十四周岁的学员")
    || !profileTemplate.includes("完成教学服务所必需的信息")
    || !profileTemplate.includes("普通 WORKSPACE_TEACHER 不能代替本 Workspace 或其他 Workspace 确认")) {
    throw new Error("personal Workspace Owner declaration controls or required statements are missing");
  }
  if (profileSource.includes("revokeMinorDataDeclaration")
    || profileTemplate.includes("撤回当前声明")
    || !profileTemplate.includes("Staging 合成验收数据")
    || !profileTemplate.includes("不代表真实未成年人数据已获授权")) {
    throw new Error("declaration UI exceeded the OWNER confirmation and synthetic-data boundary");
  }
  if (profileSource.includes("controlledEvidenceReference") || profileSource.includes("complianceEvidenceReference")) {
    throw new Error("profile must not collect or submit a client-controlled evidence reference");
  }
  const classDetailSource = fs.readFileSync(path.join(__dirname, "../pages/class-detail/index.js"), "utf8");
  const classDetailTemplate = fs.readFileSync(path.join(__dirname, "../pages/class-detail/index.wxml"), "utf8");
  const studentEntryStart = classDetailSource.indexOf("  async openStudentForm() {");
  const studentEntryEnd = classDetailSource.indexOf("\n  },\n\n", studentEntryStart);
  const studentEntrySource = studentEntryStart >= 0 && studentEntryEnd > studentEntryStart
    ? classDetailSource.slice(studentEntryStart, studentEntryEnd)
    : "";
  if (!studentEntrySource.includes("/Workspace/MinorData/Declaration")
    || !studentEntrySource.includes("getEffectiveWorkspaceDeclaration")
    || !studentEntrySource.includes("getDeclarationAcknowledgement")
    || !studentEntrySource.includes("syntheticAcceptance")
    || !studentEntrySource.includes("wx.switchTab")
    || !studentEntrySource.includes("不能添加学员")
    || !classDetailTemplate.includes("studentSaveError && !showStudentForm")) {
    throw new Error("student entry does not fail closed and guide an Owner to the declaration before the form opens");
  }
  const studentSubmitStart = classDetailSource.indexOf("  async submitStudent() {");
  const studentSubmitEnd = classDetailSource.indexOf("\n  },\n\n", studentSubmitStart);
  const studentSubmitSource = studentSubmitStart >= 0 && studentSubmitEnd > studentSubmitStart
    ? classDetailSource.slice(studentSubmitStart, studentSubmitEnd)
    : "";
  if (!studentSubmitSource.includes("/Teacher/DanceClass/Students/")
    || !studentSubmitSource.includes("/Teacher/DanceClasses/students/")
    || !studentSubmitSource.includes("requiresMinorDataReconfirmation")
    || /teacherId\s*:|teacherEmail\s*:|teacherName\s*:/.test(studentSubmitSource)) {
    throw new Error("student create/edit requests must retain exact routes without client teacher identity fields");
  }
  if (!profileSource.includes("_preferenceSavePromise")) {
    throw new Error("profile preference save is not protected across tab switches");
  }
  const trainingRecordSource = fs.readFileSync(path.join(__dirname, "../pages/training-record/index.js"), "utf8");
  const readBackContractMarkers = [
    "getProgressClassLessonRecordId",
    "hasCompleteBackendLessonContext",
    "matchesReadBackExpectation",
    "this.pendingReadBackExpectation",
    "recordLessonKey === lessonKey",
    "contextRecord?.lessonKey === lessonKey",
    "contextRecord?.scheduleText === scheduleText",
    "this.selectOwnedLessonProgressRecord(sameLessonRecords",
    "teacherId: getEntityId(session?.teacher)",
    "本地草稿已保留"
  ];
  const missingReadBackMarkers = readBackContractMarkers.filter((marker) => !trainingRecordSource.includes(marker));
  if (missingReadBackMarkers.length) {
    throw new Error(`training record readback contract is incomplete: ${missingReadBackMarkers.join(", ")}`);
  }
  if (trainingRecordSource.includes("existingRecord.lessonKey === lessonKey")) {
    throw new Error("training record reload still requires a duplicated progress lessonKey instead of the linked backend lesson context");
  }
  const progressRouteSource = fs.readFileSync(path.join(__dirname, "../../backend/routes/route.js"), "utf8");
  const progressControllerSource = fs.readFileSync(
    path.join(__dirname, "../../backend/controllers/studentProgress-controller.js"),
    "utf8"
  );
  if (!progressRouteSource.includes(
    "router.patch('/Teacher/StudentProgress/:id', authenticateToken, requireRole(\"Teacher\"), minorDataGate(\"PROGRESS_PARAM\"), updateTeacherStudentProgress)"
  )) {
    throw new Error("saved evaluation update route is missing teacher authentication or role protection");
  }
  const safeUpdateMarkers = [
    "expectedUpdatedAt",
    "String(record.teacher?._id || record.teacher || '') !== teacherId",
    "String(studentDoc.school) !== String(classDoc.school)",
    "buildInheritedLessonContent(classRecord)",
    "actionAssessments: isAbsent(attendanceValue)",
    "normalizeActionAssessments(req.body.actionAssessments, classRecord.actions || [])",
    "classLessonRecordId: classRecord._id",
    "StudentProgress.findOneAndUpdate(",
    "updatedAt: new Date(expectedUpdatedAt)",
    "该评价已被更新或归属已变化"
  ];
  const missingSafeUpdateMarkers = safeUpdateMarkers.filter((marker) => !progressControllerSource.includes(marker));
  if (missingSafeUpdateMarkers.length) {
    throw new Error(`saved evaluation update contract is incomplete: ${missingSafeUpdateMarkers.join(", ")}`);
  }
};

const testProgressOwnershipSelection = () => {
  const originalPage = global.Page;
  const originalWx = global.wx;
  const pagePath = path.join(__dirname, "../pages/training-record/index.js");
  let pageDefinition = null;
  try {
    global.Page = (definition) => { pageDefinition = definition; };
    global.wx = {};
    delete require.cache[require.resolve(pagePath)];
    require(pagePath);
    const selectRecord = pageDefinition?.selectOwnedLessonProgressRecord;
    if (typeof selectRecord !== "function") {
      throw new Error("training record ownership selector is unavailable");
    }

    const formerTeacherRecord = {
      _id: "progress-former",
      teacher: { _id: "teacher-former" },
      classLessonRecordId: "lesson-current"
    };
    const currentTeacherFallback = {
      _id: "progress-current-fallback",
      teacher: "teacher-current",
      classLessonRecordId: "lesson-older"
    };
    const currentTeacherExact = {
      _id: "progress-current-exact",
      teacher: { id: "teacher-current" },
      classLessonRecordId: "lesson-current"
    };
    const contextBoundLegacyRecord = {
      _id: "progress-context-bound-legacy",
      teacher: { name: "legacy response without duplicated teacher id" },
      classLessonRecordId: "lesson-current"
    };
    const unboundLegacyRecord = {
      _id: "progress-unbound-legacy",
      teacher: { name: "legacy response without duplicated teacher id" },
      classLessonRecordId: "lesson-former"
    };

    const exactSelection = selectRecord([
      formerTeacherRecord,
      currentTeacherFallback,
      currentTeacherExact
    ], {
      teacherId: "teacher-current",
      classLessonRecordId: "lesson-current"
    });
    if (exactSelection?._id !== currentTeacherExact._id) {
      throw new Error("training record did not prefer the current teacher's exact lesson record");
    }

    const formerOnlySelection = selectRecord([formerTeacherRecord], {
      teacherId: "teacher-current",
      classLessonRecordId: "lesson-current"
    });
    if (formerOnlySelection !== null) {
      throw new Error("former teacher progress remained editable after class reassignment");
    }

    const ownedFallbackSelection = selectRecord([
      formerTeacherRecord,
      currentTeacherFallback
    ], {
      teacherId: "teacher-current",
      classLessonRecordId: "lesson-current"
    });
    if (ownedFallbackSelection?._id !== currentTeacherFallback._id) {
      throw new Error("training record did not retain the current teacher's legacy lesson fallback");
    }

    const contextBoundLegacySelection = selectRecord([
      unboundLegacyRecord,
      contextBoundLegacyRecord
    ], {
      teacherId: "teacher-current",
      classLessonRecordId: "lesson-current"
    });
    if (contextBoundLegacySelection?._id !== contextBoundLegacyRecord._id) {
      throw new Error("training record did not retain a teacher-id-free record bound to the current lesson context");
    }
  } finally {
    delete require.cache[require.resolve(pagePath)];
    if (originalPage === undefined) delete global.Page;
    else global.Page = originalPage;
    if (originalWx === undefined) delete global.wx;
    else global.wx = originalWx;
  }
};

const testPageNavigationLocks = () => {
  const originalPage = global.Page;
  const originalWx = global.wx;
  const originalGetCurrentPages = global.getCurrentPages;
  const navigationCalls = [];
  const storage = new Map();
  const createWx = () => ({
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, value),
    removeStorageSync: (key) => storage.delete(key),
    navigateTo: (options) => navigationCalls.push({ method: "navigateTo", options }),
    switchTab: (options) => navigationCalls.push({ method: "switchTab", options }),
    reLaunch: (options) => navigationCalls.push({ method: "reLaunch", options })
  });
  const loadPage = (pageName) => {
    let definition = null;
    global.Page = (config) => { definition = config; };
    global.wx = createWx();
    const pagePath = path.join(__dirname, `../pages/${pageName}/index.js`);
    delete require.cache[require.resolve(pagePath)];
    require(pagePath);
    if (!definition) throw new Error(`${pageName} page definition was not captured`);
    return {
      ...definition,
      data: JSON.parse(JSON.stringify(definition.data || {})),
      setData(patch) { Object.assign(this.data, patch); }
    };
  };

  try {
    let page = loadPage("classes");
    navigationCalls.length = 0;
    const classEvent = { currentTarget: { dataset: { classId: "class-a" } } };
    page.openClass(classEvent);
    page.openClass(classEvent);
    if (typeof page.goPrivateLessons === "function") throw new Error("V1 classes page still exposes the private lesson entry");
    if (navigationCalls.length !== 1) throw new Error("classes page allowed duplicate class navigation");
    navigationCalls[0].options.fail();
    page.openClass(classEvent);
    if (navigationCalls.length !== 2) throw new Error("classes page did not unlock after navigation failure");

    page = loadPage("growth");
    navigationCalls.length = 0;
    page.data.recordCards = [{
      id: "record-a",
      canReopenLesson: true,
      studentId: "student-a",
      classId: "class-a",
      className: "测试班",
      lessonDate: "2099-01-05",
      startTime: "10:00",
      endTime: "11:00"
    }];
    const recordEvent = { currentTarget: { dataset: { recordId: "record-a" } } };
    page.reopenLesson(recordEvent);
    page.reopenLesson(recordEvent);
    if (navigationCalls.length !== 1) throw new Error("growth page allowed duplicate lesson navigation");
    navigationCalls[0].options.fail();
    page.reopenLesson(recordEvent);
    if (navigationCalls.length !== 2) throw new Error("growth page did not unlock after navigation failure");

    page = loadPage("profile");
    navigationCalls.length = 0;
    if (typeof page.goFeedback === "function") throw new Error("V1 profile still exposes the unfinished feedback entry");

    page = loadPage("webview");
    navigationCalls.length = 0;
    page.data.selectedLessons = [{
      scheduleKey: "class-a",
      classId: "class-a",
      className: "测试班",
      lessonDate: "2099-01-05",
      startTime: "10:00",
      endTime: "11:00"
    }];
    const lessonEvent = { currentTarget: { dataset: { scheduleKey: "class-a" } } };
    page.openLesson(lessonEvent);
    page.openLesson(lessonEvent);
    if (navigationCalls.length !== 1) throw new Error("schedule page allowed duplicate lesson navigation");
    navigationCalls[0].options.fail();
    page.openLesson(lessonEvent);
    if (navigationCalls.length !== 2) throw new Error("schedule page did not unlock after navigation failure");
  } finally {
    global.Page = originalPage;
    global.wx = originalWx;
    if (originalGetCurrentPages) global.getCurrentPages = originalGetCurrentPages;
    else delete global.getCurrentPages;
  }
};

const testNativeSelfServiceRequests = async () => {
  const originalPage = global.Page;
  const originalWx = global.wx;
  const requestModulePath = require.resolve("../utils/teacher-request");
  const originalRequestModule = require.cache[requestModulePath];
  const actualRequestModule = require(requestModulePath);
  const session = createWorkspaceTeacherSession({
    token: "synthetic-self-service-token",
    teacherId: "teacher-self-service",
    teacherName: "Self Service Teacher",
    schoolId: "school-self-service",
    schoolName: "Self Service School",
  });
  const calls = [];
  let declarationOverview = {
    activeDeclarationCount: 0,
    canConfirmOrHandle: true,
    syntheticAcceptance: false,
    declarations: []
  };
  const switchTabs = [];
  const localStorage = new Map();
  let studentCreateError = null;
  const teacherRequest = async (options) => {
    calls.push(options);
    if (options.path === "/Workspace/MinorData/Declaration" && options.method === "PATCH") {
      return { data: { data: declarationOverview } };
    }
    if (options.path === "/Workspace/MinorData/Declaration") {
      return { data: { data: declarationOverview } };
    }
    if (options.path.startsWith("/Teacher/DanceClass/Students/") && studentCreateError) {
      throw studentCreateError;
    }
    return { data: [] };
  };
  const loadPage = (pageName) => {
    require.cache[requestModulePath] = {
      id: requestModulePath,
      filename: requestModulePath,
      loaded: true,
      exports: {
        ...actualRequestModule,
        getTeacherSession: () => session,
        teacherRequest,
      }
    };
    let definition = null;
    global.Page = (config) => { definition = config; };
    global.wx = {
      getStorageSync: (key) => localStorage.get(key),
      setStorageSync: (key, value) => { localStorage.set(key, value); },
      removeStorageSync: (key) => { localStorage.delete(key); },
      setNavigationBarTitle: () => {},
      navigateTo: () => {},
      switchTab: ({ url }) => { switchTabs.push(url); },
      reLaunch: () => {},
    };
    const pagePath = path.join(__dirname, `../pages/${pageName}/index.js`);
    delete require.cache[require.resolve(pagePath)];
    require(pagePath);
    if (!definition) throw new Error(`${pageName} self-service page definition was not captured`);
    const page = {
      ...definition,
      data: JSON.parse(JSON.stringify(definition.data || {})),
      _destroyed: false,
      _pageVisible: true,
      setData(patch) {
        Object.entries(patch || {}).forEach(([key, value]) => {
          if (!key.includes(".")) {
            this.data[key] = value;
            return;
          }
          const parts = key.split(".");
          let target = this.data;
          parts.slice(0, -1).forEach((part) => {
            target[part] = target[part] && typeof target[part] === "object" ? target[part] : {};
            target = target[part];
          });
          target[parts.at(-1)] = value;
        });
      }
    };
    return page;
  };

  try {
    let page = loadPage("classes");
    page.openCreateForm();
    page.setData({
      createForm: { danceClassName: "合成首班", danceStyle: "拉丁舞", level: "初级" },
      classCards: []
    });
    await page.submitCreateClass();
    const createCall = calls.find((call) => call.path === "/Teacher/DanceClasses" && call.method === "POST");
    if (!createCall || JSON.stringify(createCall.data) !== JSON.stringify({ danceClassName: "合成首班", danceStyle: "拉丁舞", level: "初级" })) {
      throw new Error("class creation did not use the existing minimal identity-free payload");
    }

    calls.length = 0;
    page.setData({
      classCards: [{
        id: "class-self-service",
        name: "合成首班",
        scheduleText: "暂未设置固定排课",
        scheduleSlots: [{ dayOfWeek: "周一", startTime: "10:00", endTime: "11:00", dayIndex: 0 }]
      }]
    });
    page.openScheduleForm({ currentTarget: { dataset: { classId: "class-self-service" } } });
    await page.submitSchedule();
    const scheduleCall = calls.find((call) => call.path === "/Teacher/DanceClasses/class-self-service/schedule" && call.method === "PUT");
    if (!scheduleCall || JSON.stringify(scheduleCall.data) !== JSON.stringify({
      weeklyScheduleSlots: [{ dayOfWeek: "周一", startTime: "10:00", endTime: "11:00" }]
    })) {
      throw new Error("fixed schedule did not use the existing minimal identity-free payload");
    }

    calls.length = 0;
    page = loadPage("profile");
    page._profileLoadGeneration = 1;
    page.setData({ compliance: { canConfirmOrHandle: true, activeDeclaration: null } });
    page.updateComplianceExpiresAt({ detail: { value: "2030-01-01" } });
    await page.confirmMinorDataDeclaration();
    const declarationCall = calls.find((call) => call.path === "/Workspace/MinorData/Declaration" && call.method === "PATCH");
    const expectedDeclaration = {
      action: "CONFIRM",
      evidenceType: "PAPER_GUARDIAN_AUTHORIZATION",
      scopeType: "WORKSPACE",
      expiresAt: "2030-01-01"
    };
    if (!declarationCall || JSON.stringify(declarationCall.data) !== JSON.stringify(expectedDeclaration)) {
      throw new Error("Owner declaration did not submit the existing minimal trusted-context-free payload");
    }

    calls.length = 0;
    page = loadPage("profile");
    page._profileLoadGeneration = 1;
    page.setData({
      compliance: {
        canConfirmOrHandle: true,
        activeDeclaration: null,
        expiredDeclaration: { id: "expired-declaration" }
      }
    });
    page.updateComplianceExpiresAt({ detail: { value: "2031-01-01" } });
    await page.confirmMinorDataDeclaration();
    const renewalCalls = calls.filter((call) => call.path === "/Workspace/MinorData/Declaration" && call.method === "PATCH");
    if (JSON.stringify(renewalCalls.map((call) => call.data)) !== JSON.stringify([
      { action: "REVOKE", declarationId: "expired-declaration" },
      {
        action: "CONFIRM",
        evidenceType: "PAPER_GUARDIAN_AUTHORIZATION",
        scopeType: "WORKSPACE",
        expiresAt: "2031-01-01"
      }
    ])) {
      throw new Error("an expired Workspace declaration did not use the existing revoke-then-reconfirm lifecycle");
    }

    calls.length = 0;
    page.setData({ compliance: { canConfirmOrHandle: false, activeDeclaration: null } });
    await page.confirmMinorDataDeclaration();
    if (calls.some((call) => call.path === "/Workspace/MinorData/Declaration" && call.method === "PATCH")
      || !page.data.complianceNotice.includes("Owner")) {
      throw new Error("ordinary Workspace teacher could start a declaration confirmation request");
    }

    calls.length = 0;
    switchTabs.length = 0;
    declarationOverview = {
      activeDeclarationCount: 0,
      canConfirmOrHandle: true,
      syntheticAcceptance: false,
      declarations: []
    };
    page = loadPage("class-detail");
    page.setData({ danceClass: { _id: "class-self-service" }, classId: "class-self-service" });
    await page.openStudentForm();
    if (page.data.showStudentForm
      || !page.data.studentSaveError.includes("确认有效学生数据授权声明")
      || !calls.some((call) => call.path === "/Workspace/MinorData/Declaration" && !call.method)
      || JSON.stringify(switchTabs) !== JSON.stringify(["/pages/profile/index"])) {
      throw new Error("an Owner without a declaration was not stopped and guided before the student form opened");
    }

    calls.length = 0;
    switchTabs.length = 0;
    declarationOverview = {
      activeDeclarationCount: 1,
      canConfirmOrHandle: false,
      syntheticAcceptance: false,
      declarations: [{
        id: "declaration-self-service",
        status: "ACTIVE",
        scopeType: "WORKSPACE",
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      }]
    };
    await page.openStudentForm();
    if (!page.data.showStudentForm || switchTabs.length) {
      throw new Error("an effective Workspace declaration did not allow the student form to open");
    }

    page.closeStudentForm();
    calls.length = 0;
    await page.openStudentForm();
    if (!page.data.showStudentForm || calls.some((call) => call.path === "/Workspace/MinorData/Declaration")) {
      throw new Error("a confirmed Workspace declaration caused a repeated pre-form declaration check");
    }

    const revokedDeclarationError = new Error("declaration revoked");
    revokedDeclarationError.code = "FORBIDDEN";
    revokedDeclarationError.payload = { code: "MINOR_DATA_DECLARATION_REVOKED" };
    studentCreateError = revokedDeclarationError;
    switchTabs.length = 0;
    page.setData({ studentForm: { ...page.data.studentForm, name: "合成学员" } });
    await page.submitStudent();
    studentCreateError = null;
    if (!page.data.studentSaveError.includes("已失效、撤回或更新")
      || JSON.stringify(switchTabs) !== JSON.stringify(["/pages/profile/index"])
      || [...localStorage.keys()].some((key) => key.startsWith("minorDataDeclarationAcknowledgement:v1:"))) {
      throw new Error("a server declaration invalidation did not clear the acknowledgement and redirect to reconfirmation");
    }
  } finally {
    if (originalRequestModule) require.cache[requestModulePath] = originalRequestModule;
    else delete require.cache[requestModulePath];
    if (originalPage === undefined) delete global.Page;
    else global.Page = originalPage;
    if (originalWx === undefined) delete global.wx;
    else global.wx = originalWx;
  }
};

const testPageSingleFlightQueues = async () => {
  const originalPage = global.Page;
  const originalWx = global.wx;
  const originalGetCurrentPages = global.getCurrentPages;
  const requestModulePath = require.resolve("../utils/teacher-request");
  const originalRequestModule = require.cache[requestModulePath];
  const actualRequestModule = require(requestModulePath);
  const unhandledRejections = [];
  const collectUnhandledRejection = (error) => { unhandledRejections.push(error); };
  process.on("unhandledRejection", collectUnhandledRejection);
  const session = createWorkspaceTeacherSession({
    token: "synthetic-page-token",
    teacherId: "teacher-page",
    teacherName: "Page Teacher",
    schoolId: "school-page",
    schoolName: "Page School",
  });
  const deferred = () => {
    let resolve;
    let reject;
    const promise = new Promise((resolvePromise, rejectPromise) => {
      resolve = resolvePromise;
      reject = rejectPromise;
    });
    return { promise, resolve, reject };
  };
  const flush = async () => {
    await new Promise((resolve) => setImmediate(resolve));
  };
  let requests = [];
  const loadPage = (pageName) => {
    requests = [];
    const teacherRequest = (options) => {
      const pending = deferred();
      requests.push({ options, ...pending });
      return pending.promise;
    };
    require.cache[requestModulePath] = {
      id: requestModulePath,
      filename: requestModulePath,
      loaded: true,
      exports: {
        ...actualRequestModule,
        getTeacherSession: () => session,
        saveTeacherSession: (value) => value,
        clearTeacherSession: () => {},
        saveLessonContext: (value) => value,
        publicRequest: teacherRequest,
        teacherRequest
      }
    };
    let definition = null;
    global.Page = (config) => { definition = config; };
    global.wx = {
      getStorageSync: () => null,
      setNavigationBarTitle: () => {},
      showTabBar: () => {},
      hideTabBar: () => {},
      navigateTo: () => {},
      switchTab: () => {},
      reLaunch: () => {}
    };
    const pagePath = path.join(__dirname, `../pages/${pageName}/index.js`);
    delete require.cache[require.resolve(pagePath)];
    require(pagePath);
    const page = {
      ...definition,
      route: `pages/${pageName}/index`,
      data: JSON.parse(JSON.stringify(definition.data || {})),
      setData(patch, callback) {
        this._setDataCount = (this._setDataCount || 0) + 1;
        Object.entries(patch || {}).forEach(([key, value]) => {
          if (!key.includes(".")) {
            this.data[key] = value;
            return;
          }
          const parts = key.split(".");
          let target = this.data;
          parts.slice(0, -1).forEach((part) => {
            target[part] = target[part] && typeof target[part] === "object" ? target[part] : {};
            target = target[part];
          });
          target[parts.at(-1)] = value;
        });
        if (typeof callback === "function") callback.call(this);
      }
    };
    return page;
  };

  try {
    let page = loadPage("classes");
    page.onShow();
    for (let index = 0; index < 4; index += 1) page.onShow();
    if (requests.length !== 1) throw new Error(`classes same-flight reads: expected 1, received ${requests.length}`);
    page.onHide();
    for (let index = 0; index < 5; index += 1) page.onShow();
    if (requests.length !== 1) throw new Error("classes started a second read before the hidden read settled");
    requests[0].resolve({ data: [{ _id: "old-class", danceClassName: "Old Class" }] });
    await flush();
    if (requests.length !== 2) throw new Error(`classes queued refreshes: expected 2 total, received ${requests.length}`);
    if (page.data.classCards.some((item) => item.id === "old-class")) {
      throw new Error("classes stale hidden response overwrote the visible page");
    }
    const classesOffline = new Error("offline");
    classesOffline.code = "NETWORK_ERROR";
    requests[1].reject(classesOffline);
    await flush();
    if (page.data.errorCode !== "NETWORK_ERROR" || !page.data.error) {
      throw new Error("classes current visible network failure was swallowed");
    }
    global.getCurrentPages = () => [page];
    page.onShow();
    if (requests.length !== 3) throw new Error("classes late-hide recovery setup did not start one current read");
    page.onHide();
    await new Promise((resolve) => setTimeout(resolve, 180));
    if (!page._pageVisible || requests.length !== 3) {
      throw new Error("classes did not recover a late hide while remaining the current route");
    }
    requests[2].resolve({ data: [] });
    await flush();
    if (requests.length !== 4) throw new Error("classes late-hide recovery did not queue one replacement read");
    requests[3].resolve({ data: [] });
    await flush();
    page.onShow();
    if (requests.length !== 5) throw new Error("classes unload setup did not start one final read");
    page.onUnload();
    const classesSetDataCount = page._setDataCount || 0;
    requests[4].resolve({ data: [{ _id: "unloaded-class", danceClassName: "Unloaded Class" }] });
    await flush();
    if ((page._setDataCount || 0) !== classesSetDataCount) {
      throw new Error("classes page wrote state after unload");
    }

    page = loadPage("growth");
    page.onShow();
    for (let index = 0; index < 4; index += 1) page.onShow();
    if (requests.length !== 2) throw new Error(`growth same-flight reads: expected 2, received ${requests.length}`);
    page.onHide();
    for (let index = 0; index < 5; index += 1) page.onShow();
    if (requests.length !== 2) throw new Error("growth started a second batch before the hidden batch settled");
    requests[0].resolve({ data: { records: [{ id: "old-growth", student: { id: "old-student", name: "Old Student" }, courseTime: "2026-01-01T10:00:00+08:00" }] } });
    requests[1].resolve({ data: [{ _id: "old-class", danceClassName: "Old Class" }] });
    await flush();
    if (requests.length !== 4) throw new Error(`growth queued refreshes: expected 4 total, received ${requests.length}`);
    if (page.data.recordCards.some((item) => item.id === "old-growth")) {
      throw new Error("growth stale hidden response overwrote the visible page");
    }
    page.onUnload();
    const growthSetDataCount = page._setDataCount || 0;
    requests[2].resolve({ data: { records: [] } });
    requests[3].resolve({ data: [] });
    await flush();
    if ((page._setDataCount || 0) !== growthSetDataCount) {
      throw new Error("growth page wrote state after unload");
    }

    page = loadPage("webview");
    page.data.teacher = session.teacher;
    page.onShow();
    for (let index = 0; index < 4; index += 1) page.onShow();
    if (requests.length !== 1) throw new Error(`schedule same-flight reads: expected 1, received ${requests.length}`);
    page.onHide();
    for (let index = 0; index < 5; index += 1) page.onShow();
    if (requests.length !== 1) throw new Error("schedule started a second batch before the hidden batch settled");
    requests[0].resolve({ data: [{ _id: "old-class", danceClassName: "Old Class" }] });
    await flush();
    if (requests.length !== 2) throw new Error(`schedule queued refreshes: expected 2 total, received ${requests.length}`);
    if (page.data.danceClasses.some((item) => item?._id === "old-class")) {
      throw new Error("schedule stale hidden response overwrote the visible page");
    }
    requests[1].resolve({ data: [] });
    await flush();
    page.onShow();
    if (requests.length !== 3) throw new Error("schedule unload setup did not start one final batch");
    page.onUnload();
    const scheduleSetDataCount = page._setDataCount || 0;
    requests[2].resolve({ data: [{ _id: "unloaded-class" }] });
    await flush();
    if ((page._setDataCount || 0) !== scheduleSetDataCount) {
      throw new Error("schedule page wrote state after unload");
    }

    page = loadPage("profile");
    page.onShow();
    for (let index = 0; index < 4; index += 1) page.onShow();
    if (requests.length !== 1) throw new Error(`profile same-flight reads: expected 1, received ${requests.length}`);
    page.onHide();
    for (let index = 0; index < 5; index += 1) page.onShow();
    if (requests.length !== 1) throw new Error("profile started a second read before the hidden read settled");
    requests[0].resolve({ data: { name: "Old Profile" } });
    await flush();
    if (requests.length !== 2) throw new Error(`profile queued refreshes: expected 2 total, received ${requests.length}`);
    if (page.data.profile?.name === "Old Profile") {
      throw new Error("profile stale hidden response overwrote the visible page");
    }
    requests[1].resolve({ data: { name: "Current Profile" } });
    await flush();
    if (requests.length !== 4) throw new Error("profile statistics and minor-data status did not remain in the composite single-flight");
    page.onShow();
    if (requests.length !== 4) throw new Error("profile restarted while its composite reads were still pending");
    requests[2].resolve({ data: [] });
    requests[3].resolve({
      data: {
        data: {
          authorizationMode: "STAGING_SYNTHETIC_ACCEPTANCE",
          syntheticAcceptance: true,
          declarations: [],
          activeDeclarationCount: 0
        }
      }
    });
    await flush();
    if (page.data.profile?.name !== "Current Profile") {
      throw new Error("profile current response was not applied after the stale response was ignored");
    }
    if (!page.data.compliance?.syntheticAcceptance
      || page.data.compliance?.authorizationMode !== "STAGING_SYNTHETIC_ACCEPTANCE") {
      throw new Error("profile did not unwrap the staging synthetic minor-data overview envelope");
    }

    if (typeof page.updateParentCopyTone === "function") {
      throw new Error("V1 profile still exposes the disabled parent copy preference");
    }
    page.onHide();
    page.onShow();
    if (requests.length !== 5) throw new Error("profile unload setup did not start one final read");
    page.onUnload();
    const profileSetDataCount = page._setDataCount || 0;
    requests[4].resolve({ data: { name: "Unloaded Profile" } });
    await flush();
    if ((page._setDataCount || 0) !== profileSetDataCount) {
      throw new Error("profile page wrote state after unload");
    }
    await new Promise((resolve) => setImmediate(resolve));
    if (unhandledRejections.length) {
      throw new Error(`page guards left ${unhandledRejections.length} unhandled rejection(s)`);
    }
  } finally {
    process.removeListener("unhandledRejection", collectUnhandledRejection);
    global.Page = originalPage;
    global.wx = originalWx;
    if (originalGetCurrentPages) global.getCurrentPages = originalGetCurrentPages;
    else delete global.getCurrentPages;
    if (originalRequestModule) require.cache[requestModulePath] = originalRequestModule;
    else delete require.cache[requestModulePath];
  }
};

const parseEnv = (source) => Object.fromEntries(source
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#") && line.includes("="))
  .map((line) => {
    const separator = line.indexOf("=");
    const key = line.slice(0, separator).trim();
    const raw = line.slice(separator + 1).trim();
    const value = (/^(["']).*\1$/.test(raw) ? raw.slice(1, -1) : raw);
    return [key, value];
  }));

let password = "";
let sandboxMongoUrl = "";
let sandboxJwtSecret = "";

const cleanupSyntheticLesson = async ({ studentId, teacherId, lessonKey }) => {
  if (!sandboxMongoUrl || !backendRootArgument) throw new Error("synthetic cleanup database is unavailable");
  const mongoose = require(path.join(backendRoot, "backend/node_modules/mongoose"));
  const connection = await mongoose.createConnection(sandboxMongoUrl).asPromise();
  try {
    if (connection.name !== "dance-school-authz-sandbox") {
      throw new Error("refusing cleanup outside dance-school-authz-sandbox");
    }
    const studentObjectId = new mongoose.Types.ObjectId(studentId);
    const teacherObjectId = new mongoose.Types.ObjectId(teacherId);
    await connection.collection("studentprogresses").deleteMany({
      student: studentObjectId,
      teacher: teacherObjectId,
      lessonKey
    });
    await connection.collection("classsessionreports").deleteMany({
      teacher: teacherObjectId,
      lessonKey
    });
  } finally {
    await connection.close();
  }
};

const results = [];

const request = async (method, route, { token, body } = {}) => {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  let data = null;
  try {
    data = await response.json();
  } catch (_error) {
    data = null;
  }
  return { status: response.status, data };
};

const expectStatus = async (name, expected, action) => {
  const response = await action();
  if (response.status !== expected) {
    throw new Error(`${name}: expected ${expected}, received ${response.status}`);
  }
  results.push({ name, status: response.status });
  return response;
};

const entityId = (value) => String(value?._id || value?.id || value || "");
const buildLessonKey = (classId) => (
  ["native-v1", classId, selectedContext.lessonDate, selectedContext.startTime, selectedContext.endTime].join("|")
);

const buildWorkspaceTeacherLogin = async (legacyLogin, email) => {
  if (!sandboxMongoUrl || !sandboxJwtSecret || !backendRootArgument) {
    throw new Error("workspace identity fixture environment is unavailable");
  }
  const mongoose = require("mongoose");
  const jwt = require("jsonwebtoken");
  const connection = await mongoose.createConnection(sandboxMongoUrl).asPromise();
  try {
    if (connection.name !== "dance-school-authz-sandbox") {
      throw new Error("refusing workspace fixture outside dance-school-authz-sandbox");
    }
    const teacherId = new mongoose.Types.ObjectId(entityId(legacyLogin));
    const schoolId = new mongoose.Types.ObjectId(entityId(legacyLogin.school));
    const providerSubjectHash = crypto
      .createHash("sha256")
      .update(`task3-native-core:${email}`)
      .digest("hex");
    const now = new Date();
    const accounts = connection.collection("accounts");
    await accounts.updateOne(
      { identityProvider: "WECHAT", providerSubjectHash },
      {
        $set: {
          status: "ACTIVE",
          legacyTeacher: teacherId,
          updatedAt: now,
        },
        $setOnInsert: {
          identityProvider: "WECHAT",
          providerSubjectHash,
          createdAt: now,
        },
      },
      { upsert: true }
    );
    const account = await accounts.findOne({ identityProvider: "WECHAT", providerSubjectHash });
    if (!account) throw new Error("workspace account fixture was not created");

    const verificationId = account._id;
    const workspaceId = account._id;
    const membershipId = account._id;
    await connection.collection("accountverifications").updateOne(
      { account: account._id },
      {
        $set: { status: "APPROVED", verifiedAt: now, updatedAt: now },
        $setOnInsert: { _id: verificationId, account: account._id, createdAt: now },
      },
      { upsert: true }
    );
    await connection.collection("workspaces").updateOne(
      { _id: workspaceId },
      {
        $set: {
          name: `TASK3_SYNTHETIC_${email.split("@")[0]}`,
          type: "INDEPENDENT_TEACHER",
          status: "ACTIVE",
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
    await connection.collection("workspacememberships").updateOne(
      { account: account._id },
      {
        $set: {
          workspace: workspaceId,
          role: "OWNER",
          status: "ACTIVE",
          updatedAt: now,
        },
        $setOnInsert: { _id: membershipId, account: account._id, createdAt: now },
      },
      { upsert: true }
    );
    await connection.collection("workspacelegacyschoolmappings").updateOne(
      { workspace: workspaceId },
      {
        $set: { legacySchool: schoolId, updatedAt: now },
        $setOnInsert: { workspace: workspaceId, createdAt: now },
      },
      { upsert: true }
    );
    await connection.collection("minordataauthorizationdeclarations").updateOne(
      { workspace: workspaceId, legacySchool: schoolId, scopeType: "WORKSPACE" },
      {
        $set: {
          workspace: workspaceId,
          legacySchool: schoolId,
          scopeType: "WORKSPACE",
          danceClass: null,
          purpose: "TEACHING_AND_AFTER_CLASS_SERVICE",
          basisType: "PAPER_GUARDIAN_AUTHORIZATION",
          controlledEvidenceReference: `AUTHREF_NATIVE_CORE_${String(account._id).slice(-8).toUpperCase()}`,
          expiresAt: new Date("2030-01-01T00:00:00.000Z"),
          status: "ACTIVE",
          confirmedByAccount: account._id,
          confirmedByMembership: membershipId,
          confirmedAt: now,
          lifecycleVersion: 0,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    const token = jwt.sign({
      id: String(teacherId),
      role: "Teacher",
      school: String(schoolId),
      sessionKind: "WORKSPACE_TEACHER",
      accountId: String(account._id),
      workspaceId: String(workspaceId),
      membershipId: String(membershipId),
      workspaceRole: "OWNER",
    }, sandboxJwtSecret, { expiresIn: "24h" });
    return {
      ...legacyLogin,
      token,
      sessionKind: "WORKSPACE_TEACHER",
      account: { id: String(account._id), status: "ACTIVE" },
      verification: { id: String(verificationId), status: "APPROVED" },
      workspace: {
        id: String(workspaceId),
        name: `TASK3_SYNTHETIC_${email.split("@")[0]}`,
        type: "INDEPENDENT_TEACHER",
        status: "ACTIVE",
      },
      membership: { id: String(membershipId), role: "OWNER", status: "ACTIVE" },
    };
  } finally {
    await connection.close();
  }
};

const loginTeacher = async (email) => {
  const response = await expectStatus(`login ${email.split("@")[0]}`, 200, () => request("POST", "/TeacherLogin", {
    body: { email, password }
  }));
  if (response.data?.role !== "Teacher" || !response.data?.token || !entityId(response.data)) {
    throw new Error("legacy synthetic teacher login did not return its compatibility token");
  }
  const legacyRejected = await expectStatus(
    `legacy token rejected ${email.split("@")[0]}`,
    401,
    () => request("GET", "/Teacher/Profile", { token: response.data.token })
  );
  if (legacyRejected.data?.code !== "WORKSPACE_SESSION_REQUIRED") {
    throw new Error("legacy teacher token did not fail closed at the workspace gate");
  }
  return buildWorkspaceTeacherLogin(response.data, email);
};

const getOwnClass = async (login) => {
  const teacherId = entityId(login);
  const response = await expectStatus(`own classes ${teacherId.slice(-6)}`, 200, () => request(
    "GET",
    `/Teacher/DanceClasses/${teacherId}`,
    { token: login.token }
  ));
  if (!Array.isArray(response.data) || response.data.length === 0) throw new Error("teacher has no synthetic class");
  return response.data[0];
};

const main = async () => {
  await testTeacherRequestRedirectLock();
  testPageRequestGuards();
  testProgressOwnershipSelection();
  testPageNavigationLocks();
  await testNativeSelfServiceRequests();
  await testPageSingleFlightQueues();
  if (stabilityOnly) {
    console.log("Native request redirect, stale-token and page guard checks passed.");
    return;
  }
  if (!backendRootArgument || !fs.existsSync(envPath)) {
    throw new Error("backend authz worktree with backend/.env.authz.local is required");
  }
  const localEnv = parseEnv(fs.readFileSync(envPath, "utf8"));
  password = String(localEnv.AUTHZ_SANDBOX_TEST_PASSWORD || "");
  sandboxMongoUrl = String(localEnv.MONGO_URL || "");
  sandboxJwtSecret = String(localEnv.JWT_SECRET || "");
  if (password.length < 16 || sandboxJwtSecret.length < 32) {
    throw new Error("synthetic auth fixture secrets are unavailable");
  }
  if (localEnv.NODE_ENV !== "authz-sandbox" || localEnv.AUTHZ_SANDBOX !== "true" || !sandboxMongoUrl) {
    throw new Error("synthetic cleanup is not bound to the authz sandbox");
  }
  const health = await expectStatus("synthetic health", 200, () => request("GET", "/health"));
  if (health.data?.environment !== "authz-sandbox") throw new Error("backend is not the authz sandbox");

  const wrongPassword = await expectStatus("wrong password", 200, () => request("POST", "/TeacherLogin", {
    body: { email: "authz-teacher-a1@example.invalid", password: `${password}-wrong` }
  }));
  if (wrongPassword.data?.token) throw new Error("wrong password unexpectedly received a token");

  const loginA = await loginTeacher("authz-teacher-a1@example.invalid");
  const loginB = await loginTeacher("authz-teacher-b1@example.invalid");
  const classA = await getOwnClass(loginA);
  const classB = await getOwnClass(loginB);
  const teacherAId = entityId(loginA);
  const teacherBId = entityId(loginB);
  const classAId = entityId(classA);
  const classBId = entityId(classB);
  const schoolAId = entityId(classA.school);

  const slot = (Array.isArray(classA.weeklyScheduleSlots) ? classA.weeklyScheduleSlots : [])
    .find((item) => item?.dayOfWeek === "周一" && item?.startTime === selectedContext.startTime);
  const scheduleEndTime = slot?.endTime || (
    Array.isArray(classA.scheduleDays)
    && classA.scheduleDays.includes("周一")
    && classA.startTime === selectedContext.startTime
      ? classA.endTime
      : ""
  );
  if (scheduleEndTime !== selectedContext.endTime) throw new Error("synthetic fixed schedule does not match selected lesson context");

  await expectStatus("no token teacher profile", 401, () => request("GET", "/Teacher/Profile"));
  await expectStatus("teacher A profile", 200, () => request("GET", "/Teacher/Profile", { token: loginA.token }));
  await expectStatus("teacher A with teacher B path", 403, () => request(
    "GET", `/Teacher/DanceClasses/${teacherBId}`, { token: loginA.token }
  ));
  await expectStatus("teacher A with school B class", 403, () => request(
    "GET", `/DanceClass/Students/${classBId}`, { token: loginA.token }
  ));

  const adminLogin = await expectStatus("synthetic admin login", 200, () => request("POST", "/AdminLogin", {
    body: { email: "authz-admin-a@example.invalid", password }
  }));
  if (!adminLogin.data?.token) throw new Error("synthetic admin login did not return a token");
  await expectStatus("non-teacher profile access", 403, () => request(
    "GET", "/Teacher/Profile", { token: adminLogin.data.token }
  ));

  const studentsResponse = await expectStatus("teacher A class students", 200, () => request(
    "GET", `/DanceClass/Students/${classAId}`, { token: loginA.token }
  ));
  if (!Array.isArray(studentsResponse.data) || studentsResponse.data.length === 0) {
    throw new Error("synthetic class has no students");
  }
  if (studentsResponse.data.some((student) => Object.prototype.hasOwnProperty.call(student, "password"))) {
    throw new Error("student response exposed a password field");
  }
  const student = studentsResponse.data[0];
  const studentId = entityId(student);

  await expectStatus("retired student progress route", 410, () => request(
    "GET", `/Progress/Student/${studentId}`, { token: loginA.token }
  ));
  await expectStatus("blocked lesson snapshots", 503, () => request(
    "GET", "/Teacher/LessonSnapshots", { token: loginA.token }
  ));
  const ownedPrivateSchedules = await expectStatus("owned private lesson schedules", 200, () => request(
    "GET", `/Teacher/PrivateLessonSchedules/${teacherAId}`, { token: loginA.token }
  ));
  const crossPathPrivateSchedules = await expectStatus("cross-path private lesson schedules stay token-owned", 200, () => request(
    "GET", `/Teacher/PrivateLessonSchedules/${teacherBId}`, { token: loginA.token }
  ));
  const ownedPrivateIds = (ownedPrivateSchedules.data?.data || []).map(entityId).sort();
  const crossPathPrivateIds = (crossPathPrivateSchedules.data?.data || []).map(entityId).sort();
  if (JSON.stringify(ownedPrivateIds) !== JSON.stringify(crossPathPrivateIds)
    || (crossPathPrivateSchedules.data?.data || []).some((item) => entityId(item?.teacher) !== teacherAId)) {
    throw new Error("private lesson list did not remain scoped to the token teacher");
  }

  const lessonKey = buildLessonKey(classAId);
  await cleanupSyntheticLesson({ studentId, teacherId: teacherAId, lessonKey });
  const before = await expectStatus("progress read before save", 200, () => request(
    "GET", `/Teacher/StudentProgress?studentId=${studentId}&page=1&limit=50`, { token: loginA.token }
  ));
  const beforeRecords = Array.isArray(before.data?.records) ? before.data.records : [];
  const marker = `AUTHZ_SYNTHETIC_NATIVE_CORE_${Date.now()}`;
  const visibleChange = `${marker}_VISIBLE_CHANGE`;
  const currentBlocker = `${marker}_CURRENT_BLOCKER`;
  const nextLessonFocus = `${marker}_NEXT_LESSON_FOCUS`;
  const parentSupportSuggestion = `${marker}_PARENT_SUPPORT`;
  const courseTime = `${selectedContext.lessonDate}T${selectedContext.startTime}:00+08:00`;
  const scheduleText = `${selectedContext.lessonDate} ${selectedContext.startTime}-${selectedContext.endTime}`;
  await expectStatus("reject client-invented class lesson time", 400, () => request(
    "PUT",
    "/Teacher/ClassSessionReport",
    {
      token: loginA.token,
      body: {
        classId: classAId,
        reportDate: selectedContext.lessonDate,
        lessonKey: ["native-v1", classAId, selectedContext.lessonDate, "23:58", "23:59"].join("|"),
        scheduleText: `${selectedContext.lessonDate} 23:58-23:59`,
        classObservationText: `${marker}_INVALID_TIME`
      }
    }
  ));
  const classContext = await expectStatus("save selected lesson backend context", 200, () => request(
    "PUT",
    "/Teacher/ClassSessionReport",
    {
      token: loginA.token,
      body: {
        classId: classAId,
        reportDate: selectedContext.lessonDate,
        className: classA.danceClassName,
        lessonKey,
        scheduleText,
        danceTypes: ["拉丁舞"],
        actions: [{ name: "Synthetic Action" }],
        trainingFocus: `${marker}_CLASS_FOCUS`,
        classObservationText: marker
      }
    }
  ));
  const classLessonRecordId = entityId(classContext.data?.data);
  if (!classLessonRecordId
    || classContext.data?.data?.lessonKey !== lessonKey
    || classContext.data?.data?.scheduleText !== scheduleText) {
    throw new Error("class lesson context was not persisted with start and end time");
  }
  const created = await expectStatus("save selected lesson feedback", 200, () => request(
    "POST",
    "/Teacher/StudentProgress",
    {
      token: loginA.token,
      body: {
        student: studentId,
        danceClass: classAId,
        studentName: student.name,
        className: classA.danceClassName,
        classLessonRecordId,
        courseTime,
        attendance: { status: "present" },
        scores: { physical: 71, flexibility: 72, coordination: 73, technique: 74, performance: 75 },
        scoreEvidence: {
          version: "v1",
          presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: true }
        },
        teacherObservationText: marker,
        internalAdviceCard: {
          lessonObservation: visibleChange,
          currentBlocker,
          nextLessonFocus,
          parentSupportSuggestion,
          status: "confirmed"
        },
        growthFeedback: {
          observedChange: visibleChange,
          nextGoal: nextLessonFocus,
          parentSupport: parentSupportSuggestion
        },
        saveStatus: "saved"
      }
    }
  ));
  if (entityId(created.data.teacher) !== teacherAId || entityId(created.data.school) !== schoolAId) {
    throw new Error("saved feedback did not use token teacher and class school ownership");
  }
  if (Date.parse(created.data.courseTime) !== Date.parse(courseTime)
    || Date.parse(created.data.date) !== Date.parse(courseTime)) {
    throw new Error("saved feedback did not preserve selected lesson date and start time");
  }
  if (entityId(created.data.classLessonRecordId) !== classLessonRecordId) {
    throw new Error("saved feedback was not linked to the backend lesson context");
  }

  const after = await expectStatus("growth readback after save", 200, () => request(
    "GET", `/Teacher/StudentProgress?studentId=${studentId}&page=1&limit=50`, { token: loginA.token }
  ));
  const afterRecords = Array.isArray(after.data?.records) ? after.data.records : [];
  const matching = afterRecords.find((record) => record.teacherObservationText === marker);
  if (![beforeRecords.length, beforeRecords.length + 1].includes(afterRecords.length)) {
    throw new Error("feedback idempotent save created an unexpected record count");
  }
  const readbackChecks = {
    matching: Boolean(matching),
    student: matching?.student?.id === studentId,
    danceClass: matching?.classId === classAId,
    teacher: matching?.teacher?.id === teacherAId,
    classLessonRecord: entityId(matching?.classLessonRecordId) === classLessonRecordId,
    courseTime: Date.parse(matching?.courseTime) === Date.parse(courseTime),
    inheritedSource: matching?.inheritedLessonContent?.source === "classLessonRecord",
    trainingFocus: matching?.inheritedLessonContent?.trainingFocus === `${marker}_CLASS_FOCUS`,
    classObservation: matching?.inheritedLessonContent?.classObservationText === marker,
    growthFeedback: matching?.growthFeedback?.observedChange === visibleChange,
    scoreSource: matching?.scoreEvidence?.source === "teacher_explicit",
    scorePresence: ["physical", "flexibility", "coordination", "technique", "performance"]
      .every((field) => matching?.scoreEvidence?.presence?.[field] === true),
    scoreValue: JSON.stringify(matching?.scores) === JSON.stringify({
      physical: 71,
      flexibility: 72,
      coordination: 73,
      technique: 74,
      performance: 75
    }),
    currentBlocker: matching?.internalAdviceCard?.currentBlocker === currentBlocker,
    nextLessonFocus: matching?.internalAdviceCard?.nextLessonFocus === nextLessonFocus,
    parentSupport: matching?.internalAdviceCard?.parentSupportSuggestion === parentSupportSuggestion,
    adviceConfirmed: matching?.internalAdviceCard?.status === "confirmed"
      && !Number.isNaN(Date.parse(matching?.internalAdviceCard?.confirmedAt || ""))
  };
  const failedReadbackChecks = Object.entries(readbackChecks).filter(([, passed]) => !passed).map(([key]) => key);
  if (failedReadbackChecks.length) {
    throw new Error(`growth readback failed checks: ${failedReadbackChecks.join(", ")}`);
  }
  const classContextReadBack = await expectStatus("lesson context readback after save", 200, () => request(
    "GET",
    `/Teacher/ClassSessionReports/${teacherAId}?reportDate=${selectedContext.lessonDate}`,
    { token: loginA.token }
  ));
  const matchingContext = (Array.isArray(classContextReadBack.data?.data) ? classContextReadBack.data.data : [])
    .find((record) => entityId(record) === classLessonRecordId);
  if (matchingContext?.lessonKey !== lessonKey || matchingContext?.scheduleText !== scheduleText) {
    throw new Error("growth readback could not recover the selected lesson end time from backend data");
  }
  await cleanupSyntheticLesson({ studentId, teacherId: teacherAId, lessonKey });
  const cleanupRead = await expectStatus("progress read after synthetic cleanup", 200, () => request(
    "GET", `/Teacher/StudentProgress?studentId=${studentId}&page=1&limit=50`, { token: loginA.token }
  ));
  if ((cleanupRead.data?.records || []).some((record) => record.teacherObservationText === marker)) {
    throw new Error("synthetic progress cleanup did not remove the current test record");
  }

  let privateScheduleId = "";
  let privateReportId = "";
  const privateMarker = `${marker}_PRIVATE`;
  try {
    const scheduleResponse = await expectStatus("create synthetic private lesson schedule", 201, () => request(
      "POST",
      "/Teacher/PrivateLessonSchedule",
      {
        token: loginA.token,
        body: {
          student: studentId,
          studentName: student.name,
          danceClass: classAId,
          className: classA.danceClassName,
          lessonDate: "2099-12-31",
          startTime: "23:00",
          endTime: "23:30",
          note: privateMarker,
          status: "scheduled"
        }
      }
    ));
    privateScheduleId = entityId(scheduleResponse.data?.data);
    if (!privateScheduleId) throw new Error("synthetic private schedule did not return an id");
    const privateAction = { name: "Synthetic Private Action", danceType: "latin", category: "basic" };
    const privateActionKey = ["snapshot-v1", privateAction.danceType, privateAction.category, privateAction.name]
      .map((part) => encodeURIComponent(part)).join("|");
    const privatePayload = {
      scheduleId: privateScheduleId,
      professionalObservation: privateMarker,
      nextGoal: `${privateMarker}_NEXT`,
      parentSummary: `${privateMarker}_PARENT`,
      lessonContent: {
        danceTypes: ["latin"],
        actions: [privateAction],
        trainingFocus: `${privateMarker}_FOCUS`,
        fitnessItems: []
      },
      actionAssessments: [{ actionKey: privateActionKey, status: "learning", hasIssue: true, needsReview: true }],
      scores: { physical: 0, flexibility: 50, coordination: 73, technique: 74, performance: 75 },
      scoreEvidence: {
        version: "v1",
        presence: { physical: true, flexibility: true, coordination: true, technique: true, performance: true }
      }
    };
    const concurrentPrivateSaves = await Promise.all([
      request("POST", "/Teacher/PrivateLessonReport", { token: loginA.token, body: privatePayload }),
      request("POST", "/Teacher/PrivateLessonReport", { token: loginA.token, body: privatePayload })
    ]);
    concurrentPrivateSaves.forEach((response, index) => {
      if (response.status !== 201) throw new Error(`concurrent private save ${index + 1}: expected 201, received ${response.status}`);
      results.push({ name: `concurrent private save ${index + 1}`, status: response.status });
    });
    const privateReportIds = concurrentPrivateSaves.map((response) => entityId(response.data?.data));
    if (!privateReportIds[0] || privateReportIds[0] !== privateReportIds[1]) {
      throw new Error("concurrent private saves did not resolve to one report");
    }
    privateReportId = privateReportIds[0];
    const privateReadback = await expectStatus("private report stable readback", 200, () => request(
      "GET", `/Teacher/PrivateLessonReports/${teacherAId}`, { token: loginA.token }
    ));
    const persistedPrivate = (privateReadback.data?.data || []).find((report) => entityId(report) === privateReportId);
    const privateChecks = {
      schedule: entityId(persistedPrivate?.schedule) === privateScheduleId,
      student: entityId(persistedPrivate?.student) === studentId,
      teacher: entityId(persistedPrivate?.teacher) === teacherAId,
      school: entityId(persistedPrivate?.school) === schoolAId,
      observation: persistedPrivate?.professionalObservation === privateMarker,
      parentCopy: persistedPrivate?.parentSummary === `${privateMarker}_PARENT`,
      action: persistedPrivate?.actionAssessments?.[0]?.actionKey === privateActionKey
        && persistedPrivate?.actionAssessments?.[0]?.status === "learning"
        && persistedPrivate?.actionAssessments?.[0]?.needsReview === true,
      scoreEvidence: persistedPrivate?.scoreEvidence?.version === "v1"
        && persistedPrivate?.scoreEvidence?.source === "teacher_explicit"
        && persistedPrivate?.scoreEvidence?.presence?.physical === true,
      scoreValues: persistedPrivate?.scores?.physical === 0 && persistedPrivate?.scores?.flexibility === 50
    };
    const failedPrivateChecks = Object.entries(privateChecks).filter(([, passed]) => !passed).map(([key]) => key);
    if (failedPrivateChecks.length) throw new Error(`private report readback failed checks: ${failedPrivateChecks.join(", ")}`);
  } finally {
    if (privateScheduleId && !privateReportId) {
      const reports = await request("GET", `/Teacher/PrivateLessonReports/${teacherAId}`, { token: loginA.token });
      privateReportId = entityId((reports.data?.data || []).find((report) => entityId(report?.schedule) === privateScheduleId));
    }
    if (privateReportId) await expectStatus("cleanup synthetic private report", 200, () => request(
      "DELETE", `/Teacher/PrivateLessonReport/${privateReportId}`, { token: loginA.token }
    ));
    if (privateScheduleId) await expectStatus("cleanup synthetic private schedule", 200, () => request(
      "DELETE", `/Teacher/PrivateLessonSchedule/${privateScheduleId}`, { token: loginA.token }
    ));
  }

  console.log(JSON.stringify({
    pass: true,
    selectedContext: { classId: classAId, studentId, ...selectedContext },
    classLessonRecordId,
    statuses: results,
    recordCount: `${beforeRecords.length}->${afterRecords.length}`
  }, null, 2));
};

main().catch((error) => {
  console.error(`Native core API integration failed: ${error.message}`);
  process.exitCode = 1;
});
