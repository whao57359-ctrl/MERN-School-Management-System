# Phase 2 P1-C-B-74 TrainingRecord Context Audit

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Starting HEAD: `caa9cad feat: add private lesson scheduling review flow`

Scope: docs-only read audit. This round does not modify business code, schema/model, API, frontend routes, migrations, external knowledge bases, Obsidian files, WorkBuddy files, commit state, tag state, or push state.

## 1. Audit Question

This audit checks the actual current mounting relationship between:

```text
老师首页 / 老师课表
-> TeacherClassDetails
-> TrainingRecord
-> StudentProgress
```

The product reference conclusion is treated only as background: future post-class records may need a `student + class/student group + concrete lesson occurrence` context. This document does not implement that direction.

## 2. Current TrainingRecord Mounting Status

`TrainingRecord` is not purely student-only at persistence time, but the current page behavior is still student-centered.

Current page URL context read by `TrainingRecord`:

| Field | Current source | Used for |
|---|---|---|
| `studentId` | query string | preselect student and load student progress |
| `classId` | query string | preferred class id for save and class student list loading |
| `studentName` | query string | fallback display name |
| `className` | query string | fallback display class name |

Evidence:

- `frontend/src/pages/teacher/TrainingRecord.js:1413-1421` reads only `studentId`, `classId`, `studentName`, and `className` from `location.search`.
- `frontend/src/pages/teacher/TrainingRecord.js:1442` derives `classID` from query `classId` first, then falls back to `currentUser.teachSclass`.
- `frontend/src/pages/teacher/TrainingRecord.js:1513-1517` loads progress by `studentId` only.
- `frontend/src/pages/teacher/TrainingRecord.js:1675-1684` submits `student`, `danceClass`, `teacher`, `studentName`, `className`, `courseTime`, `date`, attendance, scores, growth feedback, and `adminID`.

Current persisted `StudentProgress` fields include student, dance class, teacher, date, display names, course time, attendance, scores, actions, teacher comment, growth feedback, and school.

Evidence:

- `backend/models/studentProgressSchema.js:4-23` requires `student`, `danceClass`, `teacher`, and `date`.
- `backend/models/studentProgressSchema.js:24-35` stores `studentName`, `className`, and `courseTime`.
- `backend/models/studentProgressSchema.js:36-81` stores attendance, scores, actions, teacher comment, growth feedback, and school.
- `backend/controllers/studentProgress-controller.js:3-30` creates a record from the submitted fields.
- `backend/controllers/studentProgress-controller.js:38-45` lists progress by `student` only, then populates teacher and danceClass.

Conclusion: current `TrainingRecord` is persisted as `student + danceClass + teacher + date/courseTime`, but the read path and history context remain `studentId`-first. It has class and teacher context, but no concrete lesson occurrence identity.

## 3. Current Entry Chain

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

Evidence:

- `CURRENT_MAINLINE.md:19-27` records the accepted classroom path.
- `CURRENT_MAINLINE.md:44-46` defines teacher homepage, `/Teacher/class`, and `/Teacher/training-record` ownership.
- `frontend/src/pages/teacher/TeacherDashboard.js:123-134` routes `/Teacher/dashboard`, `/Teacher/class`, and `/Teacher/training-record`.

### 3.1 老师首页 / 老师课表

The teacher homepage can build two kinds of schedule entries:

| Entry type | Source | Context available |
|---|---|---|
| local fixed schedule | assigned `danceClass.weeklyScheduleSlots` | `classId`, `className`, `dayOfWeek`, `startTime`, `endTime`, `scheduleText`, `schoolName`, student count |
| lesson snapshot | `/Teacher/LessonSnapshots` | `lessonDate`, `classId`, `className`, `startTime`, `endTime`, `studentIds`, `studentNames`, `teacherName`, `lessonStatus`, `scheduleId`, `lessonSnapshotId` |

Evidence:

- `frontend/src/pages/teacher/TeacherHomePage.js:105-125` builds local schedule entries from dance class fixed slots.
- `frontend/src/pages/teacher/TeacherHomePage.js:197-223` builds snapshot entries with lesson date/time, class, student, teacher, status, and snapshot id context.
- `frontend/src/pages/teacher/TeacherHomePage.js:299-318` loads `/Teacher/LessonSnapshots`, with local class fallback if unavailable.
- `frontend/src/pages/teacher/TeacherHomePage.js:405-454` derives today, week, and next lesson entries.

The homepage passes rich context to `TeacherClassDetails`, but direct homepage entry into `TrainingRecord` is narrow:

- `frontend/src/pages/teacher/TeacherHomePage.js:226-248` builds `/Teacher/class` navigation and includes snapshot lesson date, start/end time, lesson snapshot id, and source when available.
- `frontend/src/pages/teacher/TeacherHomePage.js:250-256` builds `/Teacher/training-record` navigation with only `classId` and `className`.
- `frontend/src/pages/teacher/TeacherHomePage.js:600-608` uses the direct `学生课后评价` button for the narrow TrainingRecord path.
- `frontend/src/pages/teacher/TeacherHomePage.js:662-668` weekly schedule `学生点评` also opens TrainingRecord without schedule slot time.

### 3.2 TeacherClassDetails

`TeacherClassDetails` can receive rich lesson context from the homepage:

| Field | Current source |
|---|---|
| `classId` | query string |
| `className` | query string |
| `lessonDate` | query string |
| `startTime` | query string |
| `endTime` | query string |
| `scheduleText` | query string |
| `schoolName` | query string |
| `lessonSnapshotId` | query string |
| `source` | query string |

Evidence:

- `frontend/src/pages/teacher/TeacherClassDetails.js:169-181` reads this full `lessonContext`.
- `frontend/src/pages/teacher/TeacherClassDetails.js:193-211` derives class id, class name, schedule display, and class report date from that context.
- `frontend/src/pages/teacher/TeacherClassDetails.js:552-574` displays class, fixed time, school, and lesson snapshot context where present.
- `frontend/src/pages/teacher/TeacherClassDetails.js:608-625` uses the same context for class group copy display.

However, when `TeacherClassDetails` opens `TrainingRecord`, it passes only:

```text
studentId
classId
studentName
className
```

Evidence:

- `frontend/src/pages/teacher/TeacherClassDetails.js:288-295` builds the TrainingRecord URL and does not forward `lessonDate`, `startTime`, `endTime`, `scheduleText`, `schoolName`, `lessonSnapshotId`, or `source`.
- `frontend/src/pages/teacher/TeacherClassDetails.js:825-845` renders the student list that leads to this per-student post-class evaluation entry.

Conclusion: `TeacherClassDetails` is currently a richer lesson-context holder than `TrainingRecord`. The context is visible on the class page, but it is dropped at the individual record entry boundary.

## 4. Current Field / Parameter Flow

### 4.1 Navigation Flow

| Step | Current parameters preserved |
|---|---|
| `TeacherHomePage` snapshot -> `/Teacher/class` | `classId`, `className`, `lessonDate`, `startTime`, `endTime`, `lessonSnapshotId`, `source=lesson_snapshot` |
| `TeacherHomePage` local schedule -> `/Teacher/class` | `classId`, `className`, `scheduleText`, `schoolName`, `source=local_fallback` |
| `TeacherHomePage` -> `/Teacher/training-record` | `classId`, `className` only |
| `TeacherClassDetails` -> `/Teacher/training-record` | `studentId`, `classId`, `studentName`, `className` only |

### 4.2 TrainingRecord Runtime Flow

| Context | Present today? | Notes |
|---|---|---|
| `studentId` | Yes | URL preselect and student progress query |
| `danceClass/classId` | Yes | URL or teacher fallback; submitted as `danceClass` |
| `teacherId` | Yes | `currentUser._id`; submitted as `teacher` |
| `date` | Yes | submitted as `date`, currently same value as `courseTime` |
| `courseTime` | Yes | local default `datetime-local` value; not derived from lesson snapshot |
| `className` | Yes | URL/default fallback; display and submitted copy |
| `studentName` | Yes | selected student or URL fallback; display and submitted copy |
| `scheduleText` | Display only | derived from selected student/current teacher class, not read from query |
| `lessonDate` | No in TrainingRecord | can exist in TeacherClassDetails but is not forwarded/read |
| `startTime/endTime` | No in TrainingRecord | can exist in TeacherClassDetails but is not forwarded/read |
| `lessonSnapshotId` | No in TrainingRecord | can exist in TeacherClassDetails but is not forwarded/read/persisted |
| `scheduleId` | No in TrainingRecord | can exist in generated snapshots but is not forwarded/read/persisted |
| local fixed schedule slot id | No | local `weeklyScheduleSlots` currently has no stable slot id |

## 5. Can Current Schedules Provide One Concrete Lesson Context?

Partially.

### 5.1 Local fixed schedule

Local `danceClass` can provide repeating weekly slot context:

- `backend/models/danceClassSchema.js:18-35` defines `scheduleDays` and `weeklyScheduleSlots` with `dayOfWeek`, `startTime`, and `endTime`.
- `backend/models/danceClassSchema.js:49-52` links a dance class to a teacher.
- `backend/controllers/danceClass-controller.js:368-405` updates fixed schedule fields.
- `backend/controllers/danceClass-controller.js:411-431` returns classes assigned to a teacher.

But local fixed schedule does not currently provide a stable one-off lesson occurrence:

- no schedule slot `_id` or `scheduleId` is intentionally used in the UI flow;
- no concrete `lessonDate` is generated for local weekly fallback before entering `TrainingRecord`;
- no cancellation/make-up/change state is attached to a specific occurrence;
- no `lessonInstanceId` or equivalent is persisted on `StudentProgress`.

### 5.2 LessonSnapshot

LessonSnapshot can provide a concrete lesson candidate:

- `backend/services/lessonSnapshotService.js:316-329` emits `lessonDate`, `classId`, `className`, `startTime`, `endTime`, `studentIds`, `studentNames`, `teacherName`, `lessonStatus`, `scheduleId`, `dayOfWeek`, and source.
- `backend/controllers/lessonSnapshotController.js:55-80` returns today/week lesson snapshots, or a safe unavailable response.
- `backend/routes/route.js:146` exposes `/Teacher/LessonSnapshots`.

But LessonSnapshot is currently an optional read-only context source, not the source of truth for persisted `TrainingRecord`:

- `CURRENT_MAINLINE.md:55` says LessonSnapshot is optional read-only context and must not block local class entry.
- `frontend/src/pages/teacher/TeacherHomePage.js:299-318` explicitly falls back to local class entries when snapshots are unavailable.
- Snapshot context can reach `/Teacher/class`, but it does not reach `TrainingRecord` save payload.

Conclusion: the system can display enough information to identify a likely concrete lesson on the teacher homepage and class page, especially when LessonSnapshot is available. It does not yet attach that concrete lesson identity to the individual TrainingRecord record.

## 6. Gap From Student + Class + Concrete Lesson

Current state:

```text
StudentProgress ~= student + danceClass + teacher + courseTime/date + teacher-entered growth feedback
```

Target direction, if approved later:

```text
TrainingRecord context ~= student + danceClass/student group + lesson occurrence
```

Main gaps:

| Gap | Current status | Why it matters |
|---|---|---|
| concrete lesson occurrence id | missing | cannot reliably distinguish one weekly slot occurrence from another except by free date/time |
| schedule slot identity | missing for local `weeklyScheduleSlots` | cannot attach record to a stable fixed schedule slot |
| lesson snapshot forwarding | missing at TrainingRecord boundary | context exists in homepage/class details but is dropped before individual record |
| TrainingRecord schema link | missing | no `lessonSnapshotId`, `scheduleId`, or `lessonContext` in StudentProgress |
| history query shape | student-only | prior records are not filtered by class or lesson context |
| local fallback date derivation | incomplete | weekly local slot has weekday/time, but not a concrete date occurrence |
| changed/cancelled/make-up state | missing in local class schedule | cannot model a specific lesson exception without adding a larger scheduling model |

## 7. Minimal Future Context For "下节课怎么教"

For the current product, the smallest useful context is not a full scheduling system. It is enough to preserve a compact lesson context alongside each student progress record, while keeping manual fallback.

Minimum future context candidate:

| Field type | Minimal purpose |
|---|---|
| `studentId` | whose growth feedback this is |
| `danceClassId` | which class/group context the student was in |
| `teacherId` | who taught or wrote the feedback |
| `lessonDate` | which real class date this record belongs to |
| `startTime` / `endTime` or `scheduleText` | which fixed slot/lesson block this record belongs to |
| optional `lessonSnapshotId` | link to generated snapshot when available |
| optional `scheduleId` / local `scheduleSlotId` | link to source schedule when available |
| source marker | `lesson_snapshot`, `local_fallback`, or `manual` |

Minimum behavior candidate:

1. Keep direct manual `TrainingRecord` usable when no lesson context exists.
2. Forward existing `lessonDate`, `startTime`, `endTime`, `scheduleText`, `lessonSnapshotId`, and `source` from `TeacherClassDetails` to `TrainingRecord`.
3. Let `TrainingRecord` display that lesson context and default `courseTime/date` from it when safe.
4. Persist a compact lesson-context object or equivalent fields only after a separate schema/API task is approved.
5. Continue deriving "下节课重点" from teacher-confirmed previous records, not from automatic syllabus or external data alone.

This would support "下节课怎么教" by making the previous lesson and next-focus chain class-aware and lesson-aware, without introducing a full LMS, assessment, room, billing, or program model.

## 8. Objects Not To Introduce Now

Do not introduce these objects in the next minimal step:

| Object | Reason not to introduce in this project now |
|---|---|
| `Program` full curriculum model | current need is post-class growth feedback, not full academic program management |
| `Fees` / billing / package consumption | explicitly outside current accepted classroom mainline |
| LMS course/content model | would turn TrainingRecord into a learning platform, not a teacher feedback workflow |
| Room / facility scheduling | not required for current parent report and teacher next-class context |
| full Assessment model | five-dimension trend already exists; full assessment should not be added without separate product scope |
| attendance system rebuild | TrainingRecord must not depend on Attendance / Take Attendance |
| make-up lesson / cancellation / transfer system | useful later, but too large for the current minimal context bridge |
| parent portal expansion | not required for the teacher post-class record context audit |
| permission system rewrite | current task needs context preservation, not new authorization architecture |

This boundary matches the current mainline guard: `CURRENT_MAINLINE.md:61-68` explicitly says not to reopen attendance, billing, course packages, full parent portal, complex permissions, or move guardian/payment facts into TrainingRecord.

## 9. Next Step Recommendation

Recommendation: do not ask WorkBuddy to continue broad Canvas / Moodle research before the next implementation decision.

Reason:

- The current repo already has enough internal evidence to identify the practical gap.
- The gap is not "which mature education model is best"; it is that existing lesson context is dropped between `TeacherClassDetails` and `TrainingRecord`, and not persisted on `StudentProgress`.
- More Canvas / Moodle research would likely pull the product toward LMS / assessment scope that is explicitly not needed for the current children's dance after-class feedback mainline.

Recommended next task, if the user chooses implementation later:

```text
P1-C-B-75 TrainingRecord lesson-context prefill plan
```

Scope should remain small and plan-first:

1. Preserve the current manual TrainingRecord fallback.
2. Forward existing class-page lesson context into TrainingRecord.
3. Show context read-only or as editable prefill.
4. Decide separately whether schema/API should persist `lessonContext`; do not combine UI forwarding with schema migration unless explicitly approved.

If more research is needed, it should be narrowly phrased:

```text
Only verify whether Canvas / Moodle has a lightweight "lesson occurrence + student note" concept, not LMS modules, grading, rooms, fees, or full assessment.
```

## 10. Audit Result

P1-C-B-74 result: current code already has class and teacher context on `TrainingRecord`, and it has partial schedule/lesson context upstream. It does not yet have a complete `student + class + concrete lesson` mount because concrete lesson context is not forwarded to `TrainingRecord` and not persisted in `StudentProgress`.

No implementation should add Program, Fees, LMS, Room, or full Assessment objects for this gap.
