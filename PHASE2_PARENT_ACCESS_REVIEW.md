# Phase 2 Parent Access Review

## 1. Purpose

This document reviews parent-side access and authorization risks before exposing backend APIs to the planned WeChat Mini Program MVP.

This task is documentation-only. No backend code, schema, auth logic, frontend code, or miniapp code is changed.

## 2. Baseline

- Current branch: codex/phase-2-miniapp-planning
- Phase 1 frozen branch: phase-1-bootstrap-from-ref
- Phase 1 frozen tag: v0.1-phase1-smoke-passed
- Phase 1 frozen commit: 2556f520dc4c5dc218a4cf2123ad25bf3f407013
- Phase 2 plan doc: PHASE2_MINIAPP_PLAN.md
- Phase 2 API inventory doc: PHASE2_API_INVENTORY.md
- Phase 2 MVP spec doc: PHASE2_MINIAPP_MVP_SPEC.md

## 3. Parent Access Principle

A parent-facing miniapp must only expose data for students that are explicitly bound to the authenticated parent.

The parent must not be able to:

- View school-wide student lists
- View unrelated student details
- View unrelated progress records
- Use admin write APIs
- Use teacher write APIs
- Use delete APIs
- Infer other students' data by changing URL parameters

## 4. Reviewed Files

- backend/routes/route.js
- backend/middleware/auth.js
- backend/controllers/parent-controller.js
- backend/controllers/student_controller.js
- backend/controllers/studentProgress-controller.js
- backend/controllers/danceClass-controller.js
- backend/controllers/skillCategory-controller.js
- backend/controllers/danceAction-controller.js
- backend/models/parentSchema.js
- backend/models/studentSchema.js
- backend/models/studentProgressSchema.js
- backend/models/danceClassSchema.js
- backend/models/skillCategorySchema.js
- backend/models/danceActionSchema.js
- backend/models/adminSchema.js
- backend/models/teacherSchema.js
- backend/utils/generateToken.js

## 5. Current Auth / Role Model Summary

- Login appears to be role-specific. `AdminLogin`, `StudentLogin`, and `ParentLogin` each use a separate controller and issue a JWT through `generateToken`.
- `ParentLogin` is phone/password based. It finds a parent by phone, verifies the password with bcrypt, populates `children.student` with the student name, removes password, and returns the parent object plus token.
- The generated token contains `id`, `role`, and `school`, with a 24 hour expiry. This is confirmed from `backend/utils/generateToken.js`.
- `Parent` records store bound students in `children[].student`, with a `relationship` field. This is confirmed from `backend/models/parentSchema.js`.
- `parentAuth` checks whether a supplied `parentId` is bound to the supplied `studentId`, but it currently reads `parentId` from route params or body. It does not verify that `parentId` came from an authenticated token.
- `requireRole` first tries `Authorization: Bearer <token>` and checks the decoded role. If no token exists, it falls back to user ids supplied in body, query, or params.
- Inference: for a public miniapp, the token path is safer than the parameter fallback path. The fallback behavior may be acceptable for legacy Web flows, but it should not be the primary trust model for parent-facing miniapp endpoints.
- Inference: existing read-only dance content endpoints may be acceptable for MVP browsing if school scope is intentionally public to logged-in parents. This still needs product and security confirmation.

## 6. Parent-Relevant API Risk Table

| API / Route | Current Guard | Parent Data Scope Check | Miniapp Use Case | Risk Level | Decision | Notes |
|---|---|---|---|---|---|---|
| `POST /ParentLogin` | None on route; verifies phone/password in controller | Returns this parent's own record after password check | Parent login and session bootstrap | Low | Can reuse as-is | Safe enough for MVP login if phone/password is accepted before WeChat login. Confirm token handling on client. |
| Parent detail / profile routes | No dedicated parent profile route observed | Login response includes parent profile and children | Profile / Settings page | Medium | Needs more review | MVP can use stored login response, but a future `/me` endpoint should derive identity from token. |
| `POST /ParentReg` | None | Creates parent, optional `adminID` school field from request body | Parent onboarding | Medium | Needs more review | Self-registration policy, school ownership, and verification need product decisions before miniapp exposure. |
| `GET /Parents/:id` | `requireRole("Admin")` | School-wide parent list, no parent-owned scope | Admin parent list | High | Do not expose to miniapp | This is broad admin data, not a parent MVP endpoint. |
| `PUT /ParentBind/:id` | `requireRole("Admin")` | Binds a student to parent id in URL | Parent-student binding concept | High | Do not expose to miniapp | Admin operation; self-binding would need a separate parent-safe design. |
| `DELETE /ParentUnbind/:parentId/:studentId` | `requireRole("Admin")` | Unbinds by URL params | Unbinding | High | Do not expose to miniapp | Admin operation and destructive relationship change. |
| `GET /Student/:id` | None | None observed | Student detail page | High | Reuse only after parent-safe guard | A parent could change `id` unless a guard verifies ownership. |
| `GET /Students/:id` | None | School-wide student list by school id | Not MVP | High | Do not expose to miniapp | Exposes broad student lists; parent miniapp should not use it. |
| `PUT /Student/:id` | None | None observed | Not MVP | High | Do not expose to miniapp | Student write route and not parent-facing. |
| Student delete routes | None observed on route | None observed | Not MVP | High | Do not expose to miniapp | Includes `DELETE /Students/:id`, `DELETE /StudentsClass/:id`, and `DELETE /Student/:id`. |
| Student attendance / exam update routes | None observed on route | None observed | Not MVP | High | Do not expose to miniapp | Write operations should stay admin/teacher-side. |
| `GET /Progress/Student/:studentId` | None | None observed | Progress detail / history | High | Reuse only after parent-safe guard | Useful data, but currently relies only on `studentId`. |
| `GET /Progress/Report/:studentId/:parentId` | `parentAuth` | Checks whether supplied `parentId` has supplied `studentId` in `children` | Parent progress overview/report | Medium | Reuse only after parent-safe guard | Guard verifies binding but trusts `parentId` from URL/body instead of token identity. |
| `POST /ProgressCreate` | `requireRole("Admin", "Teacher")` | Not parent-owned; write endpoint | Teacher/admin progress creation | High | Do not expose to miniapp | Important backend data source, but not a parent MVP action. |
| `GET /DanceClassList/:id` | None | School id from URL | Dance class browsing | Medium | Needs more review | Could be safe as read-only content if school scope is derived safely. |
| `GET /DanceClass/:id` | None | Class id from URL | Dance class detail | Medium | Needs more review | Read-only, but class visibility rules need confirmation. |
| `GET /DanceClass/Students/:id` | None | Returns students in a class | Not MVP | High | Do not expose to miniapp | Class-wide student list leaks unrelated students. |
| `POST /DanceClassCreate` | `requireRole("Admin")` | Admin write endpoint | Not MVP | High | Do not expose to miniapp | Admin-only creation. |
| `DELETE /DanceClass/:id` | `requireRole("Admin")` | Admin delete endpoint | Not MVP | High | Do not expose to miniapp | Destructive operation. |
| `GET /SkillCategoryList/:id` | None | School id from URL | Skill browsing | Medium | Needs more review | Likely safe if scoped to the parent's school. |
| `GET /SkillCategory/:id` | None | Category id from URL | Skill detail | Medium | Needs more review | Read-only; visibility and school scope need confirmation. |
| SkillCategory write/delete routes | `requireRole("Admin")` | Admin operations | Not MVP | High | Do not expose to miniapp | Create/delete are not parent-facing. |
| `GET /DanceActionList/:id` | None | School id from URL | Action browsing | Medium | Needs more review | Likely safe if scoped to the parent's school. |
| `GET /DanceActions/:schoolId/:categoryId` | None | School/category ids from URL | Category-filtered action browsing | Medium | Needs more review | Use only after school scope source is trusted. |
| DanceAction write/delete routes | `requireRole("Admin")` | Admin operations | Not MVP | High | Do not expose to miniapp | Create/delete are not parent-facing. |
| `requireRole(...)` middleware | JWT first, then param fallback when token is absent | Role check, not parent-child ownership check | Admin/teacher protection | Medium | Needs more review | The param fallback should not be relied on for miniapp security. |
| `parentAuth` middleware | Reads `parentId` and `studentId`, checks binding | Binding check against `Parent.children` | Parent-owned student data | Medium | Reuse only after parent-safe guard | Good concept, but parent identity should come from verified token/session. |

## 7. APIs Likely Safe for MVP

### 7.1 Parent Authentication

- Candidate APIs:
  - `POST /ParentLogin`
- Conditions:
  - Use existing phone/password login for MVP before WeChat native login.
  - Store and send the returned JWT securely in the miniapp client.
  - Treat the login response as the source for initial parent identity and bound children.
- Remaining checks:
  - Confirm whether the returned `children.student` fields include enough data for the Student Selector page.
  - Confirm how token expiry should be handled in the miniapp.

### 7.2 Parent-Owned Progress Report

- Candidate APIs:
  - `GET /Progress/Report/:studentId/:parentId`
- Conditions:
  - Binding check must be retained.
  - Before public miniapp exposure, parent identity should come from the verified token/session, not from a client-submitted `parentId`.
  - The endpoint should only return the requested bound child's data.
- Remaining checks:
  - Confirm whether `parentAuth` should become token-based or whether a separate miniapp parent guard should be added.
  - Confirm empty-state response shape for mobile UI.

### 7.3 Read-Only Dance Content

- Candidate APIs:
  - `GET /DanceClassList/:id`
  - `GET /DanceClass/:id`
  - `GET /SkillCategoryList/:id`
  - `GET /SkillCategory/:id`
  - `GET /DanceActionList/:id`
  - `GET /DanceActions/:schoolId/:categoryId`
- Conditions:
  - The school id should be derived from the authenticated parent/session or from a trusted parent-owned student context.
  - The miniapp should not expose class-wide student lists.
  - Content browsing should remain read-only.
- Remaining checks:
  - Confirm whether dance content is intended to be visible to all parents in a school.
  - Confirm whether action/category detail needs a dedicated parent-safe route later.

## 8. APIs Not Safe to Expose Directly

- School-wide student lists:
  - `GET /Students/:id`
  - `GET /DanceClass/Students/:id`
- Student detail without parent ownership check:
  - `GET /Student/:id`
- Progress detail without parent ownership check:
  - `GET /Progress/Student/:studentId`
- Admin binding / unbinding APIs:
  - `PUT /ParentBind/:id`
  - `DELETE /ParentUnbind/:parentId/:studentId`
- Progress create / update / delete APIs:
  - `POST /ProgressCreate`
  - Student attendance and exam update routes
- Delete routes:
  - Student delete routes
  - Dance class delete route
  - Skill category delete route
  - Dance action delete route
- Any route relying only on URL params without ownership validation:
  - Routes using `:id`, `:studentId`, `:parentId`, or `:schoolId` should be reviewed before miniapp exposure.

## 9. Required Parent-Safe Guards

A parent-safe guard should verify:

1. The request is authenticated as a parent.
2. The target `studentId` belongs to the authenticated parent.
3. The route does not trust `parentId` from URL params alone.
4. Parent identity should come from verified token/session, not from client-submitted params.
5. Read-only routes should return only the allowed child's data.
6. Unauthorized access should return a clear 401/403 response.

Recommended behavior:

- Decode and verify the JWT before checking ownership.
- Use `req.user.id` as the parent identity when `req.user.role === "Parent"`.
- Reject requests where `studentId` is not in `Parent.children`.
- Avoid returning existence hints for unrelated students when possible.
- Keep admin/teacher write APIs outside the miniapp route surface.

## 10. Miniapp Implementation Gate

Do not start miniapp code implementation until parent-safe access decisions are clear for:

- Login
- Parent profile
- Bound children list
- Student detail
- Progress overview
- Progress report
- Dance content scope

Minimum gate outcome before coding:

- Decide whether MVP uses existing `POST /ParentLogin` before WeChat login.
- Decide whether existing parent/progress routes will be wrapped by parent-safe guards or replaced by explicit miniapp endpoints.
- Decide how the miniapp derives school scope for dance content.
- Decide which endpoints are read-only and which are permanently excluded from parent MVP.

## 11. Recommended Backend Adapter Direction

A future parent-safe API layer or BFF-style adapter is recommended before exposing the backend to a public miniapp client.

This is a future design option, not current implementation.

Possible future endpoints:

- `/miniapp/parent/me`
- `/miniapp/parent/students`
- `/miniapp/parent/students/:studentId/progress`
- `/miniapp/parent/students/:studentId/report`
- `/miniapp/dance/classes`
- `/miniapp/dance/actions`

Potential benefits:

- Parent identity can come from verified token/session only.
- Client-submitted `parentId` can be removed from public parent routes.
- Mobile response shapes can be normalized without disrupting existing Web frontend behavior.
- Miniapp route boundaries can be kept separate from admin/teacher Web routes.

## 12. Open Questions

- Which field in Parent model stores bound students?
  - Confirmed from code: `children[].student`.
- Does `ParentLogin` return enough identity data for mobile session?
  - Partially confirmed: it returns parent object, token, and populated child names. More fields may be needed for the first UI.
- Can a parent modify `parentId` or `studentId` in URLs to access unrelated data?
  - Current risk: `parentAuth` checks binding but reads `parentId` from URL/body, so a token-derived parent identity should be required before miniapp exposure.
- Should miniapp MVP use existing parent login before WeChat login?
- Does dance content need school-level filtering?
- Should parent-safe endpoints be added before miniapp scaffolding?
- Should `requireRole` parameter fallback remain available on any endpoint that the miniapp can reach?

## 13. Recommended Next Small Task

Create `PHASE2_PARENT_SAFE_API_DESIGN.md` to design parent-safe API endpoints and guard behavior before writing backend code.
