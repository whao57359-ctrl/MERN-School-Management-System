# Phase 2 Parent-Safe API Design

## 1. Purpose

This document designs the parent-safe API layer needed before exposing student progress data to the planned WeChat Mini Program MVP.

This is a design-only document. No backend code, schema, auth middleware, frontend code, or miniapp code is changed in this task.

## 2. Baseline

- Current branch: codex/phase-2-miniapp-planning
- Phase 1 frozen branch: phase-1-bootstrap-from-ref
- Phase 1 frozen tag: v0.1-phase1-smoke-passed
- Phase 1 frozen commit: 2556f520dc4c5dc218a4cf2123ad25bf3f407013
- Phase 2 plan doc: PHASE2_MINIAPP_PLAN.md
- Phase 2 API inventory doc: PHASE2_API_INVENTORY.md
- Phase 2 MVP spec doc: PHASE2_MINIAPP_MVP_SPEC.md
- Phase 2 parent access review doc: PHASE2_PARENT_ACCESS_REVIEW.md

## 3. Design Principle

Parent identity must come from a verified token or session.

The backend must not trust `parentId` submitted through URL params, query params, or request body for authorization.

Every student-specific request must verify that the target `studentId` belongs to the authenticated parent.

The miniapp should use explicit parent-safe APIs instead of exposing admin, teacher, or generic student/progress endpoints directly.

## 4. Recommended Parent-Safe API Layer

Recommended route namespace:

- `/miniapp/parent/me`
- `/miniapp/parent/students`
- `/miniapp/parent/students/:studentId`
- `/miniapp/parent/students/:studentId/progress`
- `/miniapp/parent/students/:studentId/report`
- `/miniapp/dance/classes`
- `/miniapp/dance/classes/:classId`
- `/miniapp/dance/skill-categories`
- `/miniapp/dance/actions`
- `/miniapp/dance/actions/:actionId`

Exact naming can be adjusted later. The important boundary is that these endpoints are parent-safe and miniapp-facing, while the existing admin, teacher, generic student, and generic progress routes remain internal to their current Web workflows.

## 5. Proposed Endpoint Design Table

| Endpoint | Method | Purpose | Auth Required | Ownership Check | Existing API Source | Response Shape Goal | Implementation Status |
|---|---|---|---|---|---|---|---|
| `/miniapp/parent/me` | GET | Return authenticated parent profile | Parent token/session | Parent identity from token | `ParentLogin` response and `parent` model | Parent basic info, school id, child count, no password | Can wrap existing logic |
| `/miniapp/parent/students` | GET | Return only the parent's bound students | Parent token/session | Parent from token; children from `Parent.children` | `ParentLogin` populate logic, `parent` and `student` models | Array of child summaries for selector page | Can wrap existing logic |
| `/miniapp/parent/students/:studentId` | GET | Return one bound student's mobile-safe detail | Parent token/session | `studentId` must be bound to parent | `getStudentDetail` logic, `student` model | Student basic info, class info, school info, no password or broad school data | Needs guard first |
| `/miniapp/parent/students/:studentId/progress` | GET | Return parent-owned progress timeline/detail | Parent token/session | `studentId` must be bound to parent | `progressListByStudent` logic, `studentProgress` model | Ordered records with teacher, class, actions, notes | Needs guard first |
| `/miniapp/parent/students/:studentId/report` | GET | Return parent-owned progress overview report | Parent token/session | `studentId` must be bound to parent | `progressReport` logic | Attendance summary, score summary, trend, action checklist, feedback | Needs guard first |
| `/miniapp/dance/classes` | GET | Return read-only dance classes for current school | Parent token/session | School scope from token or bound student | `danceClassList` logic | Array of class cards with name, style, level | Needs response normalization |
| `/miniapp/dance/classes/:classId` | GET | Return read-only class detail | Parent token/session | Class must belong to allowed school | `getDanceClassDetail` logic | Class detail without student list | Needs guard first |
| `/miniapp/dance/skill-categories` | GET | Return read-only skill categories for current school | Parent token/session | School scope from token or bound student | `skillCategoryList` logic | Array of category cards | Needs response normalization |
| `/miniapp/dance/actions` | GET | Return read-only actions, optionally category-filtered | Parent token/session | School scope from token or bound student | `danceActionList`, `danceActionsByCategory` logic | Array of action cards with category and difficulty | Needs response normalization |
| `/miniapp/dance/actions/:actionId` | GET | Return one read-only action detail | Parent token/session | Action must belong to allowed school | Existing list/category action data | Action detail with category, difficulty, description | Needs guard first |
| Existing admin/teacher write routes | Various | Admin or teacher management | Admin/Teacher only | Not parent-owned | Current Web routes | Not miniapp-facing | Do not implement yet |

## 6. Parent Token / Session Requirements

The verified parent token/session should provide:

- parent id
- role = Parent
- school id if applicable
- optional linked student ids if safe and current
- token expiry
- no reliance on client-submitted parentId for authorization

Current code already signs JWT fields named `id`, `role`, and `school`. Future parent-safe routes should treat those verified token fields as the starting identity context.

Do not trust:

- parentId from URL
- parentId from body
- studentId without ownership check
- schoolId from client input
- role from client input

## 7. Parent Ownership Guard Design

Conceptual guard names:

- `requireParent`
- `requireParentStudentAccess`
- `requireParentOwnedStudent`

Guard behavior:

1. Verify JWT/session.
2. Confirm role is Parent.
3. Resolve authenticated parent id from token/session.
4. Load parent record.
5. Verify requested `studentId` is bound to that parent.
6. Attach safe context to request, such as:
   - `req.parent`
   - `req.student`
   - `req.school`
7. Reject unauthorized requests with 401 or 403.
8. Never use client-submitted `parentId` as proof of access.

Recommended split:

- `requireParent`: verifies token/session and role, loads the parent, and attaches parent/school context.
- `requireParentOwnedStudent`: runs after `requireParent`, validates `studentId`, loads the student, verifies binding, and attaches student context.
- `requireParentSchoolScope`: optional guard for read-only dance content when content is school-scoped.

## 8. Endpoint-by-Endpoint Access Rules

### 8.1 Parent Profile

- Parent may view self only.
- Parent identity must come from token/session.
- Response should exclude sensitive fields such as password.
- Response may include school id/name if needed for miniapp display or content scope.

### 8.2 Bound Children List

- Parent may view only bound students.
- The source of truth should be `Parent.children[].student`.
- The endpoint should not return school-wide student lists.
- The response should provide enough data for the Student Selector page without exposing unrelated student records.

### 8.3 Student Detail

- Must require ownership check.
- Should use token-derived parent identity.
- Should return mobile-safe student fields only.
- Should exclude password and any administrative fields not needed by the parent MVP.
- Should not allow access by changing `studentId` in the URL.

### 8.4 Student Progress Overview

- Must require ownership check.
- Should not expose unrelated progress records.
- Should return summary-friendly structure.
- Should handle empty records with a predictable mobile-friendly empty state.

### 8.5 Student Progress Report

- Must require ownership check.
- Should not require parentId in URL.
- Prefer token-derived parent identity.
- Existing `progressReport` logic can be reused conceptually, but the parent identity source should change before miniapp exposure.

### 8.6 Dance Content

- Read-only.
- Should respect school scope if content is school-specific.
- Should not expose admin write fields.
- Should not expose class-wide student lists.
- If content is global later, that decision should be explicit in the API design.

## 9. APIs to Avoid Exposing

- generic `GET /Student/:id` without parent guard
- generic `GET /Progress/Student/:studentId` without parent guard
- school-wide student lists
- parent binding / unbinding admin APIs
- create / update / delete progress APIs
- admin / teacher write APIs
- delete APIs
- any route using URL/body `parentId` as authorization proof

## 10. Response Shape Recommendations

For miniapp MVP, prefer stable object and array shapes over mixed array-or-message responses.

### 10.1 Parent Home

Should include:

- parent basic info
- children summary
- latest progress preview if safe

Example shape:

```json
{
  "parent": {
    "id": "...",
    "name": "...",
    "phone": "..."
  },
  "children": [],
  "latestProgressPreview": null
}
```

### 10.2 Student Progress Overview

Should include:

- student basic info
- progress summary
- skill category status
- latest teacher feedback
- next suggested goal if available

Example shape:

```json
{
  "student": {
    "id": "...",
    "name": "...",
    "danceClass": null
  },
  "summary": {
    "attendanceRate": 0,
    "latestUpdatedAt": null
  },
  "skillCategories": [],
  "latestFeedback": null
}
```

### 10.3 Progress Detail

Should include:

- action name
- category
- completion status
- teacher note
- update time

Example shape:

```json
{
  "recordId": "...",
  "date": "...",
  "actions": [],
  "teacherComment": "",
  "updatedAt": "..."
}
```

### 10.4 Dance Content

Should include:

- class / category / action names
- description
- display ordering if available
- progress relation only when safe

Example shape:

```json
{
  "classes": [],
  "skillCategories": [],
  "actions": []
}
```

## 11. Security Test Checklist for Future Implementation

Manual or automated checks that should pass later:

- Parent A cannot access Parent B's student detail.
- Parent A cannot access Parent B's progress.
- Changing `studentId` in URL does not bypass guard.
- Changing `parentId` in URL/body has no authorization effect.
- Parent cannot call admin binding APIs.
- Parent cannot call progress write/delete APIs.
- Expired token is rejected.
- Missing token is rejected.
- Dance content respects school scope if required.

Additional recommended checks:

- Token role `Student` cannot access parent-safe endpoints.
- Token role `Admin` cannot accidentally be treated as a parent in `/miniapp/parent/*`.
- Unknown `studentId` returns a safe 404/403 without leaking unrelated student details.
- Empty progress returns a predictable empty payload, not an inconsistent response type.

## 12. Implementation Order Recommendation

Safe future implementation order:

1. Add parent-safe guard design / middleware.
2. Add parent profile endpoint.
3. Add bound children endpoint.
4. Add parent-owned student detail endpoint.
5. Add parent-owned progress overview endpoint.
6. Add parent-owned progress report endpoint.
7. Add read-only dance content endpoints.
8. Add tests / manual QA.
9. Only then start miniapp frontend scaffolding.

The first implementation pass should avoid changing existing Web routes unless a shared helper can be added without changing current behavior.

## 13. Non-Goals

This task does not include:

- implementing middleware
- changing routes
- changing controllers
- changing schemas
- adding miniapp code
- adding dependencies
- changing Web frontend
- changing Phase 1 frozen baseline

## 14. Open Questions

- Should parent-safe APIs live under `/miniapp` or `/parent`?
- Should existing parent login be used before WeChat login?
- Should parent token include school id?
- Should parent token include child ids or should ownership always query DB?
- Is dance content global or school-scoped?
- Should response normalization happen in controllers or a separate adapter layer?
- Should this become a BFF-style miniapp adapter later?
- Should existing `parentAuth` be replaced, extended, or left for legacy routes while new miniapp guards are added separately?
- Should `requireRole` parameter fallback be disabled or bypassed for miniapp namespaces?

## 15. Recommended Next Small Task

Create `PHASE2_IMPLEMENTATION_PLAN.md` to sequence the first backend implementation tasks, still without coding, including files likely to change, tests needed, and manual QA checklist.
