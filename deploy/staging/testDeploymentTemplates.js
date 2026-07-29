const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const nginx = fs.readFileSync(path.join(root, "nginx.conf.template"), "utf8");
const nginxBootstrap = fs.readFileSync(path.join(root, "nginx-http-bootstrap.conf.template"), "utf8");
const service = fs.readFileSync(path.join(root, "dance-school-staging.service.template"), "utf8");
const activate = fs.readFileSync(path.join(root, "activate-release.sh"), "utf8");
const build = fs.readFileSync(path.join(root, "build-backend-release.sh"), "utf8");

assert(nginx.includes("server_name staging-api.orpheusclass.cn"));
assert(nginx.includes("listen 80"));
assert(nginx.includes("listen 443 ssl"));
assert(nginx.includes("server 127.0.0.1:5002"));
assert(nginx.includes("location /.well-known/acme-challenge/"));
assert(nginx.includes("location /api/"));
assert(nginx.includes("proxy_pass http://dance_school_staging_backend/"));
assert(nginx.includes("location = /api/TeacherLogin"));
assert(nginx.includes("rewrite ^/api/(.*)$ /$1 break"));
assert(nginx.includes("Strict-Transport-Security"));
assert(nginx.includes("log_format orpheus_staging_privacy"));
assert(!nginx.includes("$request_body"));
assert(!nginx.includes("$http_authorization"));
assert(!nginx.includes("27017"));
assert(!nginx.includes("server_name api.orpheusclass.cn;"));

assert(nginxBootstrap.includes("server_name staging-api.orpheusclass.cn"));
assert(nginxBootstrap.includes("listen 80"));
assert(nginxBootstrap.includes("location /.well-known/acme-challenge/"));
assert(!nginxBootstrap.includes("listen 443"));
assert(!nginxBootstrap.includes("ssl_certificate"));
assert(!nginxBootstrap.includes("proxy_pass"));

assert(service.includes("User=dance-school"));
assert(service.includes("EnvironmentFile=/etc/dance-school-staging/staging.env"));
assert(service.includes("WorkingDirectory=/opt/dance-school-staging/current/backend"));
assert(service.includes("NoNewPrivileges=true"));
assert(service.includes("ProtectSystem=strict"));
assert(!service.includes("User=root"));
assert(!service.includes("/opt/dance-school/current"));

assert(activate.includes("/opt/dance-school-staging/releases"));
assert(activate.includes("/etc/dance-school-staging/staging.env"));
assert(activate.includes("dance-school-staging.service"));
assert(activate.includes("127.0.0.1:5002/health"));
assert(activate.includes("dance-school-staging-acceptance"));
assert(activate.includes("WECHAT_APP_ID=wx98ca394b60483908"));
assert(activate.includes("release source") === false);
assert(activate.includes("release archive SHA-256 mismatch"));
assert(activate.includes("dependency package lock does not match the release"));
assert(activate.includes("code symlink rolled back"));
assert(!activate.includes("dance-school.service"));
assert(!activate.includes("/etc/dance-school/production.env"));
assert(!/mongorestore|mongoimport|dropDatabase|deleteMany/.test(activate));

assert(build.includes("release source must be a clean Git worktree"));
assert(build.includes("$release_commit:backend"));
assert(build.includes("archive_sha256"));
assert(!build.includes("node_modules"));
assert(!build.includes(".env"));

console.log("Staging real-device deployment template checks passed.");
