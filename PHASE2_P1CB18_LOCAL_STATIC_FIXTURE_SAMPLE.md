# Phase 2 P1-C-B-18 Local Static Fixture Sample

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb17-accepted`

Baseline commit: `93bcbf4 docs: review phase 2 p1cb17 fixture file shape`

Scope: static fixture sample and docs only. This round creates a local sample fixture file and this explanation document. It does not connect the fixture to any runtime path, does not read the fixture, does not write a parser, does not connect Google Sheets API, and does not change `TrainingRecord`.

## 1. Purpose

P1-C-B-18 creates a local static fixture sample for future `ClassStudentScheduleSnapshot` planning.

The fixture gives later parser or fact-source work a stable, readable sample shape without using production data or real student privacy.

This round is not an implementation of external fact source reading.

## 2. Fixture File

Created fixture path:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

The file is a JSON array with 4 fictional少儿拉丁课堂学生排课快照 records.

Each record uses stable, readable fields:

```text
snapshotId
classId
className
classStatus
studentId
studentName
studentStatus
weekday
startTime
endTime
courseType
danceStyle
level
teacherId
teacherName
effectiveFrom
effectiveTo
source
notes
```

## 3. Data Rules

The fixture uses only fictional sample data.

It does not contain:

- Real student privacy.
- Real phone numbers.
- Real addresses.
- Real guardian information.
- Production data.
- Database connection information.
- API keys.
- Google Sheets IDs.

Value rules:

| Field | Rule |
|---|---|
| `classStatus` | `active`, `paused`, or `closed` |
| `studentStatus` | `active`, `paused`, or `withdrawn` |
| `weekday` | `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday`, or `sunday` |
| `source` | `local_static_fixture` |
| `effectiveFrom` / `effectiveTo` | `YYYY-MM-DD` |
| `startTime` / `endTime` | `HH:mm` |

## 4. Runtime Boundary

This round does not connect the fixture to runtime logic.

It does not:

- Read the fixture from backend code.
- Read the fixture from frontend code.
- Add API routes.
- Add database writes.
- Add parser logic.
- Add Google Sheets integration.
- Change `TrainingRecord`.

The fixture is a local static sample only. It is not a long-term data source, not a production import format, not a database schema, and not a public API contract.

## 5. Explicit Non-Actions

This round does not do:

- Change frontend code.
- Change backend business logic.
- Change API.
- Change schema.
- Change package files.
- Install dependencies.
- Change `TrainingRecord`.
- Change `danceClass` schema.
- Change `sclass`.
- Change Attendance.
- Write CSV parser.
- Connect Google Sheets API.
- Create real CSV files.
- Run database migrations.
- Build permission systems.
- Build billing systems.
- Build class package systems.
- Build parent-side features.
- Build mini program features.
- Push.
- Create tags.
- Amend commits.

## 6. P1-C-B-19 Suggestion

P1-C-B-19 may review how a future fact-source reader should validate this fixture shape before any runtime integration.

Possible P1-C-B-19 directions:

- Add a docs-only validation checklist for this JSON shape.
- Plan a future parser boundary without writing parser code.
- Define how invalid rows should be reported before they ever reach `TrainingRecord`.
- Confirm whether `studentStatus=withdrawn` should map to hidden candidate behavior before implementation.

P1-C-B-19 should still not connect Google Sheets API, CSV import, backend routes, schema changes, or `TrainingRecord` unless a later task explicitly approves that scope.

## 7. Acceptance Criteria

P1-C-B-18 can pass review only if:

- It creates only `backend/fixtures/classStudentScheduleSnapshot.sample.json` and this document.
- The fixture is a JSON array.
- The fixture contains 3 to 5 fictional records.
- The fixture records describe少儿拉丁课堂学生排课快照.
- The fixture uses stable, readable fields for later parser or fact-source planning.
- The fixture contains no real student privacy, phone numbers, addresses, guardian data, production data, database connection information, API keys, or Google Sheets IDs.
- This round does not connect the fixture to runtime logic.
- This round does not change frontend, backend business logic, API, schema, package files, `TrainingRecord`, Attendance, or Take Attendance.
- This round does not build, test, push, create a tag, or amend a commit.

## 8. Verification Note

Build and tests are intentionally not run in this round because the change is static fixture plus docs only, with no runtime code path connected.
