# Phase 2 P1-C-B-15 TrainingRecord External Fact Source Implementation Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `d57a333 docs: add phase 2 p1cb14 csv sheets manual acceptance checklist`

Current accepted tag: `v0.2-phase2-p1cb14-accepted`

Scope: docs-only planning. This round creates a future implementation plan for letting `TrainingRecord` consume external class-student-schedule facts as optional context. It does not create CSV files, does not write a parser, does not connect Google Sheets API, does not change `TrainingRecord`, frontend, backend, API, schema, packages, build state, test state, commit state, tag state, push state, or accepted status.

## 1. Purpose

P1-C-B-15 defines the smallest safe implementation path for future `TrainingRecord` external fact source support.

The future implementation goal is:

```text
When a teacher opens TrainingRecord, external class-student-schedule facts may reduce repeated selection of class, student, weekday, and fixed lesson time.
```

The external fact source must not replace the teacher's classroom record. It can improve selection speed and context accuracy, but the teacher must still be able to manually select, correct, and complete the growth feedback flow.

## 2. Source Documents

This plan inherits and must stay consistent with:

```text
PHASE2_P1CB11_CSV_GOOGLE_SHEETS_SAMPLE_PLAN.md
PHASE2_P1CB12_TRAINING_RECORD_EXTERNAL_FACT_SOURCE_BOUNDARY_PLAN.md
PHASE2_P1CB13_EXTERNAL_FACT_SOURCE_PRE_IMPLEMENTATION_CHECKLIST.md
PHASE2_P1CB14_CSV_SHEETS_MANUAL_ACCEPTANCE_CHECKLIST.md
```

Source constraints:

- P1-C-B-11 defines the `ClassStudentScheduleSnapshot` direction as an external class-student-schedule fact source.
- P1-C-B-12 defines what can and cannot enter `TrainingRecord`.
- P1-C-B-13 defines implementation gates, field names, enums, time format, and fallback rules.
- P1-C-B-14 defines manual acceptance rules for CSV / Google Sheets sample data.

## 3. Implementation Goal

The smallest future implementation should only help teachers reduce repeated selection of:

- `className`
- `studentName`
- `weekday`
- `startTime`
- `endTime`
- `classStatus`
- `studentStatus`
- `scheduleStatus`

The teacher must still be able to:

- Manually choose class and student.
- Manually edit prefilled class, student, weekday, and time context.
- Manually complete classroom content, ratings, observations, expression behavior, next goal, and parent feedback.
- Continue `TrainingRecord` when external data is unavailable or invalid.

## 4. Non-Goals

P1-C-B-15 does not implement code, and the next small implementation must still not do broad platform work.

Do not do:

- Create real CSV files.
- Connect Google Sheets API.
- Write a full sync system.
- Run automatic database migrations.
- Build a permission system.
- Build parent-side features.
- Build a mini program.
- Build billing, package, or lesson-deduction systems.
- Restore Attendance.
- Restore Take Attendance.
- Make external facts the only way to enter `TrainingRecord`.

## 5. Field Mapping Plan

Future implementation must separate fields into three categories.

### A. Prefill Context For TrainingRecord

These fields may prefill or filter teacher-side selection context:

| Field | Future use | Teacher can edit |
|---|---|---|
| `className` | Show and prefill class context | Yes |
| `studentName` | Show and prefill student context | Yes |
| `weekday` | Show fixed lesson weekday | Yes |
| `startTime` | Show fixed lesson start time | Yes |
| `endTime` | Show fixed lesson end time | Yes |
| `classStatus` | Filter class candidates | Not a report field |
| `studentStatus` | Filter student candidates | Not a report field |
| `scheduleStatus` | Filter schedule candidates | Not a report field |

Prefill means convenience only. It must not become an irreversible write, a required dependency, or a replacement for teacher confirmation.

### B. Manual Identification / Management Only

These fields may help humans identify rows but must not enter the growth report main content:

| Field | Allowed use | Not allowed |
|---|---|---|
| `guardianName` | Manual contact or same-name disambiguation | Report content, permissions, parent-side display |
| `guardianContact` | Manual contact or same-name disambiguation | Report content, permissions, parent-side display, public API |
| `teacherName` | Teacher-side context and candidate filtering | Automatic report judgment |
| `campus` | Optional location reference | Classroom conflict management |
| `studentAge` | Optional age reference | Automatic report judgment |
| `notes` | Optional manual remark if separately planned | Default report text or teacher observation |

`notes` is not part of the P1-C-B-13 recommended minimal field list. If future implementation needs it, it must be documented before parser, API, or UI work.

### C. Prohibited Growth Report Content

The external fact source must not provide or decide:

```text
成长报告文案
五维评分
老师观察
家长建议
课堂总结
表达行为观察
图片化报告内容
```

These remain teacher-entered, class-session-specific `TrainingRecord` content.

## 6. Status Filtering Rules

Future candidate lists should default to:

```text
classStatus=active
studentStatus=trial or active
scheduleStatus=active
```

Allowed status values are fixed:

```text
classStatus:
- active
- paused
- closed

studentStatus:
- trial
- active
- paused
- dropped

scheduleStatus:
- active
- paused
- cancelled
```

Filtering rules:

| Status situation | Future default behavior |
|---|---|
| `classStatus=active` | Class can appear in default class candidates |
| `classStatus=paused` | Hide from default list; allow manual search / confirmation if planned |
| `classStatus=closed` | Hide from default list; do not delete source row |
| `studentStatus=trial` | Student can appear in default student candidates |
| `studentStatus=active` | Student can appear in default student candidates |
| `studentStatus=paused` | Hide from default list; allow manual search / confirmation if planned |
| `studentStatus=dropped` | Hide from default list; do not delete source row |
| `scheduleStatus=active` | Schedule can appear in default schedule candidates |
| `scheduleStatus=paused` | Hide from default list; allow manual confirmation if planned |
| `scheduleStatus=cancelled` | Hide from default list; do not delete source row |

Hidden rows must not be removed automatically. They remain external facts that may require human review.

## 7. Time And Weekday Rules

Future implementation must inherit P1-C-B-13 / P1-C-B-14 format rules:

```text
startTime / endTime: 24-hour HH:mm
weekday: Monday / Tuesday / Wednesday / Thursday / Friday / Saturday / Sunday
```

Invalid values include:

```text
下午五点半
周三晚上
5:30pm
晚上6点左右
```

Before any parser, API, or UI work, a source sample must pass the P1-C-B-14 manual acceptance checklist. If Chinese weekday support is needed, a mapping table must be planned first.

## 8. Teacher-Side Interaction Plan

The smallest future teacher-side experience should be:

```text
Teacher opens TrainingRecord
System offers class candidates from the external fact source
Teacher selects a class
System shows active schedule candidates and trial / active students for that class
Teacher selects a student
System prefills weekday, startTime, and endTime as context
Teacher manually enters classroom content, ratings, expression behavior, observations, and parent feedback
If the external fact source is unavailable or invalid, teacher continues with manual entry
```

Interaction constraints:

- External facts may speed up selection but must not be the only entry path.
- Teacher can correct prefilled context.
- Teacher judgment fields remain editable and teacher-owned.
- No Attendance or Take Attendance state should be required.

## 9. Fallback Rules

Fallback is mandatory.

| Situation | Future behavior |
|---|---|
| External fact source unavailable | Fallback to manual class / student / time entry |
| External data empty | Fallback to manual entry |
| Field missing | Do not block growth feedback; flag the row or skip from default candidates |
| Invalid status | Fail source row acceptance; do not show by default |
| Invalid time | Fail source row acceptance; do not show by default |
| Invalid weekday | Fail source row acceptance unless a documented mapping exists |
| Same-name student | Require manual confirmation with class, schedule, guardian, teacher, or campus context |
| Same student in multiple classes | Show separate class-context candidates; do not merge automatically |
| Same class with multiple times | Show separate schedule-context candidates; do not guess |
| External data stale | Warn or require manual confirmation if a stale-data rule is planned |
| External data inaccessible | Fallback to manual entry |

The core rule remains:

```text
External facts improve efficiency, but TrainingRecord must stay usable without them.
```

## 10. Error And Exception Handling Plan

Future implementation should classify bad rows before showing them to teachers.

| Exception | Classification | Default handling |
|---|---|---|
| Missing required field | Fail | Exclude from default candidates |
| Empty required field | Fail | Exclude from default candidates |
| Illegal status | Fail | Exclude from default candidates |
| Illegal time | Fail | Exclude from default candidates |
| Illegal weekday | Fail or needs manual confirmation | Exclude unless documented mapping exists |
| Same-name student | Needs manual confirmation | Do not auto-merge |
| Same student multiple classes | Needs manual confirmation | Show separate candidates if class context is clear |
| Same class multiple times | Needs manual confirmation | Show separate schedule candidates |
| External data stale | Needs manual confirmation | Continue manual entry if uncertain |
| External data inaccessible | Fallback to manual | Do not block `TrainingRecord` |

No future parser should silently normalize or guess ambiguous rows without a documented rule.

## 11. Future Implementation Phases

P1-C-B-15 does not enter Phase B or Phase C. It only defines the implementation plan.

Future phases:

| Phase | Goal | Boundary |
|---|---|---|
| Phase A: docs-only / fixture-only planning | Prepare field mapping, sample acceptance evidence, and fixture shape | No production code and no real CSV / API integration |
| Phase B: local static fixture prototype | Use a small local static fixture to prove teacher-side selection flow | No Google Sheets API, no sync system, no schema migration |
| Phase C: optional CSV parser or Google Sheets integration evaluation | Evaluate whether CSV or Google Sheets is worth integrating | Requires separate parser/API plan, error handling plan, privacy review, and acceptance criteria |

Each phase must preserve manual `TrainingRecord` entry as the fallback path.

## 12. Pre-Code Acceptance Criteria

Before any code implementation starts, all of the following must be true:

- P1-C-B-14 manual sample acceptance is passed.
- Field mapping table is reviewed and uses the P1-C-B-13 / P1-C-B-14 camelCase fields.
- Status enum rules are fixed.
- Time and weekday rules are fixed.
- Fallback behavior is documented.
- Existing `TrainingRecord` manual entry remains unaffected.
- Attendance / Take Attendance is not restored.
- Schema changes are not included unless a separate schema design task is approved.
- Privacy boundaries for `guardianName` / `guardianContact` remain explicit.
- Growth report content remains teacher-entered.

If any item is not true, implementation must not start.

## 13. Explicit Exclusions

This round does not do:

- Create real CSV files.
- Write CSV parser.
- Connect Google Sheets API.
- Write API / Webhook / Zapier / Make sync.
- Create import pages.
- Change `TrainingRecord`.
- Change frontend.
- Change backend.
- Change API.
- Change schema.
- Change package files.
- Change `danceClass` schema.
- Change `sclass`.
- Repair Attendance.
- Repair Take Attendance.
- Run database migrations.
- Install dependencies.
- Build.
- Test.
- Commit.
- Mark accepted.
- Create tag.
- Push.
- Build permissions, billing, package, parent-side, or mini program features.

This round only allows adding:

```text
PHASE2_P1CB15_TRAINING_RECORD_EXTERNAL_FACT_SOURCE_IMPLEMENTATION_PLAN.md
```

## 14. Next Step

After GPT review, the next step may be a docs-only commit for this file.

Do not proceed to implementation until a later task explicitly chooses a future phase and restates the allowed file scope.
