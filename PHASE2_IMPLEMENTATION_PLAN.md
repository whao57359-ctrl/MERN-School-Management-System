# Phase 2 Implementation Plan

## 1. Purpose

This document sequences the first implementation tasks for Phase 2.

The current first objective is a local runnable classroom test version within 5 days:

```text
老师选择学生
→ 记录本节课训练内容
→ 填写课后成长反馈字段
→ 系统生成一段家长可读反馈文案
→ 页面提供复制按钮或清晰可复制文本
→ 老师手动发送到微信群
→ 系统保存本次反馈，方便下次课继续查看
```

The WeChat Mini Program and formal parent-side release are intentionally deferred until the local classroom loop is usable.

This is a planning-only document. No backend code, schema, auth middleware, frontend code, miniapp code, tests, or dependencies are changed in this task.

## 2. Baseline

- Current branch: codex/phase-2-miniapp-planning
- Phase 1 frozen branch: phase-1-bootstrap-from-ref
- Phase 1 frozen tag: v0.1-phase1-smoke-passed
- Phase 1 frozen commit: 2556f520dc4c5dc218a4cf2123ad25bf3f407013
- Phase 2 plan doc: PHASE2_MINIAPP_PLAN.md
- Phase 2 API inventory doc: PHASE2_API_INVENTORY.md
- Phase 2 MVP spec doc: PHASE2_MINIAPP_MVP_SPEC.md
- Phase 2 parent access review doc: PHASE2_PARENT_ACCESS_REVIEW.md
- Phase 2 parent-safe API design doc: PHASE2_PARENT_SAFE_API_DESIGN.md

## 3. Implementation Principle

Prioritize a local runnable teacher-operated version before miniapp frontend work.

The first 5-day goal is not a large complete system. It is a classroom-tested loop where the teacher can record training, generate parent-readable growth feedback, copy it, and manually send it to the parent WeChat group.

Do not prioritize:

- WeChat Mini Program scaffolding
- Complex parent-side login or release workflow
- Complex permission systems
- Data dashboards
- AI video analysis
- Broad all-in-one system design

For the later parent-side release, implement parent-safe backend APIs before creating the miniapp frontend.

Do not expose generic student/progress routes to the miniapp when miniapp work resumes.

Parent identity must come from a verified token/session for parent-facing APIs.

Every parent-facing student-specific route must verify that the target student belongs to the authenticated parent.

## 3.1 P0 Product Constraint: Post-Class Growth Feedback

`课后成长反馈 / 家长成长报告` is a Phase 2 P0 core feature.
It is not a generic training log.

The main product loop is:

```text
老师记录训练
→ 系统生成课后成长反馈
→ 老师复制反馈文案
→ 老师手动发送到微信群
→ 家长理解孩子变化
→ 老师下次继续跟踪
```

The first local version must help parents understand the child's change within 30 seconds after the teacher sends the copied feedback text.

Required P0 fields:

- 今日训练内容
- 孩子今天的进步
- 表达力变化
- 当前问题
- 下节课目标
- 家长配合建议

Primary parent personas:

- 自信表达型家长
- 长期成长型家长

The design should make the following signals obvious:

- 孩子是否更敢表达
- 孩子是否更敢展示
- 老师是否持续观察
- 老师是否持续记录
- 老师是否有下阶段目标

Product boundaries for the first version:

- Do not make this a generic technical log.
- Do not build a complex data dashboard in the first version.
- Do not build AI video analysis in the first version.
- Do not build complex charts in the first version.
- The first-version goal is parent understanding, not exhaustive analytics.

Parent-safe requirements:

- Parents can only view feedback for their own children.
- The backend must not trust `parentId` submitted by the frontend.
- Parent-side APIs must return only parent-safe and mobile-safe fields.
- Do not expose other students, other parents, or internal management fields.

## 3.2 Five-Day Local Test Version Priority

Phase 2 current priority is a 5-day local runnable test version for real classroom use during the summer intensive course period.

Acceptable first-stage simplifications:

- Local runtime is acceptable.
- Teacher-operated workflow is acceptable.
- Teacher manually copies feedback text.
- Teacher manually sends feedback to the parent WeChat group.
- No formal miniapp is required yet.
- No parent login is required yet.
- No online deployment is required yet.
- No complex permission system is required yet.

Local MVP page / workflow recommendation:

1. Select a student.
2. Record this lesson's training content.
3. Fill in the six P0 growth feedback fields.
4. Generate a parent-readable feedback paragraph.
5. Show a copy button or a clearly copyable text area.
6. Save the feedback record for the next lesson.
7. Show recent feedback history for continuity.

The generated text should explain child growth, not merely list technical training items.

Avoid output like:

```text
今天练了恰恰、基本步、换重心。
```

Prefer parent-readable growth feedback like:

```text
孩子今天能开始把“听音乐、数节奏、身体动作”结合起来，单独展示时也更敢表现，说明独立完成动作的信心正在建立。
```

The local MVP should keep data structures aligned with future expansion to:

- Parent-side viewing
- Mini Program display
- Parent-safe APIs
- Recent three-class growth changes
- Stage-level growth reports

## 4. Phase 2 Backend Implementation Scope

Current 5-day local runnable implementation scope:

1. Local teacher-operated student selector.
2. Local lesson training input.
3. Six-field post-class growth feedback form.
4. Parent-readable feedback text generator.
5. Copy button or clearly copyable text area.
6. Save feedback records for future review.
7. Recent feedback history for continuity across lessons.
8. Manual classroom QA with real teacher workflow.

Deferred implementation scope:

1. WeChat Mini Program frontend.
2. Parent login and formal parent-side release flow.
3. Complex permission system.
4. Complex dashboards and analytics.
5. AI video analysis.

Backend and API work should remain compatible with future parent-safe API and miniapp expansion, but it is no longer the first delivery target for the next 5 days.

Miniapp frontend scaffolding is not included in the 5-day local test version.

## 5. Proposed Implementation Branch

Recommended future implementation branch name:

```text
codex/phase-2-parent-safe-api
```

This current task does not create the implementation branch.

The implementation branch should be created only after this planning branch is reviewed or pushed.

No implementation code should be written in this task.

## 6. Planned File Change Map

These are future expected changes, not changes made now.

| Area | Likely Files to Change Later | Purpose | Risk Level | Notes |
| ---- | ---------------------------- | ------- | ---------- | ----- |
| Routes | `backend/routes/route.js` | Add miniapp parent-safe route namespace | Medium | Prefer additive `/miniapp/...` routes; do not break existing Web routes. |
| Auth middleware | `backend/middleware/auth.js` | Add token-derived parent guards | High | Avoid modifying `requireRole` fallback behavior broadly in the first pass. |
| Token helper | `backend/utils/generateToken.js` | Confirm token fields support parent-safe context | Low | Current token includes `id`, `role`, and `school`; change only if reviewed. |
| Parent controller | `backend/controllers/parent-controller.js` | Add parent profile and bound children handlers | Medium | Reuse `ParentLogin` shaping carefully, exclude password. |
| Student controller | `backend/controllers/student_controller.js` | Add parent-owned student detail handler or helper | High | Must not expose generic `GET /Student/:id` directly. |
| Progress controller | `backend/controllers/studentProgress-controller.js` | Add parent-owned progress overview/report handlers | High | Must verify ownership before reading records. |
| Dance class controller | `backend/controllers/danceClass-controller.js` | Add school-scoped read-only class handlers | Medium | Must not expose class-wide student lists. |
| Skill category controller | `backend/controllers/skillCategory-controller.js` | Add school-scoped read-only category handlers | Medium | Normalize empty states for mobile. |
| Dance action controller | `backend/controllers/danceAction-controller.js` | Add school-scoped read-only action handlers | Medium | Consider derived action detail from list/category sources. |
| Parent model | `backend/models/parentSchema.js` | Source of truth for bound students | Low | Schema change is not expected in first pass. |
| Student model | `backend/models/studentSchema.js` | Student detail and school/dance class relations | Low | Schema change is not expected in first pass. |
| Progress model | `backend/models/studentProgressSchema.js` | Progress data source | Low | Schema change is not expected in first pass. |
| Seed / mock data | `backend/scripts/seed.js` | Future QA data setup if needed | Medium | Only change later if explicit QA data task is approved. |
| Documentation | Phase 2 docs | Record implementation decisions and QA results | Low | Keep docs aligned with actual implementation. |

## 7. Implementation Sequence

### Step 1: Build local teacher-operated feedback workflow

Goal:

- Let the teacher select a student after class.
- Let the teacher enter training content and the six P0 growth feedback fields.
- Generate a parent-readable feedback paragraph.
- Provide a copy button or a clearly copyable text area.
- Save the feedback for the next lesson.

Expected output:

- A local runnable page or workflow usable in a real classroom test.
- Saved feedback records that can later map to parent-safe APIs and miniapp display.

Risk:

- If this becomes a generic training log, it will miss the parent value.

Recommendation:

- Optimize for 30-second parent understanding and teacher speed after class.

### Step 2: Preserve future growth-report data shape

Goal:

- Keep fields compatible with future parent-side display.
- Preserve the six P0 fields as first-class data.
- Support recent three-class growth changes and stage-level reports later.

Expected output:

- A local data shape that can later back parent-safe APIs.

Risk:

- A one-off demo data shape may create rework when miniapp resumes.

Recommendation:

- Keep naming and structure close to future `growthFeedback` / `parentGrowthReport` concepts.

### Step 3: Run local classroom QA

Goal:

- Verify the teacher can complete the loop after real classes.
- Verify the generated text is parent-readable and copyable.
- Verify saved feedback can be reviewed before the next lesson.

Expected output:

- Notes from real classroom use.
- Minimal fixes for the local loop.

### Step 4: Add token-derived parent guard

Goal:

- Create or adapt middleware that verifies parent token identity.
- Do not use URL/body `parentId` as authorization proof.

Expected output:

- `requireParent`
- `requireParentOwnedStudent`
- optional `requireParentSchoolScope`

Risk:

- Auth regression if existing generic role middleware is modified directly.

Recommendation:

- Prefer additive middleware over modifying existing behavior broadly.
- Keep legacy Web behavior intact unless a separate compatibility review approves a broader change.

### Step 5: Add parent profile endpoint

Goal:

- Return authenticated parent profile only.
- Exclude sensitive fields.

Candidate endpoint:

- `GET /miniapp/parent/me`

### Step 6: Add bound children endpoint

Goal:

- Return only children bound to authenticated parent.

Candidate endpoint:

- `GET /miniapp/parent/students`

### Step 7: Add parent-owned student detail endpoint

Goal:

- Return detail for one bound student only.

Candidate endpoint:

- `GET /miniapp/parent/students/:studentId`

### Step 8: Add parent-owned progress overview endpoint

Goal:

- Return mobile-friendly progress overview.

Candidate endpoint:

- `GET /miniapp/parent/students/:studentId/progress`

### Step 9: Add parent-owned progress report endpoint

Goal:

- Return report for one bound student.
- Avoid `parentId` URL dependency.

Candidate endpoint:

- `GET /miniapp/parent/students/:studentId/report`

### Step 10: Add read-only dance content endpoints

Goal:

- Support class/category/action browsing.
- Respect school scope if required.

Candidate endpoints:

- `GET /miniapp/dance/classes`
- `GET /miniapp/dance/skill-categories`
- `GET /miniapp/dance/actions`
- `GET /miniapp/dance/actions/:actionId`

### Step 11: Parent-safe API QA

Goal:

- Verify parent access, cross-student protection, empty states, and role boundaries.

Expected output:

- Manual QA notes or a follow-up QA report document.
- Clear pass/fail status for parent-safe access checks.

## 8. API Contract Draft

### `GET /miniapp/parent/me`

- Method: GET
- Path: `/miniapp/parent/me`
- Purpose: Return authenticated parent profile.
- Required auth: Parent token/session.
- Input params: None.
- Response shape summary: Parent id, name, phone, email, school id/name if available, child count; no password.
- Error states: 401 missing/invalid token, 403 non-parent role, 404 parent not found.

### `GET /miniapp/parent/students`

- Method: GET
- Path: `/miniapp/parent/students`
- Purpose: Return only students bound to the authenticated parent.
- Required auth: Parent token/session.
- Input params: None.
- Response shape summary: Array of child summaries with student id, name, relationship, optional class/basic info.
- Error states: 401 missing/invalid token, 403 non-parent role, 200 with empty array if no bound children.

### `GET /miniapp/parent/students/:studentId`

- Method: GET
- Path: `/miniapp/parent/students/:studentId`
- Purpose: Return mobile-safe detail for one bound student.
- Required auth: Parent token/session plus ownership guard.
- Input params: `studentId`.
- Response shape summary: Student id, name, class, dance class, school display fields; no password or broad school list.
- Error states: 400 invalid id, 401 missing/invalid token, 403 not bound to parent, 404 student not found.

### `GET /miniapp/parent/students/:studentId/progress`

- Method: GET
- Path: `/miniapp/parent/students/:studentId/progress`
- Purpose: Return parent-owned progress timeline or overview records.
- Required auth: Parent token/session plus ownership guard.
- Input params: `studentId`.
- Response shape summary: Stable object with records array, latest record, skill/action summaries, empty-state metadata.
- Error states: 400 invalid id, 401 missing/invalid token, 403 not bound to parent, 200 with empty records if no progress.

### `GET /miniapp/parent/students/:studentId/report`

- Method: GET
- Path: `/miniapp/parent/students/:studentId/report`
- Purpose: Return report summary for one bound student without `parentId` in the URL.
- Required auth: Parent token/session plus ownership guard.
- Input params: `studentId`.
- Response shape summary: Attendance summary, score summary, growth trend, action checklist, teacher comments.
- Error states: 400 invalid id, 401 missing/invalid token, 403 not bound to parent, 200 with empty report state if no records.

### `GET /miniapp/dance/classes`

- Method: GET
- Path: `/miniapp/dance/classes`
- Purpose: Return read-only dance classes for the allowed school scope.
- Required auth: Parent token/session.
- Input params: Optional filters only after scope is resolved safely.
- Response shape summary: Array of class cards with id, name, style, level.
- Error states: 401 missing/invalid token, 403 non-parent role, 200 with empty array if no classes.

### `GET /miniapp/dance/skill-categories`

- Method: GET
- Path: `/miniapp/dance/skill-categories`
- Purpose: Return read-only skill categories for the allowed school scope.
- Required auth: Parent token/session.
- Input params: None or safe filters.
- Response shape summary: Array of categories with id, skill name, description.
- Error states: 401 missing/invalid token, 403 non-parent role, 200 with empty array if no categories.

### `GET /miniapp/dance/actions`

- Method: GET
- Path: `/miniapp/dance/actions`
- Purpose: Return read-only dance actions for the allowed school scope.
- Required auth: Parent token/session.
- Input params: Optional `categoryId` after school scope is established.
- Response shape summary: Array of actions with id, name, category, difficulty, description.
- Error states: 401 missing/invalid token, 403 non-parent role, 200 with empty array if no actions.

### `GET /miniapp/dance/actions/:actionId`

- Method: GET
- Path: `/miniapp/dance/actions/:actionId`
- Purpose: Return one read-only dance action detail.
- Required auth: Parent token/session.
- Input params: `actionId`.
- Response shape summary: Action id, name, category, difficulty, description, optional safe progress relation.
- Error states: 400 invalid id, 401 missing/invalid token, 403 wrong school scope, 404 action not found.

## 9. Security QA Checklist

- Parent A cannot access Parent B's student detail.
- Parent A cannot access Parent B's progress.
- Changing `studentId` in URL is rejected.
- Changing `parentId` in body/query has no authorization effect.
- Missing token is rejected.
- Expired or invalid token is rejected.
- Non-parent role cannot call parent endpoints.
- Parent cannot call admin binding/unbinding APIs through miniapp namespace.
- Parent cannot create/update/delete progress through miniapp namespace.
- Dance content respects school scope if applicable.

## 10. Functional QA Checklist

- Parent login candidate returns usable token and parent identity.
- Parent profile loads.
- Bound children list loads.
- Single child flow works.
- Multiple child selector flow works.
- Local teacher can select a student after class.
- Local teacher can fill the six P0 growth feedback fields.
- Local page generates parent-readable feedback text.
- Local page provides copyable feedback text for WeChat group sending.
- Saved feedback can be reviewed before the next lesson.
- Student progress overview loads.
- Progress report loads.
- Empty progress state displays correctly.
- Dance class list loads.
- Skill category list loads.
- Dance action detail loads.
- API errors return predictable status and message.

## 11. Manual QA Data Requirements

- Parent A with one child.
- Parent B with one different child.
- Parent C with multiple children.
- Student with progress records.
- Student without progress records.
- Dance class / skill category / action records.
- Optional school-scoped content data.

## 12. Do-Not-Touch Boundaries

- Do not modify Phase 1 frozen branch / tag / commit.
- Do not rewrite existing Web frontend.
- Do not expose generic student/progress APIs directly to miniapp.
- Do not change database schema unless later reviewed.
- Do not remove existing routes before compatibility review.
- Do not start miniapp scaffolding before the 5-day local teacher feedback loop has been tested.
- Do not let the local version become a one-off demo that cannot later support parent-safe APIs.

## 13. Risk Register

| Risk | Severity | Why It Matters | Mitigation |
| ---- | -------- | -------------- | ---------- |
| Token-derived parent identity not implemented correctly | High | A parent-safe layer fails if identity can be spoofed or mismatched. | Verify JWT first, require `role = Parent`, use token id as the only parent identity source. |
| Generic routes accidentally exposed | High | Existing `Student` and `Progress` routes can leak unrelated student data without ownership checks. | Use explicit `/miniapp/...` routes and keep generic routes out of the miniapp client. |
| `parentId` still trusted from client input | High | A client could change params/body to target another parent relationship. | Remove public `parentId` dependency; derive parent id from token/session only. |
| Dance content school scope unclear | Medium | Parents may see the wrong school's classes or actions. | Decide whether content is school-scoped, then derive school from token or verified student context. |
| Existing Web frontend or admin flow regression | High | Broad route or middleware edits could break Phase 1 behavior. | Prefer additive middleware/routes and avoid changing existing handlers in the first pass. |
| Lack of test data for cross-parent access | Medium | Security checks cannot be proven without Parent A/B cases. | Prepare manual QA seed data before marking implementation as passed. |

## 14. Recommended Commit Strategy for Future Implementation

Future implementation commits could be:

1. `feat: add parent-safe auth guards`
2. `feat: add miniapp parent profile endpoint`
3. `feat: add miniapp parent students endpoint`
4. `feat: add miniapp parent progress endpoints`
5. `feat: add miniapp dance read endpoints`
6. `docs: add phase 2 parent-safe QA results`

These are future commits, not to be created now.

## 15. Recommended Next Small Task

Preferred next task:

Create the local teacher-operated post-class growth feedback workflow plan for the 5-day classroom test version.

Alternative next task:

Audit the current frontend/backend to identify the smallest local runnable path for student selection, six-field feedback entry, feedback text generation, copy action, and saved feedback history.
