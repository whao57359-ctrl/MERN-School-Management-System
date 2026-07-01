# P1-OPS-06 Hong Kong Single-Server Staging Prep

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
P1-OPS-05B accepted
commit: c8f7a6e docs: plan p1ops05b mainland accessible staging
tag:    v0.2-p1ops05b-mainland-accessible-staging-accepted
```

Scope: docs-only operator runbook for the Hong Kong single-server staging path. This task prepares exact server steps and checks, but does not buy cloud resources, deploy, create secrets, edit code, change package files, push, or enter P1-C-B-70.

## 1. Goal

Prepare a staging path that lets a mainland China teacher open one H5 URL without VPN and run the teacher classroom smoke:

```text
Teacher phone
-> https://<staging-domain-or-ip>
-> Nginx React H5
-> /api reverse proxy
-> Node backend on 127.0.0.1:5001
-> staging-only MongoDB
```

This is not production. It is a short-lived staging environment for phone H5 testing.

## 2. Required User Inputs Before Execution

Do not start server deployment until the user provides or confirms:

```text
HK_SERVER_PROVIDER=<Tencent Cloud HK | Alibaba Cloud HK | Huawei Cloud HK>
HK_SERVER_IP=<public-ip>
STAGING_HOST=<domain-or-ip-used-by-teacher-phone>
SSH_USER=<server-user>
STAGING_MONGO_MODE=<local-server-mongo | managed-private-mongo>
STAGING_TEACHER_EMAIL=<teacher-login-email>
```

The following values must be created only in the server shell or cloud console, never in git:

```text
MONGO_URL=<staging-only-mongodb-uri>
JWT_SECRET=<staging-only-random-secret>
STAGING_ADMIN_PASSWORD=<staging-admin-password>
STAGING_TEACHER_PASSWORD=<staging-teacher-password>
```

## 3. Server Baseline

Recommended minimum:

- Hong Kong region server.
- Ubuntu LTS.
- 1-2 vCPU and 1-2 GB memory is enough for staging smoke.
- Security group opens only:
  - `22/tcp` from the operator IP if possible.
  - `80/tcp` for HTTP challenge or temporary H5.
  - `443/tcp` for HTTPS H5.
- Do not open MongoDB `27017/tcp` to the public internet.
- Do not open backend `5001/tcp` to the public internet.

## 4. Server Package Setup

Run on the server after SSH login:

```bash
sudo apt update
sudo apt install -y nginx git curl
```

Install Node using the provider/operator preferred method. Verify:

```bash
node -v
npm -v
nginx -v
```

Install a process manager:

```bash
sudo npm install -g pm2
pm2 -v
```

## 5. App Directory Layout

Recommended server layout:

```text
/opt/dance-school/
  repo/
  frontend-build/
  backend-env/
```

Suggested commands:

```bash
sudo mkdir -p /opt/dance-school
sudo chown -R "$USER":"$USER" /opt/dance-school
cd /opt/dance-school
```

Bring code to the server by one of these methods:

- `git clone` from the repo if remote access is available.
- upload a zip/tar artifact from the accepted local commit.
- avoid copying `.env` files from local development.

Verify commit:

```bash
cd /opt/dance-school/repo
git rev-parse --short HEAD
git tag --points-at HEAD
```

Expected accepted baseline for this runbook:

```text
c8f7a6e
v0.2-p1ops05b-mainland-accessible-staging-accepted
```

## 6. Backend Env On Server

Create `/opt/dance-school/backend-env/staging.env` on the server only:

```bash
mkdir -p /opt/dance-school/backend-env
nano /opt/dance-school/backend-env/staging.env
```

Template:

```text
NODE_ENV=staging
PORT=5001
MONGO_URL=<staging-only-mongodb-uri>
JWT_SECRET=<staging-only-random-secret>
CORS_ORIGIN=https://<staging-domain-or-ip>
```

Rules:

- Do not commit this file.
- Do not paste its real values into chat, docs, screenshots, or git.
- If testing by IP before HTTPS/domain, `CORS_ORIGIN` must exactly match the browser origin.

## 7. Backend Start

Install dependencies and start backend:

```bash
cd /opt/dance-school/repo/backend
npm install
set -a
. /opt/dance-school/backend-env/staging.env
set +a
pm2 start index.js --name dance-school-staging-api
pm2 save
```

Local health check on server:

```bash
curl -fsS http://127.0.0.1:5001/health
```

Expected:

```json
{"status":"ok","environment":"staging"}
```

## 8. Frontend Build For Same-Origin API

Build React with same-origin API base:

```bash
cd /opt/dance-school/repo/frontend
npm install
REACT_APP_BASE_URL=/api CI=false npm run build
rm -rf /opt/dance-school/frontend-build
cp -R build /opt/dance-school/frontend-build
```

The staging browser should call `/api/...`, not localhost, LAN IP, Render, or Netlify.

## 9. Nginx Config

Create `/etc/nginx/sites-available/dance-school-staging`:

```nginx
server {
    listen 80;
    server_name <staging-domain-or-ip>;

    root /opt/dance-school/frontend-build;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5001/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri /index.html;
    }
}
```

Enable and test:

```bash
sudo ln -s /etc/nginx/sites-available/dance-school-staging /etc/nginx/sites-enabled/dance-school-staging
sudo nginx -t
sudo systemctl reload nginx
```

Public API health:

```bash
curl -fsS http://<staging-domain-or-ip>/api/health
```

## 10. HTTPS

If a domain is available, configure HTTPS before teacher smoke.

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d <staging-domain>
```

If only an IP is available, do an operator-only technical smoke first, then decide whether teacher testing can proceed. The preferred teacher smoke URL is HTTPS with a domain.

## 11. Staging Data

Run only after `MONGO_URL` points to a staging-only database:

```bash
cd /opt/dance-school/repo/backend
set -a
. /opt/dance-school/backend-env/staging.env
set +a
STAGING_SEED_CONFIRM=seed-staging-test-data \
STAGING_ADMIN_PASSWORD='<staging-admin-password>' \
STAGING_TEACHER_PASSWORD='<staging-teacher-password>' \
node scripts/seedStagingTestData.js
```

Rules:

- Do not run `backend/scripts/seed.js` against staging.
- Do not use real students, real parent phones, payment data, or production records.
- Do not expose MongoDB publicly.

## 12. Technical Smoke

Run from local machine or phone network:

```bash
curl -fsS https://<staging-domain>/api/health
```

Browser checks:

- open `https://<staging-domain>`
- DevTools/network or mobile proxy confirms API calls use `/api`
- no `localhost`
- no `192.168.x.x`
- no CORS error
- no real student data

## 13. Teacher Phone Smoke

Smoke checklist:

- phone browser or WeChat opens H5 URL
- staging teacher login succeeds
- teacher homepage shows today / weekly lessons
- next lesson card is visible
- enter class works
- student list shows virtual students
- TrainingRecord opens for correct class
- parent growth feedback can be generated
- class group copy can be copied
- no localhost request
- no CORS error
- no real student data

## 14. Stop Conditions

Stop and report instead of continuing if:

- server region is not Hong Kong or another user-approved mainland-accessible region
- public teacher URL requires VPN
- `REACT_APP_BASE_URL` is not `/api` for the staging build
- backend is reachable directly on public `5001`
- MongoDB is reachable publicly on `27017`
- `MONGO_URL` points to local development or production
- real student data appears
- CORS blocks `/api`
- `.env` or secrets enter git status
- user asks to move to production, miniapp, WeChat API, Feishu, or P1-C-B-70

## 15. Acceptance Criteria

P1-OPS-06 prep is complete when:

- server prerequisites are explicit
- backend env template is defined without secrets
- frontend `/api` build command is defined
- Nginx same-origin config is defined
- health, seed, and phone smoke commands are defined
- MongoDB/public port safety boundaries are explicit
- no deployment or cloud resource is created by this docs-only task

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-06 香港单服务器 staging 实际准备
执行分支：codex/phase-2-parent-safe-api
accepted baseline：P1-OPS-05B accepted / c8f7a6e / v0.2-p1ops05b-mainland-accessible-staging-accepted
本次修改文件：P1_OPS_06_HK_SINGLE_SERVER_STAGING_PREP.md
是否改业务代码：No
是否改前端：No
是否改后端：No
是否改 API/schema/package：No
是否部署：No
是否 commit：No
是否 tag：No
是否 push：No
下一接收方：用户
接收方动作：提供香港服务器/IP/域名/SSH 信息，或确认先 review 并 freeze 本 runbook
