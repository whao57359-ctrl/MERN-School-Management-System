const assert = require("assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), "utf8");
const homeSource = read("pages/webview/index.js");
const homeWxml = read("pages/webview/index.wxml");
const classSource = read("pages/class-detail/index.js");
const trainingSource = read("pages/training-record/index.js");
const trainingWxml = read("pages/training-record/index.wxml");
const runtime = require(path.join(ROOT, "utils/runtime-config.js"));

assert.doesNotMatch(homeSource, /sandboxRuntime|syntheticIdentity|LocalSynthetic/);
assert.doesNotMatch(homeWxml, /合成验收身份|本地合成验收/);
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
assert.match(apiOrigin, /^https:\/\//);
assert.doesNotMatch(apiOrigin, /127\.0\.0\.1|localhost|:5102/);
assert.equal(runtime.NATIVE_RUNTIME_PROFILE, "staging-real-device-acceptance");

console.log("Native real-device first-use and fail-closed output reachability contract: PASS");
