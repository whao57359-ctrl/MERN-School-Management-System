# Phase 2 P1-C-B-40 Admin Dance Class Detail Scope Plan

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `a8e7586 fix: clarify phase 2 p1cb39 admin class navigation`

Baseline tag: `v0.2-phase2-p1cb39-accepted`

Scope: docs-only planning. This round does not implement a detail page, modify frontend routes, change business code, backend code, API, schema/model, Feishu helpers, LessonSnapshot, `TrainingRecord`, teacher-side pages, student list behavior, package files, dependencies, tags, or push state. It does not run build or tests and does not enter P1-C-B-41.

## 1. Current Accepted Baseline

P1-C-B-39 accepted the Admin navigation cleanup:

```text
/Admin/danceclasses is now the clear Admin dance-class main entry
/Admin/classes remains available as a legacy generic class route/page
```

The current accepted classroom chain remains:

```text
Admin dance class fixed schedule
-> teacher homepage fixed schedule display
-> /Teacher/class class details
-> student list
-> TrainingRecord entry
```

`/Admin/danceclasses` now has higher product visibility. That makes the disabled `详情暂不可用` button more visible as an unfinished Admin action.

## 2. Problem Statement

`frontend/src/pages/admin/danceClassRelated/ShowDanceClasses.js` currently renders each dance-class card with:

```text
详情暂不可用
设置时间
删除
```

The disabled `详情暂不可用` button came from the P1-C-B-37 hotfix boundary. It prevented an unsafe or misleading detail action while the fixed schedule edit path was being stabilized.

Now that `/Admin/danceclasses` is the main Admin class entry, continuing to show a disabled detail button has two problems:

- It looks like a broken primary workflow.
- It creates uncertainty about whether Admin should inspect class facts before or after setting fixed schedule.

The next step should not be a full class management system. It should decide the smallest useful detail surface that removes the disabled affordance without expanding scope.

## 3. Scope Decision

P1-C-B-41 should restore a minimal read-only Admin dance class detail entry.

Preferred direction:

```text
/Admin/danceclasses list card
-> clickable 详情
-> minimal read-only dance class detail page
-> 返回舞蹈班级
```

This is better than keeping `详情暂不可用` because the existing UI already presents a detail action. A working read-only detail page is clearer than a disabled button, and it can reuse existing data without changing the backend or schema.

This is also safer than building full management because the accepted teacher classroom chain depends only on class facts, fixed schedule, student list, and `TrainingRecord` entry. The Admin detail page should only inspect existing class facts.

## 4. Allowed Detail Fields

The minimal detail page may display only existing `danceClass` fields:

- 班级名: `danceClassName`
- 舞种: `danceStyle`
- 级别: `level`
- 固定上课时间: `scheduleDays`, `startTime`, `endTime`
- 所属学校: `school.schoolName` if already populated by the detail API
- 创建时间: `createdAt` if available
- 更新时间: `updatedAt` if available

The fixed schedule display should use the same readable format already used by the list:

```text
每周一、周三 17:00-18:00
```

If schedule data is missing, the detail page should show a readable fallback such as:

```text
上课时间待设置
```

## 5. Existing Capabilities to Reuse

P1-C-B-41 can reuse existing capabilities:

- Backend route: `GET /DanceClass/:id`
- Backend controller: `getDanceClassDetail`
- Frontend Redux action: `getDanceClassDetails`
- Frontend Redux state: `danceClassDetails`

Current backend detail behavior:

- Finds the dance class by id.
- Populates `school` with `schoolName`.
- Returns `{ message: '未找到该班级' }` when missing.

No new API is required for the minimal read-only detail page.

## 6. Explicit Non-Goals

P1-C-B-40 and the recommended P1-C-B-41 implementation do not authorize:

- Schema/model changes.
- New backend API.
- New dance-class write fields.
- Student management in the Admin dance-class detail page.
- Teacher assignment.
- Attendance.
- Make-up lesson handling.
- Course package or billing.
- Full class detail system.
- `/Admin/classes` legacy cleanup.
- LessonSnapshot changes.
- Feishu helper changes.
- `TrainingRecord` main-logic changes.
- Teacher-side route or UI changes.
- Student-list data structure changes.

## 7. Legacy Route Safety

`/Admin/classes` remains the legacy generic class route/page.

P1-C-B-41 should not delete or change:

- `/Admin/classes`
- `/Admin/classes/class/:id`
- `/Admin/addclass`
- legacy `sclass` page files

The new Admin dance-class detail entry, if implemented, should live under the dance-class path, for example:

```text
/Admin/danceclasses/class/:id
```

This keeps the current product distinction clear:

```text
/Admin/danceclasses = current dance-class mainline
/Admin/classes = legacy generic class area
```

## 8. Teacher-Side / TrainingRecord Impact

P1-C-B-41 should not affect:

- `/Teacher/class`
- teacher homepage class card behavior
- student list visibility
- `TrainingRecord` entry from the student list
- fixed schedule display in teacher homepage
- fixed schedule display in teacher class details

The Admin detail page is an operator read-only surface. It should not own teacher-side classroom context or growth-report behavior.

## 9. Proposed P1-C-B-41 Implementation Boundary

Recommended minimum implementation:

1. Add an Admin route such as `/Admin/danceclasses/class/:id`.
2. Add one minimal Admin dance-class detail component.
3. Change `详情暂不可用` in `ShowDanceClasses` to clickable `详情`.
4. On click, navigate to `/Admin/danceclasses/class/:id`.
5. In the detail page, dispatch `getDanceClassDetails(id)`.
6. Display only the allowed fields from Section 4.
7. Provide a clear `返回舞蹈班级` action back to `/Admin/danceclasses`.
8. If the API returns a message or request error, display readable error text and keep the return action available.

Recommended file boundary:

- Admin route file.
- Admin dance-class list file.
- New minimal Admin dance-class detail component file.

Do not modify teacher-side files, backend files, schema/model files, `TrainingRecord`, LessonSnapshot, or Feishu helpers.

## 10. P1-C-B-41 Acceptance Criteria

P1-C-B-41 can be accepted if:

- `/Admin/danceclasses` remains the main Admin dance-class entry.
- Each dance-class card has a clickable `详情` action.
- `详情` opens a minimal read-only detail page.
- Detail page shows class name, dance style, level, fixed schedule, and available school/timestamp fields.
- Detail page has `返回舞蹈班级`.
- API not-found or request failure shows readable feedback.
- Setting fixed schedule from the list still works.
- `/Admin/classes` legacy route/page remains available.
- `/Teacher/class`, student list, `TrainingRecord`, and fixed schedule display remain unaffected.

## 11. P1-C-B-40 Acceptance Criteria

This P1-C-B-40 plan is acceptable if it:

- Explains where `详情暂不可用` comes from and why it is now a problem.
- Chooses minimal read-only detail restoration as the next step.
- Limits displayed fields to existing `danceClass` data.
- Identifies `GET /DanceClass/:id`, `getDanceClassDetails`, and `danceClassDetails` as reusable capabilities.
- Explicitly forbids schema/model/API expansion and full class management.
- Protects `/Teacher/class`, student list, `TrainingRecord`, fixed schedule display, and `/Admin/classes`.
- Defines P1-C-B-41 as the next possible implementation step without entering it.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-40 Admin 舞蹈班级详情入口范围规划
执行分支：codex/phase-2-parent-safe-api
起始 commit：a8e7586 fix: clarify phase 2 p1cb39 admin class navigation
当前 accepted tag：v0.2-phase2-p1cb39-accepted
最终 commit：
本次修改文件：PHASE2_P1CB40_ADMIN_DANCE_CLASS_DETAIL_SCOPE_PLAN.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-41：No
Final git status：
下一接收方：GPT
接收方动作：检阅 P1-C-B-40 Admin 舞蹈班级详情入口范围规划，判断是否允许下一轮进入 P1-C-B-41 最小只读详情入口实现
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
