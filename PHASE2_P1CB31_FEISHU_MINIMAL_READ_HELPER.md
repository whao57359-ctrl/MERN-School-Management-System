# Phase 2 P1-C-B-31 Feishu Minimal Read Helper

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb30-accepted`

Scope: minimal backend-only implementation. This round adds a read-only Feishu Bitable helper, a mapper, and a local smoke script. It does not connect frontend pages, write Mongo, generate `LessonSnapshot`, change schemas, change packages, edit `.env`, push, tag, or enter P1-C-B-32.

## Files Added

```text
backend/config/feishuConfig.js
backend/services/feishuBitableService.js
backend/services/feishuFactSourceMapper.js
backend/scripts/smokeFeishuFactSource.js
```

## Environment Variables

The helper reads these variable names only. Real values must stay outside committed files.

```text
FEISHU_APP_ID
FEISHU_APP_SECRET
FEISHU_BITABLE_APP_TOKEN
FEISHU_STUDENTS_TABLE_ID
FEISHU_CLASSES_TABLE_ID
FEISHU_ENROLLMENTS_TABLE_ID
FEISHU_CLASS_SCHEDULE_TABLE_ID
```

## Current Capability

- `feishuConfig` validates required env var names and reports missing names without printing secrets.
- `feishuBitableService` gets a tenant access token and reads Bitable records with pagination.
- `feishuFactSourceMapper` normalizes records into `students`, `classes`, `enrollments`, and `classSchedule`.
- `smokeFeishuFactSource` prints counts and a small redacted preview. If env vars are missing, it exits gracefully after listing the missing variable names.

## Explicit Non-Goals

- No frontend integration.
- No `TeacherHomePage`, `TeacherClassDetails`, or `TrainingRecord` changes.
- No Mongo writes or schema changes.
- No `LessonSnapshot` generation.
- No automatic sync job.
- No Feishu write API.
- No real secret committed or printed.
