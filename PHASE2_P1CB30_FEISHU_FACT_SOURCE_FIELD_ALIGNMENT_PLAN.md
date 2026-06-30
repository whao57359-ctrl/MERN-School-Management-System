# Phase 2 P1-C-B-30 Feishu Fact Source Field Alignment Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `95b47c4 fix: handle phase 2 p1cb29 absence and unrated report states`

Current accepted tag: `v0.2-phase2-p1cb29-accepted`

Scope: docs-only planning. This round only aligns the future Feishu / Bitable fact source fields and implementation boundary. It does not implement Feishu API access, does not change frontend, backend, API, schema, packages, lockfiles, `.env`, build state, test state, tag state, push state, or accepted status.

## 1. Current Stage Goal

P1-C-B-30 confirms the next fact-source direction after P1-C-B-29 accepted:

- Use Feishu Bitable as the external fact source for students, classes, enrollments, and fixed class schedules.
- Align the minimum fields for `Students`, `Classes`, `Enrollments`, `ClassSchedule`, and a generated `LessonSnapshot`.
- Prepare a clear boundary for P1-C-B-31, where a minimal Feishu read helper can be planned or implemented separately.
- Keep the local product focused on fast teacher-side post-class growth feedback.
- Avoid expanding this project into a complete generic school administration system.

This stage explicitly does not cover:

- Enrollment sales.
- Billing.
- Lesson package deduction.
- Make-up class operations.
- Parent account management.
- Permission systems beyond the existing app boundary.
- A full data synchronization platform.

The user has decided to adopt the Feishu fact-source direction, but the current repo has no Feishu API integration code. Therefore P1-C-B-30 only confirms field alignment and implementation boundaries. It does not directly implement any API.

## 2. Current Repo State

Read-only inspection before this document found no repo-local Feishu API / Lark / Bitable code or config naming such as:

```text
feishu
lark
bitable
tenant_access_token
app_token
table_id
record_id
base_id
```

The current reusable basis is not a Feishu integration. It is the local external-fact-source snapshot and validator work:

```text
backend/fixtures/classStudentScheduleSnapshot.sample.json
backend/utils/classStudentScheduleSnapshotFixtureValidator.js
backend/scripts/validateClassStudentScheduleSnapshotFixture.js
frontend/src/pages/teacher/TeacherHomePage.js
frontend/src/pages/teacher/TeacherClassDetails.js
frontend/src/pages/teacher/TrainingRecord.js
```

Current behavior relevant to future Feishu work:

- `TeacherHomePage` already has a teacher-side `今日/本周课程` entry path, but it still depends on existing local teacher/class data.
- `TeacherClassDetails` already opens `TrainingRecord` with query parameters.
- `TrainingRecord` already supports query prefill for:

```text
studentId
classId
studentName
className
```

These existing paths should be preserved. Feishu should improve the fact source behind the teacher workflow, not replace the growth feedback workflow itself.

## 3. Minimum Feishu Bitable Tables

The recommended Feishu design starts with four fact tables. These tables are source facts only. They are not Mongo migrations and are not local product schemas.

### 3.1 Students

Purpose: identify students and filter whether they should appear in teacher-side growth feedback workflows.

| Field | Required | Meaning | Notes |
|---|---:|---|---|
| `studentId` | Yes | Stable Feishu-side student identifier | Must be unique and stable enough for query prefill. |
| `studentName` | Yes | Student official name | Used for selection and report identity. |
| `nickname` | No | Classroom nickname | Teacher-side identification only. |
| `parentName` | No | Parent or guardian name | Teacher-side disambiguation only. |
| `status` | Yes | Student active state | Controls default visibility. |
| `level` | No | Current learning level | May help future grouping or template suggestions. |
| `notes` | No | Manual remarks | Teacher-side reference only. |

Recommended `status` enum:

```text
trial
active
paused
dropped
```

Default filtering:

- `trial` and `active` may appear in default teacher workflows.
- `paused` and `dropped` should be hidden from default lists, but not deleted from Feishu.

### 3.2 Classes

Purpose: identify classes and provide class-level context for teacher entry points.

| Field | Required | Meaning | Notes |
|---|---:|---|---|
| `classId` | Yes | Stable Feishu-side class identifier | Must be unique. |
| `className` | Yes | Class display name | Used by homepage, class details, and query prefill. |
| `courseType` | Yes | Class type | Example: `group`, `small_group`, `private`. |
| `teacherName` | Yes | Teacher name | Used for teacher-side filtering and display. |
| `location` | No | Campus or classroom | Display context only, not conflict management. |
| `classStatus` | Yes | Class active state | Controls default visibility. |

Recommended `classStatus` enum:

```text
active
paused
closed
```

Default filtering:

- `active` may appear in default teacher workflows.
- `paused` and `closed` should be hidden from default lists, but not deleted from Feishu.

### 3.3 Enrollments

Purpose: define which students belong to which classes and in what order they appear on mobile.

| Field | Required | Meaning | Notes |
|---|---:|---|---|
| `enrollmentId` | Yes | Stable relationship identifier | Must be unique. |
| `classId` | Yes | Linked class identifier | References `Classes.classId`. |
| `studentId` | Yes | Linked student identifier | References `Students.studentId`. |
| `enrollmentStatus` | Yes | Student status in this class | Controls default class student list. |
| `displayOrder` | No | Mobile list order | Lower numbers appear earlier. |

Recommended `enrollmentStatus` enum:

```text
trial
active
paused
dropped
```

Default filtering:

- `trial` and `active` may appear in the default class student list.
- `paused` and `dropped` should be hidden by default, but preserved in the source table.

### 3.4 ClassSchedule

Purpose: define fixed weekly class times.

| Field | Required | Meaning | Notes |
|---|---:|---|---|
| `scheduleId` | Yes | Stable schedule identifier | Must be unique. |
| `classId` | Yes | Linked class identifier | References `Classes.classId`. |
| `weekday` | Yes | Weekly class day | Use normalized weekday values first. |
| `startTime` | Yes | Start time | `HH:mm`, 24-hour format. |
| `endTime` | Yes | End time | `HH:mm`, 24-hour format. |
| `repeatRule` | Yes | Repeat rule | Start with `weekly`. |
| `effectiveFrom` | Yes | Effective start date | `YYYY-MM-DD`. |
| `effectiveTo` | No | Effective end date | Empty means still effective. |

Recommended weekday values:

```text
monday
tuesday
wednesday
thursday
friday
saturday
sunday
```

Recommended `repeatRule` value for the first implementation:

```text
weekly
```

Chinese weekday display can be added in UI later. The source field should remain normalized.

## 4. LessonSnapshot Structure

`LessonSnapshot` is a generated intermediate layer for fast teacher workflows. It is not formal school administration master data and should not become a replacement for Feishu.

Purpose:

- Let `TeacherHomePage` read today's or this week's classes quickly.
- Let `TeacherClassDetails` derive the class student list from a selected lesson or associated snapshot.
- Let `TrainingRecord` receive query prefill fields from the teacher flow.

Minimum fields:

| Field | Required | Meaning |
|---|---:|---|
| `lessonDate` | Yes | Actual lesson date, `YYYY-MM-DD`. |
| `classId` | Yes | Source class identifier. |
| `className` | Yes | Class display name. |
| `startTime` | Yes | Actual lesson start time, `HH:mm`. |
| `endTime` | Yes | Actual lesson end time, `HH:mm`. |
| `studentIds` | Yes | Ordered list of visible student identifiers. |
| `studentNames` | Yes | Ordered list of visible student names. |
| `teacherName` | Yes | Teacher display name. |
| `lessonStatus` | Yes | Lesson state. |

Recommended `lessonStatus` enum:

```text
scheduled
cancelled
completed
```

First implementation defaults:

- Generate `scheduled` lessons from active classes, active/trial enrollments, and effective weekly schedules.
- Filter out `Classes.classStatus=paused` and `Classes.classStatus=closed`.
- Filter out `Students.status=paused` and `Students.status=dropped`.
- Filter out `Enrollments.enrollmentStatus=paused` and `Enrollments.enrollmentStatus=dropped`.

Teacher-side routing boundary:

- Homepage reads `LessonSnapshot` for the `今日/本周课程` card.
- Class details reads `LessonSnapshot`, or uses the selected snapshot to derive the class student list.
- `TrainingRecord` only consumes query prefill fields.
- Feishu facts do not decide ratings, classroom content, teacher observations, parent advice, or growth report copy.

Recommended `TrainingRecord` query prefill fields for later alignment:

```text
studentId
classId
studentName
className
lessonDate
startTime
endTime
```

The existing P1-C-B-29 behavior for absence, leave, unrated dimensions, and growth image display must remain unchanged.

## 5. Field Mapping Boundary

| Source | Destination | Allowed use |
|---|---|---|
| Feishu `Students` | Student name, nickname, status, notes | Teacher-side selection and identification. |
| Feishu `Classes` | Class name, course type, teacher, location | Homepage and class context. |
| Feishu `Enrollments` | Which students are in a class, order, active state | Class student list. |
| Feishu `ClassSchedule` | Weekly fixed class time | Today / weekly lesson generation. |
| Generated `LessonSnapshot` | Today / weekly course entry | Fast mobile teacher entry point. |
| `LessonSnapshot` query | `TrainingRecord` prefill | Convenience only; teacher judgment remains manual. |

Field ownership rules:

- External facts may prefill or filter selection context.
- Teacher classroom judgment fields remain teacher-owned.
- Parent report content remains generated from the teacher's current classroom record and existing growth feedback logic.
- If Feishu data is missing, stale, or invalid, the teacher must still have a manual path to complete growth feedback.

## 6. Privacy And Security Boundary

No secret values should be stored in this document, committed into the repo, printed in logs, or pasted into issue reports.

Do not record:

```text
Feishu app secret
Feishu access token
Feishu refresh token
Any private API key
```

Future `.env` variable names may be planned, but P1-C-B-30 does not create or edit `.env` files:

```text
FEISHU_APP_ID=
FEISHU_APP_SECRET=
FEISHU_BITABLE_APP_TOKEN=
FEISHU_STUDENTS_TABLE_ID=
FEISHU_CLASSES_TABLE_ID=
FEISHU_ENROLLMENTS_TABLE_ID=
FEISHU_CLASS_SCHEDULE_TABLE_ID=
```

Privacy rules:

- `parentName` and `notes` are teacher-side identification aids by default.
- Parent private information must not be written into growth images.
- Parent private information must not be inserted into parent report text by default.
- Feishu data is a fact source for teacher workflows, not a public display source.
- Any future parent-facing exposure needs a separate access-control plan and acceptance gate.

## 7. Follow-up Task Split

### P1-C-B-31 Feishu Minimal Read Helper

Goal:

- Add the smallest backend helper for Feishu token access, Bitable record reading, and normalization.

Allowed direction:

- Token helper.
- Bitable readers for `Students`, `Classes`, `Enrollments`, and `ClassSchedule`.
- Normalized in-memory output matching this document.

Forbidden scope:

- Do not connect frontend.
- Do not write Mongo.
- Do not add sync jobs.
- Do not expose secret values.
- Do not change `TeacherHomePage`, `TeacherClassDetails`, or `TrainingRecord`.

Acceptance:

- A local backend smoke path can read and normalize records without printing secrets.
- Missing config fails with a clear safe error.

### P1-C-B-32 Generate Today / Weekly LessonSnapshot

Goal:

- Generate today's and this week's `LessonSnapshot` records from normalized Feishu data.

Allowed direction:

- Read normalized Feishu results from P1-C-B-31.
- Join classes, enrollments, students, and schedules in memory.
- Filter paused / dropped / closed records.

Forbidden scope:

- Do not change frontend.
- Do not write Mongo.
- Do not restore Attendance or Take Attendance.
- Do not make lesson snapshot the formal master data.

Acceptance:

- Given a target date, the helper returns stable `LessonSnapshot` objects for the matching day and week.
- Invalid source rows do not block manual growth feedback.

### P1-C-B-33 Teacher Homepage Reads LessonSnapshot

Goal:

- Make the teacher homepage `今日/本周课程` card read `LessonSnapshot`.

Allowed direction:

- Display today's or this week's class name, time, teacher, and student count.
- Keep the click path into the class student list.

Forbidden scope:

- Do not change `TrainingRecord` growth report logic.
- Do not redesign the whole teacher dashboard.
- Do not reintroduce generic Attendance / Take Attendance as the main path.

Acceptance:

- Mobile homepage shows the correct course entry.
- Tapping the course still leads toward the class student list and post-class review.
- Requires mobile acceptance.

### P1-C-B-34 Class Student List Reads LessonSnapshot

Goal:

- Use the selected snapshot or its related data to render the class student list.

Allowed direction:

- Student cards come from the snapshot-derived student list.
- Preserve the `课后评价` primary entry.

Forbidden scope:

- Do not restore mobile `View`, `Take Attendance`, or `Provide Marks` as primary actions.
- Do not modify growth report copy or image style.

Acceptance:

- Mobile class details do not horizontally overflow.
- Each visible student card can open `TrainingRecord` with query prefill.
- Requires mobile acceptance.

### P1-C-B-35 TrainingRecord Query Aligns With Feishu Facts

Goal:

- Align `TrainingRecord` query consumption with Feishu-derived snapshot fields.

Allowed direction:

- Prefill student, class, date, and time context.
- Keep manual fallback when query fields are absent or invalid.

Forbidden scope:

- Do not let Feishu decide scores.
- Do not let Feishu decide classroom content.
- Do not let Feishu rewrite growth report text.
- Do not regress P1-C-B-29 absence, leave, or unrated-state behavior.

Acceptance:

- Teacher can enter from homepage to class details to `TrainingRecord` with correct prefill.
- Manual entry remains possible.
- Requires mobile acceptance.

## 8. Explicitly Forbidden For P1-C-B-30

P1-C-B-30 does not do:

- Enrollment sales.
- Billing.
- Lesson package deduction.
- Make-up classes.
- Rescheduling workflows.
- Parent accounts.
- Permission systems.
- Feishu writes.
- Automatic sync jobs.
- Mongo master-data migrations.
- Growth report copy rewrites.
- Growth image style redesign.
- Frontend implementation.
- Backend implementation.
- API implementation.
- Schema implementation.
- Package or lockfile changes.
- `.env` changes.
- Build.
- Test.
- Push.
- Tag.
- P1-C-B-31 implementation.

## 9. P1-C-B-30 Acceptance

This docs-only step is acceptable when:

- The Feishu fact-source direction is recorded.
- Current repo lack of Feishu API code is recorded.
- Minimum Feishu Bitable tables are named and scoped.
- `LessonSnapshot` is defined as an intermediate teacher-workflow layer.
- `TrainingRecord` remains teacher-owned for ratings, classroom content, and report generation.
- Privacy and secret-handling boundaries are explicit.
- Follow-up tasks P1-C-B-31 to P1-C-B-35 are split into small steps.
