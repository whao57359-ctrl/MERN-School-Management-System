# Phase 2 P1-C-B-25 Local Invalid Fixture Validation Entry Scope Judgment

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb24-accepted`

Baseline commit: `258bc2e test: add phase 2 p1cb24 minimal invalid fixture samples`

Scope: docs-only pre-implementation boundary design. This round only judges the next validation entry layer. It does not create a node test script, does not modify the validation script, does not modify the validator/helper, does not modify fixture JSON files, and does not connect any external or production system.

## 1. Purpose

P1-C-B-25 decides whether the project is ready to move from invalid fixture sample files into an execution entry.

This round deliberately separates scope judgment from implementation so the project does not slide from local fixture samples directly into runtime test scripts, validator behavior changes, or production wiring.

## 2. Current Baseline

Current accepted baseline:

```text
v0.2-phase2-p1cb24-accepted
258bc2e test: add phase 2 p1cb24 minimal invalid fixture samples
```

Existing invalid fixture samples:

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

## 3. Node Test Script Judgment

Decision:

```text
NOT YET ALLOWED
```

Reason:

- Invalid fixture samples exist, but the execution-layer contract is not defined.
- There is no unified validation entry abstraction for running positive and negative fixtures consistently.
- Creating a node test script now would prematurely bind the runtime shape and make later refactoring more expensive.
- The next step should define the test plan and validation entry design before any executable test script exists.

## 4. Validation Script Modification Judgment

Decision:

```text
NOT ALLOWED
```

Reason:

- The current validation script has not entered a negative-case closed-loop verification stage.
- Modifying it would be a behavior-layer change.
- Behavior-layer changes should be based on planned execution design and actual negative run results, not on fixture existence alone.

## 5. Validator / Helper Modification Judgment

Decision:

```text
NOT ALLOWED (DEFERRED)
```

Rule:

- Validator/helper changes are only allowed after a test plan and execution design exist.
- A change requires a concrete negative execution result showing a systematic failure or confirmed defect.
- Current stage prohibits validator structure changes, field-rule rewrites, normalization changes, and helper API changes.

## 6. Test Plan Document Judgment

Decision:

```text
ALLOWED + RECOMMENDED NEXT STEP
```

Reason:

- Current stage needs TEST PLAN FIRST.
- P1-C-B-24 created input seeds, but not an execution contract.
- A docs-only test plan can define validation entry shape without locking in runtime implementation too early.
- A test plan can also decide how positive fixture, negative fixture samples, expected errors, and output summaries should be compared.

## 7. External System Isolation

Decision:

```text
FULL ISOLATION MAINTAINED
```

Required boundary:

```text
TrainingRecord: NO
API: NO
Google Sheets: NO
CSV/DB: NO
schema/package: NO
frontend/backend logic: NO
```

The validation work must remain local, developer-facing, and disconnected from production or teacher-facing workflows.

## 8. Invalid Fixture Samples Status

Decision:

```text
KEEP AS STATIC INPUT SEEDS
```

Meaning:

- Invalid fixture samples remain input material.
- They do not become execution drivers yet.
- They do not define validator behavior by themselves.
- They do not become production data, runtime configuration, or API payloads.

## 9. Validator Adjustment Strategy

Decision:

```text
DEFER UNTIL NEGATIVE EXECUTION RESULTS EXIST
```

Required sequence:

```text
test plan / execution design
negative execution result
confirmed failure pattern
separate validator fix task
```

Validator changes must not be bundled with test plan creation or test script creation unless a later task explicitly narrows and approves that behavior-layer change.

## 10. P1-C-B-26 Recommended Path

```text
NEXT=P1-C-B-26_TEST_PLAN_LAYER
```

Allowed in P1-C-B-26:

- Docs-only test plan design.
- Validation entry structure draft.
- Positive fixture and invalid fixture case matrix.
- Expected output contract.
- Decision points for future executable node script.

Forbidden in P1-C-B-26:

- Runtime execution.
- Node test script implementation.
- Validator modification.
- Validation script modification.
- Production chain integration.

## 11. Explicit Non-Actions

This round does not do:

- Create node test script.
- Modify validation script.
- Modify validator/helper.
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
- Build permission systems.
- Build billing systems.
- Build class package systems.
- Build parent-side features.
- Build mini program features.

This round only allows adding:

```text
PHASE2_P1CB25_LOCAL_INVALID_FIXTURE_VALIDATION_ENTRY_SCOPE_JUDGMENT.md
```

## 12. Acceptance Criteria

P1-C-B-25 can pass review only if:

- It adds only this Markdown document.
- It does not create a node test script.
- It does not modify validator/helper/script files.
- It does not modify fixture JSON files.
- It does not connect `TrainingRecord`, API, Google Sheets, CSV, database, schema, package, frontend, or backend business logic.
- It keeps invalid fixture samples as static input seeds.
- It clearly states all required judgments.
- It records a clear final decision.
- It records `NEXT=P1-C-B-26_TEST_PLAN_LAYER`.
- It does not build, test, tag, push, or amend commits.

## 13. Final Decision

```text
FINAL_DECISION=ALLOW_TEST_PLAN_DOC_ONLY_NEXT
```

Reason:

P1-C-B-24 created local invalid fixture input seeds, but the project still lacks a validation entry contract. The safest next phase is a docs-only test plan layer that defines the execution design before any node test script, validation script change, or validator/helper adjustment.

## 14. Verification Note

Build and tests are intentionally not run in this round because the change is docs-only.
