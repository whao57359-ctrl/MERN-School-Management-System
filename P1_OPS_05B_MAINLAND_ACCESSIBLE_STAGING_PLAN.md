# P1-OPS-05B Mainland-Accessible Staging Plan

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
P1-OPS-04 accepted
commit: 8e3fd3a chore: prepare staging test data seed
tag:    v0.2-p1ops04-staging-data-test-accounts-accepted
```

Scope: docs-only plan. This document replaces the earlier Netlify + Render + Atlas default with a mainland-accessible staging direction for real teacher phone H5 testing. It does not deploy, create cloud resources, modify code, change schema/package files, commit secrets, push, or enter P1-C-B-70.

## 1. Decision

Default P1-OPS staging should move away from Netlify + Render as the primary route.

Reason:

- The real test teacher must open the H5 page from mainland China without VPN.
- Overseas static/API platforms may work sometimes, but access stability is not reliable enough for teacher acceptance.
- The current goal is not production launch. It is a short staging path for phone H5 classroom smoke.

Recommended default:

```text
Hong Kong cloud server
-> Nginx serves React build
-> Nginx proxies /api to local Node backend
-> backend connects to staging-only MongoDB
-> teacher opens one HTTPS H5 URL
```

Candidate providers:

- Tencent Cloud Hong Kong CVM.
- Alibaba Cloud Hong Kong ECS.
- Huawei Cloud Hong Kong ECS.

Any of the three is acceptable for this staging phase. Choose based on the account that is easiest for the user to operate and renew temporarily.

## 2. Why Hong Kong Server First

Short-term Hong Kong staging is preferred because:

- It is usually reachable from mainland networks without asking teachers to use VPN.
- It avoids immediate ICP filing work required by mainland-hosted websites.
- It keeps frontend and backend on one host and one domain.
- It reduces CORS risk because browser requests can use same-origin `/api`.
- It is easy to tear down after P1-OPS staging acceptance.

Not recommended as default for this phase:

- Netlify + Render + Atlas as the main teacher-facing staging path.
- Mainland cloud server with public website before ICP filing is planned.
- Mainland CDN acceleration before ICP filing/domain requirements are understood.

Long-term note: if this staging becomes a persistent public service, plan a separate mainland cloud + ICP filing track.

## 3. Proposed Single-Server Architecture

```text
Teacher phone browser / WeChat
        |
        v
https://<staging-domain-or-ip>
        |
        v
Nginx
  - serves React build at /
  - proxies /api/* to Node backend
        |
        v
Node / Express on 127.0.0.1:<PORT>
        |
        v
MongoDB staging database
```

Frontend staging build:

```text
REACT_APP_BASE_URL=/api
```

Backend staging env:

```text
NODE_ENV=staging
PORT=5001
MONGO_URL=<staging-only-mongodb-uri>
JWT_SECRET=<staging-only-random-secret>
CORS_ORIGIN=https://<h5-staging-domain>
```

If Nginx and backend are same-origin, backend CORS should allow only the staging H5 origin. If testing by raw IP before domain binding, use the exact `http(s)://<ip>` origin temporarily and replace it before teacher smoke.

## 4. Nginx Routing Shape

React SPA:

```nginx
location / {
    root /var/www/dance-school/frontend;
    try_files $uri /index.html;
}
```

API reverse proxy:

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:5001/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Important `/api` detail:

- Frontend calls `/api/TeacherLogin`.
- Nginx `proxy_pass http://127.0.0.1:5001/;` strips `/api/`.
- Express still receives `/TeacherLogin`, matching the current backend route shape.

## 5. MongoDB Staging Options

Preferred short-term options:

1. MongoDB on the same Hong Kong server, bound to localhost only.
2. Managed MongoDB in the same provider/region, accessible only from the staging server.
3. Atlas only if mainland teacher access is not affected because the browser never connects to MongoDB directly; the server-to-DB path still must be stable enough.

Hard rules:

- Do not open MongoDB `27017` to the public internet.
- Do not reuse production or real classroom data.
- Use only P1-OPS-04 virtual data.
- Do not run destructive `backend/scripts/seed.js` against staging.
- Use `backend/scripts/seedStagingTestData.js` only with explicit staging confirmation.

## 6. Security Boundary

This staging is not production.

Required:

- HTTPS for teacher phone testing.
- staging-only MongoDB.
- staging-only `JWT_SECRET`.
- test-only teacher accounts.
- public registration and Guest login not used as the teacher smoke entry.
- no real student names, parent phone numbers, payment data, or production growth records.
- `.env` values set on the server only and never committed.

Not included:

- Miniapp.
- WeChat API.
- Feishu.
- Payment.
- Parent portal rollout.
- Production hardening.
- ICP filing implementation.

## 7. Deployment Checklist For P1-OPS-05C

Server:

- choose Tencent / Alibaba / Huawei Hong Kong server
- install Node runtime, npm, Nginx, process manager such as `pm2`
- clone or upload current accepted branch artifact
- create backend `.env` on server only
- build frontend with `REACT_APP_BASE_URL=/api`
- serve React build through Nginx
- run Node backend on localhost port
- proxy `/api/` to backend
- configure HTTPS if using a domain

Data:

- create staging-only MongoDB
- run `seedStagingTestData.js` with explicit confirmation
- record only account identifiers, never passwords, in docs

Smoke:

- open H5 URL on mainland phone network
- teacher login
- teacher homepage today/weekly schedule
- next lesson card
- enter class
- student list
- TrainingRecord
- growth feedback
- class group copy
- confirm no localhost requests
- confirm no CORS error
- confirm no real student data

## 8. Acceptance Criteria

P1-OPS-05B is complete if it:

- changes the default staging direction away from Netlify + Render for mainland teacher testing
- recommends Hong Kong cloud server as the short-term staging route
- defines the single-server Nginx + React + `/api` proxy + Node architecture
- sets frontend staging API base to `/api`
- keeps backend env based on `PORT`, `MONGO_URL`, `JWT_SECRET`, `NODE_ENV=staging`, and `CORS_ORIGIN`
- explains why same-origin `/api` reduces CORS complexity
- blocks real student data and public MongoDB exposure
- keeps ICP filing as a separate long-term mainland-production track
- does not deploy, commit secrets, push, or enter P1-C-B-70

## 9. Source Notes

- Tencent Cloud CDN documentation states ICP filing is required when the acceleration region includes the Chinese mainland: https://www.tencentcloud.com/document/product/228/32978
- Alibaba Cloud ICP guidance says Hong Kong or other non-mainland instances do not require ICP filing: https://www.alibabacloud.com/blog/what-is-the-icp-license-in-china-and-how-to-get-one_596247
- Huawei Cloud ICP overview says mainland China hosted websites require ICP filing, while CN-Hong Kong servers do not require ICP filing: https://support.huaweicloud.com/intl/en-us/icprb-icp/en-us_topic_0115815923.html
- Nginx proxy module documentation supports passing requests to another server through `proxy_pass`: https://nginx.org/en/docs/http/ngx_http_proxy_module.html

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-05B 中国大陆可访问 staging 部署方案
执行分支：codex/phase-2-parent-safe-api
accepted baseline：P1-OPS-04 accepted / 8e3fd3a / v0.2-p1ops04-staging-data-test-accounts-accepted
本次修改文件：P1_OPS_05B_MAINLAND_ACCESSIBLE_STAGING_PLAN.md
是否改业务代码：No
是否改前端：No
是否改后端：No
是否改 API/schema/package：No
是否部署：No
是否 commit：No
是否 tag：No
是否 push：No
下一接收方：@documents
接收方动作：审查并归档 P1-OPS-05B，大陆可访问 staging 默认改为香港单服务器同源 H5 方案
