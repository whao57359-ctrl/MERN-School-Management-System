# Phase 2 P1-C-B-36 Class Fixed Schedule Source And Entry Plan

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `43e2022 fix: handle phase 2 p1cb35 lesson class fallback`

Baseline tag: `v0.2-phase2-p1cb35-accepted`

Scope: docs-only planning. This round does not modify frontend business code, backend code, API, schema/model, `TrainingRecord`, LessonSnapshot, Feishu helpers, package files, dependencies, tags, or push state. It does not run build or tests and does not enter P1-C-B-37.

## 1. Current Problem

P1-C-B-35 mobile acceptance passed:

```text
老师首页课程卡片可见
点击课程卡片能进入班级页
班级页能显示当前课程信息
学生列表显示小明、小红
课后评价按钮可见
Network Error 不再阻断主链
```

The remaining deferred issue is:

```text
页面仍显示“固定上课时间待设置”
```

This does not block P1-C-B-35, but it weakens the class context needed for a stable classroom workflow. The next planning question is not how to build a full timetable system. It is how to decide the smallest reliable source and setting entry for fixed class schedule.

## 2. Existing Implementation Facts

The local `danceClass` model already has fixed schedule fields:

```text
scheduleDays
startTime
endTime
```

`backend/controllers/danceClass-controller.js` already writes these fields during `danceClassCreate`.

`frontend/src/pages/admin/danceClassRelated/AddDanceClass.js` already lets Admin set:

- 固定上课星期
- 开始时间
- 结束时间

Current display paths already know how to show schedule text when data exists:

- `frontend/src/pages/admin/danceClassRelated/ShowDanceClasses.js`
- `frontend/src/pages/teacher/TeacherHomePage.js`
- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `frontend/src/pages/teacher/TrainingRecord.js`

Current inspected route/controller set does not show an obvious class schedule update/edit route. There is create, list, detail, students, and delete, but no clear `PUT /DanceClass/:id` style update path for schedule edits.

## 3. P1-C-B-36 Decision Matrix

| Question | Decision |
|---|---|
| 谁设置固定上课时间 | Admin / school operator first |
| 设置在哪里 | Existing Admin dance class management area, preferably class detail/edit path |
| 数据存在哪里 | Existing `danceClass.scheduleDays`, `danceClass.startTime`, `danceClass.endTime` |
| 老师首页怎么读取 | Continue reading from local class context / populated student `danceClass` fallback |
| 班级详情怎么读取 | Continue reading the same class context and display helper |
| 是否进入 `TrainingRecord` 数据 | No. Fixed schedule is class-level context, not a training-record observation |
| 是否影响 LessonSnapshot | No for this phase. Keep LessonSnapshot as external fact-source snapshot |
| P1-C-B-37 是否实现 | Yes, if this plan is accepted, but only as a minimal local schedule edit/display workflow |

## 4. Product Boundary

Fixed class schedule should remain class-level data.

It should not become:

- A `TrainingRecord` field.
- A parent-report field edited per lesson.
- An attendance source.
- A billing or make-up lesson system.
- A Feishu writeback target.
- A generic timetable management module.

Teacher-side pages should read and display the schedule. Admin-side management should own setup and correction.

Teacher-side editing should stay deferred unless a later product decision explicitly opens teacher-side class management.

## 5. LessonSnapshot Boundary

LessonSnapshot remains external course snapshot context:

```text
Feishu / external fact source
-> normalized facts
-> LessonSnapshot
-> teacher homepage course card
```

Local fixed schedule remains local fallback/classroom context:

```text
danceClass.scheduleDays / startTime / endTime
-> teacher homepage fallback
-> class details
-> TrainingRecord display context
```

P1-C-B-36 does not merge these sources.

Do not make LessonSnapshot write back to Mongo. Do not make local `danceClass` schedule overwrite external Feishu schedules. If later both sources exist, the UI can display which source is active, but data ownership should remain separate.

## 6. P1-C-B-37 Recommendation

If P1-C-B-36 is accepted, P1-C-B-37 should implement the smallest local schedule fix:

1. Confirm whether Admin class detail currently has an edit page or only a read page.
2. If no edit path exists, add the smallest Admin-side class schedule edit entry.
3. Reuse existing `danceClass` fields; do not add schema fields.
4. Add or expose the minimum update API only if the current backend truly lacks one.
5. Verify that after setting `拉丁舞初级A班` schedule, teacher homepage and class details no longer show `固定上课时间待设置`.

Preferred P1-C-B-37 implementation boundary:

- Admin-side schedule edit first.
- Existing `danceClass` model fields only.
- Teacher homepage and class details display verification only.
- No LessonSnapshot writeback.
- No Feishu sync.
- No `TrainingRecord` main-logic change.
- No parent side.
- No automatic attendance.

## 7. Future P1-C-B-37 Test Plan

Manual acceptance should cover:

- Admin sets or edits fixed schedule for `拉丁舞初级A班`.
- Teacher homepage shows the saved fixed schedule instead of `固定上课时间待设置`.
- Teacher class details shows the same fixed schedule.
- Fallback class entry still opens the class/student page.
- Student list still shows expected students.
- LessonSnapshot failure does not block local schedule display.
- `TrainingRecord` still opens from the student list.

Not required for P1-C-B-37 unless separately planned:

- Full build.
- Feishu schedule sync.
- Teacher-side editing.
- Parent-side schedule display.
- Attendance or make-up lesson handling.

## 8. Current Non-Goals

P1-C-B-36 does not authorize:

- Code changes.
- API or schema changes.
- Backend implementation.
- Admin edit implementation.
- Teacher edit implementation.
- LessonSnapshot changes.
- Feishu helper changes.
- `TrainingRecord` changes.
- Build or tests.
- Tag or push.
- P1-C-B-37 execution.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-36 班级固定上课时间数据来源与最小设置入口规划
执行分支：codex/phase-2-parent-safe-api
起始 commit：43e2022 fix: handle phase 2 p1cb35 lesson class fallback
当前 accepted tag：v0.2-phase2-p1cb35-accepted
最终 commit：
本次修改文件：PHASE2_P1CB36_CLASS_FIXED_SCHEDULE_SOURCE_AND_ENTRY_PLAN.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-37：No
Final git status：
下一接收方：GPT
接收方动作：检阅 P1-C-B-36 固定上课时间数据来源与设置入口规划，判断是否允许下一轮进入 P1-C-B-37 最小 Admin 侧 schedule edit/display 实现
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
