const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const nginx = fs.readFileSync(path.join(root, "nginx.conf.template"), "utf8");
const nginxBootstrap = fs.readFileSync(path.join(root, "nginx-http-bootstrap.conf.template"), "utf8");
const service = fs.readFileSync(path.join(root, "dance-school-staging.service.template"), "utf8");
const mongoService = fs.readFileSync(path.join(root, "mongod-staging.service.template"), "utf8");
const mongoConfig = fs.readFileSync(path.join(root, "mongod-staging.conf.template"), "utf8");
const activate = fs.readFileSync(path.join(root, "activate-release.sh"), "utf8");
const build = fs.readFileSync(path.join(root, "build-backend-release.sh"), "utf8");
const preflight = fs.readFileSync(path.join(root, "server-readonly-preflight.sh"), "utf8");
const installHttp = fs.readFileSync(path.join(root, "install-staging-http-bootstrap.sh"), "utf8");
const provision = fs.readFileSync(path.join(root, "provision-staging-runtime.sh"), "utf8");
const installHttps = fs.readFileSync(path.join(root, "install-staging-https.sh"), "utf8");

assert(nginx.includes("server_name staging-api.orpheusclass.cn"));
assert(nginx.includes("listen 80"));
assert(nginx.includes("listen 443 ssl http2"));
assert(nginx.includes("listen [::]:443 ssl http2"));
assert(!nginx.includes("http2 on;"));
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
assert(service.includes("Requires=mongod-staging.service"));
assert(service.includes("After=network-online.target mongod-staging.service"));
assert(!service.includes("User=root"));
assert(!service.includes("/opt/dance-school/current"));

assert(mongoConfig.includes("dbPath: /var/lib/mongodb-staging"));
assert(mongoConfig.includes("bindIp: 127.0.0.1"));
assert(mongoConfig.includes("port: 27018"));
assert(mongoConfig.includes("authorization: enabled"));
assert(!mongoConfig.includes("27017"));

assert(mongoService.includes("User=mongodb"));
assert(mongoService.includes("ExecStart=/usr/bin/mongod --config /etc/mongod-staging.conf"));
assert(mongoService.includes("ProtectSystem=strict"));
assert(mongoService.includes("ReadWritePaths=/var/lib/mongodb-staging /var/log/mongodb-staging"));
assert(!mongoService.includes("dance-school.service"));
assert(!mongoService.includes("/var/lib/mongodb "));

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

assert(preflight.includes("WECHAT_APP_SECRET"));
assert(preflight.includes("=present"));
assert(!preflight.includes("printenv"));
assert(!preflight.includes("cat \"$env_file\""));

assert(installHttp.includes("nginx-http-bootstrap.conf.template"));
assert(installHttp.includes("nginx -t"));
assert(installHttp.includes("systemctl reload nginx"));
assert(installHttp.includes("trap rollback ERR"));
assert(installHttp.includes("enabled_kind=missing"));
assert(installHttp.includes('rm -f -- "$enabled"'));
assert(!installHttp.includes("systemctl restart dance-school.service"));

assert(provision.includes("dance-school-staging-acceptance"));
assert(provision.includes("orpheus_staging_acceptance"));
assert(provision.includes("orpheus_staging_admin"));
assert(provision.includes("mongod-staging.service"));
assert(provision.includes("mongod-staging.conf.template"));
assert(provision.includes("mongodb-staging"));
assert(provision.includes("staging_mongo_port=27018"));
assert(provision.includes("production_database=not_accessed"));
assert(provision.includes("mongosh --nodb --norc --quiet"));
assert(provision.includes("createUser"));
assert(provision.includes('roles: [{ role: "root", db: "admin" }]'));
assert(provision.includes('roles: [{ role: "readWrite", db: process.env.STAGING_DB_NAME }]'));
assert(provision.includes("mode 600 and root ownership"));
assert(provision.includes("PARENT_FEEDBACK_AI_ENABLED=false"));
assert(provision.includes("WECHAT_IDENTITY_PROVIDER_MODE=wechat-jscode2session"));
assert(provision.includes("STAGING_DISABLE_PUBLIC_REGISTER=true"));
assert(provision.includes("STAGING_DISABLE_GUEST_LOGIN=true"));
assert(provision.includes("refusing implicit rotation"));
assert(provision.includes("systemctl enable dance-school-staging.service"));
assert(provision.includes("systemctl enable mongod-staging.service"));
assert(provision.includes("staging unit is already enabled"));
assert(provision.includes("refusing implicit rotation"));
assert(provision.includes("STAGING_MONGO_BOOTSTRAP_URI"));
assert(provision.includes("const admin = connect(process.env.STAGING_MONGO_BOOTSTRAP_URI)"));
assert(provision.includes('echo "isolated staging Mongo did not become ready"'));
assert(!provision.includes('echo "isolated staging Mongo did not become ready" >&2\n  exit 1'));
assert(!provision.includes("/etc/dance-school/production.env"));
assert(!provision.includes("27017"));
assert(!provision.includes("systemctl restart dance-school.service"));
assert(!/dropDatabase|deleteMany|mongorestore|mongodump/.test(provision));

assert(installHttps.includes("staging-api.orpheusclass.cn/api/health"));
assert(installHttps.includes("releaseCommit"));
assert(installHttps.includes("nginx -t"));
assert(installHttps.includes("trap rollback ERR"));
assert(installHttps.includes("enabled_kind=missing"));
assert(installHttps.includes('rm -f -- "$enabled"'));
assert(!installHttps.includes("certbot"));
assert(!installHttps.includes("systemctl restart dance-school.service"));

console.log("Staging real-device deployment template checks passed.");
