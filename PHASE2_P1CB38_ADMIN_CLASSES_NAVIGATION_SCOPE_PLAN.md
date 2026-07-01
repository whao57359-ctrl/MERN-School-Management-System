# Phase 2 P1-C-B-38 Admin Classes Navigation Scope Plan

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `2eb0130 fix: handle phase 2 p1cb37 schedule editor admin interactions`

Baseline tag: `v0.2-phase2-p1cb37-accepted`

Scope: docs-only planning. This round does not modify frontend business code, routes, backend code, API, schema/model, Feishu helpers, LessonSnapshot, `TrainingRecord`, package files, dependencies, tags, or push state. It does not run build or tests and does not enter P1-C-B-39.

## 1. Current Accepted Baseline

P1-C-B-37 has been accepted and locally frozen.

Current accepted classroom chain:

```text
Admin sets fixed schedule for dance class
-> teacher homepage shows fixed schedule
-> class details shows the same fixed schedule
-> student list shows expected students
-> post-class TrainingRecord entry is available
```

The accepted mainline uses the dance-class data path. The next planning question is how to avoid Admin navigation ambiguity while protecting the accepted teacher-side classroom workflow.

## 2. Problem Statement

Admin currently exposes both:

- `Classes`
- `Dance Classes`

This creates an operator-facing ambiguity. The generic `Classes` page looks like a class-management entry, but the current dance-school mainline is built around `Dance Classes`.

P1-C-B-38 should decide navigation ownership and next-step scope only. It should not delete pages or rewrite the legacy class system.

## 3. Route Inventory

Current inspected Admin routes:

| Route | Current page | Data path | Current role |
|---|---|---|---|
| `/Admin/classes` | `ShowClasses` | `sclass` | Legacy generic school class list |
| `/Admin/classes/class/:id` | `ClassDetails` | `sclass` / subject flows | Legacy generic class detail |
| `/Admin/addclass` | `AddClass` | `sclass` | Legacy generic class creation |
| `/Admin/class/addstudents/:id` | `AddStudent` with class situation | `sclass` student assignment | Legacy generic student add flow |
| `/Admin/danceclasses` | `ShowDanceClasses` | `danceClass` | Current dance-class main entry |
| `/Admin/adddanceclass` | `AddDanceClass` | `danceClass` | Current dance-class creation entry |

Current Admin sidebar exposes both `/Admin/classes` and `/Admin/danceclasses`.

## 4. Mainline Decision

`/Admin/danceclasses` should be treated as the current primary dance-school class management entry.

Reasons:

- It uses the `danceClass` data path.
- It owns the accepted fixed schedule setup UI.
- It matches the current teacher-side schedule display path.
- It is closer to the dance-school product direction than the generic school `sclass` page.

`/Admin/classes` should be treated as a legacy generic class page for now.

It should not be deleted in P1-C-B-38.

## 5. Legacy Risk Review

`/Admin/classes` still has code-level routes and flows:

- Generic class list.
- Generic class detail.
- Add subject.
- Add student.
- Delete UI, currently disabled.

Because these routes still exist, a direct deletion would be a higher-risk cleanup than the current phase needs.

The safer interpretation is:

```text
Keep route/page available
-> reduce or clarify navigation later
-> do not remove legacy code until dependency review is complete
```

P1-C-B-38 does not authorize deleting `/Admin/classes`, deleting `sclass` files, or rewriting generic class/student/subject flows.

## 6. Teacher-Side Impact

Teacher-side `/Teacher/class` should remain unaffected by this Admin navigation decision.

Current teacher-side class flow reads teacher/class context and the dance-class student path. It does not depend on the Admin sidebar `Classes` entry as the accepted classroom mainline.

The P1-C-B-37 accepted chain should therefore remain:

```text
teacher homepage
-> /Teacher/class
-> class details
-> student list
-> TrainingRecord entry
```

No teacher route change is recommended in P1-C-B-38.

## 7. Student List / TrainingRecord / Schedule Impact

P1-C-B-38 should not affect:

- Student list visibility.
- `TrainingRecord` entry from the class student list.
- Fixed schedule display on teacher homepage.
- Fixed schedule display in class details.
- LessonSnapshot fallback behavior.
- Feishu helper behavior.

The schedule source remains local `danceClass.scheduleDays`, `danceClass.startTime`, and `danceClass.endTime` for the accepted local class context.

`TrainingRecord` remains a post-class growth-report workflow and should not become the owner of fixed class schedule navigation.

## 8. P1-C-B-39 Recommendation

If P1-C-B-38 is accepted, P1-C-B-39 may consider the smallest Admin navigation cleanup.

Recommended P1-C-B-39 boundary:

1. Keep `/Admin/classes` route available.
2. Do not delete legacy pages.
3. Hide, weak-label, or move the `Classes` sidebar entry only after confirming no accepted mainline depends on it.
4. Keep `/Admin/danceclasses` visible as the main Admin class-management entry.
5. Verify that teacher homepage, `/Teacher/class`, student list, `TrainingRecord` entry, and fixed schedule display still work.

P1-C-B-39 should not become a full class-system rewrite.

## 9. Explicit Non-Goals

P1-C-B-38 does not authorize:

- Frontend route changes.
- Sidebar changes.
- Page deletion.
- Legacy `sclass` cleanup.
- Backend/API/schema/model changes.
- Feishu helper changes.
- LessonSnapshot changes.
- `TrainingRecord` changes.
- Teacher-side route changes.
- Student-list logic changes.
- Fixed schedule logic changes.
- Build or tests.
- Tag or push.
- P1-C-B-39 implementation.

## 10. Acceptance Criteria

This plan is acceptable if it answers:

- `/Admin/classes` is currently treated as a legacy generic class page.
- `/Admin/danceclasses` is the current dance-class main entry.
- `/Admin/classes` should not be deleted in this round.
- `/Admin/classes` may be hidden, weak-labeled, or moved in a future minimal navigation cleanup only after dependency review.
- Teacher `/Teacher/class` should remain unaffected.
- Student list, `TrainingRecord`, and fixed schedule display should remain unaffected.
- P1-C-B-39 may be considered for minimal Admin navigation cleanup, but only with the accepted teacher classroom chain protected.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-38 Admin Classes 与 Dance Classes 导航取舍规划
执行分支：codex/phase-2-parent-safe-api
起始 commit：2eb0130 fix: handle phase 2 p1cb37 schedule editor admin interactions
当前 accepted tag：v0.2-phase2-p1cb37-accepted
最终 commit：
本次修改文件：PHASE2_P1CB38_ADMIN_CLASSES_NAVIGATION_SCOPE_PLAN.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-39：No
Final git status：
下一接收方：GPT
接收方动作：检阅 P1-C-B-38 Admin 导航取舍规划，判断是否允许下一轮进入 P1-C-B-39 最小 Admin 导航清理
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
