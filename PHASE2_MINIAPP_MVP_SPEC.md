# Phase 2 Miniapp MVP Spec

## 1. Purpose

This document defines the MVP behavior for the planned WeChat Mini Program frontend.

It maps the planned miniapp pages to existing backend API candidates from `PHASE2_API_INVENTORY.md`.

This task is documentation-only. No miniapp code, backend code, schema, auth logic, or web frontend code is changed.

## 2. Baseline

- Current branch: codex/phase-2-miniapp-planning
- Phase 1 frozen branch: phase-1-bootstrap-from-ref
- Phase 1 frozen tag: v0.1-phase1-smoke-passed
- Phase 1 frozen commit: 2556f520dc4c5dc218a4cf2123ad25bf3f407013
- Phase 2 plan doc: PHASE2_MINIAPP_PLAN.md
- Phase 2 API inventory doc: PHASE2_API_INVENTORY.md

## 3. MVP Product Principle

The miniapp should first prove that parents are willing to open it repeatedly because they can clearly see their child's learning progress.

The MVP should not attempt to rebuild the full school management system.

Prioritize:

1. Parent access
2. Child progress visibility
3. Teacher feedback visibility
4. Dance content browsing
5. Simple, mobile-first page flow

Avoid:

1. Admin management features
2. Teacher-side complex editing
3. Large dashboard features
4. Full Web frontend migration
5. Premature miniapp code scaffolding

## 4. MVP User Roles

### 4.1 Parent

Primary MVP user.

Needs to:

- Log in
- See bound child / children
- Select a child
- View progress overview
- View progress detail
- View recent feedback
- Browse dance class / skill / action content

### 4.2 Student

Secondary user for later phase.

Current MVP may show student data through parent access only.

### 4.3 Teacher / Admin

Not included in miniapp MVP implementation scope.

Teacher / Admin functions remain in existing Web system for now.

## 5. Page List and Behavior

### 5.1 Login Page

- Purpose: Let a parent enter the miniapp with an existing account.
- User actions: Enter phone and password, submit login, retry after failure.
- Data needed: Parent phone, password, returned parent profile, bound children, token.
- API candidates: `POST /ParentLogin`.
- Success state: Parent token and profile are available, then the user enters Parent Home or Student Selector.
- Failure state: Show a clear login error for wrong password, missing account, or server failure.
- MVP notes: Use existing parent login first; WeChat native login is not part of the MVP.

### 5.2 Parent Home Page

- Purpose: Provide the parent-facing landing page after login.
- User actions: View parent identity, choose a child, open progress, open dance content, open settings.
- Data needed: Parent profile, bound child / children list, selected current student, latest progress summary if available.
- API candidates: `POST /ParentLogin`, `GET /Progress/Report/:studentId/:parentId`.
- Success state: Parent sees children and a clear next action.
- Failure state: Show empty state if no child is bound or progress data is unavailable.
- MVP notes: Keep this page focused on progress visibility, not school-wide management.

### 5.3 Student Selector Page

- Purpose: Let a parent choose the active student when multiple children are bound.
- User actions: View child list, select one child, return to Parent Home.
- Data needed: Child id, child name, relationship, optional basic student info.
- API candidates: `POST /ParentLogin`, `GET /Student/:id`.
- Success state: Current student context is set for progress and content pages.
- Failure state: Show a no-bound-student state and direct the user to contact the school.
- MVP notes: This page is skipped when the parent has only one bound child.

### 5.4 Student Progress Overview Page

- Purpose: Show a parent-friendly summary of the selected student's learning progress.
- User actions: Review summary cards, inspect recent progress, open a detail entry.
- Data needed: Attendance summary, radar scores, growth trend, action checklist, teacher comments.
- API candidates: `GET /Progress/Report/:studentId/:parentId`, `GET /Progress/Student/:studentId`.
- Success state: Parent understands the child's recent progress and feedback.
- Failure state: Show empty progress state if no records exist.
- MVP notes: `GET /Progress/Report/:studentId/:parentId` is safer because it already uses `parentAuth`.

### 5.5 Progress Detail Page

- Purpose: Show one progress record or a detailed section from the student's progress history.
- User actions: Read attendance status, skill scores, action completion, teacher note, and related dance content.
- Data needed: Progress record, action-level status, teacher comment, related skill / action metadata.
- API candidates: `GET /Progress/Student/:studentId`, `GET /DanceActions/:schoolId/:categoryId`, `GET /DanceActionList/:id`.
- Success state: Parent can see what changed and what the teacher said.
- Failure state: Show missing-record or unauthorized state.
- MVP notes: Parent guard review is needed before exposing the raw progress list endpoint.

### 5.6 Dance Class List Page

- Purpose: Let parents browse the school's available dance classes.
- User actions: View class list, open class detail or related content.
- Data needed: Dance class name, style, level, school id.
- API candidates: `GET /DanceClassList/:id`, `GET /DanceClass/:id`.
- Success state: Parent can understand class options and levels.
- Failure state: Show empty class state if no classes exist.
- MVP notes: Confirm school id source before implementation.

### 5.7 Skill Category Page

- Purpose: Show skill categories and the actions connected to each category.
- User actions: View categories, select a category, open action list or detail.
- Data needed: Skill category name, description, linked dance actions.
- API candidates: `GET /SkillCategoryList/:id`, `GET /SkillCategory/:id`, `GET /DanceActions/:schoolId/:categoryId`.
- Success state: Parent can understand what kind of ability a child is practicing.
- Failure state: Show empty category or empty action state.
- MVP notes: Keep language parent-friendly and avoid teacher-only terminology where possible.

### 5.8 Dance Action Detail Page

- Purpose: Explain a specific dance action and optionally show the child's related progress.
- User actions: Read action name, description, category, difficulty, and completion status if available.
- Data needed: Dance action metadata, skill category, difficulty, optional progress action status.
- API candidates: `GET /DanceActionList/:id`, `GET /DanceActions/:schoolId/:categoryId`, `GET /Progress/Report/:studentId/:parentId`.
- Success state: Parent understands the action and the child's current state.
- Failure state: Show empty or missing-action state.
- MVP notes: The existing API has list endpoints, but no dedicated action detail route in the current inventory.

### 5.9 Profile / Settings Page

- Purpose: Show basic parent account information and simple session controls.
- User actions: View account info, logout, view help / contact placeholder.
- Data needed: Parent name, phone, email, bound children count.
- API candidates: `POST /ParentLogin` response data.
- Success state: Parent can confirm identity and leave the session.
- Failure state: If profile data is missing, keep logout available.
- MVP notes: No complex account management in MVP.

## 6. Page-to-API Mapping

| Page | Primary User Goal | API Candidate | Reuse Potential | Known Gap / Risk | MVP Decision |
|---|---|---|---|---|---|
| Login Page | Parent login | `POST /ParentLogin` | High | Existing login is phone/password, not WeChat login. | Use existing parent login for MVP. |
| Parent Home Page | See child entry and latest status | `POST /ParentLogin`, `GET /Progress/Report/:studentId/:parentId` | High | Need reliable selected student and parent id. | Use login response for children and report API for summary. |
| Student Selector Page | Choose current child | `POST /ParentLogin`, `GET /Student/:id` | Medium | `GET /Student/:id` needs parent guard review. | Use login response first; defer deeper detail until access review. |
| Student Progress Overview Page | Understand progress summary | `GET /Progress/Report/:studentId/:parentId` | High | Requires parent-child binding to be correct. | Primary progress overview source. |
| Progress Detail Page | Inspect detailed records | `GET /Progress/Student/:studentId` | High | No parent guard currently listed on this route. | Candidate only after parent access review. |
| Dance Class List Page | Browse classes | `GET /DanceClassList/:id`, `GET /DanceClass/:id` | High | School id source needs confirmation. | Include in browsing MVP after school context is defined. |
| Skill Category Page | Browse skill areas | `GET /SkillCategoryList/:id`, `GET /SkillCategory/:id` | High | Empty states may return message objects. | Include with normalized client empty handling. |
| Dance Action Detail Page | Understand action content | `GET /DanceActionList/:id`, `GET /DanceActions/:schoolId/:categoryId` | High | No dedicated single-action detail route identified. | Use list/category APIs first; detail can be derived from selected item. |
| Profile / Settings Page | View parent identity and logout | `POST /ParentLogin` response | High | No separate profile refresh route identified. | Use stored login response for MVP. |

## 7. MVP Navigation Flow

Expected flow:

1. Login
2. Parent Home
3. Student Selector if multiple students
4. Student Progress Overview
5. Progress Detail
6. Dance Content Browsing
7. Profile / Settings

Fallback flow:

- Login failed: stay on Login Page and show a clear retry message.
- No bound student: show a Parent Home empty state and ask the parent to contact the school.
- API unauthorized: show an access message and return to a safe parent-owned page.
- Progress data empty: show a progress empty state instead of a blank chart.
- Dance content empty: show empty class, category, or action state with no admin actions.

## 8. Data Access Rules

- Parent can only view their own bound child / children.
- Parent should not access school-wide student lists.
- Parent should not access admin write APIs.
- Parent should not access delete APIs.
- Parent should not modify progress in MVP.
- Student detail and progress APIs need parent guard review before miniapp exposure.

## 9. Non-MVP Items

- WeChat native login implementation
- Payment
- Attendance
- Teacher-side editing
- Admin dashboard
- Student self-service account
- Push notifications
- Full report generation redesign
- Web frontend refactor
- Backend schema redesign

## 10. Open Questions

- Will MVP use existing parent login first, before WeChat login?
- How is parent-to-student binding verified?
- Which API returns the parent's bound children?
- Which response shape is best for mobile progress overview?
- Should miniapp use a BFF / adapter layer later?
- Should backend add explicit parent-safe endpoints later?

## 11. Recommended Next Small Task

Create `PHASE2_PARENT_ACCESS_REVIEW.md` to review parent access and authorization risks before implementing miniapp code.
