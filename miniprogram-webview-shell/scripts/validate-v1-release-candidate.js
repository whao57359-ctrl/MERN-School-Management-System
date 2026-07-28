#!/usr/bin/env node

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const repoRoot = path.resolve(__dirname, "../..");
const nativeRoot = path.join(repoRoot, "miniprogram-webview-shell");
const manifestPath = path.join(repoRoot, "docs/release/V1_RELEASE_CANDIDATE_MANIFEST.json");
const expectedPages = [
  "pages/webview/index",
  "pages/classes/index",
  "pages/growth/index",
  "pages/profile/index",
  "pages/class-detail/index",
  "pages/student-review-list/index",
  "pages/training-record/index"
];
const expectedFlags = {
  EXTERNAL_AUTO_SEND: false,
  TEACHER_CONFIRMATION_REQUIRED: true,
  FEATURE_FLAG_DEFAULT: false,
  PROVIDER_FAILURE_FAIL_CLOSED: true
};
const excludedCommits = [
  "eb9ecad5940e212da73e8877d565367e8d9f76d8",
  "6aaaabdaa2e2da7cce5a561f7f013ed86764ed02"
];

const read = (relativePath, encoding = "utf8") => (
  fs.readFileSync(path.join(repoRoot, relativePath), encoding)
);
const sha256 = (relativePath) => (
  crypto.createHash("sha256").update(read(relativePath, null)).digest("hex")
);
const git = (args, allowStatus = [0]) => {
  const result = spawnSync("git", args, { cwd: repoRoot, encoding: "utf8" });
  assert(allowStatus.includes(result.status), `git ${args.join(" ")} failed: ${result.stderr || result.stdout}`);
  return String(result.stdout || "").trim();
};

const appConfig = JSON.parse(read("miniprogram-webview-shell/app.json"));
assert.deepEqual(appConfig.pages, expectedPages, "V1 app page allowlist drifted");
assert(!appConfig.pages.some((page) => /private|feedback|invite|synthetic/i.test(page)), "unaccepted page is registered");

const runtimeConfig = require(path.join(nativeRoot, "utils/runtime-config.js"));
assert.equal(runtimeConfig.getProductionApiOrigin(), "https://api.orpheusclass.cn");
assert.deepEqual(
  Object.fromEntries(Object.keys(expectedFlags).map((key) => [key, runtimeConfig.V1_RUNTIME_POLICY[key]])),
  expectedFlags,
  "Native external-output policy drifted"
);
assert.equal(runtimeConfig.V1_RUNTIME_POLICY.PARENT_FEEDBACK_AI_ENABLED, false);
assert.equal(runtimeConfig.V1_RUNTIME_POLICY.PRIVATE_LESSONS_ENABLED, false);

const backendPolicy = require(path.join(repoRoot, "backend/services/parentFeedbackDraftService.js"));
assert.deepEqual(
  Object.fromEntries(Object.keys(expectedFlags).map((key) => [key, backendPolicy.EXTERNAL_OUTPUT_POLICY[key]])),
  expectedFlags,
  "Backend external-output policy drifted"
);

const routes = read("backend/routes/route.js");
assert(routes.includes("router.patch('/Teacher/StudentProgress/:id', authenticateToken, requireRole(\"Teacher\"), updateTeacherStudentProgress);"));
assert(routes.includes("router.patch('/Progress/:id/Makeup', authenticateToken, requireRole(\"Admin\", \"Teacher\"), updateMakeupStatus);"));

const transitionPolicy = read("backend/security/transitionPublicApiPolicy.js");
assert(transitionPolicy.includes("'PATCH /Teacher/StudentProgress/:id'"));
assert(transitionPolicy.includes("'PATCH /Progress/:id/Makeup'"));

excludedCommits.forEach((commit) => {
  const result = spawnSync("git", ["merge-base", "--is-ancestor", commit, "HEAD"], { cwd: repoRoot });
  assert.equal(result.status, 1, `excluded commit ${commit} is an ancestor of the candidate`);
});
assert.equal(
  git(["merge-base", "--is-ancestor", "72908676b52b1563cd83588fadf47d4c012e2481", "HEAD"], [0]),
  ""
);

const addedSourceLines = git([
  "diff",
  "--unified=0",
  "72908676b52b1563cd83588fadf47d4c012e2481..HEAD",
  "--",
  "backend/controllers",
  "backend/models",
  "backend/routes",
  "backend/security",
  "backend/services",
  "miniprogram-webview-shell/app.json",
  "miniprogram-webview-shell/pages",
  "miniprogram-webview-shell/utils"
]).split("\n").filter((line) => line.startsWith("+") && !line.startsWith("+++")).join("\n");
assert(!/synthetic[-_ ]review|owner bootstrap|workspace bootstrap|teacher invitation|first[-_ ]use/i.test(addedSourceLines),
  "Task 9/10 or first-use/invitation source was added");

const endpointSources = expectedPages.map((page) => {
  const jsPath = path.join(nativeRoot, `${page}.js`);
  return fs.existsSync(jsPath) ? fs.readFileSync(jsPath, "utf8") : "";
}).join("\n");
assert(!/localhost|127\.0\.0\.1|cpolar|staging/i.test(endpointSources), "registered Native page contains a non-production endpoint");

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
assert.equal(manifest.schema_version, "1.0");
assert.equal(manifest.starting_base, "72908676b52b1563cd83588fadf47d4c012e2481");
assert.deepEqual(manifest.excluded_commits, excludedCommits);
assert.deepEqual(manifest.page_allowlist, expectedPages);
assert.deepEqual(manifest.external_output_policy, expectedFlags);
assert(Array.isArray(manifest.payload) && manifest.payload.length > 0, "manifest payload is empty");
manifest.payload.forEach(({ path: payloadPath, sha256: expectedHash }) => {
  assert.equal(sha256(payloadPath), expectedHash, `manifest hash mismatch: ${payloadPath}`);
});

console.log(JSON.stringify({
  pass: true,
  head: git(["rev-parse", "HEAD"]),
  pages: expectedPages.length,
  patchContracts: 2,
  excludedCommits: excludedCommits.length,
  payloadFiles: manifest.payload.length
}));
