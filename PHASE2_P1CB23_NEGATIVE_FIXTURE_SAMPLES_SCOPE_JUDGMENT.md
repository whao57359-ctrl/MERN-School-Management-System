# Phase 2 P1-C-B-23 Negative Fixture Samples Scope Judgment

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb22-accepted`

Baseline commit: `b6ab4e5 docs: plan phase 2 p1cb22 fixture validator negative cases`

Scope: docs-only scope judgment. This round only decides whether P1-C-B-24 may create minimal invalid fixture sample JSON files. It does not create invalid fixture samples, does not create a node test script, does not change the validator, does not change the validation script, and does not change the positive sample fixture.

## 1. Purpose

P1-C-B-23 answers one question:

```text
Should P1-C-B-24 be allowed to create minimal invalid fixture sample JSON files?
```

This judgment keeps the work split into small phases:

```text
P1-C-B-23: docs-only scope judgment
P1-C-B-24: minimal invalid fixture sample JSON files only, if approved
Later: separate judgment for node test script
Later: separate judgment for validator adjustment, only if needed
```

## 2. Current Baseline

Current accepted baseline:

```text
v0.2-phase2-p1cb22-accepted
b6ab4e5 docs: plan phase 2 p1cb22 fixture validator negative cases
```

Existing positive fixture:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

Existing helper files:

```text
backend/utils/classStudentScheduleSnapshotFixtureValidator.js
backend/scripts/validateClassStudentScheduleSnapshotFixture.js
```

This round does not read, execute, or modify those files.

## 3. Scope Judgment

P1-C-B-24 should be allowed to create a minimal set of invalid fixture sample JSON files.

Reason:

- P1-C-B-21 already introduced an isolated local validation helper.
- P1-C-B-22 already planned negative fixture categories.
- The safest next step is to create small invalid sample files before adding any node test script or changing validator behavior.
- Invalid samples make future verification concrete while still staying disconnected from production paths.

Risk control:

- Do not create a test runner in the same round.
- Do not adjust validator behavior in the same round.
- Do not change the positive fixture.
- Do not connect invalid samples to runtime code.

## 4. P1-C-B-24 Allowed Output

P1-C-B-24 may create only minimal invalid fixture sample JSON files and, if explicitly requested, one short docs note describing them.

Recommended first batch:

```text
backend/fixtures/classStudentScheduleSnapshot.invalid.missingRequired.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.unknownEnum.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.invalidDateTime.sample.json
backend/fixtures/classStudentScheduleSnapshot.invalid.duplicateSnapshotId.sample.json
```

These samples should be enough to cover the most important row-level validator failures without mixing in malformed JSON or missing-file behavior.

## 5. Deferred Negative Cases

The following cases should remain deferred unless P1-C-B-24 explicitly narrows scope further:

```text
records_not_array
record_not_object
malformed JSON
missing fixture file
```

Reason:

- `records_not_array` and `record_not_object` may require special sample shape discussion.
- Malformed JSON can complicate review because it is intentionally not parseable.
- Missing fixture behavior is better tested through a script-level scenario, not by creating a file.

## 6. P1-C-B-24 File Boundary

P1-C-B-24 must not modify existing files.

It may only add new invalid sample files under:

```text
backend/fixtures/
```

It must not modify:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
backend/utils/classStudentScheduleSnapshotFixtureValidator.js
backend/scripts/validateClassStudentScheduleSnapshotFixture.js
package.json
package-lock.json
```

If P1-C-B-24 needs a documentation file, the task must explicitly name it before execution.

## 7. Data Boundary

Invalid samples must remain local and fictional.

They must not contain:

- Real student names.
- Real phone numbers.
- Real addresses.
- Real guardian information.
- Production data.
- Database connection information.
- API keys.
- Google Sheets IDs.

They should reuse clearly fictional names and sample identifiers.

## 8. Runtime And Integration Prohibitions

P1-C-B-24 must not connect invalid samples to:

- `TrainingRecord`.
- Backend routes.
- Frontend code.
- Database reads or writes.
- API responses.
- Google Sheets API.
- CSV parser.
- Schema migrations.
- Package scripts.
- Attendance.
- Take Attendance.

Invalid samples are local review artifacts only.

## 9. Node Test Script Boundary

Node test script work should remain deferred.

P1-C-B-24 should not create:

```text
backend/scripts/testClassStudentScheduleSnapshotFixtureValidator.js
backend/scripts/runFixtureValidatorNegativeCases.js
```

After invalid sample files exist, a later phase may judge whether a local node test script is worth adding.

## 10. Validator Adjustment Boundary

Validator changes should remain deferred.

P1-C-B-24 should not modify:

```text
backend/utils/classStudentScheduleSnapshotFixtureValidator.js
```

If future negative samples expose a confirmed validator defect, that fix should be a separate narrow task with exactly one failing case and one local verification command.

## 11. Explicit Non-Actions

This round does not do:

- Create invalid fixture samples.
- Create node test script.
- Change validator.
- Change validation script.
- Change positive sample fixture.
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
- Create real CSV files.
- Run database migrations.
- Build permission systems.
- Build billing systems.
- Build class package systems.
- Build parent-side features.
- Build mini program features.

This round only allows adding:

```text
PHASE2_P1CB23_NEGATIVE_FIXTURE_SAMPLES_SCOPE_JUDGMENT.md
```

## 12. Acceptance Criteria

P1-C-B-23 can pass review only if:

- It adds only this Markdown document.
- It keeps the task docs-only.
- It decides whether P1-C-B-24 may create minimal invalid fixture sample JSON files.
- It does not create invalid fixture samples.
- It does not create a node test script.
- It does not change validator or validation script code.
- It does not change the positive sample fixture.
- It keeps `TrainingRecord`, API, Google Sheets, database, schema, package, frontend, and production paths disconnected.
- It does not build, test, tag, push, or amend commits.

## 13. Final Decision

```text
FINAL_DECISION=ALLOW_MINIMAL_INVALID_FIXTURE_SAMPLES_NEXT
```

Reason:

The safest next phase is to add a small number of invalid fixture sample JSON files only. Test scripts and validator adjustments should remain separate later judgments to avoid mixing samples, execution logic, and behavior changes in one task.

## 14. Verification Note

Build and tests are intentionally not run in this round because the change is docs-only.
