# Phase 2 P1-C-B-26 Invalid Fixture Execution Entry Test Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `9793ea3 docs: scope judgment for local invalid fixture validation entry (p1cb25)`

Scope: docs-only test plan abstraction. This round defines how invalid fixture validation should be described before any executable node test script exists. It does not create scripts, does not modify validator/helper/script files, does not modify fixture JSON files, and does not connect any runtime, API, database, or frontend path.

## 1. Purpose

P1-C-B-26 defines a test plan layer for invalid fixture execution entry.

The goal is not to run validation. The goal is to describe the future execution contract clearly enough that P1-C-B-27 can make a separate runtime execution design judgment.

## 2. Current Inputs

Positive fixture:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

Invalid fixture seeds:

```text
backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.missing-required-field.sample.json
backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.bad-status.sample.json
backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.bad-date.sample.json
```

Existing validation files:

```text
backend/utils/classStudentScheduleSnapshotFixtureValidator.js
backend/scripts/validateClassStudentScheduleSnapshotFixture.js
```

This round does not read, execute, or modify those files.

## 3. Descriptive Execution Model

Invalid fixtures should first be described as test cases, not executed as runtime tests.

A descriptive execution entry should answer:

- Which fixture file is the input?
- What result is expected?
- Which error code or category should appear?
- Is the expected failure row-level or file-level?
- Should the output be considered local developer evidence only?

This makes the test layer auditable before any node script is written.

## 4. Validation Entry Abstraction

A future validation entry abstraction is needed before implementing a node test script.

Draft abstraction:

```text
validation entry = fixture path + expected result + expected issue codes + isolation boundary
```

The entry abstraction should remain independent from:

- `TrainingRecord`.
- Backend routes.
- Frontend imports.
- Database state.
- Google Sheets.
- CSV parser.
- Package scripts.

## 5. Test Mapping Schema Draft

Future docs or scripts may use a mapping shape like:

```text
caseId
fixturePath
caseType
expectedOk
expectedErrorCodes
expectedWarningCodes
expectedDuplicateSnapshotIds
notes
```

This is only a schema draft for planning. P1-C-B-26 does not create a mapping file and does not implement this schema in code.

## 6. Fixture Case Matrix

| Case ID | Fixture path | Expected result | Expected issue |
|---|---|---|---|
| `positive_sample_valid` | `backend/fixtures/classStudentScheduleSnapshot.sample.json` | `ok=true` | No errors |
| `negative_missing_required` | `backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.missing-required-field.sample.json` | `ok=false` | `missing_required_field` for `classId` |
| `negative_bad_status` | `backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.bad-status.sample.json` | `ok=false` | `unknown_enum` for `classStatus=running` |
| `negative_bad_date_time` | `backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.bad-date.sample.json` | `ok=false` | `invalid_date` for `effectiveFrom`; `invalid_time` for `startTime` |

This matrix is descriptive only. It is not executable in this round.

## 7. Expected Output Contract

Future executable validation should compare only local developer-readable result fields:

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

It must not produce:

- API responses.
- Database writes.
- Frontend payloads.
- Teacher-facing copy.
- Growth report content.
- Production telemetry.

## 8. Node Test Script Judgment

Current judgment:

```text
NOT IMPLEMENTED IN P1-C-B-26
```

Future node test script definition may be considered only after this test plan is reviewed.

P1-C-B-27 may discuss runtime execution design, but it still requires secondary gating before code is written.

## 9. P1-C-B-27 Expected Direction

P1-C-B-27 may be:

```text
runtime execution design (node test script definition)
```

Required gating:

- Decide whether a node test script is allowed.
- Decide exact allowed file path before implementation.
- Decide whether the script reads multiple fixture files or a mapping table.
- Decide whether the script imports the existing validator directly.
- Keep validator/helper changes deferred unless negative execution results later show a confirmed defect.

P1-C-B-27 must still not automatically implement a node test script unless the task explicitly approves implementation.

## 10. Runtime And Integration Prohibitions

This plan keeps full isolation:

```text
TrainingRecord: NO
API: NO
Google Sheets: NO
CSV/DB: NO
schema/package: NO
frontend/backend logic: NO
```

The validation plan remains local, developer-facing, and disconnected from production workflows.

## 11. Explicit Non-Actions

This round does not do:

- Create any script.
- Modify validator/helper.
- Modify validation script.
- Modify positive fixture JSON.
- Modify invalid fixture JSON.
- Run validator.
- Run node tests.
- Build.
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
- Write database records.
- Enter runtime implementation.

This round only allows adding:

```text
PHASE2_P1CB26_INVALID_FIXTURE_EXECUTION_ENTRY_TEST_PLAN.md
```

## 12. Acceptance Criteria

P1-C-B-26 can pass review only if:

- It adds only this Markdown document.
- It does not create any script.
- It does not modify validator/helper/script/fixture files.
- It does not connect external systems.
- It does not introduce runtime implementation.
- It defines only test plan abstraction.
- It clearly states that future node test script implementation is forbidden in this round.
- It records a clear final decision.
- It does not build, test, tag, push, or amend commits.

## 13. Final Decision

```text
FINAL_DECISION=ALLOW_DESCRIPTIVE_TEST_PLAN_ONLY
```

Reason:

The project has positive and invalid fixture inputs, but it still needs a stable descriptive execution contract before runtime test script design. P1-C-B-26 should stop at test plan abstraction.

## 14. Status

```text
REVIEW_MODE=PASSABLE
NEXT=P1-C-B-26_EXEC_TEST_PLAN_DOC_ONLY
```

## 15. Verification Note

Build and tests are intentionally not run in this round because the change is docs-only.
