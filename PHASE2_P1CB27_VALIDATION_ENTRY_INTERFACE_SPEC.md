# Phase 2 P1-C-B-27 Validation Entry Interface Specification

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `552ce98 docs: test plan layer for invalid fixture execution entry (p1cb26)`

Scope: docs-only interface specification. This round defines the validation entry interface as an abstraction. It does not create node test scripts, does not run runtime execution, does not implement assertion logic, and does not modify validator/helper/script/fixture files.

## 1. Purpose

P1-C-B-27 defines the interface shape for describing fixture validation expectations.

The goal is to make positive and negative fixture cases describable in one stable format before any executable node test script exists.

This round only specifies the interface. It does not execute it.

## 2. Validation Entry Interface

Draft interface:

```text
ValidationEntry {
  caseId
  fixturePath
  expectedOk
  expectedErrorCodes
  expectedSummary
}
```

### `caseId`

Meaning: stable local identifier for one validation case.

Required: yes.

Future extension: may later include grouping prefixes such as `positive_`, `negative_`, or phase identifiers, but should remain human-readable.

### `fixturePath`

Meaning: local fixture file path used as input for the case.

Required: yes.

Future extension: may later support a fixture group or glob-like list only after a separate planning step. Current interface assumes one explicit local path.

### `expectedOk`

Meaning: expected boolean validation outcome.

Required: yes.

Future extension: should stay boolean. Additional result nuance should be represented through error codes, warnings, or summary fields rather than changing this field into a status enum too early.

### `expectedErrorCodes`

Meaning: expected validator error codes such as `missing_required_field`, `unknown_enum`, `invalid_date`, or `invalid_time`.

Required: yes; use an empty list for valid positive fixtures.

Future extension: may later allow expected field-level details such as field name, row index, or value, but this round keeps it at code level.

### `expectedSummary`

Meaning: expected high-level summary assertions, such as expected duplicate snapshot IDs or expected valid record count.

Required: yes; may be an empty object when no summary assertion is needed.

Future extension: may later include `expectedTotalRecords`, `expectedValidRecords`, `expectedDuplicateSnapshotIds`, or enum summary checks.

## 3. Positive / Negative Unified Model

The same `ValidationEntry` shape should describe both positive and negative fixture cases.

Rules:

```text
positive fixture -> expectedOk = true
negative fixture -> expectedOk = false
```

Standardized error code direction:

- Use validator result `errors[].code` as the primary comparison target.
- Keep error code strings stable and machine-readable.
- Do not compare human-readable error messages as the primary contract.
- Do not require row index or full error object matching until a later phase explicitly approves that precision.

## 4. Comparison Abstraction Rule

Future comparison should conceptually compare:

```text
actual_result vs expected_contract
```

Possible match strategies:

| Strategy | Meaning | Current recommendation |
|---|---|---|
| `exact` | Every selected output field must match exactly | Too strict for current phase |
| `partial` | Required fields and expected codes must be present | Preferred starting point |
| `semantic` | Results are interpreted by meaning, not exact structure | Useful later if result shape evolves |

Recommended future starting point:

```text
partial match
```

P1-C-B-27 does not implement comparison logic. It only defines comparison vocabulary.

## 5. Future Node Test Script Contract

Future contract:

```text
Input: ValidationEntry[]
```

This means a future node test script may read or define a list of validation entries and evaluate them against actual validation results.

Current prohibitions:

- No runtime execution exists in this round.
- No assertion implementation exists in this round.
- No test runner exists in this round.
- No node test script is created in this round.
- No mapping file is created in this round.

Any future node test script still requires a separate gate.

## 6. Three-Layer Structure

The validation work should stay separated into three layers:

| Layer | Role | Current status |
|---|---|---|
| Fixture | Input data layer | Positive and invalid sample JSON files exist |
| Validation entry | Expectation layer | This document defines the interface |
| Test plan | Orchestration layer | P1-C-B-26 defines the descriptive plan |

Boundary:

- Fixture files provide input data only.
- Validation entries describe expectations only.
- Test plan describes orchestration only.
- Runtime scripts are not part of these layers yet.

## 7. Example Entries

Illustrative examples only:

```text
caseId: positive_sample_valid
fixturePath: backend/fixtures/classStudentScheduleSnapshot.sample.json
expectedOk: true
expectedErrorCodes: []
expectedSummary: {}
```

```text
caseId: negative_missing_required
fixturePath: backend/fixtures/invalid/classStudentScheduleSnapshot.invalid.missing-required-field.sample.json
expectedOk: false
expectedErrorCodes: [missing_required_field]
expectedSummary: {}
```

These examples are not executable config and are not written to a JSON mapping file in this round.

## 8. Explicit Non-Actions

This round does not do:

- Create node test script.
- Create test runner.
- Create runtime execution.
- Create assertion implementation.
- Create mapping files.
- Modify validator/helper.
- Modify validation script.
- Modify positive fixture JSON.
- Modify invalid fixture JSON.
- Run validator.
- Run tests.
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
- Connect Google Sheets API.
- Write database records.
- Write CSV parser.

This round only allows adding:

```text
PHASE2_P1CB27_VALIDATION_ENTRY_INTERFACE_SPEC.md
```

## 9. Acceptance Criteria

P1-C-B-27 can pass review only if:

- It adds only this Markdown document.
- It defines `caseId`, `fixturePath`, `expectedOk`, `expectedErrorCodes`, and `expectedSummary`.
- It explains field meaning, required status, and future extension possibility.
- It describes positive and negative cases with one model.
- It describes comparison abstraction without implementing logic.
- It states future node test script contract as `Input: ValidationEntry[]`.
- It states that runtime execution, assertions, and test runner do not exist in this round.
- It explains the fixture / validation entry / test plan layer relationship.
- It does not build, test, tag, push, or amend commits.

## 10. Final Decision

```text
FINAL_DECISION=ALLOW_INTERFACE_SPEC_ONLY
```

Reason:

The project is ready to define a validation entry interface, but not ready to implement runtime execution or a node test script. The interface specification should remain a docs-only abstraction.

## 11. Verification Note

Build and tests are intentionally not run in this round because the change is docs-only.
