# P1-OPS-06C Low-Cost Tunnel Staging Plan

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Baseline:

```text
P1-OPS-06 runbook commit
commit: 82ee272 docs: prepare hk single server staging runbook
```

Scope: docs-only plan. This document changes the next staging direction from paid Hong Kong cloud server first to low-cost intranet tunnel first. It does not modify code, deploy, create accounts, create cloud resources, commit secrets, push, or enter P1-C-B-70.

## 1. Decision

Default next staging attempt:

```text
Local Mac / local test database
-> local backend on localhost:5001
-> local H5 proxy/static server
-> cpolar or equivalent mainland-accessible HTTPS tunnel
-> teacher phone opens one public H5 URL
```

Reason:

- A Hong Kong server around 600+ RMB/year is too expensive for the current experiment stage.
- The real goal is still only teacher phone H5 smoke, not production hosting.
- cpolar's official pricing currently includes Free, Base 99/year, and Pro 149/year tiers, which match the target 0-149 RMB/year range.
- cpolar's official feature page describes exposing a local web service to a public address through an HTTP tunnel, which fits this temporary staging use case.

The default should be a single public H5 URL. Two-tunnel mode remains a fallback only if the single-tunnel local proxy is blocked.

## 2. What This Solves

This plan is only for:

- mainland teacher opens H5 without joining the developer's LAN
- no VPN requirement
- temporary public smoke testing
- teacher classroom loop validation

This plan is not:

- production
- miniapp
- WeChat API
- Feishu
- public registration launch
- real student data migration
- permanent hosting

## 3. Local Runtime Shape

Local services:

```text
MongoDB staging/test database: local only
backend: http://127.0.0.1:5001
frontend build/static proxy: http://127.0.0.1:<local-h5-port>
public tunnel: https://<temporary-public-h5-url>
```

Frontend staging build:

```text
REACT_APP_BASE_URL=/api
```

Backend local env for tunnel smoke:

```text
NODE_ENV=staging
PORT=5001
MONGO_URL=<local-staging-only-mongodb-uri>
JWT_SECRET=<local-staging-only-random-secret>
CORS_ORIGIN=https://<temporary-public-h5-url>
```

All values above must remain outside git.

## 4. Recommended Option: Single-Tunnel Mode

Single-tunnel mode should be tried first.

Architecture:

```text
teacher phone
-> cpolar HTTPS URL
-> local H5 proxy/static server
   - serves React build
   - proxies /api to http://127.0.0.1:5001
-> backend
-> local staging/test MongoDB
```

Why this is preferred:

- teacher uses one URL
- frontend can call same-origin `/api`
- CORS complexity is lower
- no public backend URL needs to be pasted into frontend env
- less chance of stale tunnel URL mismatch

Minimum local proxy behavior:

```text
/          -> React build
/api/*     -> http://127.0.0.1:5001/*
```

The proxy must strip `/api` before forwarding, so current Express routes still receive paths such as `/TeacherLogin`, `/health`, and `/DanceClass/Students/:id`.

## 5. Fallback Option: Two-Tunnel Mode

Use only if single-tunnel local proxy setup blocks progress.

Architecture:

```text
frontend localhost:3000 -> public H5 tunnel URL
backend localhost:5001  -> public API tunnel URL
```

Frontend env:

```text
REACT_APP_BASE_URL=https://<temporary-public-api-url>
```

Backend env:

```text
NODE_ENV=staging
CORS_ORIGIN=https://<temporary-public-h5-url>
```

Risks:

- two public URLs may rotate independently
- CORS errors are more likely
- frontend rebuild/restart may be needed when API URL changes
- teacher may accidentally open the API URL or an expired H5 URL

## 6. Cost Boundary

Target cost:

```text
0-149 RMB/year
```

Current cpolar official pricing supports this target:

- Free: free, random URL, HTTP/TCP tunnel support
- Base: 99/year, reserved subdomains
- Pro: 149/year, more domain/TCP/HTTPS tunnel features

Decision:

- Start with Free if random URL is acceptable for one short smoke window.
- Use Base if a stable reserved subdomain is needed for repeated teacher testing.
- Use Pro only if the smoke requires features not available in Base.
- Do not buy a cloud server for this phase unless tunnel smoke fails for access or stability reasons.

## 7. Data Safety

Use only local staging/test data.

Allowed:

- virtual teacher accounts
- virtual class names
- virtual student names
- virtual growth feedback records
- staging-only JWT secret
- local test MongoDB

Forbidden:

- real student names
- real parent phone numbers
- payment data
- production MongoDB
- real classroom growth records
- screenshots containing secrets
- committed `.env`
- committed tunnel token
- committed public temporary URL if it exposes a live session beyond review needs

If the current local MongoDB contains real or mixed data, stop before exposing anything and create a clean test database first.

## 8. Temporary Secrets And URL Handling

Never commit:

- cpolar authtoken
- cpolar dashboard password
- public tunnel URL if it is tied to a live private smoke session
- Mongo URI
- JWT secret
- staging teacher password

Acceptable places for temporary values:

- current terminal session
- local untracked `.env`
- private password manager
- user's manual smoke message
- paper note during the test window

Not acceptable:

- git
- tracked Markdown
- screenshots uploaded to chat
- Obsidian accepted history

## 9. Operator Checklist

Preflight:

```bash
git status --short
git branch --show-current
git rev-parse --short HEAD
```

Expected code baseline before tunnel smoke:

```text
branch: codex/phase-2-parent-safe-api
HEAD: 82ee272 or newer accepted tunnel-prep commit
status: only known untracked local files
```

Local data:

- confirm local `MONGO_URL` points to a test-only database
- run or prepare virtual staging seed only if needed
- confirm no real students appear in Admin/Teacher screens

Local backend:

```bash
cd backend
NODE_ENV=staging \
PORT=5001 \
MONGO_URL='<local-staging-only-mongodb-uri>' \
JWT_SECRET='<local-staging-only-random-secret>' \
CORS_ORIGIN='<temporary-public-h5-url-after-created>' \
node index.js
```

Local frontend build:

```bash
cd frontend
REACT_APP_BASE_URL=/api CI=false npm run build
```

Local H5 proxy:

- serve React build from one local port
- proxy `/api/` to `http://127.0.0.1:5001/`
- verify local `http://127.0.0.1:<local-h5-port>/api/health`

Tunnel:

```bash
cpolar http <local-h5-port>
```

After cpolar prints the public HTTPS URL:

- update local backend `CORS_ORIGIN` to the exact public H5 origin if backend is enforcing CORS
- restart backend if needed
- open `https://<temporary-public-h5-url>/api/health`
- open `https://<temporary-public-h5-url>` on phone

## 10. Phone H5 Smoke Checklist

Teacher phone smoke:

- phone browser or WeChat opens the H5 tunnel URL
- teacher logs in with staging teacher account
- teacher homepage shows today / weekly courses
- next lesson card is visible
- enter class works
- student list shows virtual students only
- TrainingRecord opens for the correct class
- parent growth feedback can be generated
- class group copy can be copied
- no localhost request
- no LAN IP request
- no CORS error
- no real student data

Record only pass/fail and non-secret observations in tracked docs.

## 11. Stop Conditions

Stop immediately if:

- phone cannot open the tunnel URL
- WeChat blocks the URL
- `/api/health` is not reachable through the tunnel
- frontend makes `localhost` or `192.168.x.x` requests
- CORS blocks API requests
- backend connects to real or unknown MongoDB
- real student data appears
- cpolar token or `.env` appears in `git status`
- a real password is pasted into a tracked file
- the task starts drifting into production, cloud server purchase, Feishu, miniapp, or P1-C-B-70

## 12. Acceptance Criteria

P1-OPS-06C plan is complete if it:

- recommends low-cost intranet tunnel before Hong Kong server purchase
- compares single-tunnel and two-tunnel approaches
- sets single-tunnel same-origin `/api` as the default
- defines local backend, frontend, MongoDB, and cpolar roles
- keeps real secrets and temporary public URLs out of git
- protects against real data exposure
- includes the teacher phone smoke checklist
- defines clear stop conditions
- does not modify code, deploy, create accounts, push, or enter P1-C-B-70

## 13. Source Notes

- cpolar official pricing page lists Free, Base 99/year, and Pro 149/year tiers: https://www.cpolar.com/pricing
- cpolar official feature page describes exposing a local web server port such as `8080` to public access through `cpolar http 8080`: https://www.cpolar.com/features

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：P1-OPS-06C 低成本内网穿透 staging 方案
执行分支：codex/phase-2-parent-safe-api
baseline：82ee272 docs: prepare hk single server staging runbook
本次修改文件：P1_OPS_06C_LOW_COST_TUNNEL_STAGING_PLAN.md
是否改业务代码：No
是否改前端：No
是否改后端：No
是否改 API/schema/package：No
是否部署：No
是否 commit：No
是否 tag：No
是否 push：No
下一接收方：@documents
接收方动作：审查/归档低成本内网穿透 staging 方案，并决定是否进入 cpolar 单隧道本机 smoke 准备
