# Phase 2 P1-C-B-45 Admin To Teacher Classroom Mainline Acceptance Checklist

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `5c9ddb6 fix: unify phase 2 p1cb44 class info copy`

Baseline tag: `v0.2-phase2-p1cb44-accepted`

Scope: docs-only acceptance checklist. This round creates a repeatable manual regression checklist for the current Admin to teacher classroom mainline. It does not add features, modify Admin UI code, teacher UI code, frontend routes, backend code, API, schema/model, `TrainingRecord`, student list behavior, teacher routes, LessonSnapshot, Feishu helpers, package files, dependencies, tags, or push state. It does not run build or tests and does not enter P1-C-B-46.

## 1. Current Accepted Baseline

The current accepted Admin to teacher classroom mainline is:

```text
Admin /Admin/danceclasses
-> view / maintain dance class facts
-> set fixed class schedule
-> view read-only dance class detail
-> teacher homepage reads the same class facts
-> TeacherClassDetails shows the same class facts and student list
-> post-class evaluation opens TrainingRecord
```

Current accepted checkpoint:

```text
HEAD: 5c9ddb6 fix: unify phase 2 p1cb44 class info copy
tag:  v0.2-phase2-p1cb44-accepted
```

This checklist is a regression gate. It records what must continue working before later changes are accepted.

## 2. Mainline Flow Under Acceptance

The accepted flow is:

1. Admin opens `/Admin/danceclasses`.
2. Admin verifies the dance class basic facts.
3. Admin sets or confirms fixed class schedule.
4. Admin opens `详情`.
5. Admin returns to the dance class list.
6. Teacher opens the teacher homepage.
7. Teacher opens the class/student page.
8. Teacher verifies student list.
9. Teacher opens `课后评价`.
10. `TrainingRecord` opens from the selected student context.

`/Admin/classes` is not part of this mainline.

## 3. Test Account / Test Data Assumptions

Use the current seeded or accepted local test data unless a later handoff states otherwise.

Expected class example:

```text
拉丁舞初级A班
```

Expected students:

```text
小明
小红
```

Expected fixed schedule format:

```text
每周一、周三 17:00-18:00
```

If the exact weekday or time differs because Admin intentionally changed it, the expected result is consistency across Admin list, Admin detail, teacher homepage, and `TeacherClassDetails`, not a hard-coded time value.

## 4. Admin Acceptance Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin navigation | `/Admin/danceclasses` is visible as the current dance class main entry. |  | PASS / FAIL / DEFERRED |  |
| 2 | Admin legacy route | `Legacy Classes / 通用班级（旧入口）` is not used as the current mainline entry. |  | PASS / FAIL / DEFERRED |  |
| 3 | Admin legacy safety | `/Admin/classes` remains available as legacy and is not deleted. |  | PASS / FAIL / DEFERRED |  |
| 4 | Admin list | Target class such as `拉丁舞初级A班` is visible. |  | PASS / FAIL / DEFERRED |  |
| 5 | Admin list | Dance style is visible. |  | PASS / FAIL / DEFERRED |  |
| 6 | Admin list | Level is visible. |  | PASS / FAIL / DEFERRED |  |
| 7 | Admin list | Fixed schedule is visible. |  | PASS / FAIL / DEFERRED |  |
| 8 | Admin list | If fixed schedule exists, format is similar to `每周一、周三 17:00-18:00`. |  | PASS / FAIL / DEFERRED |  |
| 9 | Admin list | If fixed schedule is empty, copy is `固定上课时间待设置`. |  | PASS / FAIL / DEFERRED |  |

## 5. Admin Dance Class Detail Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin list | Click `详情` from the target dance class card. |  | PASS / FAIL / DEFERRED |  |
| 2 | Admin detail | Read-only detail page opens at `/Admin/danceclasses/class/:id`. |  | PASS / FAIL / DEFERRED |  |
| 3 | Admin detail | Class name matches Admin list. |  | PASS / FAIL / DEFERRED |  |
| 4 | Admin detail | Dance style matches Admin list. |  | PASS / FAIL / DEFERRED |  |
| 5 | Admin detail | Level matches Admin list. |  | PASS / FAIL / DEFERRED |  |
| 6 | Admin detail | Fixed schedule matches Admin list. |  | PASS / FAIL / DEFERRED |  |
| 7 | Admin detail | If fixed schedule is empty, copy is `固定上课时间待设置`. |  | PASS / FAIL / DEFERRED |  |
| 8 | Admin detail | `返回舞蹈班级` returns to `/Admin/danceclasses`. |  | PASS / FAIL / DEFERRED |  |

## 6. Teacher Homepage Acceptance Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Teacher homepage | Teacher homepage loads. |  | PASS / FAIL / DEFERRED |  |
| 2 | Teacher homepage | Corresponding class/course entry is visible. |  | PASS / FAIL / DEFERRED |  |
| 3 | Teacher homepage | Class name matches Admin list/detail for the same class. |  | PASS / FAIL / DEFERRED |  |
| 4 | Teacher homepage | Fixed schedule matches Admin list/detail for the same class. |  | PASS / FAIL / DEFERRED |  |
| 5 | Teacher homepage | If fixed schedule is empty, copy is `固定上课时间待设置`. |  | PASS / FAIL / DEFERRED |  |
| 6 | Teacher homepage | LessonSnapshot unavailable state does not block the local class entry. |  | PASS / FAIL / DEFERRED |  |
| 7 | Teacher homepage | Class/course entry can be opened. |  | PASS / FAIL / DEFERRED |  |

## 7. TeacherClassDetails Acceptance Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | `/Teacher/class` | Page opens from the teacher homepage class/course entry. |  | PASS / FAIL / DEFERRED |  |
| 2 | `/Teacher/class` | Page title is `班级详情`. |  | PASS / FAIL / DEFERRED |  |
| 3 | `/Teacher/class` | Class name matches teacher homepage and Admin. |  | PASS / FAIL / DEFERRED |  |
| 4 | `/Teacher/class` | Fixed schedule matches teacher homepage and Admin. |  | PASS / FAIL / DEFERRED |  |
| 5 | `/Teacher/class` | If fixed schedule is empty, copy is `固定上课时间待设置`. |  | PASS / FAIL / DEFERRED |  |
| 6 | `/Teacher/class` | Student list is visible. |  | PASS / FAIL / DEFERRED |  |
| 7 | `/Teacher/class` | Expected students such as `小明` and `小红` are visible. |  | PASS / FAIL / DEFERRED |  |
| 8 | `/Teacher/class` | `课后评价` entry is visible for expected students. |  | PASS / FAIL / DEFERRED |  |

## 8. TrainingRecord Entry Smoke Checklist

This section only verifies that the classroom mainline can enter `TrainingRecord`.

It does not validate report content, scoring logic, parent copy, image export, or historical trend behavior.

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | `/Teacher/class` | Click `课后评价` for an expected student. |  | PASS / FAIL / DEFERRED |  |
| 2 | `TrainingRecord` | `TrainingRecord` page opens. |  | PASS / FAIL / DEFERRED |  |
| 3 | `TrainingRecord` | Selected student context is preserved where currently supported. |  | PASS / FAIL / DEFERRED |  |
| 4 | `TrainingRecord` | No new blocker prevents teacher from continuing post-class evaluation. |  | PASS / FAIL / DEFERRED |  |

## 9. Regression Boundaries

The following must remain true after later changes:

- `/Admin/danceclasses` remains the current Admin dance class main entry.
- `Legacy Classes / 通用班级（旧入口）` is not treated as the accepted classroom mainline.
- `/Admin/classes` remains legacy and available unless a separate accepted plan changes it.
- Admin list and Admin detail continue to show the same class name and fixed schedule.
- Teacher homepage and `TeacherClassDetails` continue to show the same class name and fixed schedule as Admin for the same local class.
- Fixed schedule with value keeps a readable format similar to `每周一、周三 17:00-18:00`.
- Empty fixed schedule copy remains `固定上课时间待设置`.
- LessonSnapshot unavailable state does not block the local class entry.
- Admin navigation, Admin detail, or copy changes must not break the teacher classroom chain.
- `TrainingRecord` entry remains available from the student list.

## 10. Deferred / Not Covered Items

The following are not covered by P1-C-B-45:

- Student management.
- Teacher assignment.
- Attendance.
- Make-up lessons.
- Course packages or billing.
- Full class management system.
- Parent portal.
- Feishu writeback.
- LessonSnapshot implementation changes.
- `TrainingRecord` report content quality.
- `TrainingRecord` image export.
- Historical growth trend behavior.
- `/Admin/classes` legacy cleanup.

If any of these are needed, open a separate plan.

## 11. Manual Acceptance Record Format

Use this format when recording manual acceptance:

```markdown
| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin /danceclasses | Target class visible with fixed schedule. |  | PASS / FAIL / DEFERRED |  |
```

Result definitions:

| Result | Meaning |
|---|---|
| `PASS` | The behavior matches the accepted mainline requirement. |
| `FAIL` | The issue blocks the current Admin to teacher classroom mainline. |
| `DEFERRED` | The issue is known but does not block the current mainline and should be handled in a separate task. |

Acceptance notes should include:

- Date.
- Device or browser.
- Account used.
- Target class.
- Target students.
- Any deferred observations.

## 12. P1-C-B-46 Recommendation

P1-C-B-46 should not start with new feature development.

Recommended options:

| Option | Description | Boundary |
|---|---|---|
| A | Execute this manual acceptance checklist and record results. | Docs / manual QA evidence only. |
| B | If acceptance finds a regression, open the smallest repair task. | Fix only the blocking regression. |

Do not combine acceptance recording with new class-management features.

Do not expand into student management, teacher assignment, attendance, course packages, billing, or generic教务 SaaS features.

## 13. P1-C-B-45 Acceptance Criteria

This P1-C-B-45 checklist is acceptable if it:

- Captures the current Admin to teacher classroom mainline.
- Treats `/Admin/danceclasses` as the Admin main entry.
- Treats `/Admin/classes` as legacy and outside the current mainline.
- Includes Admin list, Admin detail, teacher homepage, `TeacherClassDetails`, and `TrainingRecord` entry smoke checks.
- Checks class name and fixed schedule consistency.
- Checks fixed schedule value and empty-state copy.
- Protects LessonSnapshot fallback behavior.
- Defines `PASS`, `FAIL`, and `DEFERRED`.
- Recommends manual acceptance recording or smallest regression repair as P1-C-B-46.
- Does not authorize new product features or implementation work.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-45 Admin 到老师端课堂主链人工验收清单
执行分支：codex/phase-2-parent-safe-api
起始 commit：5c9ddb6 fix: unify phase 2 p1cb44 class info copy
当前 accepted tag：v0.2-phase2-p1cb44-accepted
最终 commit：
本次修改文件：PHASE2_P1CB45_ADMIN_TO_TEACHER_CLASSROOM_MAINLINE_ACCEPTANCE_CHECKLIST.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-46：No
Final git status：
下一接收方：GPT
接收方动作：检阅 P1-C-B-45 人工验收清单，判断是否 accepted/tag 或进入 P1-C-B-46 人工验收记录
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
