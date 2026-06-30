# Phase 2 P1-C-B-22 Fixture Validator Negative Cases Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb21-accepted`

Baseline commit: `52325d6 feat: add phase 2 p1cb21 fixture validation helper`

Scope: docs-only negative cases plan. This round only plans negative fixture sample categories for the existing local validation helper. It does not change the validator, validation script, sample fixture, runtime code, API, schema, package files, or production paths.

## 1. Purpose

P1-C-B-22 plans the smallest useful set of negative fixture cases before creating invalid sample files.

The goal is to make P1-C-B-23 narrow: create minimal invalid fixture samples only, without mixing sample creation, test script creation, and validator changes in one task.

## 2. Current Baseline

Current helper files:

```text
backend/utils/classStudentScheduleSnapshotFixtureValidator.js
backend/scripts/validateClassStudentScheduleSnapshotFixture.js
```

Current positive fixture:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

Current validation result from P1-C-B-21:

```text
ok: true
totalRecords: 4
validRecords: 4
errors: []
warnings: []
duplicateSnapshotIds: []
```

This P1-C-B-22 round does not rerun the validator and does not read the fixture.

## 3. Why Negative Cases Should Come Next

P1-C-B-21 already created the minimal isolated validator and local script.

The next low-risk step should not be production integration. It should verify the validator's failure boundaries through planned negative samples:

- Invalid root shape.
- Missing required fields.
- Unknown enum values.
- Invalid date values.
- Invalid time values.
- Duplicate `snapshotId`.
- Non-object records.
- Invalid JSON at script level.
- Missing fixture file at script level.

Planning these categories first prevents the next implementation task from becoming a mixed task that changes samples, tests, validator behavior, and production wiring at the same time.

## 4. Negative Fixture Sample Categories

P1-C-B-23 may create a small set of invalid fixture sample files if explicitly approved.

Recommended sample categories:

| Category | Purpose | Expected validator signal |
|---|---|---|
| `records_not_array` | Root JSON value is not an array | `ok=false`, `records_not_array` |
| `record_not_object` | Array contains `null`, string, number, or nested array | `ok=false`, `record_not_object` |
| `missing_required_field` | One row misses `snapshotId`, `classId`, `className`, `studentId`, or `studentName` | `ok=false`, `missing_required_field` |
| `unknown_enum` | One row uses unsupported `classStatus`, `studentStatus`, or `weekday` | `ok=false`, `unknown_enum` |
| `invalid_date` | `effectiveFrom` or `effectiveTo` does not use `YYYY-MM-DD` | `ok=false`, `invalid_date` |
| `invalid_time` | `startTime` or `endTime` does not use `HH:mm` | `ok=false`, `invalid_time` |
| `duplicate_snapshot_id` | Two rows share one `snapshotId` | `ok=false`, `duplicate_snapshot_id`, duplicate summary populated |
| `invalid_json` | File contains malformed JSON | script-level `invalid_json` result |
| `fixture_missing` | Script points to a missing file or future helper is passed a missing path | script-level `fixture_missing` result |

## 5. P1-C-B-23 Allowed File Candidates

If P1-C-B-23 creates negative samples, allowed files should be restated explicitly before implementation.

Suggested candidate files:

```text
backend/fixtures/classStudentScheduleSnapshot.invalid.recordsNotArray.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.recordNotObject.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.missingRequired.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.unknownEnum.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.invalidDateTime.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.duplicateSnapshotId.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.malformedJson.sample.json
PHASE2_P1CB23_FIXTURE_VALIDATOR_NEGATIVE_SAMPLES.md
```

P1-C-B-22 creates none of these files.

To keep P1-C-B-23 small, it may choose fewer than all candidate files. The preferred first batch is:

```text
missingRequired
unknownEnum
invalidDateTime
duplicateSnapshotId
```

Malformed JSON and missing fixture behavior can be planned separately if creating malformed files would complicate review.

## 6. Expected Output Boundaries

Future negative sample checks should keep output local and developer-readable.

Expected result fields:

```text
ok
source
totalRecords
validRecords
errors
warnings
summary.duplicateSnapshotIds
summary.enumValidation
```

Negative sample checks must not produce API responses, database writes, frontend payloads, teacher-facing copy, or report content.

## 7. Validator Change Boundary

P1-C-B-23 should prefer creating negative samples without changing validator behavior.

Validator changes should be deferred unless a negative sample reveals a confirmed defect in the P1-C-B-21 helper.

If a defect is found later, it should become a separate small task with:

- One explicit failing case.
- One validator fix.
- One local verification command.
- No production wiring.

## 8. Runtime And Integration Prohibitions

Negative samples must not connect to:

- `TrainingRecord`.
- Backend routes.
- Frontend code.
- Database writes.
- API responses.
- Google Sheets API.
- CSV parser.
- Schema migrations.
- Package changes.
- Attendance.
- Take Attendance.

They must not change the current positive fixture:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

## 9. Explicit Non-Actions

This round does not do:

- Change validator code.
- Change validation script code.
- Change the positive sample fixture.
- Create invalid fixture samples.
- Create a test script.
- Run build.
- Run tests.
- Create tag.
- Push.
- Change frontend.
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

This round only allows adding:

```text
PHASE2_P1CB22_FIXTURE_VALIDATOR_NEGATIVE_CASES_PLAN.md
```

## 10. P1-C-B-23 Suggestion

P1-C-B-23 may create minimal invalid fixture sample files only if explicitly approved.

Recommended boundary:

- Create a small number of invalid fixture sample files.
- Keep every sample fictional and local.
- Do not change validator behavior.
- Do not create a test runner yet.
- Do not connect to production paths.
- Do not build or push.

Node test scripts can be deferred to a later phase after negative sample files exist and are reviewed.

## 11. Acceptance Criteria

P1-C-B-22 can pass review only if:

- It adds only this Markdown document.
- It keeps the task docs-only.
- It plans negative fixture categories.
- It does not change validator or validation script code.
- It does not change the positive fixture sample.
- It does not create invalid fixture sample files.
- It does not create test scripts.
- It keeps all production and runtime integration prohibited.
- It records a final decision for the next phase.
- It does not build, test, tag, push, or amend commits.

## 12. Final Decision

```text
FINAL_DECISION=ALLOW_NEGATIVE_FIXTURE_SAMPLES_NEXT
```

Reason:

P1-C-B-21 already has the minimal validator/helper and validation script. The next natural low-risk step is to plan negative categories first, then allow P1-C-B-23 to create minimal invalid fixture samples. Node test script work should stay deferred to avoid mixing sample files, test scripts, and validator adjustments in one task.

## 13. Verification Note

Build and tests are intentionally not run in this round because the change is docs-only.
