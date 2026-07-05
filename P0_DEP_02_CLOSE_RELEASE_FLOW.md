# P0-DEP-02 Close: Production / Staging Release Flow

Date: 2026-07-05

Accepted baseline:

```text
branch: codex/phase-2-parent-safe-api
HEAD: 9fffc3a
tag: v0.2-p0dep02-production-staging-runtime-accepted
```

Scope: record the accepted dual-environment operating rules and future release flow. This document does not change business code, frontend, backend, package files, env files, database data, cpolar runtime, tags, pushes, or production service state.

## 1. Fixed Environment Rules

Production is the formal old-version environment. Do not use it for unaccepted feature testing.

Staging is the new-version test environment. Use it for external H5 testing, user phone acceptance, and regression checks before any production release.

Database boundaries:

```text
production database: dance-school-system
staging database: dance-school-staging
```

Staging must never connect to `dance-school-system`.

Production and staging must not share test accounts, seed scripts, or runtime env files unless the task explicitly says so and the user confirms the risk.

## 2. Current Addresses

```text
production:
https://dance-2026.vip.cpolar.cn/

staging:
https://dance-2026-staging.vip.cpolar.cn/
```

Human meaning:

```text
dance-2026 = formal old-version address
dance-2026-staging = new-version test address
```

## 3. Current Port Rules

```text
production frontend / H5 proxy: 8080
production backend: 5001

staging frontend / H5 proxy: 8081
staging backend: 5002
```

The browser-visible API path should stay same-origin:

```text
/api/...
```

The local H5 proxy decides which backend receives `/api`:

```text
production /api -> 127.0.0.1:5001
staging /api -> 127.0.0.1:5002
```

## 4. Current cpolar Rules

Production continues to use the existing `dance-2026` tunnel.

Staging uses the `dance-2026-staging` tunnel.

Current staging local target:

```text
127.0.0.1:8081
```

Do not casually restart production cpolar. If production cpolar must be restarted, treat it as a maintenance action because it can briefly interrupt the formal address.

If cpolar needs changes:

```text
check config first
backup config
do not output authtoken
keep website / production tunnel intact
validate production URL after changes
```

## 5. Future Feature Release Flow

Use this sequence for future work:

```text
Codex development
-> local verification
-> staging startup
-> staging external URL acceptance
-> user phone acceptance
-> GPT Review
-> user explicitly says passed
-> accepted commit/tag
-> decide separately whether to publish to production
```

Production release is not automatic after staging passes. It must be a separate user-confirmed task.

## 6. Forbidden Actions

Do not directly publish unaccepted new features to production.

Do not let staging connect to `dance-school-system`.

Do not copy real student data, real parent information, phone numbers, payment data, or production growth records into staging.

Do not use `git add .`.

Do not submit `PROJECT-BRAIN.md` unless the user explicitly names it.

Do not commit, tag, or push without explicit user confirmation.

Do not write real `.env`, token, secret, cpolar auth token, MongoDB credential, or password into Git.

Do not treat staging test accounts as production accounts.

## 7. Known State

Production currently returns:

```text
/api/health -> environment=development
```

This is the accepted current state because the old production service kept its previous startup mode during P0-DEP-02.

Do not treat this as a P0-DEP-02 blocker.

If production should later switch to the production runtime script, open a separate task:

```text
P0-DEP-03
Human meaning: switch formal old service to production startup mode during a maintenance window
```

Do not enter P0-DEP-03 from this close document.

## 8. Staging Test Accounts

Purpose: staging-only login and H5 acceptance.

```text
Admin email: staging-admin@example.invalid
Teacher email: staging-teacher@example.invalid
```

The default test password is documented only as a staging demo password in the seed runbook. Do not reuse it for real accounts.

Staging seed data is virtual. It must not include real students, real parents, real phone numbers, real payment records, or production classroom records.

## 9. Next Step Guidance

If continuing engineering work, all new features should first go through staging acceptance.

If publishing to production, start a separate production release or production runtime-switch task.

If returning to business features, continue the teaching-management mainline without breaking these environment boundaries.

The dual-environment rule is now part of the project operating baseline:

```text
production stays stable
staging absorbs change
accepted release bridges staging to production only after explicit user confirmation
```
