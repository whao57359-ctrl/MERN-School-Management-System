# Phase 2 P1-C-B-58 Student Management Post-Acceptance Checklist

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
HEAD: 19cb159 docs: sync phase 2 p1cb56 mainline facts
tag:  v0.2-phase2-p1cb57-accepted
```

Scope: docs-only manual acceptance checklist. This round creates a repeatable checklist for verifying that the P1-C-B-56 minimum student-management entry remains safely connected to the current children's Latin dance post-class feedback mainline. It does not add features, modify frontend code, backend code, API, schema/model, routes, package files, lockfiles, test scripts, smoke scripts, database migrations, tags, or push state. It does not run build or tests and does not enter P1-C-B-59.

## 1. Current Accepted Mainline

The current accepted classroom and feedback path is:

```text
Admin /Admin/danceclasses
-> 舞蹈班级详情
-> 固定课表
-> 老师首页
-> TeacherClassDetails
-> TrainingRecord
-> 家长微信文案 / 成长图片 / 五维趋势 / 下节课提醒
```

P1-C-B-55 completed the docs-only plan for the minimum independent student-management entry.

P1-C-B-56 moved that plan into accepted implementation for the minimum `/Admin/students` entry.

This checklist verifies integration stability only. It does not expand student management into a full student-affairs system.

## 2. Result Definitions

| Result | Meaning |
|---|---|
| `PASS` | The behavior matches the accepted mainline requirement during manual verification. |
| `FAIL` | The issue blocks the current accepted mainline and needs the smallest separate repair task. |
| `DEFERRED` | The observation does not block the current mainline and should be handled separately. |
| `PENDING / NOT_EXECUTED` | The row has not been manually verified yet. |

Do not mark any row as `PASS` unless the behavior was actually checked by the user or a separately recorded manual acceptance source.

## 3. Test Account / Test Data Assumptions

Use the current seeded or accepted local test data unless a later handoff states otherwise.

Suggested manual data:

| Item | Expected / Recorded Value |
|---|---|
| Target class | `拉丁舞初级A班` or current accepted local target class |
| Existing target students | `小明`, `小红`, or current accepted local target students |
| New test student | A temporary manually created student for this checklist |
| Fixed schedule example | `每周一、周三 17:00-18:00` or the current accepted fixed schedule |
| Admin route | `/Admin/danceclasses` and `/Admin/students` |
| Teacher routes | Teacher homepage, `TeacherClassDetails`, `TrainingRecord` |

If the exact class, students, weekday, or time differs because Admin intentionally changed local test data, the acceptance point is consistency across Admin list, dance class detail, student management, teacher homepage, `TeacherClassDetails`, and `TrainingRecord`.

## 4. Admin Dance-Class Mainline Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin main entry | `/Admin/danceclasses` remains visible and usable as the current dance-class main entry. |  | PENDING / NOT_EXECUTED |  |
| 2 | Admin dance class list | Target dance class is visible from `/Admin/danceclasses`. |  | PENDING / NOT_EXECUTED |  |
| 3 | Admin dance class detail | `详情` opens the dance class detail page. |  | PENDING / NOT_EXECUTED |  |
| 4 | Admin dance class detail | Dance class detail still shows fixed schedule. |  | PENDING / NOT_EXECUTED |  |
| 5 | Admin dance class detail | Fixed schedule value or empty-state copy remains readable and consistent with the accepted mainline. |  | PENDING / NOT_EXECUTED |  |
| 6 | Admin legacy boundary | `/Admin/classes` is not used as the current dance-class mainline entry. |  | PENDING / NOT_EXECUTED |  |

## 5. Student Management Entry Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin home | `学员管理` entry is visible from Admin home if currently supported there. |  | PENDING / NOT_EXECUTED |  |
| 2 | Admin sidebar | `学员管理` entry is visible from the Admin sidebar if currently supported there. |  | PENDING / NOT_EXECUTED |  |
| 3 | `/Admin/students` | Student management page opens and is not a placeholder. |  | PENDING / NOT_EXECUTED |  |
| 4 | `/Admin/students` | Existing dance students are listed. |  | PENDING / NOT_EXECUTED |  |
| 5 | `/Admin/students` | Student rows show enough basic information to identify student, school, and dance class where currently supported. |  | PENDING / NOT_EXECUTED |  |
| 6 | `/Admin/students` | Page does not present attendance, billing, course packages, imports, transfer history, deletion, or full parent-portal features as part of this mainline. |  | PENDING / NOT_EXECUTED |  |

## 6. Create / Edit Student Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Create student | Admin can start the new student flow. |  | PENDING / NOT_EXECUTED |  |
| 2 | Create student | Admin can enter the minimum required student name. |  | PENDING / NOT_EXECUTED |  |
| 3 | Create student | Admin can choose or confirm the student's school. |  | PENDING / NOT_EXECUTED |  |
| 4 | Create student | Admin can choose or confirm the student's dance class. |  | PENDING / NOT_EXECUTED |  |
| 5 | Create student | Saving the student returns a clear success or visible updated list state. |  | PENDING / NOT_EXECUTED |  |
| 6 | Student list | New or edited student appears in `/Admin/students`. |  | PENDING / NOT_EXECUTED |  |
| 7 | Edit student | Admin can open the edit flow for a student. |  | PENDING / NOT_EXECUTED |  |
| 8 | Edit student | Admin can update supported basic fields without touching unsupported full student-affairs features. |  | PENDING / NOT_EXECUTED |  |
| 9 | Edit student | Updated school or dance class binding is saved where currently supported. |  | PENDING / NOT_EXECUTED |  |

## 7. Dance Class Student List Integration Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin dance class detail | Open the dance class selected in student management. |  | PENDING / NOT_EXECUTED |  |
| 2 | Admin dance class detail | Student list remains visible. |  | PENDING / NOT_EXECUTED |  |
| 3 | Admin dance class detail | Student created or bound through `/Admin/students` appears in the matching dance class student list. |  | PENDING / NOT_EXECUTED |  |
| 4 | Admin dance class detail | Existing class-detail student add flow still remains available if currently supported. |  | PENDING / NOT_EXECUTED |  |
| 5 | Admin dance class detail | Fixed schedule still remains visible after checking student list. |  | PENDING / NOT_EXECUTED |  |

## 8. Teacher Mainline Regression Checklist

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Teacher homepage | Teacher homepage still loads. |  | PENDING / NOT_EXECUTED |  |
| 2 | Teacher homepage | Teacher can still enter the target class or course entry. |  | PENDING / NOT_EXECUTED |  |
| 3 | Teacher homepage | LessonSnapshot unavailable state still does not block the local class entry. |  | PENDING / NOT_EXECUTED |  |
| 4 | `TeacherClassDetails` | `TeacherClassDetails` opens from the teacher homepage. |  | PENDING / NOT_EXECUTED |  |
| 5 | `TeacherClassDetails` | Class facts and fixed schedule remain visible. |  | PENDING / NOT_EXECUTED |  |
| 6 | `TeacherClassDetails` | Student list remains visible. |  | PENDING / NOT_EXECUTED |  |
| 7 | `TeacherClassDetails` | Student created or bound through `/Admin/students` appears if the target teacher should see that class. |  | PENDING / NOT_EXECUTED |  |
| 8 | `TeacherClassDetails` | `课后评价` entry remains visible for students. |  | PENDING / NOT_EXECUTED |  |

## 9. TrainingRecord Output Chain Checklist

This section checks that the P1-C-B-56 student-management entry did not break the post-class feedback output chain. It does not require judging report quality in this round.

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | `TrainingRecord` entry | Click `课后评价` from `TeacherClassDetails`. |  | PENDING / NOT_EXECUTED |  |
| 2 | `TrainingRecord` entry | `TrainingRecord` opens from the selected student context. |  | PENDING / NOT_EXECUTED |  |
| 3 | Parent WeChat copy | Parent WeChat copy path remains present where currently supported. |  | PENDING / NOT_EXECUTED |  |
| 4 | Growth image | Growth image/report path remains present where currently supported. |  | PENDING / NOT_EXECUTED |  |
| 5 | Five-dimension trend | Five-dimension trend path remains present where currently supported. |  | PENDING / NOT_EXECUTED |  |
| 6 | Next-lesson reminder | Next-lesson reminder or next-step teaching signal remains present where currently supported. |  | PENDING / NOT_EXECUTED |  |
| 7 | Regression check | No student-management behavior blocks teacher post-class feedback. |  | PENDING / NOT_EXECUTED |  |

## 10. Explicitly Not Accepted / Not Expanded

P1-C-B-58 does not verify, accept, or authorize these areas:

- Attendance.
- Billing.
- Course packages.
- Full parent portal.
- Complex permissions.
- Student deletion.
- Bulk import.
- Transfer history.
- Full student profile or full student-affairs system.
- Legacy `/Admin/classes` becoming the current mainline.
- Any API, schema, model, route, package, dependency, smoke script, test script, or database migration change.

If any of these become necessary, open a separate plan and do not mix it with this checklist.

## 11. Manual Acceptance Record Format

Use this format when recording actual acceptance:

```markdown
| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | /Admin/students | Student management page opens and is not a placeholder. |  | PASS / FAIL / DEFERRED |  |
```

Acceptance notes should include:

- Date.
- Device or browser.
- Admin account used.
- Teacher account used.
- Target class.
- Target students.
- New or edited test student.
- Any failed or deferred observations.

## 12. P1-C-B-59 Recommendation

P1-C-B-59 should follow the actual P1-C-B-58 evidence:

| Condition | Recommendation | Boundary |
|---|---|---|
| All mainline rows become `PASS` after manual acceptance | User may decide whether to create an accepted tag for P1-C-B-58. | Do not add features in the same round. |
| Any row becomes `FAIL` | Open the smallest repair task for the confirmed blocker. | Fix only the blocking regression. |
| Only `DEFERRED` observations exist | Decide whether they block real classroom use before repair work. | Do not repair automatically. |
| Rows remain `PENDING / NOT_EXECUTED` | Collect actual browser, phone, screenshot, or user-provided observation evidence first. | Do not claim acceptance. |

Do not enter P1-C-B-59 in this round.

## 13. P1-C-B-58 Acceptance Criteria

This P1-C-B-58 checklist is acceptable as a docs-only artifact if it:

- Uses the accepted P1-C-B-57 baseline `19cb159` and tag `v0.2-phase2-p1cb57-accepted`.
- Covers `/Admin/danceclasses` and dance class detail.
- Covers fixed schedule visibility.
- Covers `/Admin/students` visibility and entry.
- Covers create/edit student flow.
- Covers school and dance class binding.
- Covers Admin dance class student list integration.
- Covers teacher homepage to `TeacherClassDetails`.
- Covers `TeacherClassDetails` student list and `TrainingRecord` entry.
- Protects parent WeChat copy, growth image, five-dimension trend, and next-lesson reminder from student-management regressions.
- Explicitly excludes attendance, billing, course packages, full parent portal, complex permissions, student deletion, import, and transfer history.
- Does not authorize code changes, build/test, tag, push, or P1-C-B-59 work.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-58 P1-C-B-56 后人工验收清单
执行分支：codex/phase-2-parent-safe-api
起始 commit：19cb159 docs: sync phase 2 p1cb56 mainline facts
当前 accepted tag：v0.2-phase2-p1cb57-accepted
最终 commit：P1-C-B-58 docs-only commit, see final handoff for exact hash
本次修改文件：PHASE2_P1CB58_STUDENT_MANAGEMENT_POST_ACCEPTANCE_CHECKLIST.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：Yes
是否 tag：No
是否 push：No
是否进入 P1-C-B-59：No
Final git status：clean after commit
下一接收方：GPT
接收方动作：检阅 P1-C-B-58 学员管理后人工验收清单；如通过，再由用户决定是否执行人工验收或创建 accepted tag
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
