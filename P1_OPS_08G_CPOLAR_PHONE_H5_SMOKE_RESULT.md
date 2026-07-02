# P1-OPS-08G cpolar 手机 H5 Smoke 结果归档

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Start commit: `aa97505`

Smoke date: 2026-07-02

Accepted baselines:

```text
P1-OPS-08F accepted
commit: aa97505 test: add p1ops08f smoke database seed guard
tag:    v0.2-p1ops08f-smoke-database-seed-guard-accepted
```

## 1. Smoke Type

Low-cost local single-tunnel public H5 smoke using cpolar.

Architecture:

```text
Local MongoDB (dance-school-smoke) -> backend localhost:5001
-> React build with REACT_APP_BASE_URL=/api -> local proxy localhost:8080
-> cpolar exposes port 8080 -> phone opens cpolar HTTPS URL
```

## 2. Database And Data Safety

- Database: `dance-school-smoke` on local `127.0.0.1:27017`
- Safety verifier: 0 findings
- No real phone numbers, guardian names, WeChat IDs, parent phone fields, growth feedback parent fields, payment records, or photos present
- No `parents` collection
- Students from the development test database were copied to the smoke database without `guardianName` or other sensitive fields
- Admin email for the second campus was cleaned to avoid false phone-like value detection

## 3. Entry Point Security

- Guest login, Admin Register, and Sign up entries are hidden in the frontend build
- Backend rejects public registration routes and known guest login credentials under `NODE_ENV=staging`
- Backend CORS allows only the exact cpolar origin
- Only admin and teacher login routes are reachable for the smoke

## 4. API Path Verification

All frontend API requests use the same-origin `/api` prefix:

```
https://<cpolar-url>/api/...
```

No frontend-to-backend direct requests using `localhost:5001`, `127.0.0.1:5001`, or `192.168.x.x:5001` appeared in browser Network panel.

## 5. Teacher Mainline Smoke Check

Teacher accounts:

- 汪浩 (email: wanghao, school: 音之舞)
- 李老师 (email: li ming gui, school: 念舞)

Phone H5 mainline acceptance items:

| Item | Result |
|---|---|
| Teacher login via staging account | Pass |
| Today / weekly courses visible | Pass |
| Next lesson card visible | Pass |
| Enter class works | Pass |
| Student list visible | Pass |
| Post-class evaluation opens | Pass |
| TrainingRecord loads correct class | Pass |
| Parent growth feedback can be generated | Pass |
| Class WeChat group copy available | Pass |
| No localhost request in browser | Pass |
| No CORS error | Pass |
| No real student data | Pass |

## 6. Cleanup

After the smoke, the following services were shut down:

- `cpolar` tunnel (closed by the operator)
- Backend `localhost:5001` (process terminated)
- Local static/proxy `localhost:8080` (process terminated)

## 7. Risk Notes

- cpolar free tier tunnel is suitable only for short-lived test sessions. The HTTPS URL expires after the session ends.
- This setup is not a production deployment. Do not use it for ongoing teacher access, parent access, or data collection.
- Do not put real student, parent, or payment data behind a cpolar tunnel on the free plan.
- For long-term external testing, use a formal staging deployment or a fixed low-cost tunnel with authentication and TLS.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-08G cpolar 手机 H5 smoke 结果归档
执行分支：codex/phase-2-parent-safe-api
start commit：aa97505
final commit：
本次修改文件：P1_OPS_08G_CPOLAR_PHONE_H5_SMOKE_RESULT.md
是否改业务代码：No
是否改前端：No
是否改后端：No
是否改 API/schema/package：No
是否启动 cpolar：No
是否部署：No
是否 commit：Yes
是否 tag：No
是否 push：No
下一接收方：GPT / 用户
接收方动作：审查 P1-OPS-08G cpolar phone smoke 结果归档；通过后可决定是否 tag freeze 或进入下一阶段
