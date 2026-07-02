# P1-C-B-71 Mobile Login Network Error Log

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Start commit: `9f5cc1f`

## 1. Symptom

After the Admin weekly schedule UI changes, desktop browser login works, but phone browser login shows `Network Error`.

This is a recurring failure pattern after local code-change rounds when the phone is used for manual H5 checking.

## 2. Current Local Access Shape

Frontend dev server:

```text
http://localhost:3000
http://192.168.31.86:3000
```

Frontend API base:

```text
frontend/.env.local -> REACT_APP_BASE_URL=http://192.168.31.86:5001
frontend/.env       -> REACT_APP_BASE_URL=http://localhost:5001
```

Backend health check:

```text
http://127.0.0.1:5001/health       -> 200 OK
http://192.168.31.86:5001/health   -> 200 OK
```

So the backend port is reachable from the machine and LAN IP.

## 3. Root Cause Found

The running backend process was started with staging CORS settings from an earlier phone/public smoke setup:

```text
NODE_ENV=staging
CORS_ORIGIN=https://6698f87f.r24.cpolar.top,http://127.0.0.1:8080
```

The phone is now opening:

```text
http://192.168.31.86:3000
```

That origin is not in `CORS_ORIGIN`.

Reproduced with:

```bash
curl -i -X OPTIONS http://192.168.31.86:5001/AdminLogin \
  -H 'Origin: http://192.168.31.86:3000' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
```

Observed backend response:

```text
HTTP/1.1 500 Internal Server Error
Error: CORS origin not allowed: http://192.168.31.86:3000
```

Browser-side result: Axios reports this as `Network Error`.

## 4. What Failed In The Workflow

The code implementation and build step did not update or restart the backend CORS environment for the current phone test origin.

The failure point is not the P1-C-B-71 schedule UI logic. It is the handoff from code-edit/build mode into phone H5 manual check mode:

```text
frontend dev origin changed to 192.168.31.86:3000
but backend CORS allowlist remained on old cpolar/8080 origins
```

## 5. Required Fix Before Phone Login Test

For LAN phone testing against the React dev server, restart the backend with a CORS allowlist that includes the exact phone page origin:

```bash
cd /Users/wanghao/Documents/舞蹈老师教务系统/backend
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000,http://192.168.31.86:3000 \
NODE_ENV=staging \
PORT=5001 \
npm start
```

Then verify:

```bash
curl -i -X OPTIONS http://192.168.31.86:5001/AdminLogin \
  -H 'Origin: http://192.168.31.86:3000' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
```

Expected result: `204 No Content` or another successful CORS preflight response with `Access-Control-Allow-Origin: http://192.168.31.86:3000`.

## 6. Preventive Rule

Before every phone H5 check after code changes, verify all three values as a preflight:

```text
Phone page origin
Frontend REACT_APP_BASE_URL
Backend CORS_ORIGIN
```

They must match the same access mode:

- LAN dev mode: phone opens `http://<LAN-IP>:3000`; backend CORS includes `http://<LAN-IP>:3000`; frontend API points to `http://<LAN-IP>:5001`.
- Single tunnel smoke mode: phone opens the tunnel H5 URL; frontend API should be same-origin `/api`; backend CORS includes only the exact tunnel H5 origin.

Do not interpret `Network Error` on phone login as a login-code regression until CORS preflight has been checked.

## 7. Follow-Up Finding: Backend Restart Failed Because Port 5001 Was Already In Use

After the first diagnosis, the phone still showed an error. The visible server error was:

```text
code: EADDRINUSE
syscall: listen
address: ::
port: 5001
```

This means the attempted backend restart did not actually replace the old backend process. Port `5001` was still occupied by the stale backend process:

```text
PID 60061 -> node index.js
NODE_ENV=staging
CORS_ORIGIN=https://6698f87f.r24.cpolar.top,http://127.0.0.1:8080
PORT=5001
```

The stale process was still rejecting the LAN phone origin:

```text
Error: CORS origin not allowed: http://192.168.31.86:3000
```

Resolution applied on 2026-07-02:

```bash
kill 60061

cd /Users/wanghao/Documents/舞蹈老师教务系统/backend
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000,http://192.168.31.86:3000 \
NODE_ENV=staging \
PORT=5001 \
npm start
```

Post-restart verification:

```text
OPTIONS http://192.168.31.86:5001/AdminLogin
Origin: http://192.168.31.86:3000

Result: HTTP/1.1 204 No Content
Access-Control-Allow-Origin: http://192.168.31.86:3000
```

Current listener state after fix:

```text
frontend: node listens on *:3000
backend:  node listens on *:5001
backend CORS_ORIGIN includes http://192.168.31.86:3000
```

Additional preventive rule:

If backend restart shows `EADDRINUSE`, do not continue phone testing. First run:

```bash
lsof -nP -iTCP:5001 -sTCP:LISTEN
```

Then stop the stale backend process and restart with the correct `CORS_ORIGIN`.

## 8. Correction: Phone Test Must Use Public cpolar URL, Not LAN IP

User correction on 2026-07-02:

```text
手机测试一直是公网测试，不是局域网测试。
```

The LAN diagnosis above explains one possible local dev mode, but it is not the intended phone smoke mode for this task.

Correct public phone smoke URL:

```text
https://6698f87f.r24.cpolar.top
```

Correct public architecture:

```text
phone browser
-> https://6698f87f.r24.cpolar.top
-> local proxy 127.0.0.1:8080
-> frontend/build
-> same-origin /api/*
-> backend 127.0.0.1:5001
```

The phone must not open:

```text
http://192.168.31.86:3000
```

The frontend build must not contain:

```text
192.168.x.x:5001
localhost:5001
127.0.0.1:5001
```

Correction applied:

```bash
cd /Users/wanghao/Documents/舞蹈老师教务系统/frontend
REACT_APP_BASE_URL=/api CI=false npm run build
```

Backend restarted for exact public cpolar origin:

```bash
cd /Users/wanghao/Documents/舞蹈老师教务系统/backend
CORS_ORIGIN=https://6698f87f.r24.cpolar.top \
NODE_ENV=staging \
PORT=5001 \
npm start
```

Public verification after correction:

```text
GET https://6698f87f.r24.cpolar.top/api/health
-> 200 OK

OPTIONS https://6698f87f.r24.cpolar.top/api/TeacherLogin
Origin: https://6698f87f.r24.cpolar.top
-> 204 No Content
-> Access-Control-Allow-Origin: https://6698f87f.r24.cpolar.top

POST https://6698f87f.r24.cpolar.top/api/TeacherLogin
with invalid probe credentials
-> 200 OK
-> {"message":"Teacher not found"}

Public H5 page references:
main.e1de5c2a.js

Local build API refs:
/api only
```

Preventive rule for public phone smoke:

Before sending a phone test URL, run these checks:

```bash
curl -fsS https://<cpolar-url>/api/health
curl -i -X OPTIONS https://<cpolar-url>/api/TeacherLogin \
  -H 'Origin: https://<cpolar-url>' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
rg -o "(192\\.168\\.[0-9.]+:[0-9]+|localhost:5001|127\\.0\\.0\\.1:5001|/api)" frontend/build/static/js/main*.js
```

Expected:

- public `/api/health` succeeds
- public login preflight succeeds
- frontend build contains `/api`
- frontend build contains no LAN or localhost backend URL

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-71 手机登录 Network Error 排障记录
执行分支：codex/phase-2-parent-safe-api
start commit：9f5cc1f
final commit：
本次修改文件：PHASE2_P1CB71_MOBILE_LOGIN_NETWORK_ERROR_LOG.md
是否改业务代码：No
是否改前端：No
是否改后端：No
是否改 API/schema/package：No
是否启动/停止服务：No
是否 commit：No
是否 tag：No
是否 push：No
下一接收方：Codex / 用户
接收方动作：按第 5 节重启 backend CORS 环境后再做手机登录测试；如仍失败，再检查手机浏览器 Network 面板中的实际请求地址。
