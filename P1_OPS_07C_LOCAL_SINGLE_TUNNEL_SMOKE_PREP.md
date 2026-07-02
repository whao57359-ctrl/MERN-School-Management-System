# P1-OPS-07C Local Single-Tunnel H5 Smoke Prep

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
P1-OPS-06C accepted
commit: 492075c docs: plan p1ops06c low cost tunnel staging
tag:    v0.2-p1ops06c-low-cost-tunnel-staging-accepted
```

Scope: docs-only local smoke preparation. This runbook prepares a single-tunnel H5 smoke flow using the local frontend build, local backend, local test MongoDB, local static/proxy service, and cpolar or an equivalent mainland-accessible HTTPS tunnel. It does not modify code, schema, package files, lockfiles, `.env`, cpolar config, secrets, or real data. It does not deploy a production server, push, create a tag, enter P1-OPS-07C execution, or enter P1-C-B-70.

## 1. Current Local Readiness

Observed repo facts:

- Frontend build command exists: `npm --prefix frontend run build`.
- Frontend build output directory is `frontend/build`.
- Frontend API base config supports `REACT_APP_BASE_URL=/api`.
- Backend start command exists: `npm --prefix backend start`, which runs `nodemon index.js`.
- Backend runtime port is controlled by `PORT`, defaulting to `5001`.
- Backend health check exists at `/health`.
- No tracked local static `/api` proxy helper exists for this specific tunnel smoke.

Decision:

- Do not add a helper script in this round.
- Use a docs-only runbook first.
- For the local proxy, use local Nginx or another operator-owned temporary proxy outside git.
- Keep the repo free of cpolar token, live public URL, Mongo URI, JWT secret, and teacher password.

## 2. Target Flow

```text
Local test MongoDB
-> backend on http://127.0.0.1:5001
-> React build served by local proxy on http://127.0.0.1:8080
-> /api reverse proxy to backend
-> cpolar exposes http://127.0.0.1:8080 as one HTTPS URL
-> teacher phone opens the cpolar HTTPS URL
```

Browser-visible API calls should be same-origin:

```text
https://<cpolar-h5-url>/api/...
```

They should not be:

```text
http://localhost:5001/...
http://127.0.0.1:5001/...
http://192.168.x.x:5001/...
```

## 3. Local Data Safety Gate

Before exposing any local service through a public tunnel, confirm:

- `MONGO_URL` points to a local test/staging database only.
- The database contains virtual teacher/class/student data only.
- No real student names, parent phone numbers, payment data, or production growth records are present.
- `backend/scripts/seed.js` is not run against a shared or real database.
- If data is uncertain, stop and create a clean local staging database first.

Allowed data:

- virtual teacher accounts
- virtual students
- virtual dance classes
- virtual growth feedback

Forbidden data:

- real students
- real parent phone numbers
- payment records
- production MongoDB
- mixed unknown data

## 4. Backend Local Start

Create or verify local backend env outside git, for example `backend/.env`:

```text
NODE_ENV=staging
PORT=5001
MONGO_URL=<local-staging-only-mongodb-uri>
JWT_SECRET=<local-staging-only-random-secret>
CORS_ORIGIN=<cpolar-h5-origin-after-created>
```

Do not commit this file.

Start backend:

```bash
npm --prefix backend start
```

Verify locally:

```bash
curl -fsS http://127.0.0.1:5001/health
```

Expected:

```json
{"status":"ok","environment":"staging"}
```

Note:

- `CORS_ORIGIN` must match the final cpolar H5 origin.
- If cpolar URL changes, update local backend env and restart backend.

## 5. Frontend Build

Build H5 with same-origin API:

```bash
REACT_APP_BASE_URL=/api CI=false npm --prefix frontend run build
```

Expected output:

```text
frontend/build
```

Do not commit build artifacts unless the repo already tracks them intentionally. Current smoke preparation does not require committing `frontend/build`.

## 6. Local Static + /api Proxy

Run a local service on:

```text
http://127.0.0.1:8080
```

Required behavior:

```text
/        -> frontend/build
/api/*   -> http://127.0.0.1:5001/*
```

Important:

- The proxy must strip `/api`.
- `/api/health` should reach backend `/health`.
- `/api/TeacherLogin` should reach backend `/TeacherLogin`.

Example Nginx shape, outside git:

```nginx
server {
    listen 8080;
    server_name localhost;

    root <absolute-path-to-repo>/frontend/build;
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

Local proxy checks:

```bash
curl -fsS http://127.0.0.1:8080/api/health
open http://127.0.0.1:8080
```

If `/api/health` fails locally, do not start cpolar yet.

## 7. cpolar Tunnel

Expose only the local H5 proxy port:

```bash
cpolar http 8080
```

After cpolar prints the HTTPS URL:

```text
CPOLAR_H5_URL=https://<temporary-cpolar-h5-url>
```

Do not commit this URL if it is tied to a live private smoke session.

Update backend CORS origin to the exact cpolar origin:

```text
CORS_ORIGIN=https://<temporary-cpolar-h5-origin>
```

Restart backend after changing CORS.

Public tunnel checks:

```bash
curl -fsS https://<temporary-cpolar-h5-url>/api/health
```

Then open:

```text
https://<temporary-cpolar-h5-url>
```

## 8. Desktop Pre-Smoke

Before asking the teacher to test on a phone:

- open the cpolar H5 URL on the developer machine
- log in with a staging teacher account
- verify the teacher homepage loads
- verify Network panel requests use `/api`
- verify no `localhost`, `127.0.0.1`, or `192.168.x.x` appears in browser requests
- verify no CORS error appears
- verify only virtual students appear

If this desktop pre-smoke fails, do not send the URL to the teacher.

## 9. Phone H5 Smoke Checklist

Teacher phone smoke:

- phone WeChat or browser opens the cpolar HTTPS URL
- staging teacher account login succeeds
- today / weekly courses are visible
- next lesson card is visible
- enter class works
- student list is visible
- post-class evaluation opens
- `TrainingRecord` loads the correct class
- parent growth feedback can be generated
- class WeChat group copy can be copied
- no localhost request
- no CORS error
- no real student data

Manual acceptance must come from the user's real phone test or explicit user confirmation. Codex local checks alone do not count as phone acceptance.

## 10. Stop Conditions

Stop and report if:

- `git status --short` shows `.env`, cpolar config, token files, package files, schema files, or unrelated code changes
- `PROJECT-BRAIN.md` is staged
- local `/api/health` fails
- public `/api/health` fails
- browser requests include `localhost`, `127.0.0.1`, or `192.168.x.x`
- CORS blocks requests
- WeChat blocks the cpolar URL
- backend connects to real or unknown MongoDB
- real student data appears
- public registration or Guest login becomes the smoke entry
- the task drifts into Feishu, miniapp, production deployment, push, or P1-C-B-70

## 11. What To Record After Smoke

Tracked docs may record:

- smoke date
- pass/fail result
- non-secret cpolar service type, such as Free/Base/Pro
- whether teacher used WeChat or browser
- which smoke checklist items passed
- deferred issues

Tracked docs must not record:

- live cpolar URL if still active and private
- cpolar authtoken
- Mongo URI
- JWT secret
- teacher password
- real student information

## 12. Acceptance Criteria

P1-OPS-07C prep is complete when:

- local single-tunnel architecture is documented
- backend start and health check are documented
- frontend `/api` build command is documented
- local static/proxy behavior is documented
- cpolar exposure is limited to the local H5 proxy port
- desktop pre-smoke and phone smoke checklists are documented
- stop conditions protect secrets, real data, and scope boundaries
- no code, schema, package, lockfile, `.env`, cpolar token, deployment, tag, or push is introduced

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-07C 本机单隧道 H5 smoke 实操准备
执行分支：codex/phase-2-parent-safe-api
accepted baseline：P1-OPS-06C accepted / 492075c / v0.2-p1ops06c-low-cost-tunnel-staging-accepted
本次修改文件：P1_OPS_07C_LOCAL_SINGLE_TUNNEL_SMOKE_PREP.md
是否改业务代码：No
是否改前端：No
是否改后端：No
是否改 API/schema/package：No
是否部署：No
是否 commit：No
是否 tag：No
是否 push：No
下一接收方：GPT / 用户
接收方动作：审查 P1-OPS-07C 本机单隧道 smoke 准备；通过后再决定是否进入真实 cpolar 本机 smoke
