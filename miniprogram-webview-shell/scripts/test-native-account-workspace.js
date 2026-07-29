const assert = require("assert");
const fs = require("fs");
const path = require("path");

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
assert(pageSource.includes("type: this.data.workspaceType"));
assert(pageSource.includes("name,"));
["ownerId", "workspaceId", "schoolId", "legacySchoolId"].forEach((field) => {
  assert(!pageSource.includes(field), `Native login must not submit ${field}`);
});
assert(pageWxml.includes("微信身份登录"));
assert(pageWxml.includes("创建并进入工作空间"));
assert(pageWxml.includes("INDEPENDENT_TEACHER"));
assert(pageWxml.includes("ORGANIZATION"));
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

verifyWorkspaceSessionRequestBehavior()
  .then(() => {
    console.log("Native WeChat identity and workspace bootstrap contract checks passed.");
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
