# Phase 2 P1-C-B-77 TrainingRecord Lesson Context Acceptance Boundary

Date: 2026-07-03

Branch: `codex/phase-2-parent-safe-api`

Baseline HEAD: `3b3a890 feat: add phase 2 p1cb76 training record lesson context prefill`

Accepted tag: `v0.2-phase2-p1cb76-accepted`

Scope: docs-only acceptance and next-boundary record. This round does not modify frontend, backend, schema/model, API, package files, routes, data, tags, or push state.

## 1. P1-C-B-76 已完成什么

P1-C-B-76 completed the minimum frontend-only lesson-context prefill bridge:

```text
TeacherHomePage / 老师课表
-> TeacherClassDetails
-> TrainingRecord
```

Implemented behavior:

- `TeacherHomePage` forwards existing lesson context through query params.
- `TeacherClassDetails` preserves existing student/class params and appends available lesson context when opening `TrainingRecord`.
- `TrainingRecord` reads lesson context from query params.
- `TrainingRecord` displays a compact `本次课程上下文` block when context exists.
- `TrainingRecord` safely prefills existing `courseTime/date` state from `lessonDate + startTime` when available.
- Direct old `TrainingRecord` entry without lesson context remains usable.
- Save payload remains unchanged.

Explicitly not changed:

- No backend changes.
- No schema/model changes.
- No new API.
- No route changes.
- No new persisted `lessonContext`.
- No persisted `lessonSnapshotId`.
- No persisted `scheduleId`.
- No historical data migration.

## 2. 人工验收点是否覆盖

The user reported:

```text
P1-C-B-76 验收通过
```

Covered acceptance points:

| Area | Covered by P1-C-B-76 acceptance |
|---|---|
| Teacher homepage lesson entry | Yes |
| `TeacherClassDetails` entry path | Yes |
| Student `课后评价` entry | Yes |
| `TrainingRecord` shows lesson context | Yes |
| Safe prefill from lesson date/time | Yes |
| Old no-context `TrainingRecord` entry does not break | Yes |
| Existing save flow remains usable | Yes |
| Missing `lessonSnapshotId` / `scheduleId` does not block use | Yes |

Evidence boundary:

- This is user manual acceptance.
- It should be treated as accepted product evidence for the current local flow.
- It is not evidence of backend persistence, historical reporting, analytics, or parent-facing lesson identity.

## 3. 哪些问题留到后续

Deferred issues:

| Deferred issue | Reason |
|---|---|
| Persist concrete lesson identity | Requires schema/API design and compatibility decisions |
| Filter previous records by class/lesson | Current history remains student-first |
| Backfill old `StudentProgress` records | Not needed for prefill and risky without a migration plan |
| Parent-facing lesson identity display | Needs separate privacy and wording review |
| Class schedule exception handling | Requires a real schedule/lesson occurrence model |
| Make-up/cancellation/change tracking | Larger scheduling scope, not part of TrainingRecord prefill |
| Local schedule slot stable id | Existing `weeklyScheduleSlots` has no committed slot identity contract |
| Analytics by lesson occurrence | Depends on persistence first |

Current accepted state is therefore:

```text
lesson context can be displayed and used as prefill;
lesson identity is not yet a durable database fact.
```

## 4. 是否需要真正持久化 lessonSnapshotId / scheduleId

Current recommendation: not yet.

Reason:

- P1-C-B-76 already solves the immediate classroom usability gap: teachers can see the lesson context before writing feedback.
- Persisting `lessonSnapshotId` or `scheduleId` changes the data contract of `StudentProgress`.
- The system must first decide whether persisted lesson context belongs to the growth record, a future lesson occurrence model, or a schedule snapshot layer.
- Existing lesson snapshots are optional read-only context and must not become a blocking runtime dependency without a separate plan.

Persistence should be opened only if one of these real needs appears:

| Trigger | Meaning |
|---|---|
| Teachers need to revisit a record and see the exact original lesson context | Store lesson context on `StudentProgress` or linked object |
| Reports need to group records by concrete lesson occurrence | Add a stable lesson occurrence identity |
| Parent reports must show exact lesson date/time independent of `courseTime` | Add explicit persisted display context |
| Schedule exceptions become common | Introduce a real schedule/lesson occurrence layer |

If opened later, use a separate task such as:

```text
P1-C-B-78 StudentProgress lesson-context persistence boundary plan
```

That task should decide schema shape, API payload, old-record display, backfill policy, and whether parent-facing output should expose the fields.

## 5. 是否继续做 TrainingRecord 字段结构优化

Current recommendation: not immediately.

Do not start a broad `TrainingRecord` field-structure refactor just because the file is large or the data shape is imperfect.

Allowed near-term optimization only if it is tied to a real classroom issue:

- Make the existing lesson-context display clearer on phone.
- Fix a specific prefill bug.
- Fix a specific save/report regression.
- Improve wording if parents or teachers misunderstand `本次课程上下文`.

Do not combine field-structure optimization with:

- schema changes,
- backend changes,
- new reporting concepts,
- full lesson occurrence modeling,
- parent portal expansion,
- assessment redesign.

If a structural task becomes necessary, start with a docs-only boundary task first:

```text
P1-C-B-79 TrainingRecord field ownership and split boundary plan
```

It should define field ownership before any code split.

## 6. 是否需要 WorkBuddy 再研究 Canvas / Moodle

Current recommendation: no.

Reason:

- The accepted P1-C-B-76 gap was a local routing/prefill gap, not an LMS design gap.
- Canvas / Moodle research would likely pull the project toward LMS, grading, assignment, module, and course-content scope.
- The current product remains a children's dance after-class growth feedback system, not a general LMS.
- P1-C-B-74 and P1-C-B-75 already identified the immediate boundary: keep lesson context as lightweight display/prefill until persistence is explicitly needed.

Only reopen external research if the question is narrowly constrained, for example:

```text
Does a mature system store "teacher note for one concrete lesson occurrence" as a lightweight object?
```

Do not research:

- LMS modules,
- grading systems,
- rooms,
- fees,
- assignments,
- full assessments,
- course packages,
- attendance rebuilds.

## 7. Next Recommended Boundary

Current state:

```text
P1-C-B-76 = accepted
P1-C-B-77 = docs-only acceptance and boundary record
```

Recommended next action:

1. Do not enter new implementation immediately.
2. Keep P1-C-B-76 as the accepted frontend-only prefill baseline.
3. If a real issue appears in later classroom use, open a narrowly scoped hotfix.
4. If persistence becomes necessary, open a docs-only persistence boundary plan before touching schema/API.

No tag or push is implied by this document unless the user explicitly requests it.
