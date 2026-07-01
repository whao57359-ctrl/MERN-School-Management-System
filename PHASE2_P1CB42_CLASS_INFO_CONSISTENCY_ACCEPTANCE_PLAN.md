# Phase 2 P1-C-B-42 Class Info Consistency Acceptance Plan

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `96fab04 feat: add phase 2 p1cb41 admin dance class detail`

Baseline tag: `v0.2-phase2-p1cb41-accepted`

Scope: docs-only planning. This round defines class information consistency acceptance for existing display surfaces. It does not modify Admin list, Admin detail, teacher homepage, `TeacherClassDetails`, backend code, API, schema/model, Feishu helpers, LessonSnapshot, `TrainingRecord`, package files, dependencies, tags, or push state. It does not run build or tests and does not enter P1-C-B-43.

## 1. Current Accepted Baseline

P1-C-B-41 accepted the minimal Admin dance class detail entry:

```text
/Admin/danceclasses
-> click 详情
-> /Admin/danceclasses/class/:id
-> read-only dance class detail
-> 返回舞蹈班级
```

The current Admin mainline is:

```text
/Admin/danceclasses
-> 舞蹈班级主入口
-> 设置固定上课时间
-> 查看只读详情
-> 返回舞蹈班级列表
```

The current teacher classroom chain remains:

```text
teacher homepage
-> /Teacher/class
-> student list
-> TrainingRecord entry
```

P1-C-B-42 does not change these flows. It defines how to verify that the same class facts appear consistently across them.

## 2. Consistency Target

The consistency target is the same dance class displayed in four places:

1. Admin dance class list.
2. Admin dance class read-only detail.
3. Teacher homepage course card / local class entry.
4. `TeacherClassDetails`.

Core fields:

- 班级名
- 固定上课时间

Auxiliary observed fields:

- 舞种
- 级别

P1-C-B-42 focuses on whether the same underlying class fact is visible and readable. It does not require a code refactor or shared formatter in this round.

## 3. Display Surface Inventory

| Surface | File | Current display |
|---|---|---|
| Admin list | `frontend/src/pages/admin/danceClassRelated/ShowDanceClasses.js` | `danceClassName`, `danceStyle`, `level`, fixed schedule |
| Admin detail | `frontend/src/pages/admin/danceClassRelated/DanceClassDetails.js` | `danceClassName`, `danceStyle`, `level`, fixed schedule, school, timestamps |
| Teacher homepage | `frontend/src/pages/teacher/TeacherHomePage.js` | course name, schedule text, subject/style fallback |
| Teacher class details | `frontend/src/pages/teacher/TeacherClassDetails.js` | class name, schedule text, student list, `TrainingRecord` entry |

## 4. Field Source Mapping

Admin list reads the dance class list data:

```text
GET /DanceClassList/:adminId
-> danceClassesList[]
-> ShowDanceClasses
```

Admin detail reads the dance class detail data:

```text
GET /DanceClass/:id
-> danceClassDetails
-> DanceClassDetails
```

Teacher homepage and `TeacherClassDetails` read class facts through student class population:

```text
GET /DanceClass/Students/:classId
-> danceClassStudents[]
-> populated student.danceClass
-> TeacherHomePage / TeacherClassDetails
```

The populated teacher-side class fields currently include:

```text
danceClassName
danceStyle
level
scheduleDays
startTime
endTime
```

## 5. Acceptance Scenarios

Use a known dance class such as:

```text
拉丁舞初级A班
```

Scenario A: Admin list to Admin detail

- Open `/Admin/danceclasses`.
- Confirm the class name shown in the list.
- Confirm the fixed schedule shown in the list.
- Click `详情`.
- Confirm the detail page shows the same class name and fixed schedule.
- Return to `/Admin/danceclasses`.

Scenario B: Admin list to teacher homepage

- Confirm `/Admin/danceclasses` shows the target class name and fixed schedule.
- Log in or view the teacher account assigned to that class.
- Open the teacher homepage.
- Confirm the local class entry shows the same class name and fixed schedule when using the local class fallback.

Scenario C: teacher homepage to `TeacherClassDetails`

- From the teacher homepage, open the class/student list entry.
- Confirm `TeacherClassDetails` shows the same class name and fixed schedule as the teacher homepage entry.
- Confirm the expected student list remains visible.
- Confirm the `课后评价` / `TrainingRecord` entry remains visible.

Scenario D: unset fixed schedule observation

- If a class has no fixed schedule, record the displayed fallback text in Admin list/detail and teacher surfaces.
- Do not fix wording in P1-C-B-42.

## 6. Known Differences / Deferred Fixes

Current known display difference:

```text
Admin fallback: 上课时间待设置
Teacher fallback: 固定上课时间待设置
```

This is acceptable for P1-C-B-42 as an observation, not a blocker, because the primary accepted class currently has fixed schedule data and should show the concrete schedule text.

Potential P1-C-B-43 follow-up:

- Unify schedule fallback wording.
- Consider a small shared schedule formatter only if duplication starts causing visible inconsistencies.
- Keep any formatter extraction narrow and frontend-only unless a separate plan authorizes more.

## 7. Explicit Non-Goals

P1-C-B-42 does not authorize:

- Code changes.
- Admin list changes.
- Admin detail changes.
- Teacher homepage changes.
- `TeacherClassDetails` changes.
- `formatDanceClassSchedule` refactor.
- Shared helper extraction.
- Backend/API/schema/model changes.
- Feishu helper changes.
- LessonSnapshot changes.
- `TrainingRecord` changes.
- Student management.
- Teacher assignment.
- Attendance, course package, billing, or full class management.
- Build or tests.
- Tag or push.
- P1-C-B-43 implementation.

## 8. P1-C-B-43 Recommendation

If P1-C-B-42 is accepted, P1-C-B-43 may choose one of two small next steps:

1. Manual/browser acceptance only: verify the four surfaces against the known class and record the result.
2. Minimal wording consistency fix: unify the empty schedule fallback text if acceptance finds it confusing.

Do not combine these with broader class-system work.

P1-C-B-43 should remain bounded to class information consistency and should not become a mature class management system.

## 9. P1-C-B-42 Acceptance Criteria

This plan is acceptable if it:

- Identifies the four display surfaces.
- Defines class name and fixed schedule as the core consistency fields.
- Records dance style and level as auxiliary observed fields.
- Maps Admin list, Admin detail, teacher homepage, and `TeacherClassDetails` to their current data sources.
- Provides acceptance scenarios for Admin list/detail, teacher homepage, and `TeacherClassDetails`.
- Records the current fallback wording difference as a deferred observation.
- Explicitly excludes code changes, build/test, tag, push, and P1-C-B-43 implementation.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-42 班级基础信息一致性验收规划
执行分支：codex/phase-2-parent-safe-api
起始 commit：96fab04 feat: add phase 2 p1cb41 admin dance class detail
当前 accepted tag：v0.2-phase2-p1cb41-accepted
最终 commit：
本次修改文件：PHASE2_P1CB42_CLASS_INFO_CONSISTENCY_ACCEPTANCE_PLAN.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-43：No
Final git status：
下一接收方：GPT
接收方动作：检阅 P1-C-B-42 班级基础信息一致性验收规划，判断是否 accepted/tag 或进入 P1-C-B-43 小步验收/文案一致性处理
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
