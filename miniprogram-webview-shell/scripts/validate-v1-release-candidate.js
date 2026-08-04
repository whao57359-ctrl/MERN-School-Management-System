#!/usr/bin/env node

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const repoRoot = path.resolve(__dirname, "../..");
const nativeRoot = path.join(repoRoot, "miniprogram-webview-shell");
const manifestPath = path.join(repoRoot, "docs/release/V1_RELEASE_CANDIDATE_MANIFEST.json");
const expectedBranch = "codex/p0-production-rc-integration-r1";
const startingHead = "86664fb81e6343848c200a008f77a91c6a50e00d";
const expectedPages = [
  "pages/webview/index",
  "pages/classes/index",
  "pages/growth/index",
  "pages/profile/index",
  "pages/class-detail/index",
  "pages/student-review-list/index",
  "pages/training-record/index",
];
const expectedFlags = Object.freeze({
  EXTERNAL_AUTO_SEND: false,
  TEACHER_CONFIRMATION_REQUIRED: true,
  FEATURE_FLAG_DEFAULT: false,
  PROVIDER_FAILURE_FAIL_CLOSED: true,
});
const expectedProductionContract = Object.freeze({
  native_runtime: "PRODUCTION_ONLY",
  wechat_identity_provider: "REAL_JSCODE2SESSION_ONLY",
  teacher_access: "PREAPPROVED_OR_INVITED_ONLY",
  first_owner: "UNIQUE_SERVER_CONTROLLED_PREAPPROVAL",
  public_registration: "DISABLED",
  admin_h5: "ADMIN_ONLY",
  mongo_transactions: "REQUIRED_FAIL_CLOSED",
});
const payloadPathspecs = [
  "backend",
  "deploy/production",
  "frontend/package.json",
  "frontend/package-lock.json",
  "frontend/public",
  "frontend/src",
  "miniprogram-webview-shell",
];
const authorizedDirtyPaths = new Set([
  "CURRENT-TASK.md",
  "backend/.env.example",
  "backend/index.js",
  "backend/routes/route.js",
  "backend/security/productionRuntimePolicy.js",
  "backend/services/wechatIdentityService.js",
  "backend/services/productionIdentityBootstrapService.js",
  "backend/services/workspaceContextService.js",
  "backend/controllers/teacher-controller.js",
  "backend/scripts/testProductionRuntimePolicy.js",
  "backend/scripts/testProductionWechatIdentityContract.js",
  "backend/scripts/testProductionAccountBootstrapContract.js",
  "backend/scripts/testAccountWorkspaceContract.js",
  "backend/scripts/testFirstUseOnboardingContract.js",
  "backend/scripts/authzSandboxData.js",
  "backend/scripts/testTeacherWebAuthzCompat.js",
  "deploy/production/README.md",
  "deploy/production/build-backend-release.sh",
  "deploy/production/activate-release.sh",
  "deploy/production/dance-school.service.template",
  "deploy/production/nginx-http-bootstrap.conf.template",
  "deploy/production/nginx.conf.template",
  "deploy/production/testDeploymentTemplates.js",
  "frontend/package.json",
  "frontend/src/config/publicAuthEntry.js",
  "frontend/src/App.js",
  "frontend/scripts/testProductionAdminSurface.js",
  "miniprogram-webview-shell/project.config.json",
  "miniprogram-webview-shell/utils/runtime-config.js",
  "miniprogram-webview-shell/pages/webview/index.js",
  "miniprogram-webview-shell/pages/webview/index.wxml",
  "miniprogram-webview-shell/pages/webview/index.wxss",
  "miniprogram-webview-shell/pages/profile/index.wxml",
  "miniprogram-webview-shell/scripts/validate-native-core-chain.js",
  "miniprogram-webview-shell/scripts/test-native-real-device-first-use.js",
  "miniprogram-webview-shell/scripts/validate-v1-release-candidate.js",
  "docs/release/V1_RELEASE_CANDIDATE_MANIFEST.json",
  "docs/release/V1_RELEASE_CHECKLIST.md",
]);
const forbiddenPayloadPatterns = [
  /(^|\/)\.env(?!\.example$)(?:\..+)?$/,
  /project\.private\.config\.json$/,
  /(^|\/)node_modules\//,
  /(^|\/)build(?:-prod|-staging)?\//,
  /productionMigration/i,
  /migrateProduction/i,
  /encryptedLocalBackup/i,
  /allowlistedMigration/i,
];
[
  ".env",
  ".env.production",
  ".env.local",
  "backend/.env.production.local",
  "frontend/.env.example.foo",
].forEach((candidate) => {
  assert(
    forbiddenPayloadPatterns.some((pattern) => pattern.test(candidate)),
    `runtime environment regression fixture must remain forbidden: ${candidate}`
  );
});
assert(
  !forbiddenPayloadPatterns.some((pattern) => pattern.test("backend/.env.example")),
  "the non-secret .env.example contract must remain eligible for the payload"
);

const read = (relativePath, encoding = "utf8") => (
  fs.readFileSync(path.join(repoRoot, relativePath), encoding)
);
const sha256 = (relativePath) => (
  crypto.createHash("sha256").update(read(relativePath, null)).digest("hex")
);
const fileMode = (relativePath) => (
  (fs.lstatSync(path.join(repoRoot, relativePath)).mode & 0o777).toString(8).padStart(4, "0")
);
const runGit = (args, { allowStatus = [0], encoding = "utf8" } = {}) => {
  const result = spawnSync("git", args, { cwd: repoRoot, encoding });
  assert(
    allowStatus.includes(result.status),
    `git ${args.join(" ")} failed without an accepted status`
  );
  return result;
};
const gitText = (args, options) => String(runGit(args, options).stdout || "").trim();
const gitNullList = (args) => {
  const output = runGit(args, { encoding: null }).stdout || Buffer.alloc(0);
  return output.toString("utf8").split("\0").filter(Boolean);
};
const isRegularFile = (relativePath) => {
  const absolutePath = path.join(repoRoot, relativePath);
  if (!fs.existsSync(absolutePath)) return false;
  const stats = fs.lstatSync(absolutePath);
  assert(!stats.isSymbolicLink(), `release payload must not follow a symbolic link: ${relativePath}`);
  return stats.isFile();
};
const assertPayloadPathIsSafe = (relativePath) => {
  assert(!path.isAbsolute(relativePath), "manifest payload path must be relative");
  assert(!relativePath.split("/").includes(".."), "manifest payload path must stay inside the repository");
  forbiddenPayloadPatterns.forEach((pattern) => {
    assert(!pattern.test(relativePath), `forbidden release payload path: ${relativePath}`);
  });
};
const listPayloadPaths = () => {
  const paths = gitNullList([
    "ls-files",
    "--cached",
    "--others",
    "--exclude-standard",
    "-z",
    "--",
    ...payloadPathspecs,
  ]).filter(isRegularFile).sort();
  paths.forEach(assertPayloadPathIsSafe);
  assert.equal(new Set(paths).size, paths.length, "release payload paths must be unique");
  return paths;
};
const payloadFor = (paths) => paths.map((relativePath) => ({
  path: relativePath,
  mode: fileMode(relativePath),
  sha256: sha256(relativePath),
}));

const args = new Set(process.argv.slice(2));
const refreshManifest = args.delete("--refresh-manifest");
assert.equal(args.size, 0, "only --refresh-manifest is supported for the local pre-freeze manifest");

assert.equal(gitText(["branch", "--show-current"]), expectedBranch, "RC branch drifted");
const currentHead = gitText(["rev-parse", "HEAD"]);
assert.equal(gitText(["diff", "--cached", "--name-only"]), "", "RC validation never accepts staged changes");
assert.equal(currentHead, startingHead, "local pre-freeze RC must remain on its authorized starting HEAD");

const payloadPaths = listPayloadPaths();
const manifestOnDisk = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const { current_head: _obsoleteCurrentHead, ...candidateSource } = manifestOnDisk.candidate_source || {};
const manifest = refreshManifest ? {
  ...manifestOnDisk,
  candidate_source: {
    ...candidateSource,
    branch: expectedBranch,
    starting_head: startingHead,
    head_resolution: "git rev-parse HEAD at validation time",
    commit_status: "UNCOMMITTED_LOCAL_REVIEW_CANDIDATE",
  },
  payload_policy: {
    ...manifestOnDisk.payload_policy,
    pathspecs: payloadPathspecs,
    file_count: payloadPaths.length,
    mode: "posix-permissions",
    hash: "sha256",
  },
  payload: payloadFor(payloadPaths),
} : manifestOnDisk;

const appConfig = JSON.parse(read("miniprogram-webview-shell/app.json"));
assert.deepEqual(appConfig.pages, expectedPages, "production Native page allowlist drifted");
assert(
  !appConfig.pages.some((page) => /private|feedback|invite|synthetic/i.test(page)),
  "unapproved Native page is registered"
);

const runtimeConfig = require(path.join(nativeRoot, "utils/runtime-config.js"));
assert.equal(runtimeConfig.NATIVE_RUNTIME_PROFILE, "production", "Native is not selecting the production profile");
assert.equal(runtimeConfig.getProductionApiOrigin(), "https://api.orpheusclass.cn");
assert.equal(
  runtimeConfig.getNativeApiOrigin(),
  runtimeConfig.getProductionApiOrigin(),
  "Native runtime does not actually select the production API"
);
assert.deepEqual(
  Object.fromEntries(Object.keys(expectedFlags).map((key) => [key, runtimeConfig.V1_RUNTIME_POLICY[key]])),
  expectedFlags,
  "Native external-output policy drifted"
);
assert.equal(runtimeConfig.V1_RUNTIME_POLICY.PARENT_FEEDBACK_AI_ENABLED, false);
assert.equal(runtimeConfig.V1_RUNTIME_POLICY.PRIVATE_LESSONS_ENABLED, false);

const nativeProductSurface = [
  "miniprogram-webview-shell/pages/webview/index.js",
  "miniprogram-webview-shell/pages/webview/index.wxml",
  "miniprogram-webview-shell/pages/profile/index.wxml",
].map((relativePath) => read(relativePath)).join("\n");
assert(!/staging|验收|合成微信/i.test(nativeProductSurface), "Native production surface still contains acceptance-only content");
[
  "className",
  "danceStyle",
  "level",
  "scheduleDay",
  "scheduleStartTime",
  "scheduleEndTime",
].forEach((field) => assert(nativeProductSurface.includes(field), `first-use field is missing: ${field}`));
const homeSource = read("miniprogram-webview-shell/pages/webview/index.js");
const createFirstUseSlice = homeSource.slice(
  homeSource.indexOf("async createFirstUseClass()"),
  homeSource.indexOf("async assignFirstUseClassToAcceptedTeacher")
);
assert(createFirstUseSlice.includes('normalizeFirstUseClassInput(this.data, "")'));
assert(!createFirstUseSlice.includes("firstUseInvitations.find"), "first-use class creation must not select an invite implicitly");

const projectConfig = JSON.parse(read("miniprogram-webview-shell/project.config.json"));
assert(projectConfig.appid && projectConfig.appid !== "touristappid", "formal AppID must be verified outside this validator");
assert.equal(projectConfig.libVersion, "3.16.2", "production base library must remain pinned to the locally reviewed version");
assert.equal(projectConfig.setting?.urlCheck, true, "production request-domain checking must remain enabled");
assert(!/staging|验收/i.test(`${projectConfig.projectname || ""} ${projectConfig.description || ""}`));

const backendPolicy = require(path.join(repoRoot, "backend/services/parentFeedbackDraftService.js"));
assert.deepEqual(
  Object.fromEntries(Object.keys(expectedFlags).map((key) => [key, backendPolicy.EXTERNAL_OUTPUT_POLICY[key]])),
  expectedFlags,
  "Backend external-output policy drifted"
);

const runtimePolicySource = read("backend/security/productionRuntimePolicy.js");
[
  "WECHAT_IDENTITY_PROVIDER_MODE",
  "PRODUCTION_WECHAT_PREAPPROVED_ONLY",
  "PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES",
  "PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH",
  "PRODUCTION_MONGO_TRANSACTION_CAPABLE",
  "PRODUCTION_RUNTIME_REQUIRED",
  "TRANSITION_PUBLIC_API_GATE",
  "RELEASE_COMMIT",
].forEach((key) => assert(runtimePolicySource.includes(key), `production runtime policy is missing ${key}`));

const identitySource = read("backend/services/wechatIdentityService.js");
assert(identitySource.includes("wechat-jscode2session"), "real WeChat provider mode is missing");
assert(identitySource.includes('env.NODE_ENV === "production"') || identitySource.includes("env.NODE_ENV === 'production'"));
assert(identitySource.includes("SYNTHETIC_WECHAT_CODE_REJECTED"), "production synthetic rejection contract is missing");

const bootstrapSource = read("backend/services/productionIdentityBootstrapService.js");
assert(bootstrapSource.includes("PRODUCTION_WECHAT_PREAPPROVED_SUBJECT_HASHES"));
assert(bootstrapSource.includes("PRODUCTION_WECHAT_FIRST_OWNER_SUBJECT_HASH"));
assert(bootstrapSource.includes("SERVER_CONTROLLED"), "first Owner setup is not server-controlled");
assert(!bootstrapSource.includes("stagingAcceptanceProvisioningService"), "production bootstrap must not reuse staging provisioning");

const controllerSource = read("backend/controllers/teacher-controller.js");
assert(controllerSource.includes("productionIdentityBootstrapService"), "Teacher login is not connected to production preapproval");
assert(controllerSource.includes("exchangeWechatCode"), "Teacher login is not connected to real WeChat exchange");

const routes = read("backend/routes/route.js");
assert(/router\.post\('\/TeacherLogin'/.test(routes), "TeacherLogin route is missing");
assert(routes.includes("rejectPublicRegister"), "public registration guard is missing");
assert(routes.includes("requireApprovedAdminLogin"), "Admin production allowlist is missing");
assert(routes.includes("minorDataGate(\"PROGRESS_PARAM\")"), "minor-data write protection drifted");

const transitionPolicy = read("backend/security/transitionPublicApiPolicy.js");
[
  "'POST /TeacherLogin'",
  "'POST /Teacher/DanceClasses'",
  "'PUT /Teacher/DanceClasses/:id/schedule'",
  "'POST /Teacher/DanceClass/Students/:id'",
  "'PATCH /Teacher/StudentProgress/:id'",
  "'PATCH /Progress/:id/Makeup'",
].forEach((contract) => assert(transitionPolicy.includes(contract), `transition gate contract is missing ${contract}`));

const frontendPackage = JSON.parse(read("frontend/package.json"));
assert(frontendPackage.scripts?.["build:prod"]?.includes("GENERATE_SOURCEMAP=false"));
assert(frontendPackage.scripts?.["build:prod"]?.includes("REACT_APP_PRODUCTION_ADMIN_ONLY=true"));
assert(frontendPackage.scripts?.["build:prod"]?.includes("REACT_APP_DISABLE_PUBLIC_AUTH_ENTRY=true"));
const publicAuthEntry = read("frontend/src/config/publicAuthEntry.js");
const appSource = read("frontend/src/App.js");
assert(publicAuthEntry.includes("REACT_APP_PRODUCTION_ADMIN_ONLY"));
assert(appSource.includes("isProductionAdminOnly"));
assert(appSource.includes('<Route path="/Adminlogin"'));

const buildReleaseSource = read("deploy/production/build-backend-release.sh");
const activateReleaseSource = read("deploy/production/activate-release.sh");
const nginxSource = read("deploy/production/nginx.conf.template");
assert(buildReleaseSource.includes("frontend/build-prod"), "release builder is missing the Admin H5 artifact");
assert(buildReleaseSource.includes("PRODUCTION_RUNTIME_REQUIRED=true"));
assert(buildReleaseSource.includes("frontend production build must not contain source maps"));
assert(activateReleaseSource.includes("frontend/build-prod"), "release activation is missing the Admin H5 artifact");
assert(activateReleaseSource.includes("archive SHA-256 mismatch"));
assert(activateReleaseSource.includes('verify_archive_sha256 "$dependency_archive_view"'));
assert(activateReleaseSource.includes("dependency artifact must not contain symbolic links"));
assert(activateReleaseSource.includes('find "$preparing_dir" -type f'));
assert(activateReleaseSource.includes("release payload must not contain source maps"));
assert(activateReleaseSource.includes("PRODUCTION_RUNTIME_REQUIRED=true"));
assert(nginxSource.includes("/opt/dance-school/current/frontend/build-prod"));
assert(nginxSource.includes("__API_DOMAIN__"));
assert(nginxSource.includes("location ~* \\.map$"));
assert(nginxSource.includes("location ~ (^|/)\\."));

assert.equal(manifest.schema_version, "2.0");
assert.equal(manifest.task_id, "P0-ORPHEUS-PRODUCTION-RC-INTEGRATION-01-R1");
assert.equal(manifest.candidate_source?.branch, expectedBranch);
assert.equal(manifest.candidate_source?.starting_head, startingHead);
assert.equal(manifest.candidate_source?.head_resolution, "git rev-parse HEAD at validation time");
assert.equal(
  manifest.candidate_source?.commit_status,
  "UNCOMMITTED_LOCAL_REVIEW_CANDIDATE"
);
assert.equal(manifest.data_strategy?.legacy_data_migration, "WAIVED_BY_OWNER");
assert.equal(manifest.data_strategy?.production_data_access, "NOT_PERFORMED");
assert.equal(manifest.data_strategy?.production_data_write, "NOT_AUTHORIZED");
assert.equal(manifest.data_strategy?.startup_model, "NEW_EMPTY_PRODUCTION_DATA");
assert.equal(manifest.candidate_source?.freeze_authorization, "NOT_GRANTED");
assert.equal(
  manifest.candidate_source?.frozen_commit_attestation,
  "POST_COMMIT_EXTERNAL_ATTESTATION_REQUIRED_AFTER_SEPARATE_AUTHORIZATION"
);
assert.deepEqual(manifest.production_contract, expectedProductionContract);
assert.equal(manifest.production_api_origin, "https://api.orpheusclass.cn");
assert.equal(manifest.evidence_boundaries?.local_automated_verification, "PASS_SCOPED_WITH_DECLARED_EXCEPTIONS");
assert.equal(manifest.evidence_boundaries?.codex_independent_review, "PASS_FINDINGS_RESOLVED");
assert.equal(manifest.evidence_boundaries?.gpt_review, "READY_FOR_GPT_REVIEW");
assert.equal(manifest.evidence_boundaries?.production_configuration, "NOT_VERIFIED_FOR_RC");
assert.equal(manifest.evidence_boundaries?.production_deployment, "NOT_RUN");
assert.equal(manifest.evidence_boundaries?.production_devtools, "NOT_RUN");
assert.equal(manifest.evidence_boundaries?.production_real_device, "NOT_RUN");
assert.equal(manifest.evidence_boundaries?.user_production_acceptance, "NOT_RUN");
assert.equal(manifest.evidence_boundaries?.wechat_upload, "NOT_AUTHORIZED");
assert.equal(manifest.evidence_boundaries?.wechat_review_submission, "NOT_AUTHORIZED");
assert.equal(manifest.evidence_boundaries?.wechat_publication, "NOT_AUTHORIZED");
assert.deepEqual(manifest.page_allowlist, expectedPages);
assert.deepEqual(manifest.external_output_policy, expectedFlags);
assert.deepEqual(manifest.payload_policy?.pathspecs, payloadPathspecs);
assert.equal(manifest.payload_policy?.file_count, payloadPaths.length);
assert.equal(manifest.payload_policy?.mode, "posix-permissions");
assert.equal(manifest.payload_policy?.hash, "sha256");
assert(Array.isArray(manifest.payload) && manifest.payload.length === payloadPaths.length, "manifest payload is incomplete");
assert.deepEqual(manifest.payload.map((row) => row.path), payloadPaths, "manifest payload path set drifted");
manifest.payload.forEach(({ path: payloadPath, mode: expectedMode, sha256: expectedHash }) => {
  assertPayloadPathIsSafe(payloadPath);
  assert(/^[0-7]{4}$/.test(expectedMode), `manifest file mode is invalid: ${payloadPath}`);
  assert.equal(fileMode(payloadPath), expectedMode, `manifest file mode mismatch: ${payloadPath}`);
  assert(/^[0-9a-f]{64}$/.test(expectedHash), `manifest digest is invalid: ${payloadPath}`);
  assert.equal(sha256(payloadPath), expectedHash, `manifest hash mismatch: ${payloadPath}`);
});

const unstagedPaths = gitNullList(["diff", "--name-only", "-z"]);
const untrackedPaths = gitNullList(["ls-files", "--others", "--exclude-standard", "-z"]);
const dirtyPaths = [...new Set([...unstagedPaths, ...untrackedPaths])].sort();
const taskCardSource = read("CURRENT-TASK.md");
const currentTaskHeading = "## P0-ORPHEUS-PRODUCTION-RC-INTEGRATION-01-R1";
const currentTaskStart = taskCardSource.indexOf(currentTaskHeading);
const allowedSectionStart = taskCardSource.indexOf("## 允许修改", currentTaskStart);
const forbiddenSectionStart = taskCardSource.indexOf("## 禁止修改与禁止动作", allowedSectionStart);
assert(currentTaskStart >= 0 && allowedSectionStart > currentTaskStart && forbiddenSectionStart > allowedSectionStart);
const currentTaskAllowedSection = taskCardSource.slice(allowedSectionStart, forbiddenSectionStart);
dirtyPaths.forEach((relativePath) => {
  assert(
    authorizedDirtyPaths.has(relativePath),
    `unexpected dirty path is outside the RC scope: ${relativePath}`
  );
  assert(
    currentTaskAllowedSection.includes(`\`${relativePath}\``),
    `dirty path is not declared in the current task allowed section: ${relativePath}`
  );
});
assert(dirtyPaths.includes("CURRENT-TASK.md"), "authorized uncommitted task evidence is missing");

if (refreshManifest) {
  const manifestStats = fs.lstatSync(manifestPath);
  assert(manifestStats.isFile() && !manifestStats.isSymbolicLink(), "manifest target must be a regular repository file");
  const temporaryManifestPath = `${manifestPath}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(temporaryManifestPath, `${JSON.stringify(manifest, null, 2)}\n`, {
      encoding: "utf8",
      mode: 0o644,
      flag: "wx",
    });
    fs.renameSync(temporaryManifestPath, manifestPath);
  } finally {
    if (fs.existsSync(temporaryManifestPath)) fs.unlinkSync(temporaryManifestPath);
  }
}

console.log(JSON.stringify({
  pass: true,
  candidateState: "UNCOMMITTED_LOCAL_REVIEW_CANDIDATE",
  branch: expectedBranch,
  head: currentHead,
  startingHead,
  pages: expectedPages.length,
  payloadFiles: payloadPaths.length,
  dirtyFiles: dirtyPaths.length,
  productionDataAccess: "NOT_PERFORMED",
  legacyDataMigration: "WAIVED_BY_OWNER",
}));
