# P1-OPS-08F Smoke Database And Seed

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Start commit: `bc53ce7`

Accepted baseline:

```text
P1-OPS-08E accepted
commit: bc53ce7 fix: guard public auth entries for staging smoke
tag:    v0.2-p1ops08e-public-auth-guard-accepted
```

Scope: prepare a safe local smoke database seed path for a later P1-OPS-08C cpolar H5 smoke retry. This task does not start cpolar, expose a public URL, modify schema, change package files, write real `.env`, push, create a tag, enter P1-OPS-08C, or enter P1-C-B-70.

## 1. Database Boundary

Do not reuse the current local development database:

```text
dance-school-system
```

Use a separate local smoke database:

```text
dance-school-smoke
```

The smoke seed and verifier refuse:

- non-local MongoDB hosts
- database names that do not contain `smoke`
- database names containing `dance-school-system`, `production`, `prod`, or `staging`

The seed script does not drop databases or delete existing collections. It only replaces fixed smoke documents by deterministic `_id` values inside the allowed smoke database.

## 2. Seeded Virtual Data

The smoke seed prepares only virtual teacher-flow data:

- admin email: `admin@dance.test`
- teacher email: `teacher@dance.test`
- school name: `念舞测试校区`
- dance class: `拉丁舞初级A班`
- students:
  - `测试学生1`
  - `测试学生2`
  - `测试学生3`
  - `测试学生4`
- fixed schedule:
  - 周一 15:00-16:30
  - 周三 18:00-19:30
  - 周六 10:00-11:30
- one virtual skill category and one virtual action for teacher workflow smoke

The seed does not create parent accounts, phone numbers, guardian names, photos, fee records, payment records, or growth feedback parent fields.

## 3. Commands

Dry-run only:

```bash
MONGO_URL=mongodb://127.0.0.1:27017/dance-school-smoke \
node backend/scripts/seedPublicSmokeData.js --dry-run
```

Apply seed after local confirmation:

```bash
MONGO_URL=mongodb://127.0.0.1:27017/dance-school-smoke \
SMOKE_SEED_CONFIRM=seed-public-smoke-data \
SMOKE_ADMIN_PASSWORD=<local-smoke-admin-password> \
SMOKE_TEACHER_PASSWORD=<local-smoke-teacher-password> \
node backend/scripts/seedPublicSmokeData.js --apply
```

Safety verification:

```bash
MONGO_URL=mongodb://127.0.0.1:27017/dance-school-smoke \
node backend/scripts/verifyPublicSmokeDataSafety.js
```

Do not paste real passwords into tracked docs or chat. The seed hashes local smoke passwords and does not print them.

## 4. Safety Scanner

`backend/scripts/verifyPublicSmokeDataSafety.js` checks the allowed smoke database for:

- phone-like values
- `guardianName`
- `parents.phone`
- `growthFeedback.parent*`
- parent records in the teacher-only smoke database
- WeChat, photo/image/avatar, payment, charge, tuition, or fee-style fields

If any finding exists, the verifier exits non-zero and P1-OPS-08C must not restart.

## 5. Re-Entry Criteria For P1-OPS-08C

Before retrying real cpolar H5 smoke:

- seed has been applied only to `mongodb://127.0.0.1:27017/dance-school-smoke`
- safety verification passes with zero findings
- backend starts with `MONGO_URL` pointing to the smoke database
- backend starts with:
  - `NODE_ENV=staging`
  - `STAGING_DISABLE_PUBLIC_REGISTER=true`
  - `STAGING_DISABLE_GUEST_LOGIN=true`
  - exact `CORS_ORIGIN=<cpolar-origin>`
- frontend build uses:
  - `REACT_APP_BASE_URL=/api`
  - `REACT_APP_DISABLE_PUBLIC_AUTH_ENTRY=true`
- cpolar exposes only `localhost:8080`
- cpolar/local proxy/backend are closed after the smoke

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-08F 纯虚拟 smoke 数据库 / staging seed
执行分支：codex/phase-2-parent-safe-api
start commit：bc53ce7
本次修改文件：backend/scripts/seedPublicSmokeData.js, backend/scripts/verifyPublicSmokeDataSafety.js, backend/.env.example, P1_OPS_08F_SMOKE_DATABASE_AND_SEED.md
是否改业务代码：No
是否改前端：No
是否改后端 schema/model：No
是否改 package/lockfile：No
是否写真实 .env：No
是否启动 cpolar：No
是否进入 P1-OPS-08C：No
是否进入 P1-C-B-70：No
下一接收方：GPT / 用户
接收方动作：审查 P1-OPS-08F smoke seed guard；通过后再决定是否执行本机 smoke seed
