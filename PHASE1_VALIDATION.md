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
