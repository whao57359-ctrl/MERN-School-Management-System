# Phase 1 Functional Smoke Validation

## 1. Baseline

- Branch: `phase-1-bootstrap-from-ref`
- Commit: `5b377d7 chore: align mongo env and validate seed script`
- Git status before validation: clean
- Push status: not pushed
- Tag status: no new tag created for this validation

## 2. Environment

| Item | Result |
|---|---|
| Mongo ping | Passed |
| Seed | Passed |
| Backend syntax check | Passed |
| Frontend build | Passed |
| Backend port | `5001` |
| Frontend port | `3000` |

Note:

- Local MongoDB initially was not connected.
- A local `mongod` instance was started manually.
- After that, seed and validation passed.

## 3. Seed Accounts

| Role | Account |
|---|---|
| Admin | `admin@dance.com / 123456` |
| Teacher | `teacher@dance.com / 123456` |
| Parent | `13800138000 / 123456` |
| Student | `rollNum=1, name=小明, password=123456` |

## 4. API Validation Results

| API | Status | Result | Notes |
|---|---:|---|---|
| `POST /AdminLogin` | 200 | Passed | Returned `schoolName`, `token` |
| `POST /TeacherLogin` | 200 | Passed | Returned `school`, `teachSclass`, `token` |
| `POST /ParentLogin` | 200 | Passed | Returned `children` with student info |
| `POST /StudentLogin` | 200 | Passed | Returned student fields and `token` |
| `GET /DanceClassList/:id` | 200 | Passed | Returned 1 dance class |
| `GET /SkillCategoryList/:id` | 200 | Passed | Returned 3 skill categories |
| `GET /DanceActionList/:id` | 200 | Passed | Returned 5 actions |
| `GET /Students/:id` | 200 | Passed | Returned 2 students |
| `GET /Student/:id` | 200 | Passed | Returned student detail |
| `GET /Teachers/:id` | 200 | Passed | Returned 1 teacher |
| `GET /Teacher/:id` | 200 | Passed | Returned teacher detail |
| `GET /Progress/Report/:studentId/:parentId` | 200 | Passed | Returned attendance, radar, action checklist, comments |

## 5. Page Validation Results

| Page | Opens | Blank Screen | Notes |
|---|---|---|---|
| `/Adminlogin` | Yes | No | Login page works |
| `/Admin/dashboard` | Unstable | Yes | `SeeNotice` error: cannot read `_id` of undefined |
| `/Admin/classes` | Yes | No | Class list works, shows `少儿拉丁基础班` |
| `/Admin/subjects` | Yes | No | Opens, but no seeded subject data |
| `/Admin/teachers` | Partial | Near blank | `ShowTeachers` runtime error |
| `/Admin/students` | Yes | No | Student list works, 2 records |
| `/Teacherlogin` | Yes | No | Login page works |
| `/Teacher/dashboard` | Yes | No | Shows `Class undefined` |
| `/Teacher/training-record` | Yes | No | Form visible, but data chain unstable and console has 500 errors |
| `/Parentlogin` | Yes | No | Login page works |
| `/Parent/dashboard` | Yes | No | Child info visible, report has data |
| `/Parent/attendance` | Yes | No | Opens, but route redirect behavior exists |
| `/Parent/skills` | Yes | No | Opens, but route redirect behavior exists |
| `/Parent/actions` | Yes | No | Opens, but route redirect behavior exists |
| `/Studentlogin` | Yes | No | Login page works |
| `/Student/dashboard` | Yes | No | Basic data visible |
| `/Student/profile` | Yes | No | Profile works |
| `/Student/subjects` | Yes | No | Opens, subject data empty |
| `/Student/attendance` | Yes | No | Opens |

## 6. P0 Issues

1. `Admin/dashboard` is unstable.
   - Component: `SeeNotice`
   - Error: `Cannot read properties of undefined (reading '_id')`
   - Impact: Admin homepage cannot be reliably used.

2. `Admin/teachers` page is effectively unusable.
   - Component: `ShowTeachers`
   - Symptom: runtime error and near blank page.
   - Impact: core admin teacher management page is blocked.

3. Teacher-related pages have unstable data/API chain.
   - Symptom: repeated 500-level requests.
   - Impact: `TrainingRecord` page opens, but core data flow is not reliable.

## 7. P1 Issues

1. `Teacher/dashboard` displays `Class undefined`.
   - Likely cause: mismatch between `teachSclass` response shape and page assumptions.

2. `Teacher/training-record` has unstable student/action data display.
   - Console shows repeated 500 errors.
   - Redux non-serializable warnings also appear.

3. `Student/subjects` opens but has no subject data.
   - Current seed does not cover subject business chain.

4. `Admin/subjects` opens but has no subject data.
   - Same subject seed coverage issue.

5. Parent routes show redirect behavior between `/Parent/dashboard` and `/dashboard`.
   - Needs route consistency review later.

## 8. P2 Issues

1. `CI=true npm run build` passes with 2 Browserslist outdated warnings.
2. `Admin/classes` has React `key` warning from `ActionMenu`.
3. Redux has non-serializable value warnings, likely from storing `AxiosError` in state/action.

## 9. Recommended Fix Order

1. Fix `Admin/dashboard` / `SeeNotice` null-safe access.
2. Fix `Admin/teachers` / `ShowTeachers` runtime error.
3. Align Teacher login return shape with Teacher dashboard and TrainingRecord assumptions.
4. Clarify or seed subject business chain.
5. Clean up route consistency, React key warning, and Redux non-serializable warnings.

## 10. Next Step

Recommended next step:

- Start with P0-1 only:
  - Inspect `SeeNotice`
  - Identify undefined object access
  - Apply minimal null-safe fix
  - Verify `/Admin/dashboard`
  - Commit separately

Do not fix all P0/P1 issues in one commit.

## 11. Phase 1 Small Regression Sweep

Baseline:

- Branch: `phase-1-bootstrap-from-ref`
- Commit: `ce1bacc fix: stabilize training record data chain`
- Working tree before regression: clean
- Validation level: API + route-shell
- Full browser/manual QA: not completed in this pass

Environment:

| Item | Result |
|---|---|
| Mongo ping | Passed after local Mongo was started |
| Seed | Passed |
| Backend syntax check | Passed |
| Auth middleware syntax check | Passed |
| Frontend build | Passed |
| Backend started | Yes |
| Frontend started | Yes |

Build notes:

- `CI=true npm run build` passed.
- Only non-blocking Browserslist warnings remained.
- No build error.

API regression:

| API | Status | Result |
|---|---:|---|
| `POST /AdminLogin` | 200 | Token present |
| `POST /TeacherLogin` | 200 | Token present; `teachSclass` is string ObjectId; `school` is populated object |
| `POST /ParentLogin` | 200 | Token present |
| `POST /StudentLogin` | 200 | Token present |
| `GET /DanceClassList/:adminId` | 200 | 1 dance class from seed |
| `GET /SkillCategoryList/:adminId` | 200 | 3 categories |
| `GET /DanceActionList/:adminId` | 200 | 5 actions |
| `GET /Students/:adminId` | 200 | 2 students |
| `GET /Teachers/:adminId` | 200 | 1 teacher |
| `GET /DanceClass/Students/:classID` | 200 | Returned `小明`, `小红` |
| `GET /DanceActionList/:schoolId` | 200 | 5 actions |
| `GET /SkillCategoryList/:schoolId` | 200 | 3 categories |
| `POST /ProgressCreate` | 200 | No `verifyJwtFromRequest is not defined`, no `[object Object]`, no `undefined` URL |
| `GET /Progress/Report/:studentId/:parentId` | 200 | Report works; record count increased to 5 after smoke insert |

Route-shell regression:

| Path | Status | Result |
|---|---:|---|
| `/Admin/dashboard` | 200 | App shell returned |
| `/Admin/classes` | 200 | App shell returned |
| `/Admin/teachers` | 200 | App shell returned |
| `/Admin/students` | 200 | App shell returned |
| `/Teacher/dashboard` | 200 | App shell returned |
| `/Teacher/training-record` | 200 | App shell returned |
| `/Parent/dashboard` | 200 | App shell returned |
| `/Parent/attendance` | 200 | App shell returned |
| `/Parent/skills` | 200 | App shell returned |
| `/Parent/actions` | 200 | App shell returned |
| `/Student/dashboard` | 200 | App shell returned |
| `/Student/profile` | 200 | App shell returned |
| `/Student/subjects` | 200 | App shell returned |
| `/Student/attendance` | 200 | App shell returned |

Validation boundary:

- This pass was API + route-shell level.
- Interactive browser clicks were not completed.
- Real browser console-error inspection was not completed.
- Visual white-screen confirmation was not completed.
- A full manual browser pass is still required before strict release tagging.

P0 status:

- P0 is effectively clear on the validated API/route surface.
- `SeeNotice` crash is resolved.
- `ShowTeachers` crash is resolved.
- `Teacher dashboard` no longer depends on missing subject/class object assumptions.
- `TrainingRecord` now submits successfully.
- `ProgressCreate` no longer fails due to the auth helper issue.

Remaining P1:

1. `subject` data is still sparse in places; some student-facing subject pages may remain incomplete.
2. Teacher-side legacy `sclass` and new `danceClass` concepts still coexist.
3. Parent/Student routes still need fuller end-to-end browser proof.

Remaining P2:

1. Browserslist outdated warning during build.
2. React/CRA dev-server warnings.
3. Empty-state / wording polish.
4. Non-blocking route-level UX gaps.

Recommendation:

- Do not tag yet if strict browser-level proof is required.
- Next recommended step is a manual browser QA pass.
- If API + route-shell validation is accepted as sufficient, Phase 1 can proceed to checkpoint creation.

## 12. Phase 1 Manual Browser QA Final Pass

Baseline:

- Branch: `phase-1-bootstrap-from-ref`
- Commit: `276602c fix: remove teacher dashboard undefined requests`
- Working tree before QA: clean
- Validation level: manual browser QA + TrainingRecord final submission test

Manual browser QA result:

| Area | Result |
|---|---|
| Admin | Pass |
| Teacher dashboard | Pass |
| Teacher training record | Pass |
| Parent | Pass |
| Student | Pass |
| P0 | None |

Admin:

- Admin login worked.
- Admin dashboard opened without white screen.
- `/Admin/teachers` rendered without the previous runtime crash.
- No `SeeNotice` / `ShowTeachers` blocking crash was observed.

Teacher dashboard:

- Teacher dashboard rendered successfully.
- `Class Students` displayed `2`.
- `Class undefined` no longer appeared.
- `未分配科目` was shown, which matches the current seed state where `teachSubject` is not assigned.
- No `/undefined` 500 request remained.
- No `sclassHandle.js` 500 remained after commit `276602c`.

Teacher training record final submission:

| Item | Result |
|---|---|
| TrainingRecord page | Pass |
| Student dropdown | Pass |
| Actions list | Pass |
| Skill categories | Pass |
| All-zero score guard | Pass |
| ProgressCreate submit | Pass |
| Parent report after submit | Pass |
| Console 500 | None |
| Undefined URL | None |
| Object URL | None |
| P0 | None |

Details:

- `/Teacher/training-record` opened successfully.
- Student dropdown showed the expected students.
- Dance actions and skill categories loaded.
- All-zero score submission was blocked.
- After changing scores and selecting at least one action, `POST /ProgressCreate` succeeded.
- No `undefined` URL was observed.
- No `[object Object]` URL was observed.
- Parent report reflected the new `小明` training record.
- Database training record count reached 5 after the final smoke insert.
- One non-blocking browser console parse/source-location warning appeared after submit, but it did not block insert, report refresh, or page use.

Parent:

- `/Parentlogin` was directly accessible.
- Parent dashboard loaded successfully.
- Current parent `小明妈妈 / 13800138000` showed both `小明` and `小红`.
- The two-child display matches the current seed binding and is not a data-scope violation.
- Attendance, score, and teacher comment content were visible.

Student:

- Student login worked.
- Student dashboard, profile, and attendance opened successfully.
- Subject data remains sparse/empty and is tracked as a lower-priority follow-up.

Remaining P1:

1. `/chooseasguest` lacks a Parent entry.
2. Parent logout click behavior needs follow-up.
3. Parent route displays as `/dashboard` instead of `/Parent/dashboard`.
4. Subject pages remain sparse because subject seed/data is incomplete.
5. Legacy `sclass` and newer `danceClass` concepts still coexist in parts of the codebase.

Remaining P2:

1. Browserslist warning during build.
2. Minor UX / empty-state polish.
3. Non-blocking browser console parse/source-location warning after TrainingRecord submit.
4. Possible stale-login/cache empty-state behavior observed before localStorage/sessionStorage was cleared.

Final Phase 1 QA conclusion:

- P0 is clear on the validated manual browser QA and API surface.
- Admin, Teacher dashboard, TrainingRecord, Parent, and Student core smoke flows are usable.
- Phase 1 is ready for checkpoint and tag after this validation document update is committed.
