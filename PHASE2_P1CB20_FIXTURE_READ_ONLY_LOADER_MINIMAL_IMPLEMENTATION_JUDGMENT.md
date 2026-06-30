# Phase 2 P1-C-B-20 Fixture Read-Only Loader Minimal Implementation Judgment

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb19-accepted`

Baseline commit: `5e9307d docs: plan phase 2 p1cb19 fixture read-only loader`

Scope: docs-only implementation judgment. This round decides whether a future minimal read-only fixture loader / validation helper is worth implementing. It does not write loader code, does not write validation helper code, does not read the fixture, does not create implementation files, does not connect `TrainingRecord`, and does not change frontend, backend business logic, API, schema, or package files.

## 1. Judgment Goal

P1-C-B-20 answers one question:

```text
Should the project allow a next-round minimal read-only helper that validates the local fixture sample?
```

This judgment is intentionally separate from implementation. It exists to prevent P1-C-B-20 from turning into a production integration step.

## 2. Current Baseline And Fixture Path

Current baseline:

```text
v0.2-phase2-p1cb19-accepted
5e9307d docs: plan phase 2 p1cb19 fixture read-only loader
```

Fixture input path for future work:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

This round does not open, parse, validate, or read that fixture file.

## 3. Is Minimal Implementation Worth Allowing?

Judgment: a future minimal helper is worth allowing, but only as a local read-only developer validation helper.

Reason:

- P1-C-B-18 created a static sample fixture.
- P1-C-B-19 defined read-only loader boundaries.
- A tiny helper can validate shape, enum values, duplicate IDs, and row counts before any runtime integration is discussed.
- The helper can reduce risk before parser, API, Google Sheets, or `TrainingRecord` work.

Risk:

- If the helper is connected to runtime paths too early, it may accidentally become a production fact source.
- If it writes data, normalizes invalid rows, or feeds `TrainingRecord`, it would break the P1-C-B-19 boundary.

Therefore, the next step may be allowed only if it stays a local minimal helper.

## 4. Loader / Validation Helper Responsibility Split

Future work should keep responsibilities separated:

| Area | Allowed next-round responsibility | Not allowed |
|---|---|---|
| Read-only loader | Read the local fixture file from a fixed path | Watch files, fetch remote data, call APIs |
| JSON validation | Confirm the root value is an array | Repair invalid JSON |
| Row validation | Check required fields, enum values, dates, and times | Insert defaults, rewrite rows, normalize source data |
| Reporting | Return or print local developer-readable validation results | Expose public API responses |
| Duplicate checks | Summarize duplicate `snapshotId` values | Auto-merge duplicate rows |
| Error handling | Report missing fixture, invalid JSON, invalid rows | Block `TrainingRecord` or any production flow |

The helper should be disposable and local. It should not become a service layer, API module, database importer, or production adapter.

## 5. Future Allowed Files Candidates

If the next round implements a minimal helper, allowed file candidates should be explicitly restated before coding.

Possible candidate paths:

```text
backend/scripts/validateClassStudentScheduleSnapshotFixture.js
backend/fixtures/classStudentScheduleSnapshot.sample.json
PHASE2_P1CB21_FIXTURE_READ_ONLY_VALIDATION_HELPER.md
```

This P1-C-B-20 round does not create any of those files.

If a later task needs a different path, the task must restate the exact allowed files before implementation.

## 6. Input Boundary

The only future input should be:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
```

Future helper input must not include:

- Google Sheets.
- CSV files.
- API requests.
- Database records.
- `TrainingRecord` state.
- Attendance or Take Attendance state.
- Environment variables.
- API keys.
- Production data.

## 7. Output Boundary

Future output should be local developer-readable validation results only.

Allowed output fields:

```text
records count
valid records count
warnings
errors
duplicate snapshotId summary
enum validation summary
```

Output should be suitable for terminal review or a local text summary. It must not be treated as a production API response, database write result, frontend payload, or teacher-facing message.

## 8. Error Boundary

Future helper handling should cover:

| Error | Future expected handling |
|---|---|
| Fixture missing | Report error and stop helper execution |
| Invalid JSON | Report parse error and stop row validation |
| Unknown enum | Report row-level error |
| Missing required field | Report row-level error |
| Duplicate `snapshotId` | Report duplicate summary and row-level warnings or errors |

The helper must not:

- Create a replacement fixture.
- Rewrite invalid JSON.
- Guess missing fields.
- Normalize unknown enum values.
- Merge duplicate rows.
- Write data anywhere.

## 9. Runtime And Integration Prohibitions

Future minimal helper must not connect to:

- `TrainingRecord`.
- API routes.
- Frontend imports.
- Backend business logic.
- Database writes.
- Cache writes.
- Google Sheets API.
- CSV parser.
- Schema migrations.
- Package changes.
- Attendance.
- Take Attendance.

It must not interrupt the main teacher workflow or make fixture validity a prerequisite for submitting growth feedback.

## 10. Final Judgment

Decision:

```text
ALLOW_MINIMAL_HELPER_NEXT
```

This means the next round may implement a minimal local read-only validation helper only if the task explicitly restates the allowed files and keeps the helper disconnected from production paths.

It does not approve:

- `TrainingRecord` integration.
- API integration.
- Google Sheets integration.
- CSV parser work.
- Schema changes.
- Package changes.
- Database writes.
- Frontend changes.
- Parent-side or mini program features.

## 11. Next-Round Boundary If Allowed

If P1-C-B-21 implements the helper, it should still be limited to:

- A tiny local script or helper.
- Read one local fixture file.
- Validate in memory.
- Print or return local developer-readable results.
- Avoid new dependencies.
- Avoid build and production runtime wiring unless explicitly requested later.

The next round must not connect the helper to any production chain.

## 12. Acceptance Criteria

P1-C-B-20 can pass review only if:

- It adds only this Markdown document.
- It remains docs-only.
- It states the judgment goal.
- It records the current baseline and fixture path.
- It decides whether minimal helper implementation is worth allowing.
- It separates loader and validation helper responsibilities.
- It lists future allowed file candidates without creating them.
- It defines input and output boundaries.
- It defines error boundaries for fixture missing, invalid JSON, unknown enum, missing required field, and duplicate `snapshotId`.
- It prohibits `TrainingRecord`, API, production chain, database, Google Sheets, CSV parser, schema, and package integration.
- It chooses exactly one final judgment value.
- It explains that `ALLOW_MINIMAL_HELPER_NEXT` still means minimal local helper only.
- It does not build or test because this is docs-only.

## 13. Explicit Non-Actions

This round does not do:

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
- Write loader code.
- Write validation helper code.
- Read the fixture.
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
- Create tag.
- Amend commits.

This round only allows adding:

```text
PHASE2_P1CB20_FIXTURE_READ_ONLY_LOADER_MINIMAL_IMPLEMENTATION_JUDGMENT.md
```

## 14. Verification Note

Build and tests are intentionally not run in this round because the change is docs-only.
