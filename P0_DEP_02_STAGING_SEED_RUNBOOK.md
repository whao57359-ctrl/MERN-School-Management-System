# P0-DEP-02 Staging Seed Runbook

Date: 2026-07-05

Scope: seed only the local staging database `dance-school-staging` with virtual demo data. Do not use production data, real student names, phone numbers, parent information, or real credentials.

## Seed Command

Run from the repo root:

```bash
NODE_ENV=staging \
MONGO_URL=mongodb://127.0.0.1:27017/dance-school-staging \
STAGING_DEMO_SEED_CONFIRM=seed-staging-demo-data \
node backend/scripts/seedStagingDemoData.js
```

Optional test password override:

```bash
STAGING_DEMO_PASSWORD='your-staging-only-test-password'
```

## Demo Accounts

```text
Admin email: staging-admin@example.invalid
Teacher email: staging-teacher@example.invalid
Default password: Staging-Demo-2026!
```

## Safety Guards

The script refuses to run unless:

- `NODE_ENV=staging`
- `STAGING_DEMO_SEED_CONFIRM=seed-staging-demo-data`
- `MONGO_URL` contains `dance-school-staging`
- `MONGO_URL` does not contain `dance-school-system`, `production`, or `prod`
- the connected MongoDB database name is exactly `dance-school-staging`

## Expected Demo Data

```text
1 admin
1 teacher
1 dance class
3 virtual students
1 skill category
1 virtual dance action
1 virtual student progress record
```

The script is idempotent. It upserts by demo email, class name, student name plus class, and demo action keys.
