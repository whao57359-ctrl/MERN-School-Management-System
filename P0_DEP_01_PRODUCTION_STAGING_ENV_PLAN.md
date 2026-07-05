# P0-DEP-01 Production / Staging Environment Isolation Plan

Date: 2026-07-05

Branch: `codex/phase-2-parent-safe-api`

Start HEAD:

```text
5a62cfb
```

HEAD tag:

```text
v0.2-phase2-p1cb96-accepted
```

Scope: docs-only production/staging environment isolation plan. This task only checks current configuration locations and plans how to keep the old production address stable while using a separate staging address for new-version testing. It does not modify business code, package files, database data, real `.env` values, cpolar config, git index, commits, tags, or remote branches.

## 1. Preflight Facts

Read-only checks at task start:

```text
branch: codex/phase-2-parent-safe-api
HEAD: 5a62cfb
git status --short:
?? PROJECT-BRAIN.md
HEAD tags:
v0.2-phase2-p1cb96-accepted
PROJECT-BRAIN.md:
exists and is untracked
```

Implication:

- Do not touch or stage `PROJECT-BRAIN.md` in this task.
- Do not create a new accepted tag unless the user later explicitly confirms acceptance.
- Treat current HEAD as an accepted baseline, but this document is only a planning artifact.

## 2. Current Configuration Locations

| Question | Current repo fact |
|---|---|
| Frontend start port | `frontend/package.json` uses `react-scripts start`. The default dev server port is controlled by React Scripts, normally `3000`, unless `PORT` is provided in the shell or env. No tracked frontend port override was found. |
| Backend start port | `backend/index.js` reads `process.env.PORT || 5001`. `backend/.env.example` documents `PORT=5001`. |
| Frontend API base URL | `frontend/src/config/api.js` reads `process.env.REACT_APP_BASE_URL`, trims trailing `/`, falls back to `http://localhost:5001` only in `development`, and otherwise falls back to `/api`. |
| MongoDB database name | The database is selected inside `MONGO_URL`, loaded by `backend/index.js` through `dotenv.config()` and `mongoose.connect(process.env.MONGO_URL)`. `backend/.env.example` defaults to `mongodb://localhost:27017/dance-school-system`. |
| Env files present | Tracked examples: `backend/.env.example`, `frontend/.env.example`. Local ignored files present: `backend/.env`, `frontend/.env`, `frontend/.env.local`. `.gitignore` ignores `.env` and `.env.*` except `.env.example`. |
| production/staging env support | Partially supported through environment variables: `NODE_ENV`, `PORT`, `MONGO_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `REACT_APP_BASE_URL`, staging public-auth flags. There are no separate tracked `.env.production` / `.env.staging` templates yet. |

Important current-code correction:

- Older planning docs may mention that non-development frontend builds throw when `REACT_APP_BASE_URL` is missing.
- Current `frontend/src/config/api.js` does not throw. It falls back to `/api` outside development.
- For production/staging, still set `REACT_APP_BASE_URL=/api` explicitly so the build intent is visible and repeatable.

## 3. Target Human Meaning

Two cpolar fixed subdomains already exist:

```text
production old version:
https://dance-2026.vip.cpolar.cn/

staging new version:
https://dance-2026-staging.vip.cpolar.cn/
```

Human rule:

```text
dance-2026 = old stable version, do not move unless intentionally releasing
dance-2026-staging = new version test entrance, allowed to rebuild/restart
```

## 4. Recommended Local Topology

Use two independent local stacks.

```text
Production old version stack
-> old accepted code checkout or old build output
-> production frontend/proxy port: 8080
-> production backend port: 5001
-> production MongoDB database: dance-school-system
-> cpolar domain: https://dance-2026.vip.cpolar.cn/

Staging new version stack
-> current development checkout/build
-> staging frontend/proxy port: 8081
-> staging backend port: 5002
-> staging MongoDB database: dance-school-staging
-> cpolar domain: https://dance-2026-staging.vip.cpolar.cn/
```

Why two stacks:

- A restart or rebuild of staging should not interrupt the old teacher-facing URL.
- Staging data writes must not touch production records.
- cpolar domain changes should be limited to tunnel target ports, not code changes.

## 5. Port Allocation

Recommended minimum ports if both environments run on the same Mac:

| Purpose | Production old version | Staging new version |
|---|---:|---:|
| H5 static/proxy entry | `127.0.0.1:8080` | `127.0.0.1:8081` |
| Node backend API | `127.0.0.1:5001` | `127.0.0.1:5002` |
| MongoDB server | `127.0.0.1:27017` | `127.0.0.1:27017` |
| MongoDB database name | `dance-school-system` | `dance-school-staging` |

MongoDB can share the same local MongoDB server process as long as the database names are different and the `MONGO_URL` values are never mixed.

## 6. Data Isolation

Production should keep its existing database:

```text
mongodb://127.0.0.1:27017/dance-school-system
```

Staging should use a separate database name:

```text
mongodb://127.0.0.1:27017/dance-school-staging
```

Do not use these names for staging:

```text
dance-school-system
dance-school-production
production
prod
```

Staging data should be virtual test data only:

- virtual teacher accounts
- virtual student names
- virtual dance classes
- virtual growth feedback
- no real parent phone numbers
- no payment or production records

## 7. cpolar Mapping Plan

Each cpolar fixed subdomain should point to only one local H5/proxy port.

| cpolar domain | Human meaning | Local target |
|---|---|---|
| `https://dance-2026.vip.cpolar.cn/` | Formal old-version address | `http://127.0.0.1:8080` |
| `https://dance-2026-staging.vip.cpolar.cn/` | New-version staging test address | `http://127.0.0.1:8081` |

Do not expose backend ports directly through cpolar.

Browser-visible API calls should be same-origin:

```text
https://dance-2026.vip.cpolar.cn/api/...
https://dance-2026-staging.vip.cpolar.cn/api/...
```

The local proxy should forward:

```text
production: /api/* -> http://127.0.0.1:5001/*
staging:    /api/* -> http://127.0.0.1:5002/*
```

## 8. Environment Variable Shape

Production old version backend:

```text
NODE_ENV=production
PORT=5001
MONGO_URL=mongodb://127.0.0.1:27017/dance-school-system
JWT_SECRET=<production-only-secret>
CORS_ORIGIN=https://dance-2026.vip.cpolar.cn
```

Production old version frontend build:

```text
REACT_APP_BASE_URL=/api
REACT_APP_DISABLE_PUBLIC_AUTH_ENTRY=<match-old-version-behavior>
```

Staging backend:

```text
NODE_ENV=staging
PORT=5002
MONGO_URL=mongodb://127.0.0.1:27017/dance-school-staging
JWT_SECRET=<staging-only-secret>
CORS_ORIGIN=https://dance-2026-staging.vip.cpolar.cn
STAGING_DISABLE_PUBLIC_REGISTER=true
STAGING_DISABLE_GUEST_LOGIN=true
```

Staging frontend build:

```text
REACT_APP_BASE_URL=/api
REACT_APP_DISABLE_PUBLIC_AUTH_ENTRY=true
```

Secrets must stay in local ignored env files or operator shell config. Do not commit them.

## 9. How To Keep `dance-2026` Unchanged

To keep `https://dance-2026.vip.cpolar.cn/` stable:

1. Do not repoint the `dance-2026` cpolar tunnel away from local port `8080`.
2. Do not rebuild or overwrite the old production frontend build while staging is being tested.
3. Do not restart the old production backend unless there is an explicit maintenance window.
4. Do not change production `MONGO_URL`, `JWT_SECRET`, or `CORS_ORIGIN`.
5. Do not run staging seed scripts against the production `MONGO_URL`.
6. Use `dance-2026-staging` and ports `8081` / `5002` for all new-version testing.

If old production currently runs from this same working tree, create a separate old-version checkout or archived build before doing implementation work. Running production and staging from the same mutable checkout is fragile because a new build can overwrite the old static output.

## 10. Implementation Plan For A Later Task

Do not execute in P0-DEP-01. Later implementation can be split into small tasks:

1. Freeze the old production version source/build location.
2. Create local ignored env files or operator run commands for production and staging.
3. Start production backend on `5001` and production H5/proxy on `8080`.
4. Start staging backend on `5002` and staging H5/proxy on `8081`.
5. Configure cpolar fixed tunnels:
   - `dance-2026` -> `8080`
   - `dance-2026-staging` -> `8081`
6. Verify:
   - `https://dance-2026.vip.cpolar.cn/api/health`
   - `https://dance-2026-staging.vip.cpolar.cn/api/health`
7. Perform teacher-phone staging smoke only on the staging URL.

## 11. Stop Conditions

Stop before implementation if any of these are true:

- production and staging point to the same `MONGO_URL`
- production and staging use the same backend port
- both cpolar domains point to the same local port unintentionally
- staging build or proxy serves from the same mutable folder as production
- real student or parent data appears in staging seed data
- `.env`, cpolar token, password, or Mongo URI appears in `git status --short`

## 12. Current Recommendation

Recommended split:

```text
Keep old production:
https://dance-2026.vip.cpolar.cn/
-> 127.0.0.1:8080
-> /api to 127.0.0.1:5001
-> mongodb://127.0.0.1:27017/dance-school-system

Use new staging:
https://dance-2026-staging.vip.cpolar.cn/
-> 127.0.0.1:8081
-> /api to 127.0.0.1:5002
-> mongodb://127.0.0.1:27017/dance-school-staging
```

The next safest step is still docs/review acceptance of this plan before any local process, cpolar, env, or code changes.
