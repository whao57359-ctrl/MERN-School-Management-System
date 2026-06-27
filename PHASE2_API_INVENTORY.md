# Phase 2 API Inventory

## 1. Purpose

This document inventories the existing backend APIs that may be reused by the planned WeChat Mini Program frontend.

This is a documentation-only inventory. No backend code, schema, auth logic, or frontend code is changed in this task.

## 2. Baseline

- Current branch: codex/phase-2-miniapp-planning
- Phase 1 frozen branch: phase-1-bootstrap-from-ref
- Phase 1 frozen tag: v0.1-phase1-smoke-passed
- Phase 1 frozen commit: 2556f520dc4c5dc218a4cf2123ad25bf3f407013
- Phase 2 plan doc: PHASE2_MINIAPP_PLAN.md

## 3. Route Source Files Reviewed

- backend/routes/route.js
- backend/controllers/admin-controller.js
- backend/controllers/student_controller.js
- backend/controllers/parent-controller.js
- backend/controllers/studentProgress-controller.js
- backend/controllers/danceClass-controller.js
- backend/controllers/skillCategory-controller.js
- backend/controllers/danceAction-controller.js
- backend/middleware/auth.js
- backend/models/parentSchema.js
- backend/models/studentSchema.js
- backend/models/studentProgressSchema.js
- backend/models/danceClassSchema.js
- backend/models/skillCategorySchema.js
- backend/models/danceActionSchema.js

## 4. API Inventory Table

| Area | Method | Path | Handler / Controller | Auth / Role Guard | Data Model | Miniapp Reuse Potential | Notes |
|---|---|---|---|---|---|---|---|
| auth / admin | POST | `/AdminLogin` | `adminLogIn` / `admin-controller.js` | None on route; returns JWT role `Admin` | `admin` | Low | Admin-side login, useful for backend operations but not a parent miniapp MVP entry point. |
| auth / student | POST | `/StudentLogin` | `studentLogIn` / `student_controller.js` | None on route; returns JWT role `Student` | `student` | Medium | Could support a future student-facing miniapp, but Phase 2 MVP is parent-first. |
| auth / parent | POST | `/ParentLogin` | `parentLogIn` / `parent-controller.js` | None on route; returns JWT role `Parent` | `parent` | High | Main candidate for parent miniapp login; returns parent profile, token, and populated children names. |
| parent | POST | `/ParentReg` | `parentRegister` / `parent-controller.js` | None | `parent` | Medium | Could support self-registration if the product allows it; needs policy decision for school ownership and verification. |
| parent | GET | `/Parents/:id` | `getParents` / `parent-controller.js` | `requireRole("Admin")` | `parent` | Low | Admin-oriented parent list for a school, not a parent miniapp page. |
| parent | PUT | `/ParentBind/:id` | `bindChild` / `parent-controller.js` | `requireRole("Admin")` | `parent.children.student` | Medium | Useful conceptually for binding, but currently admin-guarded; miniapp self-binding would need review. |
| parent | DELETE | `/ParentUnbind/:parentId/:studentId` | `unbindChild` / `parent-controller.js` | `requireRole("Admin")` | `parent.children.student` | Low | Admin operation; not an MVP parent-side action unless rules are redesigned. |
| student | POST | `/StudentLogin` | `studentLogIn` / `student_controller.js` | None on route; returns JWT role `Student` | `student` | Medium | Potential future student client login, not needed for parent-first MVP. |
| student | GET | `/Student/:id` | `getStudentDetail` / `student_controller.js` | None | `student`, `danceClass`, `sclass`, `subject` | High | Strong candidate for student profile/detail display, but should be protected for parent access before production miniapp use. |
| student | GET | `/Students/:id` | `getStudents` / `student_controller.js` | None | `student` | Low | School-wide student list; too broad for parent miniapp without access filtering. |
| student | PUT | `/Student/:id` | `updateStudent` / `student_controller.js` | None | `student` | Low | Write operation; not part of parent MVP and currently lacks route-level guard. |
| progress | POST | `/ProgressCreate` | `progressCreate` / `studentProgress-controller.js` | `requireRole("Admin", "Teacher")` | `studentProgress` | Low | Teacher/admin write endpoint; not parent miniapp MVP except as backend data source. |
| progress | GET | `/Progress/Student/:studentId` | `progressListByStudent` / `studentProgress-controller.js` | None | `studentProgress`, `teacher`, `danceClass`, `danceAction` | High | Strong candidate for progress timeline/detail pages; needs parent access guard review. |
| progress report | GET | `/Progress/Report/:studentId/:parentId` | `progressReport` / `studentProgress-controller.js` | `parentAuth` | `studentProgress`, `parent.children` | High | Best current parent-facing report candidate; verifies parent-child binding through `parentAuth`. |
| dance class | POST | `/DanceClassCreate` | `danceClassCreate` / `danceClass-controller.js` | `requireRole("Admin")` | `danceClass` | Low | Admin creation endpoint, not miniapp MVP. |
| dance class | GET | `/DanceClassList/:id` | `danceClassList` / `danceClass-controller.js` | None | `danceClass` | High | Candidate for browsing classes by school; publicness and school scoping need product decision. |
| dance class | GET | `/DanceClass/:id` | `getDanceClassDetail` / `danceClass-controller.js` | None | `danceClass` | High | Candidate for dance class detail page. |
| dance class | GET | `/DanceClass/Students/:id` | `getDanceClassStudents` / `danceClass-controller.js` | None | `student` | Low | Class-wide student list is likely too broad for parent miniapp. |
| dance class | DELETE | `/DanceClass/:id` | `deleteDanceClass` / `danceClass-controller.js` | `requireRole("Admin")` | `danceClass` | Low | Admin destructive operation; not miniapp MVP. |
| skill category | POST | `/SkillCategoryCreate` | `skillCategoryCreate` / `skillCategory-controller.js` | `requireRole("Admin")` | `skillCategory` | Low | Admin creation endpoint, not parent miniapp MVP. |
| skill category | GET | `/SkillCategoryList/:id` | `skillCategoryList` / `skillCategory-controller.js` | None | `skillCategory` | High | Candidate for skill category browsing. |
| skill category | GET | `/SkillCategory/:id` | `getSkillCategoryDetail` / `skillCategory-controller.js` | None | `skillCategory` | High | Candidate for skill category detail if the miniapp needs it. |
| skill category | DELETE | `/SkillCategory/:id` | `deleteSkillCategory` / `skillCategory-controller.js` | `requireRole("Admin")` | `skillCategory` | Low | Admin destructive operation; not miniapp MVP. |
| dance action | POST | `/DanceActionCreate` | `danceActionCreate` / `danceAction-controller.js` | `requireRole("Admin")` | `danceAction` | Low | Admin creation endpoint, not parent miniapp MVP. |
| dance action | GET | `/DanceActionList/:id` | `danceActionList` / `danceAction-controller.js` | None | `danceAction`, `skillCategory` | High | Candidate for action library browsing by school. |
| dance action | GET | `/DanceActions/:schoolId/:categoryId` | `danceActionsByCategory` / `danceAction-controller.js` | None | `danceAction` | High | Candidate for category-filtered action lists. |
| dance action | DELETE | `/DanceAction/:id` | `deleteDanceAction` / `danceAction-controller.js` | `requireRole("Admin")` | `danceAction` | Low | Admin destructive operation; not miniapp MVP. |
| auth guard | Middleware | `parentAuth` | `parentAuth` / `middleware/auth.js` | Parent-child binding check | `parent.children` | High | Important existing guard for parent report access; should be reused or expanded. |
| auth guard | Middleware | `requireRole(...)` | `requireRole` / `middleware/auth.js` | JWT first, fallback parameter auth | `admin`, `teacher`, `parent` | Medium | Useful role guard, but fallback behavior needs review before public miniapp deployment. |

## 5. Miniapp MVP API Candidates

### 5.1 Parent Login / Access

- `POST /ParentLogin`: main parent login candidate. It uses phone and password, returns a JWT token, and includes populated child names.
- `POST /ParentReg`: possible parent registration candidate if the miniapp supports self-registration.
- `GET /Progress/Report/:studentId/:parentId`: parent-facing report candidate because it uses `parentAuth` to verify parent-child access.

### 5.2 Student Binding / Student Access

- `PUT /ParentBind/:id`: existing binding operation, but currently admin-guarded and should not be exposed directly to parent self-service without review.
- `DELETE /ParentUnbind/:parentId/:studentId`: existing unbinding operation, also admin-guarded.
- `GET /Student/:id`: useful for student detail display, but it should be protected by parent ownership checks for miniapp use.
- `POST /ParentLogin`: returns the parent's children list and can seed the student selector page.

### 5.3 Student Progress

- `GET /Progress/Report/:studentId/:parentId`: best current API for parent progress summary, including attendance summary, radar scores, growth trend, action checklist, and teacher comments.
- `GET /Progress/Student/:studentId`: useful for a progress timeline and detailed records; needs parent access guard review.
- `POST /ProgressCreate`: teacher/admin write endpoint that creates progress data; not a parent miniapp endpoint but important for data availability.

### 5.4 Dance Content Browsing

- `GET /DanceClassList/:id`: list dance classes by school.
- `GET /DanceClass/:id`: view a dance class detail.
- `GET /SkillCategoryList/:id`: list skill categories by school.
- `GET /SkillCategory/:id`: view a skill category detail.
- `GET /DanceActionList/:id`: list dance actions by school.
- `GET /DanceActions/:schoolId/:categoryId`: list dance actions by skill category.

## 6. API Gaps for Miniapp

- WeChat login / session exchange is not present. The current parent login is phone/password plus JWT.
- Parent-student binding exists, but current bind and unbind routes are admin-guarded and need product/security review before any parent self-service use.
- Parent-only access guard is present for `Progress/Report`, but similar protection is not applied to `Student/:id` or `Progress/Student/:studentId`.
- Response shapes may need mobile-friendly normalization, especially for empty states that sometimes return `{ message: ... }` instead of arrays.
- Some endpoints are admin/teacher-oriented rather than parent-oriented, especially create, delete, and broad list APIs.
- `requireRole` supports JWT but also falls back to parameter-based auth, which should be reviewed before exposing endpoints to a public miniapp client.
- School scoping for browsing APIs requires a reliable way for the miniapp to know the correct `school` id.

## 7. Do-Not-Change Boundaries

- Do not modify Phase 1 frozen branch / tag / commit.
- Do not change backend routes in this task.
- Do not change backend schema in this task.
- Do not change auth middleware in this task.
- Do not change frontend in this task.
- Do not add miniapp source code in this task.

## 8. Recommended Next Small Task

Create `PHASE2_MINIAPP_MVP_SPEC.md` to define miniapp page-level MVP behavior and map pages to the API inventory, still without writing miniapp code.
