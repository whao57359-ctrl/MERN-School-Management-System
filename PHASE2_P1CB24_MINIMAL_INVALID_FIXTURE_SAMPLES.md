# Phase 2 P1-C-B-24 Minimal Invalid Fixture Samples

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb23-accepted`

Baseline commit: `904df0a docs: plan phase 2 p1cb23 negative fixture samples scope`

Scope: minimal invalid fixture sample JSON files plus this short explanation document. This round does not create a node test script, does not change validator code, does not change the validation script, does not change the positive sample fixture, and does not connect any runtime or production path.

## 1. Purpose

P1-C-B-24 adds minimal invalid local fixture sample files for future validator negative case checks.

Each invalid sample is intentionally small and focuses on one failure reason.

## 2. Added Invalid Sample Files

```text
backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.missing-required-field.sample.json
backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.bad-status.sample.json
backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.bad-date.sample.json
```

## 3. Expected Failure Reasons

| File | Expected failure reason |
|---|---|
| `classStudentScheduleSnapshot.invalid.missing-required-field.sample.json` | Missing required `classId` |
| `classStudentScheduleSnapshot.invalid.bad-status.sample.json` | Unsupported `classStatus` value `running` |
| `classStudentScheduleSnapshot.invalid.bad-date.sample.json` | Invalid `effectiveFrom` date format and invalid `startTime` format |

## 4. Explicit Non-Actions

This round does not do:

- Create a node test script.
- Change validator code.
- Change validation script code.
- Change the positive sample fixture.
- Change any existing sample fixture.
- Connect to `TrainingRecord`.
- Connect to API routes.
- Connect to Google Sheets API.
- Write CSV parser.
- Write database records.
- Change schema or package files.
- Change frontend.
- Change backend business logic.
- Build.
- Test.
- Create tag.
- Push.
- Amend commits.
- Enter P1-C-B-25.

## 5. Verification Note

Build and tests are intentionally not run in this round. The change only adds local invalid fixture sample inputs and a short docs note; execution checks are deferred to a later phase.
