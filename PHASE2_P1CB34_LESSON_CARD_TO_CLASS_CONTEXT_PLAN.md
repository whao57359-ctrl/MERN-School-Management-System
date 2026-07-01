# Phase 2 P1-C-B-34 Lesson Card To Class Context Plan

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Execution baseline: `04ed1cb docs: record teaching decision and action knowledge backlog`

P1-C-B-33 accepted baseline: `00f8fb1 feat: add phase 2 p1cb33 teacher lesson snapshot read`

P1-C-B-33 accepted tag: `v0.2-phase2-p1cb33-accepted`

Scope: docs-only planning. This round does not modify frontend business code, backend code, API, schema/model, `TrainingRecord`, package files, dependencies, tags, or push state. It does not run build or tests and does not enter P1-C-B-35.

## 1. P1-C-B-33 Completed State

P1-C-B-33 connected the teacher homepage `今日/本周课程` card to the LessonSnapshot read layer:

```text
Feishu Students / Classes / Enrollments / ClassSchedule
-> normalized facts
-> LessonSnapshot
-> GET /Teacher/LessonSnapshots
-> TeacherHomePage course card
```

The accepted behavior to preserve:

- `TeacherHomePage` reads today/week course snapshots from `GET /Teacher/LessonSnapshots`.
- The homepage prefers the first valid today snapshot, then the first valid weekly snapshot.
- When the snapshot API is unavailable, missing configuration, empty, or unusable, the old local class fallback remains available.
- The old class entry still opens `/Teacher/class`, where the teacher can see the student list for the local assigned class.
- P1-C-B-33 deliberately did not pass snapshot student lists into `TeacherClassDetails` or `TrainingRecord`.

This means P1-C-B-33 solved homepage visibility, not the downstream class/student context handoff.

## 2. Real Problem For P1-C-B-34

The next classroom problem is:

```text
老师看到一节课
-> 必须能进入这节课对应的班级 / 学生上下文
-> 再从学生进入课后评价
```

Without this bridge, the homepage can show the right course, but the teacher may still need to manually reselect or mentally match:

- which class this lesson belongs to
- which students are expected in this lesson
- which lesson date and time the record should correspond to
- which context should later be carried into `TrainingRecord`

P1-C-B-34 should plan the minimum bridge from course snapshot to class/student context, so later implementation can reduce repeated manual selection of class, student, and lesson time.

This is preparation for later `TrainingRecord` context prefill. It is not yet a schema, API, or report-generation change.

## 3. Minimum Main Chain

The intended minimum real classroom chain is:

```text
TeacherHomePage 今日/本周课程卡片
-> 点击课程卡片
-> 进入 TeacherClassDetails 或等价课程上下文页面
-> 页面展示该课程对应班级与学生列表
-> 从学生进入 TrainingRecord 课后评价
```

For the first implementation after this plan, the preferred direction is to reuse the existing teacher-side flow before adding new infrastructure:

1. Keep `TeacherHomePage` as the course entry.
2. Keep the existing visible fallback behavior.
3. Reuse `TeacherClassDetails` if it can safely carry enough lesson context.
4. Keep `TrainingRecord` entry student-driven.
5. Pass only minimal classroom context needed for display and later prefill.

The minimum context worth carrying later is:

```text
classId or className
lessonDate
startTime
endTime
studentIds / studentNames, if safe and aligned with the selected class
source: lesson_snapshot or local_fallback
```

P1-C-B-35 should decide the exact transport shape only when implementing. P1-C-B-34 records the desired product chain and boundaries.

## 4. Current Code Locations To Inspect Before P1-C-B-35

Before implementing P1-C-B-35, inspect these locations:

- `frontend/src/pages/teacher/TeacherHomePage.js`
  - Currently loads LessonSnapshot data.
  - Currently uses `openClassList()` to navigate to `/Teacher/class`.
  - Current card works for both snapshot and local fallback.

- `frontend/src/pages/teacher/TeacherClassDetails.js`
  - Currently reads `currentUser.teachSclass`.
  - Currently loads students through `getDanceClassStudents(classID)`.
  - Existing `课后评价` button opens `TrainingRecord` with `studentId`, `classId`, `studentName`, and `className` query params.

- `frontend/src/pages/teacher/TrainingRecord.js`
  - Currently reads URL query params for `studentId`, `classId`, `studentName`, and `className`.
  - Currently does not receive lesson date, start time, end time, or snapshot source.

- `frontend/src/pages/teacher/TeacherDashboard.js`
  - Mounts `TeacherHomePage` at `/` and `/Teacher/dashboard`.
  - Mounts `TeacherClassDetails` at `/Teacher/class`.
  - Mounts `TrainingRecord` at `/Teacher/training-record`.

- `backend/controllers/lessonSnapshotController.js`
  - Returns safe today/week snapshot data.
  - Falls back to an unavailable response without exposing Feishu secrets.

- `backend/routes/route.js`
  - Registers `GET /Teacher/LessonSnapshots`.

## 5. Non-Goals

P1-C-B-34 does not authorize any of the following:

- Modify frontend business code.
- Modify backend code.
- Modify backend API routes or response contracts.
- Modify LessonSnapshot schema/model.
- Modify `TrainingRecord`.
- Add real Feishu writeback.
- Add image report behavior.
- Add parent-side behavior.
- Add automatic attendance.
- Add batch course management.
- Add new Redux/global state architecture.
- Add dependencies.
- Run build.
- Run tests.
- Create tag.
- Push.
- Enter P1-C-B-35 implementation.

## 6. P1-C-B-35 Recommendation

If this P1-C-B-34 plan is accepted, P1-C-B-35 should implement only the minimum teacher-side frontend click chain.

Recommended P1-C-B-35 boundary:

- Prefer changing only teacher-side frontend files.
- Prefer reusing `/Teacher/class` and the existing `TrainingRecord` query-param entry.
- Preserve local fallback behavior when snapshots are unavailable.
- Do not add new schema, model, backend API, or LessonSnapshot storage.
- Do not introduce complex state management.
- Do not automate attendance or parent reports.

Suggested implementation direction for P1-C-B-35:

1. Let the homepage course card carry minimal lesson context into the class/student page.
2. Let the class/student page display the selected lesson context clearly.
3. Keep student selection as the step before `TrainingRecord`.
4. Only after that consider passing lesson date/time into `TrainingRecord`.

## 7. Acceptance Criteria For This Planning Round

This P1-C-B-34 planning round is complete only if:

- Only this Markdown document is created.
- No frontend/backend/schema/API/model/package files are changed.
- No build or tests are run.
- No tag or push is created.
- Final git status is clean after commit.
- The next step remains a separate P1-C-B-35 decision.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-34 老师首页课程卡片到班级上下文规划
执行分支：codex/phase-2-parent-safe-api
起始 commit：04ed1cb docs: record teaching decision and action knowledge backlog
P1-C-B-33 accepted baseline：00f8fb1 feat: add phase 2 p1cb33 teacher lesson snapshot read
P1-C-B-33 accepted tag：v0.2-phase2-p1cb33-accepted
最终 commit：
本次修改文件：PHASE2_P1CB34_LESSON_CARD_TO_CLASS_CONTEXT_PLAN.md
是否改业务代码：No
是否改前端/后端/API/schema：No
是否 build/test：No
是否 commit：
是否 tag：No
是否 push：No
是否进入 P1-C-B-35：No
Final git status：
下一接收方：GPT
接收方动作：检阅 P1-C-B-34 课程卡片到班级/学生上下文规划，确认是否允许下一轮进入 P1-C-B-35 最小老师端前端点击链路实现
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
