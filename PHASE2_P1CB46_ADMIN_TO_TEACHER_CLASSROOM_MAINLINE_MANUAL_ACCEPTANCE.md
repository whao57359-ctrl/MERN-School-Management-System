# Phase 2 P1-C-B-46 Admin To Teacher Classroom Mainline Manual Acceptance

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
HEAD: cd7bcd2 docs: add phase 2 p1cb45 mainline acceptance checklist
tag:  v0.2-phase2-p1cb45-accepted
```

Scope: docs-only manual acceptance record for the current Admin to teacher classroom mainline. This round does not add features, modify Admin UI code, teacher UI code, frontend routes, backend code, API, schema/model, `TrainingRecord`, student list behavior, teacher routes, LessonSnapshot, Feishu helpers, package files, dependencies, tags, or push state. It does not run build or tests and does not enter P1-C-B-47.

## 1. Current Accepted Baseline

The current accepted Admin to teacher classroom mainline is:

```text
Admin /Admin/danceclasses
-> view dance class main entry
-> view target dance class facts
-> view read-only dance class detail
-> set or confirm fixed class schedule
-> teacher homepage reads the same class facts
-> TeacherClassDetails shows the same class facts and student list
-> post-class evaluation opens TrainingRecord
```

`/Admin/classes` remains a legacy route. It is not the current accepted classroom mainline entry and must not be removed in this round.

## 2. Acceptance Source

Acceptance source for this record:

| Item | Value |
|---|---|
| Source type | No live browser or phone observation provided in this round. |
| Evidence rule | Do not mark `PASS` without actual browser, phone, screenshot, or user-provided observation evidence. |
| Current record status | `PENDING / NOT_EXECUTED` until manual evidence is supplied. |
| Build/test | Not run. |
| Code changes | None. |

Result values:

| Result | Meaning |
|---|---|
| `PASS` | The behavior matches the current mainline requirement. |
| `FAIL` | The issue blocks the current mainline and needs a later smallest repair task. |
| `DEFERRED` | The issue is known but does not block the current mainline and should be handled separately. |
| `PENDING / NOT_EXECUTED` | This round has no actual verification evidence, so pass/fail cannot be claimed. |

## 3. Test Account / Test Data

Use the current seeded or accepted local test data unless a later handoff states otherwise.

| Item | Expected / Recorded Value |
|---|---|
| Device or browser | PENDING / NOT_EXECUTED |
| Account used | PENDING / NOT_EXECUTED |
| Target class | `拉丁舞初级A班` or current accepted local target class |
| Target students | `小明`, `小红`, or current accepted local target students |
| Fixed schedule example | `每周一、周三 17:00-18:00` |

If the exact weekday or time differs because Admin intentionally changed it, the acceptance point is consistency across Admin list, Admin detail, teacher homepage, and `TeacherClassDetails`, not a hard-coded time value.

## 4. Admin Main Entry Acceptance

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin main entry | `/Admin/danceclasses` is the dance class main entry. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 2 | Admin legacy route | `Legacy Classes / 通用班级（旧入口）` is not used as the current mainline entry. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 3 | Admin legacy safety | `/Admin/classes` remains available as legacy and is not deleted. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |

## 5. Admin Dance Class List Acceptance

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin list | Target class such as `拉丁舞初级A班` is visible. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 2 | Admin list | Dance style is visible. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 3 | Admin list | Level is visible. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 4 | Admin list | Fixed schedule is visible. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 5 | Admin list | If fixed schedule is empty, copy is `固定上课时间待设置`. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 6 | Admin list | If fixed schedule exists, format is similar to `每周一、周三 17:00-18:00`. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 7 | Admin list | `详情` button can enter the read-only detail page. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 8 | Admin list | Fixed schedule setting entry remains available. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |

## 6. Admin Dance Class Detail Acceptance

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Admin detail | `/Admin/danceclasses/class/:id` opens. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 2 | Admin detail | Page title is `舞蹈班级详情`. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 3 | Admin detail | Page explains that the information is read-only basic information. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 4 | Admin detail | Class name is visible and matches Admin list. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 5 | Admin detail | Dance style is visible and matches Admin list. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 6 | Admin detail | Level is visible and matches Admin list. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 7 | Admin detail | Fixed schedule is visible and matches Admin list. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 8 | Admin detail | School, created time, and updated time are visible if currently supported by data. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 9 | Admin detail | `返回舞蹈班级` returns to `/Admin/danceclasses`. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 10 | Admin detail | Page does not jump to Home, show 404, or render blank. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |

## 7. Teacher Homepage Acceptance

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | Teacher homepage | Teacher homepage shows the corresponding class/course entry. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 2 | Teacher homepage | Class name matches Admin for the same class. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 3 | Teacher homepage | Fixed schedule matches Admin for the same class. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 4 | Teacher homepage | LessonSnapshot unavailable state does not block the local class entry. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 5 | Teacher homepage | Class/course entry can be opened. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |

## 8. TeacherClassDetails Acceptance

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | `TeacherClassDetails` | Page title shows `班级详情`. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 2 | `TeacherClassDetails` | Same class name is displayed. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 3 | `TeacherClassDetails` | Same fixed schedule is displayed. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 4 | `TeacherClassDetails` | Student list is visible. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 5 | `TeacherClassDetails` | Expected students such as `小明` and `小红` are visible. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 6 | `TeacherClassDetails` | `课后评价` entry is visible. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |

## 9. TrainingRecord Entry Smoke Acceptance

This section only verifies that the classroom mainline can enter `TrainingRecord`.

It does not require full evaluation submission and does not revalidate growth chart, WeChat copy, image save, report content quality, scoring logic, parent copy, image export, or historical trend behavior.

| Step | Area | Expected | Actual | Result | Notes |
|---|---|---|---|---|---|
| 1 | `TeacherClassDetails` | Click `课后评价` for an expected student. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 2 | `TrainingRecord` | `TrainingRecord` opens from the selected student context. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |
| 3 | `TrainingRecord` | No new blocker prevents teacher from continuing post-class evaluation. | No live observation in this round. | PENDING / NOT_EXECUTED | Requires manual browser or phone evidence. |

## 10. Regression Notes

- No live browser or phone acceptance evidence was provided in this round.
- No `PASS`, `FAIL`, or `DEFERRED` result is claimed without evidence.
- Current recorded status is `PENDING / NOT_EXECUTED`.
- No code, route, UI, API, schema, model, `TrainingRecord`, student list, LessonSnapshot, Feishu helper, package, dependency, build, test, tag, or push change was made for the acceptance record.

## 11. Fail / Deferred Items

| Type | Item | Status | Notes |
|---|---|---|---|
| FAIL | None recorded. | PENDING / NOT_EXECUTED | No live verification evidence was provided, so failures cannot be confirmed or ruled out. |
| DEFERRED | None recorded. | PENDING / NOT_EXECUTED | No live verification evidence was provided, so deferred observations cannot be confirmed or ruled out. |

## 12. P1-C-B-47 Recommendation

P1-C-B-47 should follow the actual P1-C-B-46 evidence:

| Condition | Recommendation | Boundary |
|---|---|---|
| All rows become `PASS` after real manual acceptance | Proceed to the next mainline consolidation round or phase summary. | Do not add unrelated features. |
| Any row becomes `FAIL` | Open the smallest repair task for the blocking regression. | Fix only the confirmed blocker. |
| Only `DEFERRED` observations exist | Decide whether they block real classroom use before any repair work. | Do not repair automatically. |
| Rows remain `PENDING / NOT_EXECUTED` | Collect actual browser, phone, screenshot, or user-provided observation evidence first. | Do not claim acceptance. |

Do not enter P1-C-B-47 in this round.

## 13. P1-C-B-46 Acceptance Criteria

This P1-C-B-46 record is acceptable as a docs-only record if it:

- Uses the accepted P1-C-B-45 baseline `cd7bcd2` and tag `v0.2-phase2-p1cb45-accepted`.
- Records Admin main entry acceptance.
- Records Admin dance class list acceptance.
- Records Admin dance class read-only detail acceptance.
- Records teacher homepage acceptance.
- Records `TeacherClassDetails` acceptance.
- Records `TrainingRecord` entry smoke acceptance.
- Uses the required columns: `Step`, `Area`, `Expected`, `Actual`, `Result`, `Notes`.
- Uses only `PASS`, `FAIL`, `DEFERRED`, or `PENDING / NOT_EXECUTED` result values.
- Does not mark unverified behavior as `PASS`.
- Does not authorize code changes, new features, build/test, tag, push, or P1-C-B-47 work.

Current P1-C-B-46 outcome:

```text
Overall result: PENDING / NOT_EXECUTED
Reason: no live browser, phone, screenshot, or user-provided acceptance evidence was supplied in this round.
```

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-46 Admin 到老师端课堂主链人工验收记录
执行分支：codex/phase-2-parent-safe-api
起始 commit：cd7bcd2 docs: add phase 2 p1cb45 mainline acceptance checklist
当前 accepted tag：v0.2-phase2-p1cb45-accepted
最终 commit：
本次修改文件：PHASE2_P1CB46_ADMIN_TO_TEACHER_CLASSROOM_MAINLINE_MANUAL_ACCEPTANCE.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-47：No
人工验收结果摘要：PENDING / NOT_EXECUTED
Final git status：
下一接收方：User
接收方动作：提供实际浏览器/手机验收结果，或确认是否另开一轮只记录真实验收证据
【暂停推进，等待用户决策｜NEXT=USER_DECISION】
【END HANDOFF】
