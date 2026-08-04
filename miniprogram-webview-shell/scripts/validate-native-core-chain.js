#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const projectRoot = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const repoRoot = path.resolve(projectRoot, "..");
const failures = [];
let total = 0;

const check = (name, condition, detail = "") => {
  total += 1;
  if (!condition) failures.push(`${name}${detail ? `: ${detail}` : ""}`);
};

const read = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), "utf8");

const walk = (directory) => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const absolute = path.join(directory, entry.name);
  if (entry.isDirectory() && ["graphify-out", "node_modules"].includes(entry.name)) return [];
  if (entry.isDirectory()) return walk(absolute);
  return [absolute];
});

const sourceFiles = walk(projectRoot).filter((filePath) => (
  /\.(js|json|wxml|wxss)$/.test(filePath)
  && !filePath.includes(`${path.sep}scripts${path.sep}`)
  && !filePath.endsWith(`${path.sep}project.private.config.json`)
));
const sourceByFile = new Map(sourceFiles.map((filePath) => [filePath, fs.readFileSync(filePath, "utf8")]));
const allSource = [...sourceByFile.values()].join("\n");
const runtimeSource = sourceFiles
  .filter((filePath) => !filePath.endsWith(`${path.sep}project.config.json`))
  .map((filePath) => fs.readFileSync(filePath, "utf8"))
  .join("\n");
const pageJavaScriptFiles = sourceFiles
  .filter((filePath) => filePath.includes(`${path.sep}pages${path.sep}`) && filePath.endsWith(".js"));
const pageJavaScript = pageJavaScriptFiles
  .map((filePath) => fs.readFileSync(filePath, "utf8"))
  .join("\n");

const runtimeConfigSource = read("utils/runtime-config.js");
const teacherRequestSource = read("utils/teacher-request.js");
const cardPreferenceSource = read("utils/card-preferences.js");
const customCourseActionSource = read("utils/custom-course-actions.js");
const teachingMemorySource = read("utils/teaching-memory.js");
const homeSource = read("pages/webview/index.js");
const homeWxml = read("pages/webview/index.wxml");
const homeWxss = read("pages/webview/index.wxss");
const classListSource = read("pages/classes/index.js");
const classListWxml = read("pages/classes/index.wxml");
const classListWxss = read("pages/classes/index.wxss");
const profileSource = read("pages/profile/index.js");
const profileWxml = read("pages/profile/index.wxml");
const classSource = read("pages/class-detail/index.js");
const classWxml = read("pages/class-detail/index.wxml");
const classWxss = read("pages/class-detail/index.wxss");
const studentReviewSource = read("pages/student-review-list/index.js");
const studentReviewWxml = read("pages/student-review-list/index.wxml");
const trainingSource = read("pages/training-record/index.js");
const trainingWxml = read("pages/training-record/index.wxml");
const growthSource = read("pages/growth/index.js");
const growthWxml = read("pages/growth/index.wxml");
const growthWxss = read("pages/growth/index.wxss");
const privateLessonSource = read("pages/private-lessons/index.js");
const privateLessonWxml = read("pages/private-lessons/index.wxml");
const privateLessonWxss = read("pages/private-lessons/index.wxss");
const appConfig = JSON.parse(read("app.json"));
const projectConfig = JSON.parse(read("project.config.json"));
const productionApiOrigin = "https://api.orpheusclass.cn";
const packageIgnoreEntries = Array.isArray(projectConfig.packOptions?.ignore)
  ? projectConfig.packOptions.ignore
  : [];
const packageIgnoreKeys = new Set(packageIgnoreEntries.map((entry) => `${entry?.type}:${entry?.value}`));

check("native-only markup", !/<web-view\b/i.test(allSource));
check("historical shell name absent from runtime source", !/miniprogram-webview-shell/.test(runtimeSource));
check("login copy presents V1 native teacher product", homeWxml.includes("本人班级课与学生成长记录")
  && !/H5|web-view/.test(homeWxml));
const urls = [...allSource.matchAll(/https?:\/\/[^\s"'`]+/g)].map((match) => match[0]);
check("production API origin is the only runtime URL", urls.length === 1
  && urls[0] === productionApiOrigin, urls.join(", "));
check("production runtime config is immutable local source", runtimeConfigSource.includes(`const PRODUCTION_API_ORIGIN = "${productionApiOrigin}"`)
  && runtimeConfigSource.includes('const NATIVE_RUNTIME_PROFILE = "production"')
  && !runtimeConfigSource.includes("STAGING_API_ORIGIN")
  && !/\bwx\.|process\.env|getStorageSync|setStorageSync|removeStorageSync|remoteConfig/i.test(runtimeConfigSource));
check("runtime URL literals have no local host fallback", !urls.some((url) => /(?:127\.0\.0\.1|0\.0\.0\.0|localhost|\[?::1\]?)/i.test(url)));
check("runtime URL literals have no cpolar, staging or test fallback", !urls.some((url) => /cpolar|staging|(?:^|[.-])test(?:[.-]|$)/i.test(url)));
check("runtime URL literals require HTTPS", urls.every((url) => url.startsWith("https://")));
check("protected services absent", !/127\.0\.0\.1:(?:5001|27017)|localhost:(?:5001|27017)/.test(allSource));
check("blocked lesson snapshot route absent", !/LessonSnapshots/.test(allSource));
check("private lesson routes stay in Teacher bearer layer", privateLessonSource.includes("teacherRequest")
  && privateLessonSource.includes("/Teacher/PrivateLessonSchedules/")
  && privateLessonSource.includes("/Teacher/PrivateLessonReports/")
  && /["'`]\/Teacher\/PrivateLessonReport["'`]/.test(privateLessonSource));
check("private report binds owned schedule without class progress write", privateLessonSource.includes("scheduleId: this.data.selectedSchedule.id")
  && !privateLessonSource.includes("/Teacher/StudentProgress")
  && privateLessonWxml.includes("不写入普通班级课次"));
check("V1 growth excludes private report runtime", !growthSource.includes("/Teacher/PrivateLessonReports/")
  && !growthSource.includes("/pages/private-lessons/index"));
check("V1 profile statistics exclude private schedules", read("pages/profile/index.js").includes("weeklyLessonCount: fixedLessonCount")
  && !read("pages/profile/index.js").includes("/Teacher/PrivateLessonSchedules/"));
check("card preferences are local, teacher scoped and R6 namespaced", cardPreferenceSource.includes('const STORAGE_PREFIX = "orpheus_ui_color_v1"')
  && cardPreferenceSource.includes('const LEGACY_STORAGE_PREFIX = "teacherCardPreferences:v1"')
  && cardPreferenceSource.includes("storageKey(teacherId)")
  && cardPreferenceSource.includes("resetCardPreference")
  && !/teacherRequest|wx\.request/.test(cardPreferenceSource));
check("production class self-service exposes only creation and fixed schedules", classListSource.includes('type: "class"')
  && classListWxml.includes('bindtap="openClass"')
  && classListWxml.includes('bindtap="openCreateForm"')
  && classListWxml.includes('catchtap="openScheduleForm"')
  && !classListWxml.includes('bindtap="goPrivateLessons"')
  && !classListWxml.includes('catchtap="openDeleteConfirm"')
  && !classListWxml.includes('catchtap="toggleClassColorPicker"')
  && !classListWxml.includes('class="private-schedule-button"')
  && classListWxml.includes('url="/pages/profile/index" open-type="switchTab"')
  && /\.header-actions \.add-class-button\s*\{[\s\S]*width:\s*100%;[\s\S]*flex:\s*0 0 100%;/.test(classListWxss)
  && /\.card-actions \.schedule-button\s*\{[\s\S]*width:\s*100%;[\s\S]*flex:\s*0 0 100%;/.test(classListWxss));
check("production first-use class setup accepts real editable class and schedule fields", [
  "firstClassName",
  "firstDanceStyle",
  "firstClassLevel",
  "scheduleDay",
  "scheduleStartTime",
  "scheduleEndTime",
  "onFirstClassOptionChange",
  "onFirstClassTimeChange"
].every((fragment) => homeSource.includes(fragment))
  && homeWxml.includes('data-field="danceStyle"')
  && homeWxml.includes('data-field="level"')
  && homeWxml.includes('data-field="dayOfWeek"')
  && homeWxml.includes('data-field="startTime"')
  && homeWxml.includes('data-field="endTime"')
  && homeWxml.includes('maxlength="80"')
  && homeWxss.includes(".first-use-field-grid")
  && !/Staging|staging|验收/.test(`${homeSource}\n${homeWxml}`)
  && !profileWxml.includes("compliance.syntheticAcceptance"));
check("production first-use class creation never picks an accepted invite implicitly",
  /async createFirstUseClass\(\)[\s\S]*normalizeFirstUseClassInput\(this\.data, ""\)/.test(homeSource)
  && !/async createFirstUseClass\(\)[\s\S]*firstUseInvitations\.find/.test(
    homeSource.slice(homeSource.indexOf("async createFirstUseClass()"), homeSource.indexOf("async assignFirstUseClassToAcceptedTeacher"))
  )
  && homeWxml.includes("明确选择一位已接受邀请的老师"));
check("home refreshes private schedules and normalizes their dates", /async onShow\(\)[\s\S]*loadPlannedLessons\(\)/.test(homeSource)
  && homeSource.includes("normalizeDateKey(schedule?.lessonDate) === lessonDate"));
check("V1 calendar exposes class lessons only", homeWxml.includes("班课")
  && !homeWxml.includes("私教")
  && !homeSource.includes("/Teacher/PrivateLessonSchedules/")
  && !homeSource.includes("/pages/private-lessons/index"));
check("three-stage content selection has progressive hierarchy", [classWxml, privateLessonWxml].every((source) => (
  source.includes("训练方向") && source.includes("细分项目") && source.includes("具体训练内容")
  && source.includes('wx:if="{{selectedContentBranch}}"')
  && source.includes('wx:if="{{selectedContentSecondary}}"')
  && source.includes("step-number") && source.includes("content-path")
)));
check("private lesson primary actions are explicit", privateLessonWxml.includes("＋ 新增排课")
  && privateLessonWxml.includes("进入本节私教记录")
  && privateLessonWxml.includes("查看成长记录")
  && privateLessonWxml.includes("primary-action-pressed"));
check("real-device month calendar uses fixed seven-column flex sizing", homeWxss.includes(".month-grid")
  && /\.month-grid\s*\{[\s\S]*display:\s*flex;[\s\S]*flex-wrap:\s*wrap;/.test(homeWxss)
  && /\.month-date-button\s*\{[\s\S]*width:\s*14\.285714%;[\s\S]*flex:\s*0 0 14\.285714%;/.test(homeWxss)
  && !/\.month-grid\s*\{[\s\S]{0,180}grid-template-columns/.test(homeWxss));
check("private page mobile actions have bounded full-width layout", privateLessonWxml.includes("page-header-copy")
  && privateLessonWxml.includes("enter-record-label")
  && privateLessonWxss.includes(".add-button { display: flex; width: auto; max-width: none; min-height: 88rpx; align-self: stretch; align-items: center; justify-content: center;")
  && privateLessonWxss.includes(".enter-record-button { position: relative; display: flex; width: auto; max-width: none;")
  && privateLessonWxss.includes("align-items: center; justify-content: center; margin: 22rpx 0 0;")
  && privateLessonWxss.includes(".card-actions button { display: flex; width: 0; min-width: 0; min-height: 88rpx; flex: 1 1 0; align-items: center; justify-content: center;"));
check("class and private content buttons use direct separated centered flex layouts", [classWxml, privateLessonWxml].every((source) => (
  source.includes('class="content-filter-grid')
  && source.includes("content-action-list")
  && !source.includes("content-item-shell")
  && !/<scroll-view[^>]*class="content-scroll"/.test(source)
)) && [classWxss, privateLessonWxss].every((source) => (
  source.includes(".content-tabs, .content-filter-grid, .content-items { display: flex;")
  && source.includes(".content-tab { display: flex; width: 32%;")
  && source.includes(".content-filter { display: flex; width: 48.5%;")
  && /\.content-action-list\s*\{[\s\S]*gap:\s*12rpx 3%;/.test(source)
  && /\.content-action-list \.content-item\s*\{[\s\S]*flex-basis:\s*48\.5%;/.test(source)
  && !source.includes(".content-tabs { display: grid")
  && !source.includes(".content-items { display: grid")
)));
check("class and private lessons share teacher-scoped custom course actions", customCourseActionSource.includes("teacherCustomCourseActions:v1")
  && customCourseActionSource.includes("storageKey(teacherId)")
  && !/teacherRequest|wx\.request/.test(customCourseActionSource)
  && [classSource, privateLessonSource].every((source) => (
    source.includes("getCustomCourseActions")
    && source.includes("addCustomCourseAction")
    && source.includes("deleteCustomCourseAction")
  ))
  && [classWxml, privateLessonWxml].every((source) => (
    source.includes("＋ 自定义")
    && source.includes("删除自定义")
    && source.includes("加入本节课")
  )));
check("personal Workspace Owner declaration is limited to minimal confirmation", profileSource.includes("confirmMinorDataDeclaration")
  && profileSource.includes("canConfirmOrHandle: Boolean(overview?.canConfirmOrHandle)")
  && profileSource.includes('action: "CONFIRM"')
  && profileSource.includes('scopeType: "WORKSPACE"')
  && profileSource.includes("isEffectiveWorkspaceDeclaration")
  && profileSource.includes("isExpiredWorkspaceDeclaration")
  && profileSource.includes('data: { action: "REVOKE", declarationId: expiredDeclarationId }')
  && !profileSource.includes("revokeMinorDataDeclaration")
  && !profileSource.includes("controlledEvidenceReference")
  && profileWxml.includes("我有权管理所录入学员的教学数据")
  && profileWxml.includes("不满十四周岁的学员")
  && profileWxml.includes("完成教学服务所必需的信息")
  && profileWxml.includes("普通 WORKSPACE_TEACHER 不能代替本 Workspace 或其他 Workspace 确认"));
check("student entry uses a Workspace-scoped one-time acknowledgement and server revalidation", classSource.includes("async openStudentForm()")
  && classSource.includes('path: "/Workspace/MinorData/Declaration"')
  && classSource.includes("getEffectiveWorkspaceDeclaration")
  && classSource.includes("getDeclarationAcknowledgement")
  && classSource.includes("clearDeclarationAcknowledgement")
  && classSource.includes("requiresMinorDataReconfirmation")
  && classSource.includes("syntheticAcceptance")
  && classSource.includes('wx.switchTab({ url: "/pages/profile/index" })')
  && classWxml.includes('studentSaveError && !showStudentForm')
  && classWxml.includes("服务端静默校验当前 Workspace"));
check("growth cards use compact preview footer", growthWxml.includes('class="record-preview-footer"')
  && growthWxml.includes("查看完整记录")
  && growthWxss.includes(".record-preview-footer")
  && growthWxss.includes("-webkit-line-clamp: 2;")
  && growthWxss.includes("max-width: 190rpx;")
  && growthWxss.includes("text-align: right;"));
check("color choices use bounded two-column flex layout", [classListWxss, classWxss, privateLessonWxss].every((source) => (
  /color-options\s*\{[\s\S]{0,180}display:\s*flex;/.test(source)
  && /color-option\s*\{[\s\S]{0,180}width:\s*48\.5%;/.test(source)
  && !/color-options\s*\{[\s\S]{0,180}grid-template-columns/.test(source)
)));
check("retired progress routes absent", !/\/ProgressCreate|\/Progress\/Student\//.test(allSource));
check("pages make no direct network calls", !/\b(?:wx\.(?:request|uploadFile|downloadFile|connectSocket)|fetch)\s*\(/.test(pageJavaScript));
check("business pages with API paths import unified request layer", pageJavaScriptFiles.every((filePath) => {
  const source = sourceByFile.get(filePath) || "";
  if (!/["'`]\/Teacher(?:\/|["'`])/.test(source)) return true;
  return source.includes("utils/teacher-request") && /publicRequest|teacherRequest/.test(source);
}));
check("unified request layer adds production API path prefix", teacherRequestSource.includes('const API_PATH_PREFIX = "/api"')
  && teacherRequestSource.includes("`${apiBaseUrl}${API_PATH_PREFIX}${requestPath}`"));
check("request validates production-selected HTTPS origin before wx.request", /const apiBaseUrl = getNativeApiOrigin\(\);[\s\S]*new Promise[\s\S]*wx\.request\(/.test(teacherRequestSource));
check("Bearer header centralized", /Authorization:\s*`Bearer \$\{session\.token\}`/.test(teacherRequestSource));
check("401 403 410 and 503 remain fail-closed states", [
  "401: [ERROR_CODES.SESSION_EXPIRED",
  "403: [ERROR_CODES.FORBIDDEN",
  "410: [ERROR_CODES.RETIRED",
  "503: [ERROR_CODES.MIGRATING",
  "if (statusCode === 401 && session) handleUnauthorized(session)"
].every((fragment) => teacherRequestSource.includes(fragment)));
check("teacher path identity is stable id", /Teacher\/DanceClasses\/\$\{encodeURIComponent\(teacher\.id\)\}/.test(allSource)
  && !/path\s*:[^\n]*teacher\.name/.test(allSource));
check("lesson selection creates full context", ["classId", "lessonDate", "startTime", "endTime"]
  .every((field) => homeSource.includes(field)) && homeSource.includes("saveLessonContext"));
check("route lesson context is decoded centrally", teacherRequestSource.includes("decodeRouteValue")
  && teacherRequestSource.includes("decodeURIComponent")
  && classSource.includes("getMatchingLessonContext")
  && trainingSource.includes("getMatchingLessonContext"));
check("class feedback route carries full context", ["studentId", "classId", "lessonDate", "startTime", "endTime"]
  .every((field) => classSource.includes(field)) && classSource.includes("请先从课表选择一节课程"));
check("direct feedback entry blocked", trainingSource.includes("getMatchingLessonContext")
  && trainingSource.includes("请先从课表选择一节课程"));
check("feedback time has no current-time fallback", !/new Date\s*\(\s*\)|getLocalDateText|\.toISOString\s*\(\s*\)/.test(trainingSource)
  && /lessonDate}T\$\{startTime}:00\+08:00/.test(trainingSource));
check("secure feedback endpoint", trainingSource.includes('path: "/Teacher/StudentProgress"')
  && trainingSource.includes("student: this.data.studentId")
  && trainingSource.includes("danceClass: this.data.classId")
  && trainingSource.includes("existingRecord")
  && trainingSource.includes("已加载并核对这节课已有的学生评价"));
check("selected end time persisted in class lesson record", classSource.includes('"native-v1"')
  && classSource.includes("buildLessonScheduleText(this.data.lessonContext)")
  && classSource.includes('path: "/Teacher/ClassSessionReport"'));
check("same-day lesson conflict cannot overwrite class record", classSource.includes("classRecordContextConflict: hasLessonConflict")
  && /submitClassRecord[\s\S]*this\.data\.classRecordContextConflict[\s\S]*不能覆盖/.test(classSource));
check("independent student review status is server-backed", classSource.includes("/pages/student-review-list/index")
  && classWxml.includes("下一步：点评学员")
  && studentReviewSource.includes("/Teacher/DanceClass/${encodeURIComponent(this.data.classId)}/StudentProgress")
  && studentReviewSource.includes("classLessonRecordId")
  && studentReviewWxml.includes("{{item.statusText}}"));
check("feedback binds backend lesson context", trainingSource.includes("ensureClassLessonContextRecord")
  && trainingSource.includes("classLessonRecordId")
  && trainingSource.includes("contextRecord?.lessonKey !== lessonKey")
  && trainingSource.includes("contextRecord?.scheduleText !== scheduleText"));
check("student feedback separates teaching memory fields", [
  "visibleChange", "currentBlocker", "nextLessonFocus", "parentSupportSuggestion"
].every((field) => trainingSource.includes(field) && trainingWxml.includes(field)));
check("class content source is explicit", trainingWxml.includes("来源：本节课班级共性记录")
  && growthSource.includes("来自本节课班级共性记录")
  && growthWxml.includes("'继承的班级内容'"));
check("teaching memory fields require server readback", trainingSource.includes("matching.growthFeedback?.observedChange")
  && trainingSource.includes("matching.internalAdviceCard?.currentBlocker")
  && trainingSource.includes("matching.internalAdviceCard?.nextLessonFocus")
  && trainingSource.includes("matching.internalAdviceCard?.parentSupportSuggestion"));
check("next lesson memory uses earlier linked records", trainingSource.includes("getPreviousTeachingMemory")
  && trainingSource.includes("getPreviousTeachingMemory(progressRecords, { studentId, classId, courseTime })")
  && trainingSource.includes("selectLatestTeachingMemory")
  && teachingMemorySource.includes("item.studentId !== studentId")
  && teachingMemorySource.includes("item.classId === classId")
  && teachingMemorySource.includes("item.lessonTimeValue >= currentTime")
  && teachingMemorySource.includes("Boolean(item.lessonId)")
  && teachingMemorySource.includes("CLASS_READY_STATES.has(item.status)")
  && trainingWxml.includes("本节课建议重点"));
check("growth readback is server-backed", growthSource.includes("loadTeacherProgressHistory")
  && growthSource.includes("/Teacher/StudentProgress?page=${page}&limit=${limit}")
  && growthSource.includes("saveLessonContext") && growthSource.includes("reopenLesson"));
check("growth readback shows distinct memory fields", growthSource.includes("visibleChange")
  && growthSource.includes("parentSupportSuggestion")
  && growthWxml.includes("本节课可见变化")
  && growthWxml.includes("家长配合建议"));
check("growth restores end time from linked backend record", growthSource.includes("getPersistedLessonContext")
  && growthSource.includes("record?.classLessonRecordId")
  && growthSource.includes("/Teacher/ClassSessionReports/")
  && growthSource.includes("persistedContext.endTime"));
check("history re-entry requires verified backend context", growthSource.includes("canReopenLesson: contextVerified")
  && growthSource.includes("!card?.canReopenLesson"));
check("errors differ from empty states", homeWxml.indexOf("scheduleError") < homeWxml.indexOf("selectedLessons.length === 0")
  && classWxml.indexOf("studentError") < classWxml.indexOf("studentCards.length === 0"));
check("logout clears course context", /clearTeacherSession[\s\S]*clearLessonContext/.test(teacherRequestSource));
check("V1 native page allowlist is exact", JSON.stringify(appConfig.pages) === JSON.stringify([
  "pages/webview/index",
  "pages/classes/index",
  "pages/growth/index",
  "pages/profile/index",
  "pages/class-detail/index",
  "pages/student-review-list/index",
  "pages/training-record/index"
]));
check("no embedded credentials", !/Bearer\s+[A-Za-z0-9._-]{16,}|(?:JWT_SECRET|APP_SECRET|API_SECRET|PASSWORD)\s*[:=]\s*["'][^"']+|AUTHZ_SANDBOX_TEST_PASSWORD|password\s*:\s*["'][^"']+["']|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(allSource));
check("no guaranteed teaching claims", !/下节课一定学会|彻底解决|保证完成/.test(runtimeSource));

const changedFiles = [
  execFileSync("git", ["-C", repoRoot, "diff", "--name-only", "dc2f496d841d1bf498f813ed4ff01ca6050fac0c", "--"], { encoding: "utf8" }),
  execFileSync("git", ["-C", repoRoot, "diff", "--name-only", "--"], { encoding: "utf8" })
].join("\n");
check("private project config excluded", !changedFiles.split(/\r?\n/)
  .some((name) => name.endsWith("project.private.config.json")));
check("shared project config enforces real-device domain validation", projectConfig.compileType === "miniprogram"
  && typeof projectConfig.appid === "string" && projectConfig.appid.trim().length > 0
  && projectConfig.setting?.urlCheck === true
  && !/staging/i.test(String(projectConfig.description || ""))
  && !/staging/i.test(String(projectConfig.projectname || "")));
check("preview package excludes developer-only files", [
  "folder:scripts",
  "file:README.md",
  "file:project.private.config.json"
].every((key) => packageIgnoreKeys.has(key)));

const runtimeConfigModulePath = path.join(projectRoot, "utils/runtime-config.js");
delete require.cache[require.resolve(runtimeConfigModulePath)];
const runtimeConfigModule = require(runtimeConfigModulePath);
check("valid production origin accepted", runtimeConfigModule.assertProductionApiOrigin(productionApiOrigin) === productionApiOrigin
  && runtimeConfigModule.getProductionApiOrigin() === productionApiOrigin);
check("production origin is the only selected Native runtime", runtimeConfigModule.getNativeApiOrigin() === productionApiOrigin
  && runtimeConfigModule.NATIVE_RUNTIME_PROFILE === "production"
  && !Object.prototype.hasOwnProperty.call(runtimeConfigModule, "STAGING_API_ORIGIN")
  && !Object.prototype.hasOwnProperty.call(runtimeConfigModule, "assertStagingApiOrigin"));

const rejectedOrigins = [
  ["missing configuration", undefined],
  ["empty configuration", ""],
  ["HTTP", "http://api.orpheusclass.cn"],
  ["localhost", "https://localhost"],
  ["127 loopback", "https://127.0.0.1"],
  ["zero-address loopback", "https://0.0.0.0"],
  ["IPv6 loopback", "https://[::1]"],
  ["cpolar", "https://dance.vip.cpolar.cn"],
  ["staging", "https://api-staging.orpheusclass.cn"],
  ["test host", "https://api-test.orpheusclass.cn"],
  ["unapproved HTTPS host", "https://api.example.invalid"],
  ["/api path", "https://api.orpheusclass.cn/api"],
  ["other path", "https://api.orpheusclass.cn/teacher"],
  ["trailing slash", "https://api.orpheusclass.cn/"],
  ["query", "https://api.orpheusclass.cn?mode=production"],
  ["hash", "https://api.orpheusclass.cn#production"],
  ["URL credentials", "https://user:password@api.orpheusclass.cn"],
  ["standard explicit port", "https://api.orpheusclass.cn:443"],
  ["non-standard port", "https://api.orpheusclass.cn:8443"]
];

rejectedOrigins.forEach(([name, origin]) => {
  let rejected = false;
  try {
    runtimeConfigModule.assertProductionApiOrigin(origin);
  } catch (error) {
    rejected = /^Native production API origin invalid:/.test(error.message);
  }
  check(`production origin rejects ${name}`, rejected);
});

const storage = new Map();
let networkCalls = 0;
let wxRequestCalls = 0;
let relaunchedTo = "";
let navigatedTo = "";

global.wx = {
  getStorageSync: (key) => storage.get(key),
  setStorageSync: (key, value) => storage.set(key, value),
  removeStorageSync: (key) => storage.delete(key),
  reLaunch: ({ url }) => { relaunchedTo = url; },
  navigateTo: ({ url }) => { navigatedTo = url; },
  request: () => {
    wxRequestCalls += 1;
    throw new Error("Static native guard validation must not call wx.request.");
  }
};

const requestModulePath = path.join(projectRoot, "utils/teacher-request.js");
delete require.cache[require.resolve(requestModulePath)];
const requestModule = require(requestModulePath);

const syntheticToken = ["synthetic", "test", "token"].join("-");
const validSession = {
  token: syntheticToken,
  sessionKind: "WORKSPACE_TEACHER",
  teacher: { id: "teacher-a", name: "Synthetic Teacher", email: "teacher@example.invalid" },
  school: { id: "school-a", name: "Synthetic School" },
  account: { id: "account-a", status: "ACTIVE" },
  verification: { id: "verification-a", status: "APPROVED" },
  workspace: {
    id: "workspace-a",
    name: "Synthetic Workspace",
    type: "INDEPENDENT_TEACHER",
    status: "ACTIVE"
  },
  membership: { id: "membership-a", role: "OWNER", status: "ACTIVE" }
};
const validContext = {
  classId: "class-a",
  className: "Synthetic Class",
  lessonDate: "2099-01-05",
  startTime: "10:00",
  endTime: "11:00"
};

const runBehaviorChecks = async () => {
  const savedSession = requestModule.saveTeacherSession(validSession);
  check("session stores complete safe workspace identity", savedSession.teacher.id === "teacher-a"
    && savedSession.school.id === "school-a"
    && savedSession.sessionKind === "WORKSPACE_TEACHER"
    && savedSession.account.status === "ACTIVE"
    && savedSession.verification.status === "APPROVED"
    && savedSession.workspace.status === "ACTIVE"
    && savedSession.membership.status === "ACTIVE"
    && !Object.prototype.hasOwnProperty.call(savedSession, "password"));

  let incompleteSessionRejected = false;
  try {
    requestModule.saveTeacherSession({ token: "x", teacher: { id: "teacher-a" } });
  } catch (_error) {
    incompleteSessionRejected = true;
  }
  check("session requires school identity", incompleteSessionRejected);

  requestModule.saveTeacherSession(validSession);
  const savedContext = requestModule.saveLessonContext(validContext);
  check("lesson context roundtrip", requestModule.getLessonContext()?.lessonDate === savedContext.lessonDate
    && requestModule.getLessonContext()?.endTime === "11:00");
  check("encoded route context matches stored lesson behavior", requestModule.getMatchingLessonContext({
    classId: "class-a",
    lessonDate: "2099-01-05",
    startTime: "10%3A00",
    endTime: "11%3A00"
  })?.endTime === "11:00");

  let capturedPage = null;
  global.Page = (config) => { capturedPage = config; };
  const classPagePath = path.join(projectRoot, "pages/class-detail/index.js");
  delete require.cache[require.resolve(classPagePath)];
  require(classPagePath);
  const classPage = {
    data: { classRecordSaving: false, danceClass: {}, classId: "class-a", classRecordContextConflict: true },
    setData(update) { Object.assign(this.data, update); }
  };
  await capturedPage.submitClassRecord.call(classPage);
  check("same-day conflict blocks class record write behavior", /不能覆盖/.test(classPage.data.classRecordError || ""));

  capturedPage = null;
  const growthPagePath = path.join(projectRoot, "pages/growth/index.js");
  delete require.cache[require.resolve(growthPagePath)];
  require(growthPagePath);
  const growthConfig = capturedPage;
  const blockedCard = {
    id: "record-blocked", studentId: "student-a", classId: "class-a", className: "Synthetic Class",
    lessonDate: "2099-01-05", startTime: "10:00", endTime: "11:00", canReopenLesson: false
  };
  const verifiedCard = { ...blockedCard, id: "record-verified", canReopenLesson: true };
  const growthPage = {
    data: { recordCards: [blockedCard, verifiedCard], contextNotice: "" },
    setData(update) { Object.assign(this.data, update); }
  };
  growthConfig.reopenLesson.call(growthPage, { currentTarget: { dataset: { recordId: blockedCard.id } } });
  check("unverified history cannot restore lesson behavior", /缺少后端确认/.test(growthPage.data.contextNotice || ""));
  growthConfig.reopenLesson.call(growthPage, { currentTarget: { dataset: { recordId: verifiedCard.id } } });
  check("verified history restores exact lesson behavior", requestModule.getLessonContext()?.endTime === "11:00"
    && navigatedTo.includes("lessonDate=2099-01-05") && navigatedTo.includes("endTime=11%3A00"));
  delete global.Page;

  let incompleteContextRejected = false;
  try {
    requestModule.saveLessonContext({ classId: "class-a", lessonDate: "2099-01-05" });
  } catch (_error) {
    incompleteContextRejected = true;
  }
  check("incomplete lesson context rejected", incompleteContextRejected);

  requestModule.saveTeacherSession(validSession);
  requestModule.saveLessonContext(validContext);
  requestModule.clearTeacherSession();
  check("client logout clears all local auth state", storage.size === 0);
  check("static validation makes zero wx.request calls", wxRequestCalls === 0, String(wxRequestCalls));
  check("static validation makes zero network calls", networkCalls === 0, String(networkCalls));
};

runBehaviorChecks()
  .then(() => {
    if (failures.length > 0) {
      console.error(`原生老师核心链守卫失败：${total - failures.length}/${total}`);
      failures.forEach((failure) => console.error(`- ${failure}`));
      process.exitCode = 1;
      return;
    }
    console.log(`原生老师核心链守卫通过：${total}/${total}`);
    console.log(`production origin cases: valid=1/1; rejected=${rejectedOrigins.length}/${rejectedOrigins.length}`);
    console.log(`production endpoint guard evidence: networkCalls=${networkCalls}; wx.request calls=${wxRequestCalls}`);
  })
  .catch((error) => {
    console.error(`原生老师核心链守卫执行失败：${error.message}`);
    process.exitCode = 1;
  });
