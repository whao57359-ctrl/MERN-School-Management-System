# Phase 2 P1-C-B-68 Schedule And Class Group Copy Manual Checklist

Date: 2026-07-02

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
P1-C-B-67 accepted
commit: 502e578 feat: refine phase 2 p1cb67 class group copy
tag:    v0.2-phase2-p1cb67-accepted
```

Read-only preflight note:

```text
Current HEAD at checklist creation:
5d27f9c chore: add project os canonical dashboard

Current HEAD tag at checklist creation:
v0.2-project-os-canonical-dashboard-accepted
```

Scope: docs-only manual acceptance checklist. This round organizes the real-use verification path after P1-C-B-67 accepted so the next phase can decide whether to prioritize teacher schedule usability, Admin schedule maintenance, class WeChat group copy V2, or `TrainingRecord` mainline regression checking.

This round does not modify frontend code, backend code, API, schema/model, package files, lockfiles, build configuration, smoke scripts, database seed data, tags, or push state. It does not enter P1-C-B-69, P1-C-B-70, P1-C-B-71, or P1-C-B-72.

## 1. Current Accepted Mainline

The current accepted classroom and feedback path is:

```text
Admin 班级 / 固定课表
-> 老师课表
-> TeacherClassDetails
-> 班级微信群文案
-> TrainingRecord 成长反馈
```

Expanded product mainline:

```text
Admin /Admin/danceclasses
-> 舞蹈班级详情
-> 固定课表
-> 老师首页 / 老师课表
-> TeacherClassDetails
-> 班级微信群文案
-> TrainingRecord
-> 家长微信文案 / 成长图片 / 五维趋势 / 下节课提醒
```

P1-C-B-65 added teacher/Admin visual schedule views.

P1-C-B-66 clarified the growth image save path hints.

P1-C-B-67 refined class WeChat group copy and reduced crowded helper text in `TeacherClassDetails`.

This checklist verifies real-use readiness only. It does not expand the product into attendance, billing, course packages, complex scheduling, parent portal, WeChat API integration, or AI model integration.

## 2. Result Definitions

| Result | Meaning |
|---|---|
| `PASS` | The behavior was manually checked and matches the accepted mainline requirement. |
| `FAIL` | The issue blocks real use of the accepted classroom/schedule/group-copy mainline and needs the smallest separate repair task. |
| `DEFERRED` | The observation does not block the current mainline and should be handled separately. |
| `PENDING / NOT_EXECUTED` | The row has not been manually verified yet. |

Do not mark any row as `PASS` unless the behavior was actually checked by the user or a separately recorded manual acceptance source.

## 3. Test Account / Test Data Assumptions

Use the current seeded or accepted local test data unless a later handoff states otherwise.

Suggested manual data:

| Item | Expected / Recorded Value |
|---|---|
| Admin route | `/Admin/danceclasses` |
| Teacher route | Teacher Dashboard, teacher schedule area, `TeacherClassDetails`, `TrainingRecord` |
| Target class | `拉丁舞初级A班` or current accepted local target class |
| Teacher account | `li ming gui`, `wanghao`, or current accepted teacher test account |
| Fixed schedule examples | Regular weekly time and at least one irregular time if available |
| Student list | Current accepted local students for the target class |

If the exact class, teacher, school, campus, weekday, or time differs because Admin intentionally changed local test data, the acceptance point is consistency across Admin class facts, teacher schedule, `TeacherClassDetails`, class WeChat group copy, and `TrainingRecord`.

## 4. Admin Manual Acceptance Path

Goal: verify that Admin can still understand and maintain class facts and fixed schedule without accidentally entering a complex scheduling or generic school-management flow.

Manual path:

```text
Admin login
-> /Admin/danceclasses
-> open target dance class
-> inspect class details
-> inspect or edit fixed schedule
-> inspect or edit teacher binding
-> inspect or edit school / campus binding
-> return to /Admin/danceclasses
```

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | `/Admin/danceclasses` | Dance class list opens and remains the current Admin class main entry. |  | PENDING / NOT_EXECUTED |  |
| 2 | `/Admin/danceclasses` | Target class is visible and identifiable by class name. |  | PENDING / NOT_EXECUTED |  |
| 3 | Class detail | Admin can open the target class detail page. |  | PENDING / NOT_EXECUTED |  |
| 4 | Class detail | Fixed schedule is visible from class detail. |  | PENDING / NOT_EXECUTED |  |
| 5 | Class detail | Teacher assignment is visible and can be changed where currently supported. |  | PENDING / NOT_EXECUTED |  |
| 6 | Class detail | School / campus assignment is visible and can be changed where currently supported. |  | PENDING / NOT_EXECUTED |  |
| 7 | Fixed schedule | Regular weekly schedule remains readable. |  | PENDING / NOT_EXECUTED |  |
| 8 | Fixed schedule | Irregular schedule can be expressed clearly enough for teacher use. |  | PENDING / NOT_EXECUTED |  |
| 9 | Misoperation risk | Admin can tell which action saves schedule, teacher, school, or campus changes. |  | PENDING / NOT_EXECUTED |  |
| 10 | Misoperation risk | No visible action suggests unsupported attendance, billing, course package, or parent-portal work in this path. |  | PENDING / NOT_EXECUTED |  |

## 5. Teacher Schedule Manual Acceptance Path

Goal: verify that a teacher can quickly know what class to teach today and this week, especially on mobile.

Manual path:

```text
Teacher login
-> Teacher Dashboard
-> inspect today schedule
-> inspect weekly schedule
-> open target class
-> confirm class facts match Admin
```

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Teacher Dashboard | Teacher dashboard opens. |  | PENDING / NOT_EXECUTED |  |
| 2 | Today schedule | Today's courses are visible when current data has a course today. |  | PENDING / NOT_EXECUTED |  |
| 3 | Today schedule | Empty state is understandable when there is no course today. |  | PENDING / NOT_EXECUTED |  |
| 4 | Weekly schedule | This week's courses are visible. |  | PENDING / NOT_EXECUTED |  |
| 5 | Class entry | Teacher can enter `TeacherClassDetails` from the schedule/class entry. |  | PENDING / NOT_EXECUTED |  |
| 6 | Teacher data | `li ming gui` teacher classes display normally if this account is used. |  | PENDING / NOT_EXECUTED |  |
| 7 | Teacher data | `wanghao` teacher classes display normally if this account is used. |  | PENDING / NOT_EXECUTED |  |
| 8 | Real-use clarity | Teacher can tell within a few seconds what class to teach today. |  | PENDING / NOT_EXECUTED |  |
| 9 | Mobile readability | On phone width, today's most important schedule information is readable without horizontal scrolling. |  | PENDING / NOT_EXECUTED |  |

## 6. TeacherClassDetails Manual Acceptance Path

Goal: verify that the teacher class page remains the usable bridge between schedule, student list, class WeChat group copy, and individual `TrainingRecord`.

Manual path:

```text
Teacher Dashboard / schedule
-> TeacherClassDetails
-> inspect class information
-> inspect fixed schedule
-> inspect student list
-> test add-student entry if currently supported
-> inspect post-class evaluation entry
-> inspect class WeChat group copy entry
```

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Page load | `TeacherClassDetails` opens from teacher schedule/class entry. |  | PENDING / NOT_EXECUTED |  |
| 2 | Class facts | Class name and basic information are clear. |  | PENDING / NOT_EXECUTED |  |
| 3 | Fixed schedule | Fixed class time is clear and matches Admin where applicable. |  | PENDING / NOT_EXECUTED |  |
| 4 | Student list | Student list is visible. |  | PENDING / NOT_EXECUTED |  |
| 5 | Add student | Add-student entry remains available if currently supported. |  | PENDING / NOT_EXECUTED |  |
| 6 | Post-class evaluation | `课后评价` entry remains visible and usable for students. |  | PENDING / NOT_EXECUTED |  |
| 7 | Class group copy | Class WeChat group copy entry is visible. |  | PENDING / NOT_EXECUTED |  |
| 8 | Mobile layout | Page does not crowd key labels, helper text, or input fields on phone width. |  | PENDING / NOT_EXECUTED |  |
| 9 | Classroom priority | Main actions are easy to find during class or immediately after class. |  | PENDING / NOT_EXECUTED |  |

## 7. Class WeChat Group Copy Manual Acceptance Path

Goal: verify that the class-level copy is useful for a real class WeChat group and does not become a single-student growth report.

Manual path:

```text
TeacherClassDetails
-> open class WeChat group copy area
-> fill class content
-> fill class progress
-> fill common issue / next lesson focus
-> review teacher supplement
-> copy generated text
-> paste into a temporary note or test message field
```

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Entry | Class WeChat group copy area is visible from `TeacherClassDetails`. |  | PENDING / NOT_EXECUTED |  |
| 2 | Content input | Teacher can enter this lesson's or this stage's class practice content. |  | PENDING / NOT_EXECUTED |  |
| 3 | Progress input | Teacher can enter whole-class progress without naming individual students. |  | PENDING / NOT_EXECUTED |  |
| 4 | Next focus input | Teacher can enter common issues or `下节课重点`. |  | PENDING / NOT_EXECUTED |  |
| 5 | Generated copy | Copy sounds like a real teacher writing to the class parent group. |  | PENDING / NOT_EXECUTED |  |
| 6 | Generated copy | Copy includes this lesson's practice content. |  | PENDING / NOT_EXECUTED |  |
| 7 | Generated copy | Copy includes whole-class performance or progress. |  | PENDING / NOT_EXECUTED |  |
| 8 | Generated copy | Copy includes next-lesson reminder or focus. |  | PENDING / NOT_EXECUTED |  |
| 9 | Boundary | Copy avoids becoming a single-student growth report. |  | PENDING / NOT_EXECUTED |  |
| 10 | Copy action | Generated text can be copied and pasted elsewhere. |  | PENDING / NOT_EXECUTED |  |

## 8. TrainingRecord Growth Feedback Regression Path

Goal: verify that class schedule and class group copy work did not damage the existing single-student growth feedback chain.

Manual path:

```text
TeacherClassDetails
-> student card
-> 课后评价
-> TrainingRecord
-> fill or inspect single-student growth feedback
-> generate / copy parent WeChat copy
-> inspect growth image save hint
-> inspect five-dimension trend
-> inspect next-lesson reminder
```

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Entry | `课后评价` opens `TrainingRecord` from the selected student. |  | PENDING / NOT_EXECUTED |  |
| 2 | Student context | Selected student context is preserved where currently supported. |  | PENDING / NOT_EXECUTED |  |
| 3 | Single-student feedback | Single-student growth feedback remains usable. |  | PENDING / NOT_EXECUTED |  |
| 4 | Parent WeChat copy | Parent WeChat copy can still be generated and copied. |  | PENDING / NOT_EXECUTED |  |
| 5 | Growth image | Growth image save hint remains visible. |  | PENDING / NOT_EXECUTED |  |
| 6 | Five-dimension trend | Five-dimension trend is still visible and not visibly broken. |  | PENDING / NOT_EXECUTED |  |
| 7 | Next-lesson reminder | Next-lesson reminder remains available. |  | PENDING / NOT_EXECUTED |  |
| 8 | Boundary | Class group copy has not replaced or confused the individual student report flow. |  | PENDING / NOT_EXECUTED |  |

## 9. Mobile One-Screen Usability Observations

Use this section during real phone verification. Do not mark these rows as `PASS` from desktop-only testing.

| Step | Screen | Observation Point | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Teacher Dashboard | Today's class information is visible without scanning a long page. |  | PENDING / NOT_EXECUTED |  |
| 2 | Teacher Dashboard | Weekly schedule is readable without horizontal scrolling. |  | PENDING / NOT_EXECUTED |  |
| 3 | `TeacherClassDetails` | Class name, schedule, and main actions are not crowded. |  | PENDING / NOT_EXECUTED |  |
| 4 | `TeacherClassDetails` | Student list and `课后评价` are reachable without losing context. |  | PENDING / NOT_EXECUTED |  |
| 5 | Class group copy | Input fields have enough spacing and labels do not collide with typed text. |  | PENDING / NOT_EXECUTED |  |
| 6 | Class group copy | Copy action remains reachable when keyboard is open. |  | PENDING / NOT_EXECUTED |  |
| 7 | `TrainingRecord` | Existing growth feedback actions remain usable on phone. |  | PENDING / NOT_EXECUTED |  |

## 10. Pass / Fail / Deferred Record Table

Use this table to summarize actual verification after the manual path is executed.

| Area | Must Pass Before Next Feature? | Actual Result | Decision | Notes |
|---|---:|---|---|---|
| Admin `/Admin/danceclasses` list opens and target class is visible | Yes | PENDING / NOT_EXECUTED |  |  |
| Admin class detail shows fixed schedule | Yes | PENDING / NOT_EXECUTED |  |  |
| Admin can view/change teacher binding where currently supported | Yes | PENDING / NOT_EXECUTED |  |  |
| Admin can view/change school/campus binding where currently supported | Yes | PENDING / NOT_EXECUTED |  |  |
| Fixed schedule can express irregular time clearly enough | Yes | PENDING / NOT_EXECUTED |  |  |
| Admin path has no obvious misoperation risk | Yes | PENDING / NOT_EXECUTED |  |  |
| Teacher Dashboard shows today's courses or a clear empty state | Yes | PENDING / NOT_EXECUTED |  |  |
| Teacher Dashboard shows weekly courses | Yes | PENDING / NOT_EXECUTED |  |  |
| Teacher can enter `TeacherClassDetails` | Yes | PENDING / NOT_EXECUTED |  |  |
| `li ming gui` / `wanghao` teacher class data displays normally where used | Yes | PENDING / NOT_EXECUTED |  |  |
| `TeacherClassDetails` class facts and schedule are clear | Yes | PENDING / NOT_EXECUTED |  |  |
| `TeacherClassDetails` student list is visible | Yes | PENDING / NOT_EXECUTED |  |  |
| Add-student entry remains available where currently supported | No | PENDING / NOT_EXECUTED |  | Mark `DEFERRED` if non-blocking. |
| `课后评价` entry remains usable | Yes | PENDING / NOT_EXECUTED |  |  |
| Class WeChat group copy entry is visible | Yes | PENDING / NOT_EXECUTED |  |  |
| Class WeChat copy sounds natural for a parent group | Yes | PENDING / NOT_EXECUTED |  |  |
| Class WeChat copy can be copied | Yes | PENDING / NOT_EXECUTED |  |  |
| Single-student `TrainingRecord` feedback remains usable | Yes | PENDING / NOT_EXECUTED |  |  |
| Parent WeChat copy remains copyable | Yes | PENDING / NOT_EXECUTED |  |  |
| Growth image save hint remains visible | Yes | PENDING / NOT_EXECUTED |  |  |
| Five-dimension trend remains unbroken | Yes | PENDING / NOT_EXECUTED |  |  |
| Next-lesson reminder remains usable | Yes | PENDING / NOT_EXECUTED |  |  |
| Phone one-screen readability is acceptable | Yes | PENDING / NOT_EXECUTED |  |  |

## 11. Explicitly Not Accepted / Not Expanded

P1-C-B-68 does not verify, accept, or authorize these areas:

- Frontend implementation changes.
- Backend implementation changes.
- API changes.
- Schema/model changes.
- `package.json` or lockfile changes.
- Attendance.
- Billing.
- Course packages.
- Complex scheduling system.
- Full parent portal.
- WeChat API integration.
- AI model integration.
- Private lesson records.
- Legacy `/Admin/classes` becoming the current product mainline.

If any of these become necessary, open a separate plan and do not mix it with this checklist.

## 12. Next-Step Decision Guide

Choose the next task from actual manual evidence, not from code neatness.

| Evidence After Manual Check | Recommended Next Task | Reason | Boundary |
|---|---|---|---|
| Teacher can enter classes, but today/weekly schedule is hard to scan on phone. | P1-C-B-69 Teacher schedule usability polish | This directly affects whether the teacher knows what class to teach now. | Improve teacher schedule UX only; do not rebuild scheduling. |
| Admin can view classes, but fixed schedule / teacher / school / campus maintenance is confusing or risky. | P1-C-B-70 Admin schedule maintenance usability polish | Admin data quality determines teacher schedule reliability. | Keep to class facts and fixed schedule; no complex scheduling system. |
| Schedule paths pass, but class parent-group copy still feels stiff, incomplete, or hard to reuse. | P1-C-B-71 Class WeChat group copy V2 | This improves real parent-group communication value. | Keep class-level copy; do not add AI model API or image report system. |
| Any `TrainingRecord` row fails or feels uncertain after schedule/group-copy changes. | P1-C-B-72 TrainingRecord mainline regression check | Protect the original single-student growth feedback core. | Regression/checklist or smallest repair only; do not refactor `TrainingRecord`. |

Recommended sequence if all rows remain `PENDING / NOT_EXECUTED`:

```text
1. Execute this checklist on real phone/browser.
2. Record PASS / FAIL / DEFERRED evidence.
3. Pick exactly one of P1-C-B-69 / P1-C-B-70 / P1-C-B-71 / P1-C-B-72.
```

Do not start the next implementation phase until this checklist has at least enough evidence to identify the highest-value blocker.

## 13. P1-C-B-68 Acceptance Criteria

This P1-C-B-68 checklist is acceptable as a docs-only artifact if it:

- Records P1-C-B-67 accepted commit `502e578` and tag `v0.2-phase2-p1cb67-accepted`.
- Records the current read-only HEAD tag observed during creation.
- Covers the current Admin class / fixed schedule -> teacher schedule -> `TeacherClassDetails` -> class group copy -> `TrainingRecord` growth feedback mainline.
- Covers Admin `/Admin/danceclasses`, class detail, fixed schedule, teacher binding, school/campus binding, irregular time expression, and misoperation risk.
- Covers teacher dashboard today schedule, weekly schedule, `TeacherClassDetails` entry, `li ming gui` / `wanghao` teacher display, quick recognition of today's class, and phone readability.
- Covers `TeacherClassDetails` class facts, fixed time, student list, add-student entry, `课后评价`, and class WeChat group copy entry.
- Covers class WeChat group copy naturalness, copy action, lesson content, whole-class performance, next-lesson reminder, and boundary from single-student reports.
- Covers `TrainingRecord` single-student feedback, parent WeChat copy, growth image save hint, five-dimension trend, and next-lesson reminder regression.
- Provides explicit `PASS` / `FAIL` / `DEFERRED` / `PENDING / NOT_EXECUTED` recording tables.
- Provides next-step decision guidance for P1-C-B-69 / P1-C-B-70 / P1-C-B-71 / P1-C-B-72.
- Does not authorize frontend, backend, API, schema, package, lockfile, attendance, billing, course package, parent portal, WeChat API, AI model, or complex scheduling work.
- Does not create a tag or push.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-68 新基线整理与真实使用清单
执行分支：codex/phase-2-parent-safe-api
accepted baseline：P1-C-B-67 accepted / 502e578 / v0.2-phase2-p1cb67-accepted
创建时 HEAD：5d27f9c chore: add project os canonical dashboard
创建时 HEAD tag：v0.2-project-os-canonical-dashboard-accepted
最终 commit：P1-C-B-68 docs-only commit, see final handoff for exact hash
本次修改文件：PHASE2_P1CB68_SCHEDULE_AND_CLASS_GROUP_COPY_MANUAL_CHECKLIST.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：Yes
是否 tag：No
是否 push：No
下一接收方：GPT
接收方动作：检查清单是否覆盖真实使用路径，并据此决定 P1-C-B-69 / P1-C-B-70 / P1-C-B-71 / P1-C-B-72 的优先级
