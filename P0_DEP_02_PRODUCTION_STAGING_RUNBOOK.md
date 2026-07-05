# P0-DEP-02 Production / Staging Local Runbook

Date: 2026-07-05

Branch: `codex/phase-2-parent-safe-api`

Starting baseline:

```text
67af36b
v0.2-p0dep01-production-staging-plan-accepted
```

Scope: local runtime separation only. This runbook explains how to run production and staging on separate local ports and separate MongoDB databases. It does not store real secrets, cpolar tokens, real passwords, or live database credentials in Git.

## 1. Target Split

| Environment | Public URL | Local H5/proxy | Backend | MongoDB database |
|---|---|---:|---:|---|
| production | `https://dance-2026.vip.cpolar.cn/` | `127.0.0.1:8080` | `127.0.0.1:5001` | `dance-school-system` |
| staging | `https://dance-2026-staging.vip.cpolar.cn/` | `127.0.0.1:8081` | `127.0.0.1:5002` | `dance-school-staging` |

The frontend build for both environments should use:

```text
REACT_APP_BASE_URL=/api
```

The local H5 proxy then routes `/api/*` to the correct backend port.

## 2. Local Env Files

Create local ignored backend env files manually. Do not commit them.

Production backend file:

```text
backend/.env.production.local
```

Example shape:

```text
NODE_ENV=production
PORT=5001
MONGO_URL=mongodb://127.0.0.1:27017/dance-school-system
JWT_SECRET=<production-only-secret>
CORS_ORIGIN=https://dance-2026.vip.cpolar.cn
STAGING_DISABLE_PUBLIC_REGISTER=false
STAGING_DISABLE_GUEST_LOGIN=false
```

Staging backend file:

```text
backend/.env.staging.local
```

Example shape:

```text
NODE_ENV=staging
PORT=5002
MONGO_URL=mongodb://127.0.0.1:27017/dance-school-staging
JWT_SECRET=<staging-only-secret>
CORS_ORIGIN=https://dance-2026-staging.vip.cpolar.cn
STAGING_DISABLE_PUBLIC_REGISTER=true
STAGING_DISABLE_GUEST_LOGIN=true
```

## 3. Production Start

Build production H5:

```bash
npm --prefix frontend run build:prod
```

Start production backend:

```bash
npm --prefix backend run start:prod
```

Start production local H5/proxy:

```bash
npm --prefix frontend run serve:prod
```

Local checks:

```bash
curl -fsS http://127.0.0.1:5001/health
curl -fsS http://127.0.0.1:8080/api/health
open http://127.0.0.1:8080
```

Expected backend environment:

```text
production
```

## 4. Staging Start

Build staging H5:

```bash
npm --prefix frontend run build:staging
```

Start staging backend:

```bash
npm --prefix backend run start:staging
```

Start staging local H5/proxy:

```bash
npm --prefix frontend run serve:staging
```

Local checks:

```bash
curl -fsS http://127.0.0.1:5002/health
curl -fsS http://127.0.0.1:8081/api/health
open http://127.0.0.1:8081
```

Expected backend environment:

```text
staging
```

## 5. cpolar Mapping

In cpolar, map only the local H5/proxy ports:

```text
dance-2026         -> http://127.0.0.1:8080
dance-2026-staging -> http://127.0.0.1:8081
```

Do not expose these ports directly:

```text
5001
5002
27017
```

Public checks after cpolar is configured:

```bash
curl -fsS https://dance-2026.vip.cpolar.cn/api/health
curl -fsS https://dance-2026-staging.vip.cpolar.cn/api/health
```

## 6. Safety Rules

- Do not point staging to `dance-school-system`.
- Do not seed or reset production data from staging commands.
- Do not commit `backend/.env.production.local` or `backend/.env.staging.local`.
- Do not commit cpolar auth tokens, passwords, JWT secrets, or real MongoDB credentials.
- Keep `dance-2026` on port `8080` and `dance-2026-staging` on port `8081`.
- If production must remain stable while staging changes rapidly, keep a separate production checkout or archived production build.
