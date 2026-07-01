# P1-OPS-01 External Staging Test Environment Plan

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
P1-C-B-69 accepted
commit: df3450e feat: refine phase 2 p1cb69 teacher schedule dashboard
tag:    v0.2-phase2-p1cb69-accepted
```

Scope: docs-only staging plan. This document prepares a minimum public HTTPS staging environment for real-phone H5 testing before any miniapp or production launch.

This round does not deploy, create cloud resources, modify business code, change schema, change package files, commit secrets, push, or enter P1-C-B-70.

## 1. Current Externalization Findings

| Area | Current State | Staging Impact |
|---|---|---|
| Frontend build | `react-scripts build`; `frontend/netlify.toml` has SPA fallback. | Suitable for static H5 hosting. |
| Frontend API base | Mixed direct `process.env.REACT_APP_BASE_URL` and local fallbacks such as `http://localhost:5001`. | Needs one shared API config before public staging. |
| Backend service | Express app in `backend/index.js`. | Suitable for Node/Express web service. |
| Backend port | `process.env.PORT || 5001`. | Works on managed Node hosts. |
| Backend CORS | `app.use(cors())`. | Too open for public staging. |
| MongoDB | `mongoose.connect(process.env.MONGO_URL)`. | Must point to staging-only MongoDB. |
| Env files | `backend/.env`, `backend/.env.example`, `frontend/.env`, `frontend/.env.local`, `frontend/.env.example`. | Do not commit real `.env`; examples need staging-ready names. |
| Login/token | Login returns JWT; frontend stores user/token in `localStorage`. | HTTPS H5 can work, but not a production-grade auth model. |
| Public entry points | Guest login, Admin register, Parent register/login routes and UI exist. | Hide or disable for staging unless intentionally tested. |

## 2. Externalization Risk List

- Frontend API URL is not centralized; missing `REACT_APP_BASE_URL` can silently call localhost in some modules.
- `frontend/.env.example` currently points to `http://localhost:5000`, while backend default is `5001`.
- CORS is fully open, so any origin can call staging API.
- Some old routes are unauthenticated or only partially protected; staging must never use real student data.
- Guest login and public registration can confuse test teachers and create unwanted records.
- JWT in `localStorage` is acceptable for short staging trials, but should not be treated as final production security.
- `backend/scripts/seed.js` is local-only by design and must not be run against Atlas staging.
- Real names, phone numbers, parent contacts, student growth records, and payment data must not be imported.

## 3. Recommended Staging Architecture

| Layer | Recommendation |
|---|---|
| Frontend H5 | Netlify static site, because `frontend/netlify.toml` already supports SPA routing. |
| Backend API | Render Node Web Service using `node index.js` as start command. |
| Database | MongoDB Atlas staging database, separate from local and any real classroom data. |
| Frontend URL | `https://dance-school-staging.netlify.app` or equivalent staging H5 domain. |
| API URL | `https://dance-school-api-staging.onrender.com` or equivalent staging API domain. |
| Data | One staging admin, one or two staging teachers, one or two dance classes, 2-8 virtual students. |
| Access | Teacher test by mobile browser or WeChat H5 only. |

Explicitly not included:

- Miniapp launch.
- Production deployment.
- WeChat API.
- Payment.
- Public registration.
- Real parent portal rollout.
- Real student data migration.

## 4. Minimum File Changes For Later Tasks

P1-OPS-02 frontend API base URL environment variable work:

- Add a shared frontend API config, for example `frontend/src/config/api.js`.
- Replace scattered direct API constants with that shared value.
- API base URL rule:
  - local development may fall back to `http://localhost:5001`.
  - staging / production must require `REACT_APP_BASE_URL`.
  - localhost fallback must exist only inside the shared API config.
- Update `frontend/.env.example` to `REACT_APP_BASE_URL=http://localhost:5001`.
- Hide or disable guest login and Admin registration from public staging entry points.

P1-OPS-03 backend staging env and CORS work:

- Update `backend/index.js` to use an env-based CORS allowlist.
- Add optional health check route such as `GET /health`.
- Update `backend/.env.example` with staging env names and no secrets.
- Keep deploy start command as `node index.js`; do not require a package change just for Render.

P1-OPS-04 staging data work:

- Create or document a staging-only seed process that refuses local/production ambiguity.
- Use virtual student names and test-only phone/contact data.
- Do not reuse local seed if it would wipe or target the wrong database.

P1-OPS-05 staging deployment and smoke:

- Configure hosted env vars in the cloud provider dashboard.
- Deploy backend first, then frontend.
- Run phone H5 smoke from an external network.

## 5. Required Environment Variables

Frontend staging:

```text
REACT_APP_BASE_URL=https://<api-staging-domain>
```

Backend staging:

```text
NODE_ENV=staging
PORT=<platform-provided-or-5001>
MONGO_URL=<mongodb-atlas-staging-uri>
JWT_SECRET=<staging-only-random-secret>
CORS_ORIGIN=https://<h5-staging-domain>
```

Recommended staging feature flags:

```text
STAGING_DISABLE_PUBLIC_REGISTER=true
STAGING_DISABLE_GUEST_LOGIN=true
```

Do not commit any real value for `MONGO_URL`, `JWT_SECRET`, cloud account keys, API keys, or passwords.

## 6. Pre-Deployment Safety Checklist

| Check | Required Result |
|---|---|
| Git state | Only planned files changed; no `.env` staged. |
| Frontend API URL | Staging build has HTTPS `REACT_APP_BASE_URL`. |
| Local fallback | Exists only in shared frontend API config and only for local development. |
| Staging/prod env | Missing `REACT_APP_BASE_URL` fails clearly and never falls back to localhost. |
| Backend Mongo | `MONGO_URL` points to staging MongoDB only. |
| Backend CORS | Allows only the staging H5 origin. |
| Test data | Only virtual students, teachers, classes, and parent data. |
| Public entry | Guest login and registration are hidden or disabled. |
| Secrets | No real secrets in git, screenshots, docs, or chat. |
| Labeling | All acceptance notes say staging H5 test, not production release. |

## 7. Phone H5 Staging Smoke Checklist

| Step | Expected |
|---|---|
| Open H5 URL in mobile browser or WeChat | App loads over HTTPS. |
| Teacher login | Test teacher can log in. |
| Teacher homepage | Today / next lesson card is visible. |
| Enter class | `TeacherClassDetails` opens. |
| Student list | Virtual students are visible. |
| Post-class evaluation | `TrainingRecord` opens for the target class. |
| Parent copy | WeChat parent copy can be generated and copied. |
| Class group copy | Class WeChat group copy can be generated and copied. |

## 8. Follow-Up Task Split

| Task | Goal | Boundary |
|---|---|---|
| P1-OPS-02 | Frontend API base URL centralization and staging entry cleanup. | No backend/API/schema changes. |
| P1-OPS-03 | Backend CORS, health check, and staging env readiness. | No database data changes. |
| P1-OPS-04 | Staging MongoDB and virtual test account preparation. | No real student/parent data. |
| P1-OPS-05 | Staging deploy and external-phone classroom smoke. | No production launch, no push unless explicitly requested. |

## 9. Acceptance Criteria

This P1-OPS-01 plan is complete if it:

- Records current frontend/backend staging readiness.
- Lists externalization risks.
- Recommends a minimum HTTPS H5 + API + staging MongoDB architecture.
- Defines the frontend and backend env variables.
- Preserves local development fallback only in a future shared API config.
- Blocks localhost fallback in staging/production.
- Protects real student data from staging.
- Splits implementation into P1-OPS-02 through P1-OPS-05.
- Does not deploy, commit secrets, push, or enter P1-C-B-70.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-01 外网 Staging 测试环境方案
执行分支：codex/phase-2-parent-safe-api
accepted baseline：P1-C-B-69 accepted / df3450e / v0.2-phase2-p1cb69-accepted
本次修改文件：P1_OPS_01_STAGING_TEST_ENV_PLAN.md
是否改业务代码：No
是否改前端/后端/API/schema/package：No
是否部署：No
是否 commit：No
是否 tag：No
是否 push：No
下一接收方：GPT / 用户
接收方动作：审查 P1-OPS-01 docs-only 方案，并决定是否进入 P1-OPS-02
