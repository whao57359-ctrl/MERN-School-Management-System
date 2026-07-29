const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const pageSource = fs.readFileSync(path.join(ROOT, "pages/webview/index.js"), "utf8");
const pageWxml = fs.readFileSync(path.join(ROOT, "pages/webview/index.wxml"), "utf8");
const cardPreferences = require(path.join(ROOT, "utils/card-preferences.js"));
const teacherGuidance = require(path.join(ROOT, "utils/teacher-guidance.js"));

const ERROR_CODES = {
  NETWORK_ERROR: "NETWORK_ERROR",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  FORBIDDEN: "FORBIDDEN"
};
let pageDefinition;
let session = null;
let publicRequestHandler = async () => ({ data: {} });
let teacherRequestHandler = async () => ({ data: {} });

const normalizeId = (value) => String(value?.id || value?._id || value || "");
const normalizeTeacher = (value) => ({ id: normalizeId(value), name: String(value?.name || "合成老师") });
const normalizeSchool = (value) => ({ id: normalizeId(value), name: String(value?.name || "合成校区") });
const normalizeAccount = (value) => ({ id: normalizeId(value), status: value?.status || "ACTIVE" });
const normalizeVerification = (value) => ({ id: normalizeId(value), status: value?.status || "APPROVED" });
const normalizeWorkspace = (value) => ({ id: normalizeId(value), status: value?.status || "ACTIVE" });
const normalizeMembership = (value) => ({ id: normalizeId(value), status: value?.status || "ACTIVE", role: value?.role || "TEACHER" });

vm.runInNewContext(pageSource, {
  require: (requestPath) => {
    if (requestPath === "../../utils/teacher-request") return {
      ERROR_CODES,
      normalizeTeacher,
      normalizeSchool,
      normalizeAccount,
      normalizeVerification,
      normalizeWorkspace,
      normalizeMembership,
      getTeacherSession: () => session,
      saveTeacherSession: (next) => {
        session = { ...next };
        return session;
      },
      clearTeacherSession: () => { session = null; },
      saveLessonContext: (lesson) => lesson,
      publicRequest: (request) => publicRequestHandler(request),
      teacherRequest: (request) => teacherRequestHandler(request)
    };
    if (requestPath === "../../utils/card-preferences") return cardPreferences;
    if (requestPath === "../../utils/teacher-guidance") return teacherGuidance;
    throw new Error(`unexpected require: ${requestPath}`);
  },
  Page: (definition) => { pageDefinition = definition; },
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

const createPage = () => ({
  ...pageDefinition,
  data: JSON.parse(JSON.stringify(pageDefinition.data)),
  _destroyed: false,
  _pageVisible: true,
  setData(patch) {
    Object.entries(patch).forEach(([key, value]) => setNestedValue(this.data, key, value));
  }
});

const authorizedInvitationSession = () => ({
  authorized: true,
  token: "synthetic-session-token",
  sessionKind: "WORKSPACE_TEACHER",
  teacher: { id: "teacher-synthetic", name: "合成老师" },
  school: { id: "school-synthetic", name: "合成校区" },
  account: { id: "account-synthetic", status: "ACTIVE" },
  verification: { id: "verification-synthetic", status: "APPROVED" },
  workspace: { id: "workspace-synthetic", status: "ACTIVE" },
  membership: { id: "membership-synthetic", status: "ACTIVE", role: "TEACHER" }
});

const run = async () => {
  const page = createPage();
  const publicRequests = [];
  const teacherPaths = [];
  publicRequestHandler = async (request) => {
    publicRequests.push(request);
    return { data: authorizedInvitationSession() };
  };
  teacherRequestHandler = async (request) => {
    const resolvedPath = typeof request.path === "function"
      ? request.path({ teacher: { id: "teacher-synthetic" } })
      : request.path;
    teacherPaths.push(resolvedPath);
    if (resolvedPath === "/Teacher/Profile") {
      return { data: { id: "teacher-synthetic", name: "合成老师", school: { id: "school-synthetic", name: "合成校区" } } };
    }
    if (resolvedPath === "/Teacher/DanceClasses/teacher-synthetic") return { data: [] };
    if (resolvedPath === "/Teacher/PrivateLessonSchedules/teacher-synthetic") return { data: { data: [] } };
    if (resolvedPath === "/Workspace/FirstUse/State") {
      return {
        data: {
          membershipRole: "TEACHER",
          workspaceType: "ORGANIZATION",
          status: "WAITING_EXTERNAL_OUTPUT_GATE",
          directUseApproved: false,
          externalOutputPolicy: "EXTERNAL_OUTPUT_DISABLED",
          terminal: false
        }
      };
    }
    throw new Error(`unexpected teacher request: ${resolvedPath}`);
  };

  page.onInvitationReferenceInput({ detail: { value: " ONB_INV_SYNTHETIC_0001 " } });
  await page.handleInvitationLogin();

  assert.equal(publicRequests.length, 1, "invitation acceptance should make one login request");
  assert.deepEqual(publicRequests[0], {
    path: "/TeacherLogin",
    method: "POST",
    data: { wxCode: "synthetic-wx-code", firstUseInvitationReference: "ONB_INV_SYNTHETIC_0001" }
  });
  const requestKeys = Object.keys(publicRequests[0].data);
  ["role", "workspaceId", "schoolId", "ownerId", "teacherId"].forEach((key) => {
    assert.equal(requestKeys.includes(key), false, `native invite acceptance must not submit client-trusted ${key}`);
  });
  assert.equal(session.sessionKind, "WORKSPACE_TEACHER");
  assert.equal(page.data.firstUse.status, "WAITING_EXTERNAL_OUTPUT_GATE");
  assert.equal(page.data.firstUse.directUseApproved, false);
  assert.equal(page.data.firstUse.terminal, false, "external output gate must not be rendered as completed");
  assert.ok(teacherPaths.includes("/Workspace/FirstUse/State"), "session activation must recover server first-use state");

  await page.loadFirstUseState();
  assert.equal(page.data.firstUse.status, "WAITING_EXTERNAL_OUTPUT_GATE", "refresh must retain the server-only waiting state");
  assert.match(pageWxml, /受控邀请引用/);
  assert.match(pageWxml, /WAITING_EXTERNAL_OUTPUT_GATE/);
  assert.match(pageWxml, /外部 AI 仍保持关闭/);
  assert.match(pageSource, /\/Workspace\/FirstUse\/State/);
  assert.match(pageSource, /ownerSetupReference/);
  assert.doesNotMatch(pageSource, /workspaceType|selectWorkspaceType/);
  assert.doesNotMatch(pageWxml, /工作空间类型|data-type=/);
  assert.doesNotMatch(pageSource, /directUseApproved:\s*true/);
  assert.doesNotMatch(pageSource, /phone|guardian|provider|apiKey/i);

  session = null;
  const bootstrapPage = createPage();
  publicRequestHandler = async (request) => {
    publicRequests.push(request);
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
    return { data: authorizedInvitationSession() };
  };
  await bootstrapPage.handleWechatLogin();
  assert.equal(bootstrapPage.data.canBootstrapWorkspace, true, "only a server-returned owner setup may expose bootstrap");
  bootstrapPage.onWorkspaceNameInput({ detail: { value: "合成工作空间" } });
  await bootstrapPage.handleWorkspaceBootstrap();
  const bootstrapRequest = publicRequests.at(-1);
  assert.deepEqual(bootstrapRequest.data.bootstrap, {
    name: "合成工作空间",
    organizationOwnerSetupReference: "ONB_IND_SYNTHETIC_00000001"
  }, "native bootstrap must submit only the server-returned setup reference and name");
  ["type", "persona", "role", "workspaceId", "schoolId", "ownerId"].forEach((key) => {
    assert.equal(Object.prototype.hasOwnProperty.call(bootstrapRequest.data.bootstrap, key), false, `native bootstrap must not submit ${key}`);
  });

  console.log("Native first-use invitation and external-output waiting contract: PASS");
};

run().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
