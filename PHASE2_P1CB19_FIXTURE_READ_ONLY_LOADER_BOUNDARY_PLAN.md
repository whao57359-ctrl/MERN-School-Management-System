# Phase 2 P1-C-B-19 Fixture Read-Only Loader Boundary Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb18-accepted`

Baseline commit: `6077bc1 docs: add phase 2 p1cb18 local static fixture sample`

Scope: docs-only boundary plan. This round plans the boundary for a future read-only local fixture loader. It does not implement a loader, does not read the fixture at runtime, does not write a parser, does not connect Google Sheets API, does not change `TrainingRecord`, and does not change backend business logic, frontend, API, schema, or package files.

## 1. Purpose

P1-C-B-19 defines what a future read-only loader may and may not do with:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

The goal is to keep the next implementation step small and reviewable before any runtime code touches the fixture.

This round is planning only.

## 2. Source Documents

This plan inherits and must stay consistent with:

```text
PHASE2_P1CB17_FIXTURE_FILE_SHAPE_REVIEW.md
PHASE2_P1CB18_LOCAL_STATIC_FIXTURE_SAMPLE.md
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

Inherited boundaries:

- The fixture is local static sample data only.
- The fixture is not a long-term data source.
- The fixture is not a production import format.
- The fixture is not a database schema.
- The fixture is not a public API contract.
- The fixture must not become required for submitting a training record.

## 3. Future Loader Goal

A future read-only loader may only prove that the local fixture file can be safely loaded and validated as structured `ClassStudentScheduleSnapshot` sample data.

Allowed future loader responsibilities:

- Read the local JSON fixture file from a fixed local path.
- Confirm the root value is a JSON array.
- Confirm each row has required fields.
- Confirm enum, date, and time values match the documented rules.
- Return normalized in-memory objects for later review.
- Report invalid rows without mutating source data.

The future loader must remain read-only.

## 4. Required Row Shape

Future validation should treat these fields as required:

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
```

`notes` may remain optional and manual-reference-only.

The future loader must not silently accept undocumented fields as production schema. Extra fields may be reported as warnings until a later planning document explicitly approves them.

## 5. Value Rules

Future validation should use the P1-C-B-18 fixture rules:

| Field | Allowed values or format |
|---|---|
| `classStatus` | `active`, `paused`, `closed` |
| `studentStatus` | `active`, `paused`, `withdrawn` |
| `weekday` | `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday`, `sunday` |
| `source` | `local_static_fixture` |
| `effectiveFrom` / `effectiveTo` | `YYYY-MM-DD` |
| `startTime` / `endTime` | `HH:mm` |

If a future task needs to map `withdrawn` to the older P1-C-B-17 `dropped` status, that mapping must be planned explicitly before implementation.

## 6. Read-Only Failure Handling

Future loader behavior should use these categories:

```text
valid row
warning
invalid row
fixture unreadable
fallback to no fixture data
```

Suggested handling:

| Situation | Future handling |
|---|---|
| Fixture file missing | fallback to no fixture data |
| Fixture file unreadable | fixture unreadable; fallback to no fixture data |
| Root value is not an array | invalid fixture; fallback to no fixture data |
| Empty array | valid empty fixture; fallback to manual workflow |
| Missing required field | invalid row |
| Empty required field | invalid row |
| Illegal enum | invalid row |
| Illegal date | invalid row |
| Illegal time | invalid row |
| Extra undocumented field | warning |
| `effectiveFrom` is after `effectiveTo` | invalid row |

Invalid rows must not be auto-fixed, guessed, deleted, written back, or inserted into any database.

## 7. Runtime Boundary

The future read-only loader, if implemented later, must not:

- Connect to `TrainingRecord`.
- Prefill teacher-facing fields.
- Change candidate lists.
- Add backend API routes.
- Add frontend imports.
- Write to database.
- Write to cache.
- Create migrations.
- Call Google Sheets.
- Parse CSV.
- Depend on Attendance or Take Attendance.

The loader should be treated as a local verification helper only until a later approved task explicitly connects it to a runtime path.

## 8. Privacy And Data Boundary

The future loader must preserve P1-C-B-18 sample-data boundaries.

It must not introduce or require:

- Real student names.
- Real phone numbers.
- Real addresses.
- Real guardian information.
- Production data.
- Database connection information.
- API keys.
- Google Sheets IDs.

If future sample data needs contact or guardian context, it must use clearly fictional placeholders and stay out of growth report content.

## 9. Explicit Non-Actions

This round does not do:

- Implement a loader.
- Read the fixture from code.
- Write parser code.
- Connect Google Sheets API.
- Create CSV files.
- Add backend routes.
- Add frontend code.
- Change `TrainingRecord`.
- Change API.
- Change schema.
- Change package files.
- Install dependencies.
- Change Attendance.
- Change Take Attendance.
- Build.
- Test.
- Push.
- Create tag.
- Enter P1-C-B-20 implementation.

This round only allows adding:

```text
PHASE2_P1CB19_FIXTURE_READ_ONLY_LOADER_BOUNDARY_PLAN.md
```

## 10. P1-C-B-20 Suggestion

P1-C-B-20 may implement a tiny local read-only fixture validation helper only if a later task explicitly approves code changes and restates the allowed files.

Suggested P1-C-B-20 boundary:

- Read `backend/fixtures/classStudentScheduleSnapshot.sample.json`.
- Validate shape and values in memory.
- Print or return validation results for developer review.
- Do not connect to `TrainingRecord`.
- Do not expose an API.
- Do not write database records.
- Do not connect Google Sheets API or CSV import.

## 11. Docs-Only Acceptance Criteria

P1-C-B-19 can pass review only if:

- It adds only this Markdown document.
- It keeps the task docs-only.
- It defines the future read-only loader goal.
- It defines required row fields and value rules.
- It defines failure handling without mutation.
- It keeps the loader disconnected from runtime paths.
- It preserves privacy and sample-data boundaries.
- It does not change frontend, backend business logic, API, schema, package files, `TrainingRecord`, Attendance, or Take Attendance.
- It does not build, test, push, create a tag, or amend commits.

## 12. Verification Note

Build and tests are intentionally not run in this round because the change is docs-only.
