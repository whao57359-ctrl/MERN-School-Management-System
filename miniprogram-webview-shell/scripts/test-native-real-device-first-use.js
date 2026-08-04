const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), "utf8");
const homeSource = read("pages/webview/index.js");
const homeWxml = read("pages/webview/index.wxml");
const classSource = read("pages/class-detail/index.js");
const trainingSource = read("pages/training-record/index.js");
const trainingWxml = read("pages/training-record/index.wxml");
const runtime = require(path.join(ROOT, "utils/runtime-config.js"));
const cardPreferences = require(path.join(ROOT, "utils/card-preferences.js"));
const teacherGuidance = require(path.join(ROOT, "utils/teacher-guidance.js"));

assert.doesNotMatch(homeSource, /sandboxRuntime|syntheticIdentity|LocalSynthetic|Staging|staging|验收/);
assert.doesNotMatch(homeWxml, /合成验收身份|本地合成验收|Staging|staging|验收/);
assert.match(homeSource, /wxCode/);
assert.match(homeSource, /identityAccountReference/);
assert.match(homeSource, /\/Workspace\/FirstUse\/Invitations/);
assert.match(homeSource, /\/Revoke/);
assert.match(homeSource, /\/Reissue/);
assert.match(homeSource, /\/Workspace\/FirstUse\/Classes/);
assert.match(homeSource, /assignFirstUseClassToAcceptedTeacher/);
assert.match(homeWxml, /邀请真实微信老师/);
assert.match(homeWxml, /创建班级与固定课次/);
assert.match(homeWxml, /将既有班级分配给此老师/);
assert.match(classSource, /linkFirstUseClassroomFactIfApplicable/);
assert.match(classSource, /\/Workspace\/FirstUse\/Steps\/ClassroomFact/);
assert.match(trainingSource, /syncFirstUseConfirmedTrace/);
assert.match(trainingSource, /\/Workspace\/FirstUse\/Steps\/Trace/);
assert.match(trainingSource, /\/Workspace\/FirstUse\/Steps\/ExternalOutput/);
assert.match(trainingWxml, /验证外部输出仍关闭/);
assert.match(trainingSource, /directUseApproved === false/);

const apiOrigin = runtime.getNativeApiOrigin();
assert.equal(runtime.NATIVE_RUNTIME_PROFILE, "production");
assert.equal(apiOrigin, "https://api.orpheusclass.cn");
assert.doesNotMatch(apiOrigin, /127\.0\.0\.1|localhost|staging|cpolar|:5102/);

let pageDefinition;
const teacherRequests = [];
const normalizeId = (value) => String(value?.id || value?._id || value || "");
const normalizeTeacher = (value) => ({ id: normalizeId(value), name: String(value?.name || "") });
const normalizeSchool = (value) => ({ id: normalizeId(value), name: String(value?.name || "") });
const normalizeAccount = (value) => ({ id: normalizeId(value), status: value?.status || "ACTIVE" });
const normalizeVerification = (value) => ({ id: normalizeId(value), status: value?.status || "APPROVED" });
const normalizeWorkspace = (value) => ({ id: normalizeId(value), status: value?.status || "ACTIVE" });
const normalizeMembership = (value) => ({
  id: normalizeId(value),
  status: value?.status || "ACTIVE",
  role: value?.role || "OWNER",
});

vm.runInNewContext(homeSource, {
  require: (requestPath) => {
    if (requestPath === "../../utils/teacher-request") return {
      ERROR_CODES: {},
      normalizeTeacher,
      normalizeSchool,
      normalizeAccount,
      normalizeVerification,
      normalizeWorkspace,
      normalizeMembership,
      getTeacherSession: () => null,
      saveTeacherSession: (value) => value,
      clearTeacherSession() {},
      saveLessonContext: (value) => value,
      publicRequest: async () => ({}),
      teacherRequest: async (request) => {
        teacherRequests.push(request);
        return {};
      },
    };
    if (requestPath === "../../utils/card-preferences") return cardPreferences;
    if (requestPath === "../../utils/teacher-guidance") return teacherGuidance;
    throw new Error(`unexpected require: ${requestPath}`);
  },
  Page: (definition) => { pageDefinition = definition; },
  wx: {
    setNavigationBarTitle() {},
    showTabBar() {},
    hideTabBar() {},
    navigateTo() {},
  },
  getCurrentPages: () => [],
  setTimeout,
  clearTimeout,
  module: { exports: {} },
  exports: {},
  console,
}, { filename: "pages/webview/index.js" });

const page = {
  ...pageDefinition,
  data: JSON.parse(JSON.stringify(pageDefinition.data)),
  _destroyed: false,
  _pageVisible: true,
  setData(patch) { Object.assign(this.data, patch); },
};
page.loadFirstUseState = async () => {};
page.loadPlannedLessons = async () => {};
Object.assign(page.data, {
  firstUseActionLoading: false,
  firstUse: { status: "WAITING_CLASS_ASSIGNMENT", membershipRole: "OWNER" },
  firstUseInvitations: [
    { status: "ACCEPTED", inviteReference: "ONB_INV_ACCEPTED_A" },
    { status: "ACCEPTED", inviteReference: "ONB_INV_ACCEPTED_B" },
  ],
  firstClassName: "周三基础班",
  firstDanceStyle: "拉丁舞",
  firstClassLevel: "初级",
  scheduleDay: "周三",
  scheduleStartTime: "18:15",
  scheduleEndTime: "19:30",
});

const run = async () => {
  await page.createFirstUseClass();
  assert.equal(teacherRequests.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(teacherRequests[0])), {
    path: "/Workspace/FirstUse/Classes",
    method: "POST",
    data: {
      className: "周三基础班",
      danceStyle: "拉丁舞",
      level: "初级",
      dayOfWeek: "周三",
      startTime: "18:15",
      endTime: "19:30",
      inviteReference: "",
    },
  });
  ["teacherId", "schoolId", "workspaceId", "accountId", "role"].forEach((field) => {
    assert.equal(Object.prototype.hasOwnProperty.call(teacherRequests[0].data, field), false);
  });
  assert.match(page.data.firstUseActionNotice, /明确选择一位已接受邀请的老师/);

  const networkRequests = [];
  global.wx = {
    getStorageSync: () => ({
      token: "mocked-session-token",
      sessionKind: "WORKSPACE_TEACHER",
      teacher: { id: "teacher-contract" },
      school: { id: "school-contract" },
      account: { id: "account-contract", status: "ACTIVE" },
      verification: { id: "verification-contract", status: "APPROVED" },
      workspace: { id: "workspace-contract", name: "Contract", type: "INDEPENDENT_TEACHER", status: "ACTIVE" },
      membership: { id: "membership-contract", role: "OWNER", status: "ACTIVE" },
    }),
    setStorageSync() {},
    removeStorageSync() {},
    request: (options) => {
      networkRequests.push(options);
      options.success({ data: {}, statusCode: 200 });
    },
  };
  try {
    const unifiedRequest = require(path.join(ROOT, "utils/teacher-request.js"));
    await unifiedRequest.teacherRequest(teacherRequests[0]);
  } finally {
    delete global.wx;
  }
  assert.equal(networkRequests.length, 1);
  assert.equal(networkRequests[0].url, "https://api.orpheusclass.cn/api/Workspace/FirstUse/Classes");
  assert.equal(networkRequests[0].method, "POST");
  assert.deepEqual(networkRequests[0].data, teacherRequests[0].data);
  assert.equal(typeof networkRequests[0].header.Authorization, "string");
  console.log("Native production first-use mocked request contract: PASS");
};

run().catch((error) => {
  console.error(error?.name || "contract failure");
  process.exitCode = 1;
});
