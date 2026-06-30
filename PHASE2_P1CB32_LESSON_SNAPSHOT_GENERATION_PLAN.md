# Phase 2 P1-C-B-32 LessonSnapshot Generation Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline tag: `v0.2-phase2-p1cb31-accepted`

Scope: minimal backend-only implementation. This round adds pure LessonSnapshot generation and a read-only smoke script. It does not connect frontend pages, write or read Mongo, add API routes, push, tag, or enter P1-C-B-33.

## 1. Goal

P1-C-B-32 combines normalized Feishu facts from P1-C-B-31 into teacher-facing course snapshots:

```text
Students + Classes + Enrollments + ClassSchedule
-> today / weekly LessonSnapshot
```

The snapshot is an intermediate backend shape for later teacher homepage and class-student-list work. It is not formal school administration master data.

## 2. Input Facts

`backend/services/lessonSnapshotService.js` accepts only normalized facts:

```text
students
classes
enrollments
classSchedule
```

It does not read Feishu, Mongo, frontend state, browser state, files, or databases.

## 3. LessonSnapshot Shape

Each generated snapshot includes:

```text
lessonDate
classId
className
startTime
endTime
studentIds
studentNames
teacherName
lessonStatus
scheduleId
dayOfWeek
source
```

`lessonStatus` is `scheduled` in this first implementation. `source` is `feishu_fact_source`.

## 4. Date And Week Rules

- Business dates use local date logic, not UTC string slicing.
- Today snapshots use only the target date.
- Week snapshots use Monday through Sunday for the target date's local week.
- `weekday` inputs are normalized from English, common abbreviations, Chinese weekday names, and numeric values.
- This round supports only fixed weekly schedules.

Not handled in this round:

- holidays
- reschedules
- make-up lessons
- leave requests
- cancellations
- alternate weeks
- temporary extra lessons
- complex recurrence

## 5. Status Filtering

Snapshots are generated only when:

- class status is `active`
- student status is `active` or `trial`
- enrollment status is `active` or `trial`
- schedule has `classId`, valid `weekday`, valid `startTime`, and valid `endTime`
- target date is inside the schedule effective range when provided

Skip reasons are summarized only in `summary.skipped`; they are not written into snapshots.

## 6. Smoke Verification

`backend/scripts/smokeLessonSnapshot.js` reuses the P1-C-B-31 Feishu helper:

```text
Feishu records -> normalized facts -> today/week LessonSnapshot
```

Without Feishu env vars, the script lists missing variable names and exits gracefully. With env vars, it prints safe counts, skipped reason counts, and up to three sanitized snapshot samples. It does not print secrets, tokens, raw Bitable payloads, parent private fields, or notes.

## 7. Non-Goals

- No frontend integration.
- No `TeacherHomePage`, `TeacherClassDetails`, or `TrainingRecord` changes.
- No Mongo reads, writes, schemas, or migrations.
- No API routes.
- No automatic sync job.
- No attendance, make-up, reschedule, billing, or scheduling system.
- No growth report text, scoring, or image changes.

P1-C-B-33 is the earliest follow-up stage that may connect teacher homepage to snapshots.
