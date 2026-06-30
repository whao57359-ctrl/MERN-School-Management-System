# Phase 2 P1-C-B-28 Teacher Course Entry Minimal Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `122de83 docs: validation entry interface specification (p1cb27)`

Scope: docs-only planning. This round adds only this planning document. It does not modify frontend, backend, API, schema, model, package, validator, fixture, or test files.

## 1. Background

Recent P1-C-B-23 through P1-C-B-27 work moved toward the data validation abstraction layer:

- fixture samples
- invalid fixture samples
- validator boundaries
- validation entry interface

That direction is not wrong. It protects future class-student-schedule snapshot data quality.

However, it is no longer the most direct path for today's product goal:

```text
teacher opens the system
-> sees current courses
-> enters a dance class
-> picks a student
-> records post-class feedback
-> sends a parent-readable report
```

P1-C-B-28 should move the focus back to the real teacher-side classroom entry path.

## 2. Current Verified Capabilities

The project already has the core post-class evaluation tool:

- `TrainingRecord` can continue as the main post-class evaluation entry.
- Student selection already exists inside `TrainingRecord`.
- Classroom content and action item selection already exists.
- Performance and behavior selection already exists.
- Parent-readable report generation already exists.
- WeChat text copy already exists.
- Visual growth report / image report display already exists.
- `danceClass` already exists as the dance-business class structure.
- Fixed schedule fields already exist on `danceClass`: `scheduleDays`, `startTime`, and `endTime`.
- Teacher-side class student list already exists and can be reused.

The next step should connect these existing pieces through a more mature education-system entry path instead of rebuilding the evaluation tool.

## 3. Core Problem

The current gap is not report generation.

The current gap is the entry path:

> After entering the teacher system, the teacher still cannot quickly follow `today / this week's course -> class -> student -> evaluation`.

P1-C-B-28 should solve the route and screen flow problem first.

This round should not become a bottom-layer model refactor.

## 4. Recommended Next Minimal Implementation Path

The next implementation round should only consider this flow:

```text
TeacherHomePage
-> show today's / this week's dance course cards
-> click a course and enter TeacherClassDetails
-> show the class student list
-> add a post-class evaluation entry on each student row
-> jump to TrainingRecord
-> preselect the student through query parameters
```

Recommended route shape:

```text
/Teacher/training-record?studentId=xxx&classId=xxx
```

Implementation principles:

- Prefer existing `currentUser.teachSclass` / `danceClass` context first.
- Prefer existing `getDanceClassStudents(classID)` for student list loading.
- Prefer existing `TrainingRecord` class and student context helpers.
- Do not add new APIs unless a later planning round proves the current data cannot support the flow.
- Treat fixed schedule text as display and context, not as the persisted `studentProgress.courseTime`.
- Keep `studentProgress.courseTime/date` as the actual record time.

This document does not implement the route, query parsing, or UI changes.

## 5. Suggested File Scope

This round only adds:

```text
PHASE2_P1CB28_TEACHER_COURSE_ENTRY_MINIMAL_PLAN.md
```

If the next round enters minimal frontend implementation, suggested file scope is:

- `frontend/src/pages/teacher/TeacherHomePage.js`
- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `frontend/src/pages/teacher/TrainingRecord.js`

Optional only if entry wording needs cleanup:

- `frontend/src/pages/teacher/TeacherSideBar.js`

The next implementation should stay within 2-5 files and should not start broad component extraction.

## 6. Explicit Prohibitions

P1-C-B-28 does not allow:

- Continue expanding validator / fixture / invalid fixture / validation entry interface.
- Add billing.
- Add course package / lesson package management.
- Add miniapp features.
- Add complex permissions.
- Add CRM.
- Delete old `sclass`.
- Perform a full `danceClass / student / parent` model migration.
- Install dependencies.
- Modify package files.
- Modify unrelated API / schema / model files.
- Push.
- Tag.
- Write an accepted conclusion.

## 7. Next Round Manual Acceptance Path

After the next minimal implementation round, manual acceptance should follow the real teacher workflow:

```text
open teacher side
-> see today's / this week's courses
-> click one dance class
-> see students in that class
-> click a student and enter TrainingRecord
-> student / class / date / fixed schedule context is filled or visible
-> select classroom content and performance
-> generate parent report
-> copy WeChat text / show growth image
```

Acceptance should be based on real teacher-side browser or phone use.

Automated checks may support implementation review, but they should not replace manual teacher workflow acceptance.

## 8. Risk Notes

- Old `sclass` and new `danceClass` still coexist.
- Fixed schedule data may be incomplete for some existing records.
- Teacher-side screens still carry old school-system structures and wording.
- `TrainingRecord` is already large and should not be split in this planning round.
- A direct query-parameter preselect should be kept minimal to avoid turning this into a routing or state-management refactor.

## 9. Final Decision

```text
FINAL_DECISION=ALLOW_DOCS_ONLY_TEACHER_COURSE_ENTRY_PLAN
```

Reason:

The project should return to the teacher's real classroom entry path before expanding validation infrastructure further. The correct next step is to plan the smallest teacher-side course-to-student-to-evaluation flow using existing `danceClass`, student list, and `TrainingRecord` capabilities.

## 10. Verification Note

Build and tests are intentionally not run in this round because the change is docs-only.
