# Phase 2 P1-C-B-47 Minimal Dance Class Student Entry Plan

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Accepted baseline:

```text
HEAD: 65b68ba docs: mark phase 2 p1cb46 manual acceptance passed
tag:  v0.2-phase2-p1cb46-accepted
```

Scope: docs-only thin planning for the next implementation slice. This round does not implement features, modify frontend UI, backend/API/schema/model, routes, `TrainingRecord`, `TeacherClassDetails`, Admin dance class pages, package files, build/test state, tag state, or push state. It does not enter P1-C-B-48.

## 1. Title

P1-C-B-47: 最小舞蹈班级信息与学生名单录入规划

Human goal:

```text
Admin can maintain a real dance class and add students to that dance class.
TeacherClassDetails can then show those students through the existing dance class student list path.
```

## 2. Current Accepted Baseline

P1-C-B-46 accepted the current Admin to teacher classroom mainline:

```text
Admin /Admin/danceclasses
-> view dance class list
-> view dance class detail
-> set or confirm fixed class schedule
-> teacher homepage opens the class
-> TeacherClassDetails shows class facts and students
-> 课后评价 opens TrainingRecord with student/class context
```

Current frozen checkpoint:

```text
commit: 65b68ba docs: mark phase 2 p1cb46 manual acceptance passed
tag:    v0.2-phase2-p1cb46-accepted
```

This baseline is accepted. P1-C-B-47 must not create another acceptance checklist for the same old entry chain.

## 3. Problem Statement

The old Admin to teacher entry chain is now stable enough for the current phase. Continuing to ask the user to inspect the same list/detail/teacher-entry screens creates low-value verification work and delays the real classroom workflow.

The next practical gap is data entry:

- Admin can see and create dance classes.
- Admin can set fixed class time.
- Teacher can open a class student list.
- But the current minimal dance class flow does not yet provide a focused way to add a real student directly to a dance class.

Therefore the next implementation should move from "can open the classroom path" to "can maintain the class roster used by that classroom path."

## 4. Minimal User Story

As an admin maintaining a dance class, I want to add a student from the dance class detail page, so that the teacher can see that student in `TeacherClassDetails` and open `TrainingRecord` from the existing `课后评价` entry.

Acceptance target for the next implementation:

```text
Admin opens /Admin/danceclasses/class/:id
-> clicks 添加学生
-> enters student name and optional basic teaching context
-> saves
-> the student is bound to the current danceClass
-> Admin sees the student in the current class detail roster
-> TeacherClassDetails sees the same student through GET /DanceClass/Students/:id
-> 课后评价 still opens TrainingRecord with studentId/classId
```

## 5. Proposed Minimal Data Path

Use the dance class as the main classroom context.

Recommended data path for P1-C-B-48:

```text
Admin DanceClassDetails
-> POST minimal dance-class student create endpoint
-> Student document saved with danceClass = current dance class id
-> GET /DanceClass/Students/:id returns the new student
-> TeacherClassDetails uses the existing getDanceClassStudents(id) path
-> TrainingRecord entry receives studentId and classId from TeacherClassDetails
```

Student model direction:

- Choose "dance student first" for the classroom chain.
- Use existing `Student.danceClass` as the primary binding field.
- Avoid forcing the legacy `/Admin/classes` path back into the mainline.
- Avoid making a student login account a prerequisite for classroom roster entry.

Minimum student fields for this phase:

| Field | Requirement | Notes |
|---|---|---|
| `name` | Required | Main classroom display name. |
| `danceClass` | Required for this flow | Automatically comes from the current dance class page. |
| `school` | Required | Comes from current admin / dance class school. |
| `gender` | Optional | Teaching context only. |
| `age` or `grade` | Optional | Teaching context only. |
| `guardianName` / parent call name | Optional | For teacher memory, not parent portal. |
| `status` | Optional, default `active` | Simple learning status only. |

## 6. Existing Field/API Reuse Assessment

Existing useful pieces:

- `backend/models/studentSchema.js` already has `danceClass`.
- `backend/controllers/danceClass-controller.js` already has `getDanceClassStudents`, querying `Student.find({ danceClass: req.params.id })`.
- `backend/routes/route.js` already exposes `GET /DanceClass/Students/:id`.
- `frontend/src/redux/danceClassRelated/danceClassHandle.js` already has `getDanceClassStudents(id)`.
- `frontend/src/pages/teacher/TeacherClassDetails.js` already reads `danceClassStudents` and opens `TrainingRecord` with `studentId` and `classId`.

Current blockers to solve in P1-C-B-48:

- `Student` currently requires legacy `rollNum`, `password`, and `sclassName`.
- Existing `AddStudent` UI is tied to the old `sclassName` selection flow.
- Admin dance class detail currently shows read-only class facts, not a roster or add-student form.

Recommended P1-C-B-48 approach:

- Add a narrow dance-class student creation path instead of reviving the old generic class student path.
- Loosen or bypass legacy account requirements only for dance-class roster students.
- Keep returned student data password-free.
- Keep the existing teacher list and `TrainingRecord` entry path unchanged unless a small compatibility fix is required.

## 7. Files Likely To Change In P1-C-B-48

Likely backend changes:

- `backend/models/studentSchema.js`: allow dance-class roster students without forcing old `sclassName` / `password` prerequisites, and add only minimal optional teaching-context fields if needed.
- `backend/controllers/danceClass-controller.js`: add a minimal create-student-for-dance-class controller and optionally include students in the Admin detail support path.
- `backend/routes/route.js`: add one Admin-only route for creating a student under a dance class.

Likely frontend changes:

- `frontend/src/redux/danceClassRelated/danceClassHandle.js`: add the create-student action and refresh current class students after save.
- `frontend/src/redux/danceClassRelated/danceClassSlice.js`: keep or minimally extend existing loading/response state if needed.
- `frontend/src/pages/admin/danceClassRelated/DanceClassDetails.js`: add a small roster section and an inline "添加学生" form.

Compatibility check:

- `frontend/src/pages/teacher/TeacherClassDetails.js` should remain mostly unchanged because it already consumes `GET /DanceClass/Students/:id`.
- `frontend/src/pages/teacher/TrainingRecord.js` should remain unchanged because the current entry already receives `studentId/classId`.

## 8. Explicit Non-Goals

P1-C-B-47 and the recommended P1-C-B-48 slice do not include:

- 收费.
- 课包.
- 考勤.
- 多老师分配.
- 家长端.
- CRM.
- 完整学生档案.
- 通用教务系统重写.
- legacy `/Admin/classes` 主线回归.
- 飞书同步.
- LessonSnapshot 改造.
- `TrainingRecord` 重构.
- 学生编辑.
- 学生删除.
- 批量导入.
- 排课冲突检测.
- 节假日.
- 补课.
- 复杂日历系统.
- 复杂多校区.
- 复杂权限系统.

## 9. P1-C-B-48 Recommended Implementation Slice

P1-C-B-48 should be a small implementation task:

```text
Admin dance class detail page
-> add minimal 添加学生 form
-> save student with current danceClass id
-> refresh class roster
-> verify teacher class detail sees the student
```

Implementation boundaries:

- Prefer adding the form to Admin dance class detail page, not the old `/Admin/classes` flow.
- Require only student name in the first slice.
- Store current `danceClass` automatically from route `:id`.
- Use current admin / dance class school as `school`.
- Default learning status to `active` if a status field is added.
- Do not require the admin to create a student login password in this slice.
- Do not require the admin to pick a legacy `sclassName`.
- Do not add edit/delete/bulk-import behavior.

Suggested endpoint shape for the next implementation:

```text
POST /DanceClass/:id/students
body: {
  name: string,
  gender?: string,
  age?: string | number,
  grade?: string,
  guardianName?: string,
  status?: "active" | "paused"
}
```

Suggested response:

```text
created student without password
```

This endpoint name is a recommendation for P1-C-B-48, not an implementation in P1-C-B-47.

## 10. Verification Plan For P1-C-B-48

Build/test expectation:

- P1-C-B-47: no build/test because it is docs-only.
- P1-C-B-48: run frontend build or the repo's existing minimal verification command after implementation if dependencies and environment allow.

Manual verification for P1-C-B-48:

| Area | Expected |
|---|---|
| Admin detail | `/Admin/danceclasses/class/:id` still opens. |
| Add student | Admin can enter a student name and save. |
| Roster refresh | New student appears in the current dance class roster. |
| TeacherClassDetails | The same student appears through the existing class student list. |
| TrainingRecord entry | `课后评价` opens with the selected student and class context. |
| Legacy boundary | `/Admin/classes` is not required for this flow. |

Regression checks:

- Existing fixed schedule display remains `每周一、周三 17:00-18:00` style.
- Empty schedule copy remains `固定上课时间待设置`.
- Teacher homepage and `TeacherClassDetails` are not redesigned.
- `TrainingRecord` report content, image save, WeChat copy, and growth chart are not revalidated in this slice.

## 11. Handoff Marker

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-47 最小舞蹈班级信息与学生名单录入规划
执行分支：codex/phase-2-parent-safe-api
起始 commit：65b68ba docs: mark phase 2 p1cb46 manual acceptance passed
当前 accepted tag：v0.2-phase2-p1cb46-accepted
最终 commit：
本次修改文件：PHASE2_P1CB47_MINIMAL_DANCE_CLASS_STUDENT_ENTRY_PLAN.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-48：No
下一接收方：GPT
接收方动作：检阅 P1-C-B-47 薄规划；如通过，下一轮进入 P1-C-B-48 最小实现学生录入链路
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
