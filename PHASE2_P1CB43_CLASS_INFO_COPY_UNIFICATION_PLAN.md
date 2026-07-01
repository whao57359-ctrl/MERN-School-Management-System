# Phase 2 P1-C-B-43 Class Info Copy Unification Plan

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `dec8731 docs: plan phase 2 p1cb42 class info consistency acceptance`

Baseline tag: `v0.2-phase2-p1cb42-accepted`

Scope: docs-only planning. This round inventories copy differences and defines the smallest possible next implementation boundary. It does not modify frontend code, backend code, API, schema/model, Feishu helpers, LessonSnapshot, `TrainingRecord`, teacher routes, student list behavior, package files, dependencies, tags, or push state. It does not run build or tests and does not enter P1-C-B-44.

## 1. Current Accepted Baseline

P1-C-B-42 accepted the class information consistency acceptance plan.

The four class information display surfaces are:

1. Admin dance class list.
2. Admin dance class read-only detail.
3. Teacher homepage.
4. `TeacherClassDetails`.

P1-C-B-43 narrows the next question from data consistency to copy consistency:

```text
same class fact
-> same or compatible field label
-> same fixed schedule wording
-> same empty schedule fallback
```

## 2. Current Copy Inventory

### Admin list

Surface:

```text
/Admin/danceclasses
```

Current page title:

```text
舞蹈班级
```

Current class card copy:

```text
<班级名>
舞种：<danceStyle> | 级别：<level>
固定上课时间：<scheduleText>
```

Current fixed schedule fallback:

```text
上课时间待设置
```

### Admin read-only detail

Surface:

```text
/Admin/danceclasses/class/:id
```

Current page title:

```text
舞蹈班级详情
只读基础信息
```

Current detail labels:

```text
班级名
舞种
级别
固定上课时间
所属学校
创建时间
更新时间
```

Current fixed schedule fallback:

```text
上课时间待设置
```

Other empty field fallback:

```text
暂无
```

### Teacher homepage

Surface:

```text
/
/Teacher/dashboard
```

Current class entry copy:

```text
<courseName>
<subjectName> · <scheduleText>
学生 <count> 人 · 进入后选择学生填写课后评价
```

Current fixed schedule fallback:

```text
固定上课时间待设置
```

Role-specific copy that should remain acceptable:

```text
舞蹈班级 → 学生列表 → 课后评价 → 家长报告
```

### TeacherClassDetails

Surface:

```text
/Teacher/class
```

Current page title:

```text
Class Details
```

Current class card copy:

```text
<className>
<scheduleText> · 学生列表 · 课后评价 · 家长报告
```

Current fixed schedule fallback:

```text
固定上课时间待设置
```

## 3. Inconsistency Review

### Field labels

Consistent enough:

- Admin list and Admin detail both use `舞种`.
- Admin list and Admin detail both use `级别`.
- Admin detail uses explicit `班级名`; Admin list and teacher surfaces use the class name as title.

Acceptable role difference:

- Teacher homepage combines course/style and schedule into a classroom entry line.
- `TeacherClassDetails` combines schedule with workflow text.

These differences do not change field meaning and do not need correction in P1-C-B-44.

### Fixed schedule value format

Current value format is compatible across all four surfaces when schedule data exists:

```text
每周一、周三 17:00-18:00
```

No value-format change is required.

### Empty fixed schedule fallback

Current mismatch:

```text
Admin list/detail: 上课时间待设置
Teacher homepage/details: 固定上课时间待设置
```

This is the main copy inconsistency. It does not block current use, but it is small enough to unify in the next implementation round.

### Page title

Current mismatch:

```text
Admin detail: 舞蹈班级详情
TeacherClassDetails: Class Details
```

This is visible and easy to correct. The preferred copy is:

```text
班级详情
```

Use `班级详情` rather than `舞蹈班级详情` for teacher-side context, because teacher-side already sits inside the classroom workflow and should stay compact on mobile.

## 4. P1-C-B-44 Minimal Code Unification Boundary

P1-C-B-44 may implement only the following small copy changes:

1. Change Admin list fixed schedule fallback from `上课时间待设置` to `固定上课时间待设置`.
2. Change Admin read-only detail fixed schedule fallback from `上课时间待设置` to `固定上课时间待设置`.
3. Change `TeacherClassDetails` page title from `Class Details` to `班级详情`.

P1-C-B-44 should not change:

- The existing fixed schedule value format.
- Teacher homepage course-entry sentence structure.
- Admin list row layout.
- Admin detail field list.
- Data source logic.
- Routes.
- `TrainingRecord`.

## 5. Role Differences to Preserve

Admin can keep management-oriented labels:

```text
舞种
级别
固定上课时间
所属学校
创建时间
更新时间
```

Teacher surfaces can keep workflow-oriented copy:

```text
学生列表
课后评价
家长报告
进入后选择学生填写课后评价
```

This role difference is useful. It does not represent inconsistent data meaning.

## 6. Strict Non-Goals

P1-C-B-43 and the recommended P1-C-B-44 implementation do not authorize:

- Schema/API/model/backend changes.
- `TrainingRecord` main-logic changes.
- Student list changes.
- Teacher route changes.
- LessonSnapshot changes.
- Feishu helper changes.
- Student management.
- Teacher assignment.
- Attendance.
- Course package or billing.
- Full class management rewrite.
- Shared helper extraction unless separately authorized.
- Build or tests in this docs-only round.
- Tag or push.
- P1-C-B-44 execution in this round.

## 7. P1-C-B-44 Acceptance Criteria

If P1-C-B-44 is later authorized, it can be accepted if:

- Admin list empty fixed schedule shows `固定上课时间待设置`.
- Admin detail empty fixed schedule shows `固定上课时间待设置`.
- Teacher homepage still shows `固定上课时间待设置` for empty schedule.
- `TeacherClassDetails` still shows `固定上课时间待设置` for empty schedule.
- `TeacherClassDetails` page title is `班级详情`.
- Existing schedule values still show in the current format.
- `/Admin/danceclasses`, `/Admin/danceclasses/class/:id`, teacher homepage, and `/Teacher/class` still load.
- No schema/API/backend/route/student-list/`TrainingRecord` behavior changed.

## 8. P1-C-B-43 Acceptance Criteria

This plan is acceptable if it:

- Lists the current copy for all four display surfaces.
- Identifies fixed schedule fallback text as the main inconsistency.
- Identifies the English `Class Details` title as a small visible mismatch.
- Separates acceptable role differences from copy problems.
- Allows P1-C-B-44 minimal code unification only for copy and empty fixed schedule fallback.
- Explicitly forbids broader class management, backend, schema, route, student list, and `TrainingRecord` changes.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-43 班级基础信息文案统一规划
执行分支：codex/phase-2-parent-safe-api
起始 commit：dec8731 docs: plan phase 2 p1cb42 class info consistency acceptance
当前 accepted tag：v0.2-phase2-p1cb42-accepted
最终 commit：
本次修改文件：PHASE2_P1CB43_CLASS_INFO_COPY_UNIFICATION_PLAN.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-44：No
Final git status：
下一接收方：GPT
接收方动作：检阅 P1-C-B-43 班级基础信息文案统一规划，判断是否 accepted/tag 或进入 P1-C-B-44 最小文案统一实现
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
