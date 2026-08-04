const assert = require("assert");
const childProcess = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = __dirname;
const nginx = fs.readFileSync(path.join(root, "nginx.conf.template"), "utf8");
const nginxBootstrap = fs.readFileSync(path.join(root, "nginx-http-bootstrap.conf.template"), "utf8");
const service = fs.readFileSync(path.join(root, "dance-school.service.template"), "utf8");
const activate = fs.readFileSync(path.join(root, "activate-release.sh"), "utf8");
const build = fs.readFileSync(path.join(root, "build-backend-release.sh"), "utf8");

assert(nginx.includes("server_name __ADMIN_DOMAIN__"));
assert(nginx.includes("server_name __API_DOMAIN__"));
assert(nginx.includes("listen 80"));
assert(nginx.includes("listen 443 ssl"));
assert(nginx.includes("http2 on"));
assert(nginx.includes("server 127.0.0.1:5001"));
assert(nginx.includes("root /opt/dance-school/current/frontend/build-prod"));
assert(nginx.includes("location /.well-known/acme-challenge/"));
assert(nginx.includes("location /api/"));
assert(nginx.includes("proxy_pass http://dance_school_backend/"));
assert(nginx.includes("^/api/(AdminLogin|TeacherLogin)$"));
assert(nginx.includes("rewrite ^/api/(.*)$ /$1 break"));
assert(nginx.includes("Strict-Transport-Security"));
assert(nginx.includes("Content-Security-Policy"));
assert(nginx.includes("location ~* \\.map$"));
assert(nginx.includes("location ~ (^|/)\\."));
assert(nginx.includes("log_format orpheus_privacy"));
assert(nginx.includes("orpheus-api-access.log orpheus_privacy"));
assert(nginx.includes("orpheus-admin-access.log orpheus_privacy"));
assert(!nginx.includes("combined"));
assert(!nginx.includes("$request_body"));
assert(!nginx.includes("$http_authorization"));
assert(!nginx.includes("27017"));
assert(!nginx.includes("cpolar"));
assert(!nginx.includes("staging"));

assert(nginxBootstrap.includes("server_name __ADMIN_DOMAIN__ __API_DOMAIN__"));
assert(nginxBootstrap.includes("listen 80"));
assert(nginxBootstrap.includes("location /.well-known/acme-challenge/"));
assert(!nginxBootstrap.includes("listen 443"));
assert(!nginxBootstrap.includes("ssl_certificate"));
assert(!nginxBootstrap.includes("proxy_pass"));

assert(service.includes("User=dance-school"));
assert(service.includes("EnvironmentFile=/etc/dance-school/production.env"));
assert(service.includes("EnvironmentFile=/opt/dance-school/current/RELEASE_COMMIT.env"));
assert(service.includes("WorkingDirectory=/opt/dance-school/current/backend"));
assert(service.includes("NoNewPrivileges=true"));
assert(service.includes("ProtectSystem=strict"));
assert(!service.includes("MemoryDenyWriteExecute"));
assert(!service.includes("User=root"));

assert(activate.includes("release commit must be an exact 40-character Git commit"));
assert(activate.includes("archive SHA-256 must be an exact 64-character digest"));
assert(activate.includes('"$archive_label archive SHA-256 mismatch"'));
assert(activate.includes("dependency archive SHA-256 must be an exact 64-character digest"));
assert(activate.includes("release archive and its path must be root-owned and not group/other writable"));
assert(activate.includes("dependency archive and its path must be root-owned and not group/other writable"));
assert(activate.includes("/proc/self/fd/$release_archive_fd"));
assert(activate.includes("/proc/self/fd/$dependency_archive_fd"));
assert(activate.includes("release input archive contains a non-canonical or unsafe path"));
assert(activate.includes("release input archive contains a link or special file"));
assert(activate.includes("release input archive contains duplicate members"));
assert(activate.includes("requires Bash 4 or newer for descriptor-pinned archive validation"));
assert(activate.includes("dependency archive contains an unexpected path"));
assert(activate.includes("root-owned regular mode-600 file"));
assert(activate.includes('validate_trusted_directory_chain "$(dirname -- "$env_file")"'));
assert(activate.includes("umask 022"));
assert(activate.includes("stat -c '%u:%g'"));
assert(!/grep[^\n]*\$env_file/.test(activate));
assert(activate.includes("dependency artifact identity or structure mismatch"));
assert(activate.includes("dependency artifact platform does not match the production Node runtime"));
assert(activate.includes("production service account could not load the native bcrypt dependency"));
assert(activate.includes("dependency artifact must not contain symbolic links"));
assert(activate.includes("dependency artifact must contain regular files and directories only"));
assert(activate.includes("dependency package lock does not match the release"));
assert(activate.includes("release payload must not contain source maps"));
assert(activate.includes("release payload runtime commit identity mismatch"));
assert(activate.includes('install -d -m 0755 -o root -g root "$release_root"'));
assert(activate.includes('validate_trusted_directory_chain "$application_root" "0" "false"'));
assert(activate.includes('validate_trusted_directory_chain "$release_root" "0" "false"'));
assert(activate.includes('validate_trusted_release_tree "$previous_target"'));
assert(activate.includes('acquire_nonblocking_flock "$flock_binary" "$activation_lock_path"'));
assert(activate.indexOf('acquire_nonblocking_flock "$flock_binary" "$activation_lock_path"')
  < activate.indexOf('if [[ -e "$current_link" && ! -L "$current_link" ]]'));
assert(activate.includes('chown -R root:root "$preparing_dir"'));
assert(activate.includes('chmod -R u=rwX,go=rX "$preparing_dir"'));
assert(!activate.includes("chown -R dance-school:dance-school"));
assert(activate.includes("frontend/build-prod/index.html"));
assert(activate.includes("RELEASE_COMMIT.env"));
assert(activate.includes("DEPENDENCY_ARCHIVE_SHA256"));
assert(activate.includes("RELEASE_ARCHIVE_SHA256"));
assert(activate.includes("DEPENDENCY_PLATFORM.env"));
assert(activate.includes('grep -qx "PRODUCTION_RUNTIME_REQUIRED=true"'));
assert(activate.includes(".preparing.$$"));
assert(activate.includes("/opt/dance-school/releases"));
assert(activate.includes("current release pointer must be a symbolic link"));
assert(activate.includes("current release pointer must resolve to an exact release directory"));
assert(activate.includes("current release pointer has no matching release identity"));
assert(activate.includes('previous_commit="${previous_target#"$release_root"/}"'));
assert(activate.includes('[[ ! "$previous_commit" =~ ^[0-9a-f]{40}$'));
assert(activate.includes('"$previous_target" != "$release_root/$previous_commit"'));
assert(activate.includes("releaseCommit"));
assert(activate.includes('grep -F "\\\"releaseCommit\\\":\\\"$previous_commit\\\""'));
assert(activate.includes('rollback_result="restored"'));
assert(activate.includes('rollback_result="new-service-stopped"'));
assert(activate.includes('rollback_result=$rollback_result'));
assert(!/mongorestore|mongoimport|dropDatabase|deleteMany/.test(activate));
assert(!activate.includes('cp -a "$dependency_source"'));

assert(build.includes("release source must be a clean Git worktree"));
assert(build.includes("output directory must be outside the Git worktree"));
assert(build.includes("output directory must already exist as a real directory"));
assert(build.includes("output directory path must be builder/root-owned and not group/other writable"));
assert(build.includes("another release artifact build is already in progress"));
assert(build.includes("artifact publication refused to replace an existing path"));
assert(build.includes('builder_publish_no_replace "$archive_temp_path" "$archive_path"'));
assert(build.includes('"$release_commit:frontend"'));
assert(build.includes("frontend exact-commit source must not contain runtime environment files"));
assert(build.includes('find "$frontend_source_dir" -type f'));
assert(build.includes('npm --prefix "$frontend_source_dir" ci --no-audit --no-fund'));
assert(build.includes('npm --prefix "$frontend_source_dir" run build:prod'));
assert(build.includes('node "$frontend_source_dir/scripts/testProductionAdminSurface.js"'));
assert(build.includes('--build-dir "$frontend_build"'));
assert(build.includes("env -i"));
assert(build.includes("frontend production build must not contain source maps"));
assert(build.includes("-name '*.map'"));
assert(build.includes("$release_commit:backend"));
assert(build.includes("frontend/build-prod"));
assert(build.includes("frontend/package-lock.json"));
assert(build.includes("RELEASE_COMMIT.env"));
assert(build.includes("PRODUCTION_RUNTIME_REQUIRED=true"));
assert(build.includes("release payload must not contain runtime environment files"));
assert(build.includes("archive_sha256"));
assert(build.includes("npm --prefix \"$dependency_assembly_dir\" ci --omit=dev --no-audit --no-fund"));
assert(build.includes("npm --prefix \"$dependency_assembly_dir\" ls --omit=dev --all"));
assert(build.includes("dependency artifact must not contain symbolic links"));
assert(build.includes("Backend dependencies must be built on an identified Linux production-compatible platform"));
assert(build.includes('const bcrypt = require("bcrypt")'));
assert(build.includes("DEPENDENCY_PLATFORM.env"));
assert(build.includes("dependency_archive_sha256"));
assert(!build.includes("backend/node_modules"));
assert(!build.includes(".env.production"));

const run = (command, args, options = {}) => childProcess.spawnSync(command, args, {
  cwd: path.resolve(root, "../.."),
  encoding: "utf8",
  ...options,
});
const shellQuote = (value) => `'${String(value).replace(/'/g, `'"'"'`)}'`;
const sourceAndRun = (body) => run("bash", ["-c", `source ${shellQuote(path.join(root, "activate-release.sh"))}; ${body}`]);
const sourceBuildAndRun = (body) => run("bash", ["-c", `source ${shellQuote(path.join(root, "build-backend-release.sh"))}; ${body}`]);
const behaviorRoot = fs.mkdtempSync(path.join(os.tmpdir(), "orpheus-deploy-contract-"));
try {
  const behaviorRealRoot = fs.realpathSync(behaviorRoot);
  const fixtureUid = typeof process.getuid === "function" ? process.getuid() : 0;
  const validRoot = path.join(behaviorRoot, "valid");
  const linkRoot = path.join(behaviorRoot, "link");
  fs.mkdirSync(validRoot);
  fs.mkdirSync(linkRoot);
  fs.writeFileSync(path.join(validRoot, "payload.txt"), "payload\n", "utf8");
  fs.writeFileSync(path.join(linkRoot, "payload.txt"), "payload\n", "utf8");
  fs.symlinkSync("payload.txt", path.join(linkRoot, "payload-link"));
  const validArchive = path.join(behaviorRoot, "valid.tar.gz");
  const linkArchive = path.join(behaviorRoot, "link.tar.gz");
  const nonCanonicalArchive = path.join(behaviorRoot, "non-canonical.tar.gz");
  assert.equal(run("tar", ["-czf", validArchive, "-C", validRoot, "payload.txt"]).status, 0);
  assert.equal(run("tar", ["-czf", linkArchive, "-C", linkRoot, "payload-link"]).status, 0);
  assert.equal(run("tar", ["-czf", nonCanonicalArchive, "-C", validRoot, "./payload.txt"]).status, 0);

  const validMembers = sourceAndRun(`validate_archive_members ${shellQuote(validArchive)}`);
  assert.equal(validMembers.status, 0, validMembers.stderr);
  const linkMembers = sourceAndRun(`validate_archive_members ${shellQuote(linkArchive)}`);
  assert.notEqual(linkMembers.status, 0);
  assert(linkMembers.stderr.includes("link or special file"));
  const nonCanonicalMembers = sourceAndRun(`validate_archive_members ${shellQuote(nonCanonicalArchive)}`);
  assert.notEqual(nonCanonicalMembers.status, 0);
  assert(nonCanonicalMembers.stderr.includes("non-canonical or unsafe path"));

  const largeUnsafeStream = sourceAndRun(
    "awk 'BEGIN { print \"../bad\"; for (i = 0; i < 200000; i += 1) print \"safe/\" i }' "
      + "| awk '/(^\\/|\\/\\/|(^|\\/)\\.(\\/|$)|(^|\\/)\\.\\.(\\/|$))/ { found = 1 } END { exit found ? 0 : 1 }'",
  );
  assert.equal(largeUnsafeStream.status, 0, largeUnsafeStream.stderr);

  const validDigest = childProcess.execFileSync("shasum", ["-a", "256", validArchive], { encoding: "utf8" }).split(/\s+/)[0];
  assert.equal(sourceAndRun(`verify_archive_sha256 ${shellQuote(validArchive)} ${validDigest} release`).status, 0);
  const badDigest = sourceAndRun(`verify_archive_sha256 ${shellQuote(validArchive)} ${"0".repeat(64)} release`);
  assert.notEqual(badDigest.status, 0);
  assert(badDigest.stderr.includes("release archive SHA-256 mismatch"));

  const trustedPath = sourceAndRun(
    `validate_trusted_directory_chain ${shellQuote(behaviorRealRoot)} ${fixtureUid} true fixture-path`,
  );
  assert.equal(trustedPath.status, 0, trustedPath.stderr);
  const unsafePath = path.join(behaviorRealRoot, "unsafe-output");
  fs.mkdirSync(unsafePath, { mode: 0o700 });
  fs.chmodSync(unsafePath, 0o777);
  const rejectedWritablePath = sourceAndRun(
    `validate_trusted_directory_chain ${shellQuote(unsafePath)} ${fixtureUid} true fixture-path`,
  );
  assert.notEqual(rejectedWritablePath.status, 0);
  assert(rejectedWritablePath.stderr.includes("group/other-writable component"));
  fs.chmodSync(unsafePath, 0o700);
  const linkedPath = path.join(behaviorRealRoot, "linked-output");
  fs.symlinkSync(unsafePath, linkedPath);
  const rejectedLinkedPath = sourceAndRun(
    `validate_trusted_directory_chain ${shellQuote(linkedPath)} ${fixtureUid} true fixture-path`,
  );
  assert.notEqual(rejectedLinkedPath.status, 0);
  assert(rejectedLinkedPath.stderr.includes("symbolic-link component"));

  const activationLock = path.join(behaviorRealRoot, "activation.lock");
  const acceptingFlock = path.join(behaviorRealRoot, "flock-accept.sh");
  const rejectingFlock = path.join(behaviorRealRoot, "flock-reject.sh");
  fs.writeFileSync(activationLock, "", { mode: 0o600 });
  fs.writeFileSync(
    acceptingFlock,
    "#!/bin/sh\n[ \"$1\" = \"-n\" ] && [ \"$2\" = \"9\" ]\n",
    { mode: 0o700 },
  );
  fs.writeFileSync(rejectingFlock, "#!/bin/sh\nexit 75\n", { mode: 0o700 });
  const acceptedActivationLock = sourceAndRun(
    `acquire_nonblocking_flock ${shellQuote(acceptingFlock)} ${shellQuote(activationLock)}`,
  );
  assert.equal(acceptedActivationLock.status, 0, acceptedActivationLock.stderr);
  const rejectedActivationLock = sourceAndRun(
    `acquire_nonblocking_flock ${shellQuote(rejectingFlock)} ${shellQuote(activationLock)}`,
  );
  assert.notEqual(rejectedActivationLock.status, 0);
  assert(rejectedActivationLock.stderr.includes("already in progress"));

  const builderOutput = path.join(behaviorRealRoot, "builder-output");
  fs.mkdirSync(builderOutput, { mode: 0o700 });
  const validBuilderOutput = sourceBuildAndRun(
    `builder_validate_output_directory ${shellQuote(builderOutput)} ${fixtureUid}`,
  );
  assert.equal(validBuilderOutput.status, 0, validBuilderOutput.stderr);
  fs.chmodSync(builderOutput, 0o770);
  const rejectedBuilderOutput = sourceBuildAndRun(
    `builder_validate_output_directory ${shellQuote(builderOutput)} ${fixtureUid}`,
  );
  assert.notEqual(rejectedBuilderOutput.status, 0);
  assert(rejectedBuilderOutput.stderr.includes("group/other writable"));
  fs.chmodSync(builderOutput, 0o700);

  const builderLock = path.join(builderOutput, ".fixture-build.lock");
  const lockBehavior = sourceBuildAndRun(
    `builder_acquire_lock ${shellQuote(builderLock)} && `
      + `if builder_acquire_lock ${shellQuote(builderLock)}; then exit 91; fi; `
      + `builder_release_lock ${shellQuote(builderLock)}`,
  );
  assert.equal(lockBehavior.status, 0, lockBehavior.stderr);
  assert(lockBehavior.stderr.includes("already in progress"));
  assert(!fs.existsSync(builderLock));

  const temporaryArtifact = path.join(builderOutput, ".artifact.tmp");
  const publishedArtifact = path.join(builderOutput, "artifact.tar.gz");
  fs.writeFileSync(temporaryArtifact, "first-artifact\n", { mode: 0o600 });
  const published = sourceBuildAndRun(
    `builder_publish_no_replace ${shellQuote(temporaryArtifact)} ${shellQuote(publishedArtifact)}`,
  );
  assert.equal(published.status, 0, published.stderr);
  assert.equal(fs.readFileSync(publishedArtifact, "utf8"), "first-artifact\n");
  fs.unlinkSync(temporaryArtifact);
  const replacementArtifact = path.join(builderOutput, ".replacement.tmp");
  fs.writeFileSync(replacementArtifact, "replacement\n", { mode: 0o600 });
  const refusedReplacement = sourceBuildAndRun(
    `builder_publish_no_replace ${shellQuote(replacementArtifact)} ${shellQuote(publishedArtifact)}`,
  );
  assert.notEqual(refusedReplacement.status, 0);
  assert(refusedReplacement.stderr.includes("refused to replace"));
  assert.equal(fs.readFileSync(publishedArtifact, "utf8"), "first-artifact\n");

  const invalidBuilder = run("bash", [path.join(root, "build-backend-release.sh"), "relative-output"]);
  assert.notEqual(invalidBuilder.status, 0);
  assert(invalidBuilder.stderr.includes("output directory must be an absolute path"));
  if (typeof process.getuid === "function" && process.getuid() !== 0) {
    const nonRootActivation = run("bash", [path.join(root, "activate-release.sh")]);
    assert.notEqual(nonRootActivation.status, 0);
    assert(nonRootActivation.stderr.includes("must run as root"));
  }
} finally {
  fs.rmSync(behaviorRoot, { recursive: true, force: true });
}

console.log("Production deployment template checks passed; Linux/root full-path activation remains a post-commit gate.");
