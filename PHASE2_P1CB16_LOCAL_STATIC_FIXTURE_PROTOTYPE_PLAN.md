# Phase 2 P1-C-B-16 Local Static Fixture Prototype Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `0e0f4bc docs: plan phase 2 p1cb15 training record fact source implementation`

Current accepted tag: `v0.2-phase2-p1cb15-accepted`

Scope: docs-only planning. This round plans a future local static fixture prototype for `TrainingRecord` external fact source context. It does not create fixture JS / JSON files, does not create CSV files, does not write a parser, does not connect Google Sheets API, does not change `TrainingRecord`, frontend, backend, API, schema, packages, build state, test state, commit state, tag state, push state, or accepted status.

## 1. Purpose

P1-C-B-16 defines the smallest future local static fixture prototype boundary.

The future prototype should only validate whether `TrainingRecord` can read local structured facts for:

- `className`
- `studentName`
- `weekday`
- `startTime`
- `endTime`
- `classStatus`
- `studentStatus`
- `scheduleStatus`

The goal is to reduce repeated teacher selection of class, student, fixed lesson weekday, and fixed lesson time.

Current P1-C-B-16 does not enter implementation.

## 2. Source Documents

This plan inherits and must stay consistent with:

```text
PHASE2_P1CB11_CSV_GOOGLE_SHEETS_SAMPLE_PLAN.md
PHASE2_P1CB12_TRAINING_RECORD_EXTERNAL_FACT_SOURCE_BOUNDARY_PLAN.md
PHASE2_P1CB13_EXTERNAL_FACT_SOURCE_PRE_IMPLEMENTATION_CHECKLIST.md
PHASE2_P1CB14_CSV_SHEETS_MANUAL_ACCEPTANCE_CHECKLIST.md
PHASE2_P1CB15_TRAINING_RECORD_EXTERNAL_FACT_SOURCE_IMPLEMENTATION_PLAN.md
```

Inherited boundaries:

- External facts are only helper context for `TrainingRecord`.
- Teacher manual entry remains the main workflow.
- CSV parser and Google Sheets API are not part of this prototype.
- Attendance / Take Attendance must not be restored.

## 3. Fixture Data Boundary

The future fixture may be planned around a local file such as:

```text
frontend/src/fixtures/trainingRecordExternalFacts.js
```

P1-C-B-16 does not create that file.

The future fixture may only contain structured facts about:

- Class.
- Student.
- Fixed lesson weekday.
- Fixed lesson time.
- Status.
- A small amount of manual identification context.

The fixture must not contain:

```text
成长报告文案
五维评分
老师观察
家长建议
课堂总结
表达行为观察
图片化报告内容
```

## 4. Field Whitelist

The future local static fixture prototype may only read this whitelist:

```text
className
studentName
weekday
startTime
endTime
classStatus
studentStatus
scheduleStatus
teacherName
guardianName
guardianContact
notes
```

Field categories:

| Category | Fields | Boundary |
|---|---|---|
| TrainingRecord prefill fields | `className`, `studentName`, `weekday`, `startTime`, `endTime` | May prefill teacher-side context, but teacher must be able to correct |
| Status filtering fields | `classStatus`, `studentStatus`, `scheduleStatus` | May filter default candidate lists, but must not become report content |
| Manual identification fields | `teacherName`, `guardianName`, `guardianContact`, `notes` | May help humans identify rows, but must not enter growth report content |
| Prohibited growth report content | `teacherName`, `guardianName`, `guardianContact`, `notes`, `classStatus`, `studentStatus`, `scheduleStatus` | Must not decide report text, ratings, observations, parent advice, or images |

If future implementation needs any field outside this whitelist, it must first update a planning document and pass review.

## 5. Status Filtering Rules

Allowed status values:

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

Future default display should use:

```text
classStatus=active
studentStatus=trial or active
scheduleStatus=active
```

Default behavior:

| Status | Future behavior |
|---|---|
| `classStatus=active` | Show in default class list |
| `classStatus=paused` | Hide from default list; allow manual confirmation if planned |
| `classStatus=closed` | Hide from default list; do not delete |
| `studentStatus=trial` | Show in default student list |
| `studentStatus=active` | Show in default student list |
| `studentStatus=paused` | Hide from default list; allow manual confirmation if planned |
| `studentStatus=dropped` | Hide from default list; do not delete |
| `scheduleStatus=active` | Show in default schedule list |
| `scheduleStatus=paused` | Hide from default list; allow manual confirmation if planned |
| `scheduleStatus=cancelled` | Hide from default list; do not delete |

Paused, closed, dropped, and cancelled rows remain in the fixture if present. They should not default into the teacher's same-day main entry flow.

## 6. Time And Weekday Rules

Future fixture values must use:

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
17点30
```

Chinese weekday values require a separate mapping plan before they can pass acceptance.

## 7. TrainingRecord Interaction Plan

The future prototype should follow this minimal teacher-side flow:

```text
Teacher enters TrainingRecord
Page reads local fixture
Page shows selectable classes
Teacher selects a class
Page shows active schedules and trial / active students for that class
Teacher selects a student
Page prefills weekday / startTime / endTime
Teacher manually enters classroom content, five-dimension ratings, expression behavior, observation, and parent feedback
Submitting the growth record continues through the existing main flow
```

The prototype can add prefill convenience only. It must not change the existing `TrainingRecord` manual entry, preview, WeChat text copy, growth image display, or growth image download flows.

## 8. Fallback Rules

Fallback must be preserved in all future prototype work.

| Situation | Future behavior |
|---|---|
| Fixture file missing | Fallback to manual entry |
| Fixture data empty | Fallback to manual entry |
| Fixture data malformed | Fallback to manual entry or hide malformed rows |
| No matching class | Teacher can manually enter or select class |
| No matching student | Teacher can manually enter or select student |
| No matching schedule | Teacher can manually enter weekday and time |

The teacher must still be able to manually complete growth feedback.

## 9. Exception Handling Plan

Future prototype handling should use these categories:

```text
hide from default list
needs manual confirmation
fallback to manual
fail fixture acceptance
```

| Exception | Future handling |
|---|---|
| Missing required field | fail fixture acceptance |
| Empty required field | fail fixture acceptance |
| Illegal status | fail fixture acceptance |
| Illegal time | fail fixture acceptance |
| Illegal weekday | fail fixture acceptance unless a mapping is planned |
| Same-name student | needs manual confirmation |
| Same student in multiple classes | needs manual confirmation; show class context if clear |
| Same class with multiple fixed times | needs manual confirmation; show schedule context if clear |
| Fixture data stale | needs manual confirmation |
| Fixture file unreadable | fallback to manual |

No future implementation should auto-merge same-name students, guess times, or silently normalize invalid status values.

## 10. Existing TrainingRecord Main Flow Boundary

The future prototype must not block or alter:

- Manual `TrainingRecord` entry.
- Training record preview.
- WeChat text copy.
- Growth image display.
- Growth image download.
- Existing submit flow.

The fixture must not become a prerequisite for submitting a training record.

## 11. Attendance Boundary

P1-C-B-16 is not an Attendance repair task.

It must not:

- Restore Attendance.
- Restore Take Attendance.
- Treat attendance as part of the external fact source prototype.
- Require attendance before growth feedback can be created.

## 12. Future Phase Suggestions

Suggested sequence:

| Phase | Name | Boundary |
|---|---|---|
| P1-C-B-16 | docs-only local static fixture prototype plan | Current round; no implementation |
| P1-C-B-17 | optional fixture file shape / sample fixture review | Still docs-only or fixture-only if explicitly approved |
| P1-C-B-18 | minimal frontend static fixture prototype | Only if GPT approves implementation and restates allowed files |

Current P1-C-B-16 does not enter implementation.

## 13. Acceptance Criteria

P1-C-B-16 can pass review only if:

- It only adds this Markdown document.
- It clearly defines the fixture prototype goal.
- It defines the fixture field whitelist.
- It defines status, time, and weekday rules.
- It defines fallback behavior.
- It keeps `TrainingRecord` manual main flow unblocked.
- It does not restore Attendance / Take Attendance.
- It does not connect CSV / Google Sheets API.
- It does not change schema, API, package files, frontend, backend, or code.

## 14. Explicit Non-Actions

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
- Build permissions, billing, package, parent-side, or mini program features.

This round only allows adding:

```text
PHASE2_P1CB16_LOCAL_STATIC_FIXTURE_PROTOTYPE_PLAN.md
```

## 15. Next Step

After GPT review, the next step may be a docs-only commit for this document.

Do not create fixture files or implement frontend behavior until a later task explicitly approves implementation and restates the allowed file scope.
