# Phase 2 P1-C-B-17 Fixture File Shape Review

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `ed63b6b docs: plan phase 2 p1cb16 local static fixture prototype`

Current accepted tag: `v0.2-phase2-p1cb16-accepted`

Scope: docs-only fixture file shape review. This round does not create fixture JS / JSON files, does not create CSV files, does not write a parser, does not connect Google Sheets API, does not change `TrainingRecord`, frontend, backend, API, schema, packages, build state, test state, commit state, tag state, push state, or accepted status.

## 1. Purpose

P1-C-B-17 reviews the future local static fixture file shape before any fixture file exists.

The goal is to make the future fixture shape readable and reviewable by a teacher or operator, while keeping the current task strictly docs-only.

This round does not implement the fixture prototype.

## 2. Source Documents

This review inherits and must stay consistent with:

```text
PHASE2_P1CB11_CSV_GOOGLE_SHEETS_SAMPLE_PLAN.md
PHASE2_P1CB12_TRAINING_RECORD_EXTERNAL_FACT_SOURCE_BOUNDARY_PLAN.md
PHASE2_P1CB13_EXTERNAL_FACT_SOURCE_PRE_IMPLEMENTATION_CHECKLIST.md
PHASE2_P1CB14_CSV_SHEETS_MANUAL_ACCEPTANCE_CHECKLIST.md
PHASE2_P1CB15_TRAINING_RECORD_EXTERNAL_FACT_SOURCE_IMPLEMENTATION_PLAN.md
PHASE2_P1CB16_LOCAL_STATIC_FIXTURE_PROTOTYPE_PLAN.md
```

Inherited boundaries:

- External facts are only helper context for `TrainingRecord`.
- Teacher manual entry remains the main workflow.
- The fixture must not decide growth report content.
- CSV parser, Google Sheets API, Webhook, Zapier, Make, and import pages are not part of this prototype.
- Attendance / Take Attendance must not be restored.

## 3. Future Fixture Shape

The future fixture may be shaped as an object array with a conceptual export name such as:

```js
const trainingRecordExternalFacts = [
  {
    className: "Latin Kids A",
    studentName: "Student A",
    weekday: "Monday",
    startTime: "17:30",
    endTime: "18:30",
    classStatus: "active",
    studentStatus: "active",
    scheduleStatus: "active",
    teacherName: "Teacher Wang",
    guardianName: "Guardian A",
    guardianContact: "manual-reference-only",
    notes: "manual identification only"
  }
];
```

This is documentation only. P1-C-B-17 does not create:

```text
frontend/src/fixtures/trainingRecordExternalFacts.js
JSON fixture files
real CSV files
```

The future local static fixture is only a short-lived prototype source for checking whether `TrainingRecord` can consume structured class-student-schedule context. It is not a long-term data source, not a database schema, not an API contract, and not a replacement for a mature class management system.

## 4. Field Categories

Required fields for every future fixture row:

```text
className
studentName
weekday
startTime
endTime
classStatus
studentStatus
scheduleStatus
```

Optional manual identification fields:

```text
teacherName
guardianName
guardianContact
notes
```

Prohibited growth report content:

```text
成长报告文案
五维评分
老师观察
家长建议
课堂总结
表达行为观察
图片化报告内容
```

Boundary:

| Field group | Allowed use | Not allowed |
|---|---|---|
| Required context fields | Candidate filtering and teacher-side prefill context | Irreversible writes or mandatory dependency |
| `teacherName` | Manual identification and teacher-side context | Automatic report judgment |
| `guardianName` | Manual contact reference or same-name disambiguation | Report content, permissions, parent-side display |
| `guardianContact` | Manual contact reference or same-name disambiguation | Report content, permissions, parent-side display, public API |
| `notes` | Manual identification remarks only | Default report text, teacher observation, parent advice |
| Status fields | Candidate filtering and row visibility | Growth report text, ratings, observations, parent advice, images |

If any future implementation needs fields outside this list, it must first update a planning document and pass review.

## 5. Valid Values

Status values must match exactly:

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

Default candidate display should use:

```text
classStatus=active
studentStatus=trial or active
scheduleStatus=active
```

Time and weekday values must use:

```text
startTime / endTime: 24-hour HH:mm
weekday: Monday / Tuesday / Wednesday / Thursday / Friday / Saturday / Sunday
```

Invalid examples:

```text
下午五点半
周三晚上
5:30pm
晚上6点左右
17点30
```

Chinese weekday values require a separate mapping plan before they can pass acceptance.

## 6. Sample Rows For Review

These rows are examples inside this Markdown document only. They are not fixture files and must not be copied into production code without a later implementation task.

### 6.1 Valid Active Row

```js
{
  className: "Latin Kids A",
  studentName: "Student A",
  weekday: "Monday",
  startTime: "17:30",
  endTime: "18:30",
  classStatus: "active",
  studentStatus: "active",
  scheduleStatus: "active",
  teacherName: "Teacher Wang",
  guardianName: "Guardian A",
  guardianContact: "manual-reference-only",
  notes: "same-name check only"
}
```

Review result: valid sample. This row may appear in default class, student, and schedule candidate lists in a future prototype.

### 6.2 Valid Trial Student Row

```js
{
  className: "Latin Trial Saturday",
  studentName: "Student B",
  weekday: "Saturday",
  startTime: "10:00",
  endTime: "11:00",
  classStatus: "active",
  studentStatus: "trial",
  scheduleStatus: "active",
  teacherName: "Teacher Wang",
  guardianName: "",
  guardianContact: "",
  notes: "trial student; manual confirmation before report"
}
```

Review result: valid sample. Blank `guardianName` and `guardianContact` are acceptable because they are optional, but they cannot help same-name or contact disambiguation.

### 6.3 Hidden Non-Default Row

```js
{
  className: "Latin Kids Closed",
  studentName: "Student C",
  weekday: "Wednesday",
  startTime: "18:40",
  endTime: "19:40",
  classStatus: "closed",
  studentStatus: "dropped",
  scheduleStatus: "cancelled",
  teacherName: "Teacher Wang",
  guardianName: "Guardian C",
  guardianContact: "manual-reference-only",
  notes: "historical row; do not show by default"
}
```

Review result: valid row shape but hidden from default candidate lists. The row should not be deleted automatically and should only be surfaced through a manual confirmation path if a later prototype explicitly plans one.

### 6.4 Invalid Row

```js
{
  className: "Latin Kids B",
  studentName: "",
  weekday: "周三晚上",
  startTime: "5:30pm",
  endTime: "18:30",
  classStatus: "Active",
  studentStatus: "active",
  scheduleStatus: "active",
  teacherName: "Teacher Wang",
  notes: "invalid example"
}
```

Review result: fail fixture acceptance.

Reasons:

- `studentName` is empty.
- `weekday` does not use the allowed English weekday value.
- `startTime` does not use 24-hour `HH:mm`.
- `classStatus` does not match lowercase enum values exactly.

### 6.5 Ambiguous Row

```js
{
  className: "Latin Kids A",
  studentName: "Student A",
  weekday: "Monday",
  startTime: "17:30",
  endTime: "18:30",
  classStatus: "active",
  studentStatus: "active",
  scheduleStatus: "active",
  teacherName: "Teacher Wang",
  guardianName: "Guardian A2",
  guardianContact: "manual-reference-only",
  notes: "same studentName also appears in another class or another fixed time"
}
```

Review result: needs manual confirmation.

The future prototype must not auto-merge same-name students, guess the intended class, or silently choose one of multiple fixed times. It may show class, teacher, weekday, time, guardian, and notes context to help the teacher choose.

## 7. Exception Handling Boundary

Future prototype handling must use these categories:

```text
hide from default list
needs manual confirmation
fallback to manual
fail fixture acceptance
```

| Situation | Handling |
|---|---|
| Missing required field | fail fixture acceptance |
| Empty required field | fail fixture acceptance |
| Illegal `classStatus`, `studentStatus`, or `scheduleStatus` | fail fixture acceptance |
| Illegal `weekday` | fail fixture acceptance unless a separate mapping plan exists |
| Illegal `startTime` / `endTime` | fail fixture acceptance |
| Same-name student | needs manual confirmation |
| Same student in multiple classes | needs manual confirmation; show class context if clear |
| Same class with multiple fixed times | needs manual confirmation; show schedule context if clear |
| Paused, closed, dropped, or cancelled row | hide from default list unless manual confirmation is planned |
| Fixture data stale | needs manual confirmation |
| Fixture file missing, unreadable, empty, or malformed | fallback to manual |

No future implementation should auto-merge same-name students, guess times, silently normalize invalid status values, or block manual `TrainingRecord` entry because a fixture row is invalid.

## 8. TrainingRecord Boundary

Future fixture support may only prefill or filter teacher-side context:

```text
className
studentName
weekday
startTime
endTime
```

It must not block or alter:

- Manual `TrainingRecord` entry.
- Training record preview.
- WeChat text copy.
- Growth image display.
- Growth image download.
- Existing submit flow.
- Teacher-entered five-dimension ratings.
- Teacher observations.
- Parent feedback.

The fixture must not become a prerequisite for submitting a training record.

## 9. Explicit Non-Actions

This round does not do:

- Create real CSV files.
- Create fixture JS / JSON files.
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

This round only allows adding:

```text
PHASE2_P1CB17_FIXTURE_FILE_SHAPE_REVIEW.md
```

## 10. P1-C-B-18 Suggestion

P1-C-B-18 may become a minimal frontend static fixture prototype only after GPT review approves this P1-C-B-17 document and a later task explicitly restates the allowed files.

Suggested P1-C-B-18 boundary:

- Create a small local static fixture only if explicitly approved.
- Keep fixture data local and temporary.
- Keep manual `TrainingRecord` entry available.
- Do not add CSV parser, Google Sheets API, Webhook, Zapier, Make, import pages, schema changes, or backend changes.
- Do not restore Attendance / Take Attendance.

## 11. Docs-Only Acceptance Criteria

P1-C-B-17 can pass review only if:

- It only adds this Markdown document.
- It clearly states this is docs-only and does not implement a fixture.
- It inherits P1-C-B-11 / 12 / 13 / 14 / 15 / 16.
- It defines the future fixture as an object array shape.
- It includes 3-5 document-only sample rows.
- It distinguishes required, optional, and prohibited fields.
- It includes valid, invalid, and ambiguous samples.
- It states that guardian, notes, and status fields must not enter growth report content.
- It defines handling for same-name students, multiple classes, multiple fixed times, missing fields, illegal weekdays, and illegal `HH:mm` values.
- It states that the fixture is a local static prototype source, not a long-term data source.
- It continues to prohibit changing `TrainingRecord`.
- It continues to prohibit parser, Google Sheets API, Webhook, Zapier, Make, and import pages.
- It states the P1-C-B-18 suggestion without approving implementation.
- It does not change code, frontend, backend, API, schema, package files, build state, test state, commit state, tag state, push state, or accepted status.
