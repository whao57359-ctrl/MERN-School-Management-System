# P1-OPS-08D Public Smoke Security Remediation Plan

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Start commit: `ef9f8b8`

Accepted baseline:

```text
P1-OPS-07C accepted
commit: ef9f8b8 docs: prepare p1ops07c local tunnel smoke
tag:    v0.2-p1ops07c-local-tunnel-smoke-prep-accepted
```

Scope: docs-only remediation plan after P1-OPS-08C safety precheck stopped before cpolar. This document does not modify frontend code, backend code, schema, package files, lockfiles, `.env`, database data, cpolar config, tokens, secrets, or deployment state. It does not start cpolar, commit, tag, push, or enter P1-C-B-70.

## 1. Stop Reason From P1-OPS-08C

P1-OPS-08C did not expose a public URL. The safety precheck stopped because the current local smoke setup is not safe for public H5 access:

- The current local Mongo test database still contains sensitive or public-smoke-forbidden fields/values:
  - `parents.phone`
  - `students.guardianName`
  - `growthFeedback.parent*`
  - phone-like value
- The current frontend still exposes public entry points that are not acceptable for a teacher-only public smoke:
  - `Login as Guest`
  - `/chooseasguest`
  - `/Adminregister`
  - `Sign up`
  - `Admin Register`

Decision: do not restart cpolar smoke until both public auth entry control and pure virtual smoke data are ready.

## 2. Frontend Public Entry Surface

Observed frontend entry distribution:

- `frontend/src/App.js`
  - Defines `/chooseasguest`.
  - Defines `/Adminregister`.
  - Imports and mounts `AdminRegisterPage`.
- `frontend/src/pages/Homepage.js`
  - Shows the main `Login as Guest` button.
  - Links to `/chooseasguest`.
  - Shows the `Sign up` link.
  - Links to `/Adminregister`.
- `frontend/src/pages/LoginPage.js`
  - Shows `Login as Guest` on role login pages.
  - Contains guest login credentials in client code for Admin, Student, and Teacher.
  - Shows `Sign up` for Admin role and links to `/Adminregister`.
- `frontend/src/pages/ChooseUser.js`
  - Supports `visitor="guest"`.
  - Dispatches guest login for Admin, Student, and Teacher when reached through `/chooseasguest`.
- `frontend/src/pages/admin/AdminRegisterPage.js`
  - Renders the `Admin Register` page and submit button.
- `frontend/src/pages/parent/ParentLogin.js`
  - Contains parent self-registration toggle text and calls parent registration.

Minimum frontend strategy:

- Add `REACT_APP_DISABLE_PUBLIC_AUTH_ENTRY=true` for public smoke builds.
- When enabled:
  - hide `Login as Guest` on homepage and role login pages
  - hide `Sign up` / Admin Register links
  - redirect or block `/chooseasguest`
  - redirect or block `/Adminregister`
  - avoid rendering `AdminRegisterPage` as a reachable public route
  - hide or disable parent self-registration if `/Parentlogin` remains reachable
- Keep normal local development behavior unchanged when the env flag is absent or false.

## 3. Backend Public Entry Surface

Observed backend registration/login distribution:

- `backend/routes/route.js`
  - `POST /AdminReg` -> `adminRegister`
  - `POST /StudentReg` -> `studentRegister`
  - `POST /TeacherReg` -> `teacherRegister`
  - `POST /ParentReg` -> `parentRegister`
  - `POST /AdminLogin` -> `adminLogIn`
  - `POST /StudentLogin` -> `studentLogIn`
  - `POST /TeacherLogin` -> `teacherLogIn`
  - `POST /ParentLogin` -> `parentLogIn`
- `backend/controllers/admin-controller.js`
  - `adminRegister` accepts public admin creation directly.
- `backend/controllers/student_controller.js`
  - `studentRegister` accepts student registration directly.
- `backend/controllers/teacher-controller.js`
  - `teacherRegister` accepts teacher registration directly.
- `backend/controllers/parent-controller.js`
  - `parentRegister` accepts parent registration directly.
- Guest login is not a separate backend endpoint. It is client-side prefilled credentials calling normal role login endpoints.

Minimum backend strategy:

- Add `STAGING_DISABLE_PUBLIC_REGISTER=true` for public smoke backend runtime.
- When enabled and `NODE_ENV=staging`, reject direct public registration endpoints before controllers run:
  - `/AdminReg`
  - `/StudentReg`
  - `/TeacherReg`
  - `/ParentReg`
- Add `STAGING_DISABLE_GUEST_LOGIN=true` for public smoke backend runtime.
- When enabled and `NODE_ENV=staging`, reject known guest login attempts against:
  - `/AdminLogin`
  - `/StudentLogin`
  - `/TeacherLogin`
- Do not rely only on hidden frontend buttons. Backend env guards are required because route URLs remain directly callable over the public tunnel.
- Keep normal local development behavior unchanged when the env flags are absent or false.

## 4. CORS And Tunnel Safety

For P1-OPS-08C retry, cpolar must only expose the local H5 proxy:

```text
cpolar http 8080
```

Forbidden exposure:

```text
cpolar http 3000
cpolar http 5001
cpolar http 27017
```

Backend must be started with temporary environment variables only:

```text
NODE_ENV=staging
PORT=5001
CORS_ORIGIN=<cpolar-origin>
STAGING_DISABLE_PUBLIC_REGISTER=true
STAGING_DISABLE_GUEST_LOGIN=true
```

Required CORS policy:

- allow only the exact cpolar H5 origin
- do not use `CORS_ORIGIN=*`
- do not commit cpolar URL, token, Mongo URI, JWT secret, or account password
- do not write generated secrets into tracked docs

## 5. Pure Virtual Smoke Database

Do not reuse the current local `dance-school-system` database for public smoke. It contains parent/guardian-sensitive fields and phone-like values from local development data.

Create a separate smoke-only database, for example:

```text
dance-school-smoke
```

Allowed smoke data:

- virtual admin account
- virtual teacher account
- virtual dance classes
- virtual students
- virtual lesson schedules
- virtual growth feedback suitable for UI smoke

Forbidden smoke data:

- real student names
- real parent or guardian names
- phone numbers
- WeChat IDs
- photos or image uploads from real classes
- payment, tuition, or charge records
- production or mixed unknown records
- parent accounts unless a future parent-specific smoke explicitly requires them

Data-shape recommendation:

- Avoid `parents` collection for teacher-only H5 smoke.
- Avoid `guardianName` in smoke students even if the schema allows it.
- Avoid `growthFeedback.parentSupport` and `growthFeedback.parentMessage` for public smoke unless the values are clearly virtual and the field names are accepted by the safety gate.
- Prefer names such as `Smoke Student A`, `Smoke Teacher A`, and `Smoke Latin Class A` or clearly virtual Chinese equivalents.

## 6. Seed Script Decision

The current `backend/scripts/seed.js` is not suitable for public smoke because it creates parent phone data and local development records.

The current `backend/scripts/seedStagingTestData.js` is also not sufficient for this local single-tunnel smoke because:

- it refuses local Mongo URLs
- it writes `guardianName`
- it writes `growthFeedback.parent*`
- it is designed for staging data, not a stricter public-smoke safety gate

Recommendation: open P1-OPS-08E as a separate implementation task to add a staging-only or smoke-only seed path. That task should be code-reviewed separately and should not be bundled into P1-OPS-08D.

P1-OPS-08E should decide one of these approaches:

- add a new `seedPublicSmokeData.js` script that targets only the smoke database and writes strictly virtual teacher-flow records
- or extend the existing staging seed with a dedicated `PUBLIC_SMOKE_SAFE=true` mode that removes parent/guardian/phone-facing data

## 7. Re-Entry Criteria For P1-OPS-08C

Before retrying real cpolar smoke:

- `git status --short` contains only known allowed local files.
- `REACT_APP_DISABLE_PUBLIC_AUTH_ENTRY=true` frontend build hides Guest, Register, and Admin Register entry points.
- Direct routes `/chooseasguest` and `/Adminregister` are blocked or redirected in public smoke mode.
- Backend with `NODE_ENV=staging` and the two staging disable env flags rejects direct public registration routes.
- Backend rejects known guest login attempts in staging public smoke mode.
- Backend CORS allows only the exact cpolar origin and never `*`.
- `MONGO_URL` points to the smoke-only database, not the existing local development database.
- A safety scan confirms no phone-like values, parent phone fields, real names, real photos, payment data, or unknown production records.
- cpolar command exposes only `8080`.
- cpolar token, URL, Mongo URI, JWT secret, and passwords are not committed or printed in handoff.
- After testing, cpolar, local proxy, and backend processes are closed.

## 8. Proposed Follow-Up Tasks

P1-OPS-08E:

- Implement public smoke auth-entry guards.
- Add backend env guards for registration and guest login.
- Add or adjust smoke-safe seed script.
- Keep the implementation small and separately reviewed.

P1-OPS-08F:

- Retry real cpolar teacher H5 smoke after P1-OPS-08E passes review and local safety verification.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-08D 公网 smoke 安全整改计划
执行分支：codex/phase-2-parent-safe-api
start commit：ef9f8b8
final commit：ef9f8b8
本次修改文件：P1_OPS_08D_PUBLIC_SMOKE_SECURITY_REMEDIATION_PLAN.md
是否改业务代码：No
是否改前端：No
是否改后端：No
是否改 API/schema/package：No
是否删数据/导入数据：No
是否启动 cpolar：No
是否部署：No
是否 commit：No
是否 tag：No
是否 push：No
下一接收方：GPT / 用户
接收方动作：审查 P1-OPS-08D 安全整改计划；通过后再开 P1-OPS-08E 实现安全整改
