# P1-OPS-04 Staging Database And Test Accounts

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
P1-OPS-03 accepted
commit: d10fe13 chore: prepare backend staging cors env
tag:    v0.2-p1ops03-backend-staging-env-accepted
```

Scope: staging data preparation only. This task prepares a guarded virtual-data helper for public HTTPS H5 smoke testing. It does not create cloud resources, connect to production, import real students, deploy, push, or enter P1-OPS-05.

## Data Boundary

- Use a staging-only MongoDB database.
- Use only virtual school, teacher, class, student, action, and growth-feedback records.
- Do not import real names, phone numbers, parent contacts, payment data, or production classroom records.
- Do not run the destructive local `backend/scripts/seed.js` against Atlas or any hosted MongoDB.
- Do not commit real `MONGO_URL`, passwords, JWT secrets, cloud keys, screenshots containing secrets, or `.env` files.

## Prepared Helper

Script:

```text
backend/scripts/seedStagingTestData.js
```

The script is non-destructive and uses upserts. It refuses to run unless all conditions are true:

- `NODE_ENV=staging`
- `MONGO_URL` is present
- `MONGO_URL` is not localhost / `127.0.0.1` / `0.0.0.0`
- `STAGING_ADMIN_PASSWORD` is present
- `STAGING_TEACHER_PASSWORD` is present
- `STAGING_SEED_CONFIRM=seed-staging-test-data`

The script creates or updates:

- one virtual admin / campus
- two virtual teacher accounts
- two virtual Latin dance classes with fixed weekly schedule slots
- four virtual students
- one skill category and one dance action
- one sample post-class growth-feedback record

## Required Runtime Env

Set these outside git, for example in a local shell or cloud dashboard:

```text
NODE_ENV=staging
MONGO_URL=<mongodb-atlas-staging-uri>
JWT_SECRET=<staging-only-random-secret>
CORS_ORIGIN=https://<h5-staging-domain>
STAGING_ADMIN_PASSWORD=<staging-admin-password>
STAGING_TEACHER_PASSWORD=<staging-teacher-password>
STAGING_SEED_CONFIRM=seed-staging-test-data
```

Optional account identifiers:

```text
STAGING_ADMIN_EMAIL=staging-admin@example.invalid
STAGING_TEACHER_EMAIL_1=staging-teacher01@example.invalid
STAGING_TEACHER_EMAIL_2=staging-teacher02@example.invalid
STAGING_SCHOOL_NAME=公网测试拉丁舞校区
```

## Operator Checklist

1. Create a staging-only MongoDB database.
2. Set the runtime env vars outside git.
3. From `backend/`, run:

```bash
NODE_ENV=staging \
STAGING_SEED_CONFIRM=seed-staging-test-data \
STAGING_ADMIN_PASSWORD='<staging-admin-password>' \
STAGING_TEACHER_PASSWORD='<staging-teacher-password>' \
MONGO_URL='<mongodb-atlas-staging-uri>' \
node scripts/seedStagingTestData.js
```

4. Confirm the script prints the admin email, teacher emails, class names, and virtual students.
5. Use the teacher account in P1-OPS-05 phone H5 smoke.
6. If the script refuses to run, do not bypass the guard; fix the staging env first.

## P1-OPS-05 Handoff Data

P1-OPS-05 needs:

- H5 staging URL.
- API staging URL.
- teacher account email.
- teacher account password from the operator, not from git.
- confirmation that the MongoDB database is staging-only.

## Acceptance Criteria

P1-OPS-04 is complete when:

- the guarded staging seed helper exists
- the helper refuses local MongoDB and missing confirmation
- the helper uses virtual data only
- real secrets remain outside git
- no cloud resource is created by this task
- no deployment is performed
- P1-OPS-05 has a clear operator checklist for phone H5 smoke preparation

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-04 staging 数据库与测试账号准备
执行分支：codex/phase-2-parent-safe-api
accepted baseline：P1-OPS-03 accepted / d10fe13 / v0.2-p1ops03-backend-staging-env-accepted
本次修改文件：backend/scripts/seedStagingTestData.js；P1_OPS_04_STAGING_DATA_TEST_ACCOUNTS.md
是否改业务代码：No
是否改前端：No
是否改后端 runtime：No
是否改 API/schema/package：No
是否部署：No
是否 commit：No
是否 tag：No
是否 push：No
下一接收方：GPT / 用户
接收方动作：审查 P1-OPS-04 staging 数据和测试账号准备方案，并决定是否提供 staging MongoDB/env 进入 P1-OPS-05
