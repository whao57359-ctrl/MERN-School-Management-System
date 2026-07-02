# Phase 2 P1-C-B-75 TrainingRecord Lesson Context Prefill Plan

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Starting HEAD: `8dbb6f2 docs: audit phase 2 p1cb74 training record context`

Accepted baseline tag: `v0.2-phase2-p1cb74-accepted`

Scope: docs-only implementation plan. This round does not modify business code, frontend logic, backend code, schema/model, API, routes, package files, migrations, historical data, Obsidian, WorkBuddy, Kimi references, tag state, or push state.

## 1. One-line Problem Summary

课节上下文已经存在于老师首页和 `TeacherClassDetails`，但进入 `TrainingRecord` 时只保留 `studentId/classId/studentName/className`，`lessonDate/startTime/endTime/scheduleText/lessonSnapshotId/source` 被丢弃。

## 2. Current Entry Chain

Current teacher-side classroom chain:

```text
TeacherHomePage / 老师课表
-> /Teacher/class
-> TeacherClassDetails
-> 学生列表
-> /Teacher/training-record
```

Current accepted product chain remains:

```text
Admin /Admin/danceclasses
-> 舞蹈班级详情
-> 固定课表
-> 老师首页 / 老师课表
-> TeacherClassDetails
-> TrainingRecord
-> 家长微信文案 / 成长图片 / 五维趋势 / 下节课提醒
```

Important current behavior:

- `TeacherHomePage` can open either `TeacherClassDetails` or `TrainingRecord`.
- `TeacherClassDetails` keeps richer class/lesson context for display and class group copy.
- `TrainingRecord` remains the single-student post-class growth feedback entry.
- Direct `TrainingRecord` entry without lesson context must remain usable.

## 3. Current Lesson Context Source Table

| Source | Current context available | Current destination |
|---|---|---|
| `TeacherHomePage` local schedule entry | `classId`, `className`, `dayOfWeek`, `startTime`, `endTime`, `scheduleText`, `schoolName`, `studentCount` | Can go to `/Teacher/class`; direct `/Teacher/training-record` currently receives only `classId/className` |
| `TeacherHomePage` lesson snapshot entry | `lessonDate`, `classId`, `className`, `startTime`, `endTime`, `studentIds`, `studentNames`, `teacherName`, `lessonStatus`, `scheduleId`, `lessonSnapshotId` | Can go to `/Teacher/class`; direct `/Teacher/training-record` currently receives only `classId/className` |
| `TeacherClassDetails` query context | `classId`, `className`, `lessonDate`, `startTime`, `endTime`, `scheduleText`, `schoolName`, `lessonSnapshotId`, `source` | Displayed on class page and class group copy area |
| `TrainingRecord` current query context | `studentId`, `classId`, `studentName`, `className` | Used for student preselect, class fallback, display names, and save payload |
| `StudentProgress` current persistence | `student`, `danceClass`, `teacher`, `date`, `courseTime`, `studentName`, `className`, attendance, scores, growth feedback | No concrete lesson identity |

Evidence from P1-C-B-74:

- `TrainingRecord` currently reads only `studentId`, `classId`, `studentName`, and `className`.
- `TeacherClassDetails` reads fuller `lessonContext`.
- `TeacherClassDetails -> TrainingRecord` does not forward `lessonDate`, `startTime`, `endTime`, `scheduleText`, `schoolName`, `lessonSnapshotId`, or `source`.
- LessonSnapshot can emit `scheduleId`, but current frontend navigation does not carry it through to `TrainingRecord`.

## 4. Context Lost During Navigation

When entering `TrainingRecord`, these fields are currently lost:

| Field | Where it exists today | Loss point |
|---|---|---|
| `lessonDate` | `TeacherHomePage` snapshot and `TeacherClassDetails` query | Not forwarded by `TeacherClassDetails.openTrainingRecord`; not read by `TrainingRecord` |
| `startTime` | local schedule/snapshot/class page | Not forwarded to `TrainingRecord` |
| `endTime` | local schedule/snapshot/class page | Not forwarded to `TrainingRecord` |
| `scheduleText` | local schedule/class page | Not forwarded from class page to `TrainingRecord`; direct homepage TrainingRecord path also omits it |
| `schoolName` | local schedule/class page | Not forwarded to `TrainingRecord`; should remain display-only if used later |
| `lessonSnapshotId` | snapshot/class page | Not forwarded/read/persisted |
| `source` | class page query | Not forwarded/read/persisted |
| `scheduleId` | generated snapshot | Not currently passed to class page or TrainingRecord |

Current kept fields:

```text
studentId
classId
studentName
className
```

## 5. P1-C-B-75 Plan Goal

P1-C-B-75 only defines the smallest safe implementation plan for future lesson-context prefill.

Goals:

1. Preserve the existing manual `TrainingRecord` workflow.
2. Preserve current `studentId/classId/studentName/className` behavior.
3. Plan how existing lesson context can be forwarded into `TrainingRecord`.
4. Plan how `TrainingRecord` can display or prefill from that context without backend changes.
5. Keep all persistence unchanged until a separate approved schema/API task.

Non-goals:

- Do not implement prefill in this round.
- Do not implement the `student + class + lesson occurrence` triplet.
- Do not create a lesson occurrence model.
- Do not persist `lessonSnapshotId`, `scheduleId`, `source`, or `lessonContext`.

## 6. Minimal Prefill Scheme

### 6.1 TeacherClassDetails -> TrainingRecord

Future implementation should keep the current parameters:

```text
studentId
classId
studentName
className
```

and append only already-available lesson context:

```text
lessonDate
startTime
endTime
scheduleText
lessonSnapshotId
source
```

Recommended future query shape:

```text
/Teacher/training-record
  ?studentId=<studentId>
  &classId=<classId>
  &studentName=<studentName>
  &className=<className>
  &lessonDate=<YYYY-MM-DD>
  &startTime=<HH:mm>
  &endTime=<HH:mm>
  &scheduleText=<display text>
  &lessonSnapshotId=<snapshot id>
  &source=<lesson_snapshot|local_fallback>
```

Rules:

- Pass a field only when it already exists.
- Do not synthesize `lessonSnapshotId`.
- Do not invent `scheduleId` on the frontend.
- Do not block navigation if any lesson context field is missing.

### 6.2 TeacherHomePage -> TrainingRecord

If the direct homepage `学生课后评价` entry remains, future implementation should avoid making it weaker than the class-page path.

Minimum direct local schedule path:

```text
classId
className
scheduleText
source=local_fallback
```

Minimum direct snapshot path:

```text
classId
className
lessonDate
startTime
endTime
lessonSnapshotId
source=lesson_snapshot
```

If `scheduleId` is later passed through from snapshots, it should remain display-only in the first implementation unless a separate persistence task is approved.

### 6.3 TrainingRecord Prefill Behavior

Future `TrainingRecord` should read the additional query fields into a local `entryContext`, but only use them for prefill/display.

Minimum behavior:

| Input context | Prefill behavior |
|---|---|
| `lessonDate + startTime` | prefill `courseTime/date` using the concrete date and start time |
| `lessonDate` only | show lesson date as context; keep current `courseTime` default unless a safe time is available |
| `scheduleText` only | show fixed schedule text; do not force a concrete date |
| `lessonSnapshotId` | show as context/debug-facing classroom evidence if needed; do not persist |
| no lesson context | keep current behavior unchanged |

Safety rules:

- Manual teacher edits to `courseTime` must remain possible.
- Missing or malformed lesson context must not block report creation.
- Existing student progress history loading remains by `studentId`.
- Save payload remains unchanged for P1-C-B-76 minimum implementation.

## 7. Display vs Persistence Boundary

### 7.1 Display / Prefill Only

These fields may be shown or used for local prefill in the future minimum implementation:

| Field | Boundary |
|---|---|
| `lessonDate` | display and safe `courseTime` prefill |
| `startTime` / `endTime` | display and safe `courseTime` prefill |
| `scheduleText` | display only unless concrete date is also present |
| `source` | display/debug context only |
| `lessonSnapshotId` | display/debug context only |
| `schoolName` | optional display only; not needed for save payload |
| `studentName` / `className` | already used for display and submitted display copies |

### 7.2 Existing Persistence Only

Until a separate schema/API task is approved, `TrainingRecord` persistence should remain limited to the existing `StudentProgress` contract:

```text
student
danceClass
teacher
date
courseTime
studentName
className
attendance
scores
actions
teacherComment
growthFeedback
school/adminID
```

### 7.3 Not Persisted In P1-C-B-76 Minimum Implementation

Do not persist:

```text
lessonSnapshotId
scheduleId
source
lessonContext
scheduleSlotId
lessonOccurrenceId
```

Reason: P1-C-B-76 should be a frontend-only prefill bridge. Persisting concrete lesson identity requires a separate schema/API review.

## 8. No-schema-change Implementation Concept

Future P1-C-B-76 can be implemented without schema/API changes by limiting the change to query forwarding and local page state.

Expected minimal file scope:

| File | Future change type |
|---|---|
| `frontend/src/pages/teacher/TeacherHomePage.js` | include existing lesson context in `buildTrainingRecordPath` |
| `frontend/src/pages/teacher/TeacherClassDetails.js` | forward existing `lessonContext` when opening student `TrainingRecord` |
| `frontend/src/pages/teacher/TrainingRecord.js` | read extra query fields, show lesson context, safely prefill `courseTime` |

Files not expected for P1-C-B-76 minimum implementation:

- backend controllers
- backend routes
- backend models
- `studentProgressSchema`
- package files
- migrations

Implementation notes for the future task:

- Keep context parsing local to the page.
- Keep current fallback behavior when query fields are absent.
- Avoid adding new global state unless later evidence requires it.
- Do not use router state as the only transport, because direct reload should keep query context visible.

## 9. Future Persistence Extension

If classroom use proves that lesson context must survive reloads, history, reports, or analytics, open a separate future task.

Possible future persisted fields:

| Candidate | Why it might be needed later |
|---|---|
| `lessonContext.lessonDate` | stable lesson date independent from edited report timestamp |
| `lessonContext.startTime/endTime` | identifies the fixed lesson block |
| `lessonContext.source` | distinguishes snapshot/local/manual context |
| `lessonSnapshotId` | links to generated snapshot when available |
| `scheduleId` or `scheduleSlotId` | links to source schedule if the schedule model matures |

Future persistence task must decide:

- schema shape,
- API payload shape,
- backfill or no-backfill policy,
- how old records display,
- whether parent-facing reports should expose lesson context.

These decisions are explicitly outside P1-C-B-75 and outside the proposed P1-C-B-76 minimum implementation.

## 10. Manual Acceptance Checklist For Future Implementation

Use this checklist if P1-C-B-76 is implemented later.

| Check | Expected result |
|---|---|
| Homepage snapshot course -> class page | `TeacherClassDetails` shows lesson date/time and snapshot context as today |
| Class page -> student `课后评价` | `TrainingRecord` opens for the selected student and same class |
| Snapshot context prefill | `TrainingRecord` shows the same lesson date/time context and can prefill `courseTime` from `lessonDate + startTime` |
| Local fixed schedule prefill | `TrainingRecord` can show schedule text without forcing a fake date |
| Direct TrainingRecord entry | Page remains usable without lesson context |
| Manual edit | Teacher can still adjust `courseTime` before saving |
| Save behavior | Existing save payload still works; no new backend field required |
| Existing report output | Parent WeChat copy, growth image, five-dimension trend, and next-lesson reminder remain available |
| Missing context | Missing or malformed lesson context does not block student selection or report creation |
| Worktree hygiene | `PROJECT-BRAIN.md` remains untracked and is not included in commits |

Do not mark phone/mobile acceptance as passed unless the user confirms real phone testing.

## 11. Explicitly Not Doing

P1-C-B-75 and the proposed P1-C-B-76 minimum implementation do not do the following:

- Modify backend.
- Modify schema/model.
- Add API.
- Modify route definitions.
- Persist `lessonContext`.
- Persist `lessonSnapshotId`.
- Persist `scheduleId`.
- Create a lesson occurrence model.
- Implement the final `student + class + lesson occurrence` triplet.
- Migrate historical records.
- Require LessonSnapshot as a blocking dependency.
- Connect Obsidian, WorkBuddy, Kimi, Canvas, Moodle, or commercial product research.
- Introduce Program, Fees, LMS, Room, full Assessment, attendance rebuild, make-up/cancellation system, parent portal, or permission rewrite.

## 12. Next Step Recommendation

Recommendation: enter `P1-C-B-76 TrainingRecord lesson-context prefill implementation` only after this docs-only plan is reviewed.

Recommended P1-C-B-76 scope:

```text
Frontend-only minimum implementation:
TeacherHomePage / TeacherClassDetails forward existing lesson context through query params,
TrainingRecord reads it for display and safe local prefill,
save payload remains unchanged.
```

Do not combine P1-C-B-76 with schema/API persistence. If persistence is needed, open a later task after the frontend prefill proves useful in real classroom flow.

## 13. P1-C-B-75 Delivery Boundary

This document is the only intended P1-C-B-75 artifact.

Allowed commit message:

```text
docs: plan phase 2 p1cb75 training record lesson context prefill
```

No tag, no push, and no P1-C-B-76 implementation in this round.
