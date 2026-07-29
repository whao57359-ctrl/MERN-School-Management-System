const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const nativeRoot = path.resolve(__dirname, "..");
const requestPath = path.join(nativeRoot, "utils", "teacher-request.js");
const pageJsPath = path.join(nativeRoot, "pages", "webview", "index.js");
const pageWxmlPath = path.join(nativeRoot, "pages", "webview", "index.wxml");

const storage = new Map();
global.wx = {
  getStorageSync(key) { return storage.get(key); },
  setStorageSync(key, value) { storage.set(key, value); },
  removeStorageSync(key) { storage.delete(key); },
};

delete require.cache[requestPath];
const {
  getTeacherSession,
  saveTeacherSession,
  clearTeacherSession,
  requestExternalOutputAttempt,
} = require(requestPath);

const validSession = {
  token: "synthetic-token",
  sessionKind: "WORKSPACE_TEACHER",
  teacher: { id: "teacher-1", name: "合成老师", email: "" },
  school: { id: "school-1", name: "合成校区" },
  account: { id: "account-1", status: "ACTIVE" },
  verification: { id: "verification-1", status: "APPROVED" },
  workspace: {
    id: "workspace-1",
    name: "合成工作室",
    type: "INDEPENDENT_TEACHER",
    status: "ACTIVE",
  },
  membership: { id: "membership-1", role: "OWNER", status: "ACTIVE" },
};

assert.deepEqual(saveTeacherSession(validSession), validSession);
assert.deepEqual(getTeacherSession(), validSession);
const legacySession = {
  token: "legacy-teacher-token",
  teacher: { id: "teacher-1", name: "旧老师" },
  school: { id: "school-1", name: "旧校区" },
};
assert.throws(() => saveTeacherSession(legacySession));
storage.set("teacherNativeSession", legacySession);
assert.equal(getTeacherSession(), null);
assert.throws(() => saveTeacherSession({
  ...validSession,
  verification: { id: "verification-1", status: "PENDING" },
}));
assert.throws(() => saveTeacherSession({
  ...validSession,
  membership: { id: "membership-1", role: "OWNER", status: "SUSPENDED" },
}));
clearTeacherSession();
assert.equal(getTeacherSession(), null);

const pageSource = fs.readFileSync(pageJsPath, "utf8");
const pageWxml = fs.readFileSync(pageWxmlPath, "utf8");
assert(pageSource.includes('typeof wx.login !== "function"'));
assert(pageSource.includes('data: { wxCode }'));
assert(pageSource.includes("bootstrap: {"));
assert(pageSource.includes("name,"));
["workspaceType", "selectWorkspaceType"].forEach((field) => {
  assert(!pageSource.includes(field), `Native must not select or submit ${field}`);
});
["ownerId", "workspaceId", "schoolId", "legacySchoolId"].forEach((field) => {
  assert(!pageSource.includes(field), `Native login must not submit ${field}`);
});
assert(pageWxml.includes("微信身份登录"));
assert(pageWxml.includes("创建并进入工作空间"));
assert(!pageWxml.includes("工作空间类型"));
assert(!pageWxml.includes("data-type="));
assert(!pageWxml.includes("password="));
assert(!pageWxml.includes("账号 / 邮箱"));

const verifyWorkspaceSessionRequestBehavior = async () => {
  let authorization = "";
  wx.request = ({ header, success }) => {
    authorization = String(header?.Authorization || "");
    success({
      statusCode: 403,
      data: {
        code: "EXTERNAL_OUTPUT_DISABLED",
        message: "合成环境继续关闭外部输出。",
      },
    });
  };
  wx.reLaunch = () => {};
  saveTeacherSession(validSession);
  const outputError = await requestExternalOutputAttempt("class-copy")
    .catch((error) => error);
  assert.equal(authorization, "Bearer synthetic-token");
  assert.equal(outputError.code, "OUTPUT_DISABLED");
  assert.equal(outputError.statusCode, 403);
  assert(getTeacherSession());
};

const setNestedValue = (target, key, value) => {
  const parts = key.split(".");
  let cursor = target;
  while (parts.length > 1) {
    const part = parts.shift();
    cursor[part] ||= {};
    cursor = cursor[part];
  }
  cursor[parts[0]] = value;
};

const createOnboardingVm = () => {
  let definition;
  let vmSession = null;
  let publicRequestHandler = async () => ({ data: {} });
  const normalizeId = (value) => String(value?.id || value?._id || value || "");
  const normalizers = {
    normalizeTeacher: (value) => ({ id: normalizeId(value), name: String(value?.name || "合成老师") }),
    normalizeSchool: (value) => ({ id: normalizeId(value), name: String(value?.name || "合成校区") }),
    normalizeAccount: (value) => ({ id: normalizeId(value), status: String(value?.status || "ACTIVE") }),
    normalizeVerification: (value) => ({ id: normalizeId(value), status: String(value?.status || "APPROVED") }),
    normalizeWorkspace: (value) => ({ id: normalizeId(value), status: String(value?.status || "ACTIVE") }),
    normalizeMembership: (value) => ({
      id: normalizeId(value),
      status: String(value?.status || "ACTIVE"),
      role: String(value?.role || "TEACHER")
    })
  };
  vm.runInNewContext(pageSource, {
    require: (request) => {
      if (request === "../../utils/teacher-request") {
        return {
          ERROR_CODES: { NETWORK_ERROR: "NETWORK_ERROR", SESSION_EXPIRED: "SESSION_EXPIRED", FORBIDDEN: "FORBIDDEN" },
          ...normalizers,
          getTeacherSession: () => vmSession,
          saveTeacherSession: (next) => {
            vmSession = { ...next };
            return vmSession;
          },
          clearTeacherSession: () => { vmSession = null; },
          saveLessonContext: (lesson) => lesson,
          publicRequest: (request) => publicRequestHandler(request),
          teacherRequest: async () => ({ data: {} })
        };
      }
      if (request === "../../utils/card-preferences") return require(path.join(nativeRoot, "utils/card-preferences.js"));
      if (request === "../../utils/teacher-guidance") return require(path.join(nativeRoot, "utils/teacher-guidance.js"));
      throw new Error(`unexpected require: ${request}`);
    },
    Page: (nextDefinition) => { definition = nextDefinition; },
    wx: {
      login: ({ success }) => success({ code: "synthetic-wx-code" }),
      setNavigationBarTitle() {},
      showTabBar() {},
      hideTabBar() {},
      navigateTo() {}
    },
    getCurrentPages: () => [],
    setTimeout,
    clearTimeout,
    module: { exports: {} },
    exports: {},
    console
  }, { filename: "pages/webview/index.js" });
  return {
    createPage: () => ({
      ...definition,
      data: JSON.parse(JSON.stringify(definition.data)),
      _destroyed: false,
      _pageVisible: true,
      setData(patch) {
        Object.entries(patch).forEach(([key, value]) => setNestedValue(this.data, key, value));
      }
    }),
    setPublicRequestHandler: (handler) => { publicRequestHandler = handler; },
    getSession: () => vmSession
  };
};

const verifyServerControlledOwnerBootstrap = async () => {
  const onboardingVm = createOnboardingVm();
  const requests = [];
  onboardingVm.setPublicRequestHandler(async (request) => {
    requests.push(request);
    if (!request.data.bootstrap) {
      return {
        data: {
          authorized: false,
          code: "WORKSPACE_BOOTSTRAP_REQUIRED",
          ownerSetup: {
            organizationOwnerSetupReference: "ONB_IND_SYNTHETIC_00000001",
            persona: "INDEPENDENT_TEACHER"
          }
        }
      };
    }
    return { data: { authorized: false, code: "OWNER_SETUP_NOT_ALLOWED" } };
  });

  const page = onboardingVm.createPage();
  await page.handleWechatLogin();
  assert.deepEqual(requests[0], {
    path: "/TeacherLogin",
    method: "POST",
    data: { wxCode: "synthetic-wx-code" }
  }, "initial onboarding request must not choose an Owner or workspace type");
  assert.equal(page.data.canBootstrapWorkspace, true, "only a server-returned setup entitlement may expose bootstrap");
  assert.equal(page.data.ownerSetupReference, "ONB_IND_SYNTHETIC_00000001");

  page.data.workspaceType = "ORGANIZATION";
  page.data.persona = "OWNER";
  page.data.role = "OWNER";
  page.data.workspaceId = "forged-workspace";
  page.data.schoolId = "forged-school";
  page.setData({ workspaceName: "合成工作空间" });
  await page.handleWorkspaceBootstrap();
  assert.deepEqual(requests[1], {
    path: "/TeacherLogin",
    method: "POST",
    data: {
      wxCode: "synthetic-wx-code",
      bootstrap: {
        name: "合成工作空间",
        organizationOwnerSetupReference: "ONB_IND_SYNTHETIC_00000001"
      }
    }
  }, "bootstrap must carry only the server-issued reference and a display name");
  ["type", "persona", "role", "workspaceId", "schoolId", "ownerId", "teacherId"].forEach((field) => {
    assert.equal(Object.prototype.hasOwnProperty.call(requests[1].data.bootstrap, field), false, `bootstrap must not submit client ${field}`);
  });
  assert.equal(onboardingVm.getSession(), null, "server rejection must not create a Workspace teacher session");

  const nonOwnerVm = createOnboardingVm();
  const nonOwnerRequests = [];
  nonOwnerVm.setPublicRequestHandler(async (request) => {
    nonOwnerRequests.push(request);
    return { data: { authorized: false, code: "WORKSPACE_INVITATION_REQUIRED" } };
  });
  const nonOwnerPage = nonOwnerVm.createPage();
  await nonOwnerPage.handleWechatLogin();
  assert.equal(nonOwnerPage.data.canBootstrapWorkspace, false, "a non-Owner response must not expose bootstrap");
  nonOwnerPage.data.workspaceType = "INDEPENDENT_TEACHER";
  nonOwnerPage.data.persona = "OWNER";
  nonOwnerPage.data.role = "OWNER";
  nonOwnerPage.setData({ workspaceName: "伪造工作空间" });
  await nonOwnerPage.handleWorkspaceBootstrap();
  assert.equal(nonOwnerRequests.length, 1, "forged client type/persona without a server reference must not call bootstrap");

  nonOwnerPage.setData({ ownerSetupReference: "ONB_FORGED_00000001" });
  await nonOwnerPage.handleWorkspaceBootstrap();
  assert.equal(nonOwnerRequests.length, 2, "a forged reference may be submitted but remains a server-side decision");
  assert.equal(nonOwnerRequests[1].data.bootstrap.organizationOwnerSetupReference, "ONB_FORGED_00000001");
  assert.equal(Object.prototype.hasOwnProperty.call(nonOwnerRequests[1].data.bootstrap, "type"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(nonOwnerRequests[1].data.bootstrap, "persona"), false);
  assert.equal(nonOwnerVm.getSession(), null, "forged client fields cannot obtain Owner bootstrap");
};

Promise.all([verifyWorkspaceSessionRequestBehavior(), verifyServerControlledOwnerBootstrap()])
  .then(() => {
    console.log("Native WeChat identity and server-controlled workspace bootstrap contract checks passed.");
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
