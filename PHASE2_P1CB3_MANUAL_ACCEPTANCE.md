# Phase 2 P1-C-B-3 Manual Acceptance

## Reason

P1-C-B-2 已完成可视化成长报告二次小修。本轮进入移动端课堂试用增强，目标是在手机浏览器课堂试用中完成测试教师登录、课堂信息录入、家长报告展示和成长图片本地保存。

## Baseline

- Branch: `codex/phase-2-parent-safe-api`
- Start commit: `793f60c fix: improve phase 2 p1c visual report layout`
- Accepted tag before this task: `v0.2-phase2-p1cb2-accepted`

## Scope

Modified files:

- `backend/scripts/seed.js`
- `backend/models/studentProgressSchema.js`
- `backend/controllers/studentProgress-controller.js`
- `frontend/src/pages/teacher/TrainingRecord.js`
- `frontend/package.json`
- `frontend/package-lock.json`
- `PHASE2_P1CB3_MANUAL_ACCEPTANCE.md`

## Test Teacher Accounts

Local seed now creates or updates these teacher test accounts:

- `teacher01 / Teacher123456`
- `teacher02 / Teacher123456`

Notes:

- Existing `teacher@dance.com / 123456` is kept.
- The seed helper uses `findOneAndUpdate(..., upsert: true)` for teacher accounts.
- This remains local seed data only, not a production account system.

## Classroom Trial Fields

Added fields:

- `studentName`
- `className`
- `courseTime`

Behavior:

- The teacher can enter or edit student name, class name, and course time on the training record page.
- Course time defaults to the current local date and time.
- Student name defaults from the selected student when available.
- Class name defaults from the current teacher/student class context when available, otherwise `少儿拉丁课堂`.
- These fields are sent to `ProgressCreate`.
- These fields are stored on `studentProgress`.

## Parent Text Report

The parent-readable WeChat text report now includes:

- Student name
- Class name
- Course time
- Existing training content
- Teacher professional observation
- Next goal
- Parent support suggestion

## Visual Growth Report Card

The visual card now includes:

- Student name
- Class name
- Course time
- 图 2 · 训练内容构成
- 图 3 · 近几节课五维成长全面图
- 老师一句话观察

The export ref is attached only to the visual card itself. The save button sits outside the exported node.

## PNG Save

Added dependency:

- `html-to-image@^1.11.13`

Button:

- `保存成长图片`

Behavior:

- Exports only the current visual growth report card as PNG.
- Does not export the save button.
- Uses `pixelRatio: 2` for clearer mobile output.
- File name format: `成长报告-学生-班级-日期.png`.
- Shows loading state while exporting.
- Shows a clear failure message if export/download fails.

## Prohibited Items Confirmed

- No miniapp.
- No production deployment.
- No parent portal.
- No permission system rewrite.
- No registration system.
- No student profile management backend.
- No template backend.
- No cloud image storage.
- No image upload.
- No copy-image-to-clipboard feature.
- No ECharts / Chart.js / Recharts changes.
- No chart system rewrite.
- No unrelated page changes.
- No tag.
- No push.

## Verification

Backend syntax check:

```bash
node --check backend/controllers/studentProgress-controller.js && node --check backend/models/studentProgressSchema.js && node --check backend/scripts/seed.js
```

Result:

```text
Passed. No syntax errors reported.
```

Frontend build:

```bash
cd frontend
npm run build
```

Result:

```text
Passed. react-scripts build compiled successfully.

Note: build output included the existing Browserslist caniuse-lite outdated warning.
```

Dependency install:

```bash
cd frontend
npm install html-to-image
```

Result:

```text
Added 1 package. npm audit still reports existing vulnerabilities; no audit fix was run.
```

## Manual Acceptance Checklist

- [ ] Run local seed and confirm `teacher01 / Teacher123456` can log in.
- [ ] Confirm `teacher02 / Teacher123456` can log in.
- [ ] Open `http://192.168.31.86:3000` from a phone browser while local services are running.
- [ ] Open the teacher training record page.
- [ ] Select a student.
- [ ] Confirm student name is filled and can be edited.
- [ ] Confirm class name is filled and can be edited.
- [ ] Confirm course time defaults to current local date/time and can be edited.
- [ ] Select classroom content and set five-dimension scores.
- [ ] Confirm the parent text report includes student name, class name, and course time.
- [ ] Confirm the visual growth report card includes student name, class name, and course time.
- [ ] Confirm 图 2 and 图 3 still render.
- [ ] Tap `保存成长图片`.
- [ ] Confirm the saved PNG is clear.
- [ ] Confirm the PNG includes student name, class name, course time, 图 2, 图 3, and teacher feedback.
- [ ] Confirm the PNG does not include the `保存成长图片` button.
- [ ] Confirm no `undefined`, `null`, `NaN`, or `[object Object]` appears.

## Next Recommended Step

Do browser/manual acceptance on desktop and phone before creating an accepted tag. Do not expand to miniapp, parent portal, cloud storage, or new chart libraries until classroom trial feedback proves the need.

## Hotfix: Non-Destructive Test Teacher Seed

Start commit:

- `b1536ca feat: add phase 2 p1cb3 mobile trial enhancements`

Added script:

- `backend/scripts/seedTestTeachers.js`

Purpose:

- Add or update `teacher01 / Teacher123456`.
- Add or update `teacher02 / Teacher123456`.
- Do not clear, delete, or reset existing database records.

Implementation notes:

- The script connects through the existing backend `.env` `MONGO_URL`.
- It uses the current teacher login field: `email`.
- It uses the existing project password approach: `bcrypt.genSalt(10)` + `bcrypt.hash(...)`.
- It reuses existing teacher context from `teacher@dance.com` for `school` and `teachSclass`.
- It uses `findOneAndUpdate(..., upsert: true)` for `teacher01` and `teacher02`.

Safety confirmations:

- Destructive `backend/scripts/seed.js` executed: No.
- Database cleared: No.
- Students deleted: No.
- Training records deleted: No.
- Login system changed: No.
- Auth changed: No.
- Teacher schema changed: No.
- Frontend changed: No.
- Tag created: No.
- Push executed: No.

Verification:

```bash
cd backend
node --check scripts/seedTestTeachers.js
node scripts/seedTestTeachers.js
```

Result:

```text
Passed.
Connected to MongoDB.
Using teacher context from existing teacher teacher@dance.com.
Upserted teacher01.
Upserted teacher02.
Test teacher records present: 2/2.
Disconnected from MongoDB.
```

Login API verification:

```bash
POST http://localhost:5001/TeacherLogin
```

Result:

```text
teacher01 / Teacher123456: Passed. Response role is Teacher and token is present.
teacher02 / Teacher123456: Passed. Response role is Teacher and token is present.
```

Manual acceptance steps:

- [ ] Log in with `teacher01 / Teacher123456`.
- [ ] Log in with `teacher02 / Teacher123456`.
- [ ] Open `http://192.168.31.86:3000` from a phone browser.
- [ ] Enter the training record page.
- [ ] Record student name, class name, and course time.
- [ ] Select classroom content and set five-dimension scores.
- [ ] Submit a training record.
- [ ] Check the parent text report.
- [ ] Check the visual growth report card.
- [ ] Tap `保存成长图片`.
- [ ] Confirm the PNG is clear, not misaligned, does not include the save button, and has no `undefined`, `null`, `NaN`, or `[object Object]`.

## Hotfix-2: Teacher Mobile Class View and Loading Fix

Start commit:

- `0ba8de8 fix: add non destructive test teacher seed`

Problems fixed:

1. Teacher dashboard on phone was unusable because the permanent drawer squeezed the main content.
2. Teacher class student list could get stuck or fail because `/DanceClass/Students/:id` was matched by `/DanceClass/:id`.
3. `teacher01` and `teacher02` had no `teachSubject`, so attendance/marks routes could receive `undefined` as the subject id.

Modified files:

- `backend/routes/route.js`
- `backend/scripts/seedTestTeachers.js`
- `frontend/src/pages/teacher/TeacherDashboard.js`
- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `PHASE2_P1CB3_MANUAL_ACCEPTANCE.md`

Mobile layout fix:

- Teacher dashboard now uses a temporary drawer on small screens.
- The app bar no longer reserves drawer width on mobile.
- Main content gets full mobile viewport width with `minWidth: 0`.
- Class Details title is smaller on mobile.
- Student table is wrapped in horizontal scroll for narrow screens.
- Row action buttons stack vertically on mobile.

View loading fix:

- Real cause: backend route order placed `/DanceClass/:id` before `/DanceClass/Students/:id`, so `GET /DanceClass/Students/<classId>` was incorrectly parsed as class detail id `Students`.
- Fix: `/DanceClass/Students/:id` now appears before `/DanceClass/:id`.
- Verification: `GET /DanceClass/Students/:classId` returned an array with 2 students and no CastError.

Take attendance loading fix:

- Real cause: test teachers had no `teachSubject`, so teacher pages could navigate with `subjectID=undefined`.
- Fix: `seedTestTeachers.js` now non-destructively upserts a local trial subject and assigns it to `teacher01` and `teacher02`.
- Class page now disables attendance/marks actions and shows a warning when a teacher account has no subject, instead of navigating into a broken state.

Safety confirmations:

- Destructive `backend/scripts/seed.js` executed: No.
- Database cleared: No.
- Students deleted: No.
- Training records deleted: No.
- Frontend PNG save logic changed: No.
- TrainingRecord / growth report logic changed: No.
- Tag created: No.
- Push executed: No.

Verification:

```bash
node --check backend/routes/route.js && node --check backend/scripts/seedTestTeachers.js
cd backend && node scripts/seedTestTeachers.js
```

Result:

```text
Passed.
Connected to MongoDB.
Using teacher context from existing teacher teacher@dance.com.
Using trial subject: 少儿拉丁课堂试用.
Upserted teacher01.
Upserted teacher02.
Test teacher records present: 2/2.
Disconnected from MongoDB.
```

API verification:

```text
POST /TeacherLogin teacher01: Passed. teachSubject returned.
POST /TeacherLogin teacher02: Passed. teachSubject returned.
GET /DanceClass/Students/:classId: Passed. Returned 2 students.
```

Frontend build:

```bash
cd frontend
npm run build
```

Result:

```text
Passed. react-scripts build compiled successfully.

Note: build output included the existing Browserslist caniuse-lite outdated warning.
```

Manual acceptance steps:

- [ ] Phone: open `http://192.168.31.86:3000`.
- [ ] Log in with `teacher01 / Teacher123456`.
- [ ] Confirm the teacher dashboard is not squeezed by the drawer.
- [ ] Open Class.
- [ ] Confirm Students List shows students and can scroll on narrow screen.
- [ ] Tap View and confirm it does not stay on permanent loading.
- [ ] Tap Take Attendance and confirm it opens the attendance form.
- [ ] Repeat with `teacher02 / Teacher123456`.
- [ ] Open Training Record and confirm student name / class name / course time still work.
- [ ] Save growth image and confirm PNG output still works.

## Hotfix-3: Teacher Mobile Dashboard Interaction Fix

Start commit:

- `591b19f fix: improve teacher mobile class view loading`

Problem fixed:

- Phone manual acceptance found that the Teacher Dashboard looked normal, but the left hamburger did not open the drawer and the main page body could not be interacted with normally.
- The likely interaction fault was mobile and desktop drawers sharing one `open` state while the mobile `temporary` drawer still used the desktop drawer hide/show styling.
- This could leave the mobile drawer modal/backdrop behavior out of sync with the visible layout and block page interaction.

Modified files:

- `frontend/src/pages/teacher/TeacherDashboard.js`
- `PHASE2_P1CB3_MANUAL_ACCEPTANCE.md`

Fix:

- Teacher Dashboard now uses separate drawer states:
  - `desktopOpen` for the desktop permanent drawer.
  - `mobileOpen` for the phone temporary drawer.
- Phone hamburger explicitly calls `setMobileOpen(true)`.
- Phone temporary drawer uses the base MUI `Drawer`, not the desktop styled drawer.
- Phone drawer `onClose` explicitly calls `setMobileOpen(false)`.
- Phone temporary drawer z-index is raised above the AppBar so the close button and drawer body can receive clicks.
- Desktop permanent drawer keeps the existing styled drawer behavior.
- Main content remains full-width on phone and is not covered by a hidden drawer layout layer.

Safety confirmations:

- Backend changed: No.
- `TeacherClassDetails.js` changed: No.
- `TrainingRecord.js` changed: No.
- Growth report core logic changed: No.
- PNG save logic changed: No.
- New dependency added: No.
- Destructive `backend/scripts/seed.js` executed: No.
- Database cleared: No.
- Students deleted: No.
- Training records deleted: No.
- Tag created: No.
- Push executed: No.

Manual acceptance steps:

- [ ] Phone: open `http://192.168.31.86:3000`.
- [ ] If already logged in as `teacher01` or `teacher02`, log out and log in again.
- [ ] Log in with `teacher01 / Teacher123456`.
- [ ] Tap the left hamburger and confirm the drawer opens.
- [ ] Tap outside the drawer or the drawer close button and confirm the drawer closes.
- [ ] Confirm the page body is clickable after the drawer closes.
- [ ] Tap Class / assigned class and confirm the class page opens.
- [ ] Tap View and confirm it does not stay on permanent loading.
- [ ] Tap Take Attendance and confirm it does not stay on permanent loading.
- [ ] Repeat with `teacher02 / Teacher123456`.

Manual acceptance reminder:

- [ ] Phone viewport dashboard hamburger click opens the drawer.
- [ ] Drawer close button closes the drawer.
- [ ] After drawer close, no visible backdrop remains and the main page body receives pointer events again.
- [ ] Class entry opens `/Teacher/class`.
- [ ] Student list shows students and does not stay on `Loading class students...`.
- [ ] View opens the student detail page and does not stay on `Loading class students...`.
- [ ] Take Attendance navigation uses real student and subject ids, not `undefined`.

Remaining blocker:

- Take Attendance still stays on the reused `StudentAttendance` page `Loading...` state after navigation.
- This is outside the Teacher Dashboard drawer interaction fix and points to `frontend/src/pages/admin/studentRelated/StudentAttendance.js`, which was not in the Hotfix-3 allowed edit list.
- P1-C-B-3 should not be accepted or tagged until that separate loading blocker is fixed and manually verified.

## Hotfix-4: Teacher Attendance Page Route Params Loading Fix

Start commit:

- `b1e0fe7 fix: restore teacher mobile dashboard interactions`

Problem fixed:

- Teacher Class `Take Attendance` navigated to a valid URL with real `studentID` and `subjectID`, but the reused `StudentAttendance` page stayed on `Loading...`.
- The page was not relying on `location.state`; it read URL params.
- The issue was the loading effect depending on the whole `params` object, which can retrigger the student fetch after render and keep the global user loading state active.

Modified files:

- `frontend/src/pages/admin/studentRelated/StudentAttendance.js`
- `PHASE2_P1CB3_MANUAL_ACCEPTANCE.md`

Fix:

- `StudentAttendance` now derives stable route values from `id`, `studentID`, and `subjectID`.
- The student-loading effect depends on those stable param values instead of the entire `params` object.
- Teacher subject mode still reads `studentID` and `subjectID` from the URL.
- Admin student mode still reads `id` from the URL and keeps subject selection behavior.
- Missing route params now show an explicit error instead of falling into an unclear loading state.
- Student load failures now show an explicit error instead of an empty form or indefinite loading.

Safety confirmations:

- Backend changed: No.
- Routes changed: No.
- `TeacherDashboard.js` changed: No.
- `TeacherClassDetails.js` changed: No.
- `TrainingRecord.js` changed: No.
- Growth report core logic changed: No.
- PNG save logic changed: No.
- New dependency added: No.
- Destructive `backend/scripts/seed.js` executed: No.
- Database cleared: No.
- Students deleted: No.
- Training records deleted: No.
- Tag created: No.
- Push executed: No.

Verification:

```bash
cd frontend
npm run build
```

Result:

```text
Passed. react-scripts build compiled successfully.

Note: build output included the existing Browserslist caniuse-lite outdated warning.
```

Manual acceptance checklist:

- [ ] Phone: open `http://192.168.31.86:3000`.
- [ ] If already logged in as `teacher01` or `teacher02`, log out and log in again.
- [ ] Log in with `teacher01 / Teacher123456`.
- [ ] Confirm Teacher Dashboard opens normally.
- [ ] Tap hamburger and confirm the drawer opens.
- [ ] Close the drawer and confirm the page body is clickable.
- [ ] Open Class and confirm the student list does not stay on `Loading class students...`.
- [ ] Tap View and confirm the student detail page opens.
- [ ] Return to Class.
- [ ] Tap Take Attendance.
- [ ] Confirm the attendance page does not stay on `Loading...`.
- [ ] Confirm the URL does not contain `undefined`.
- [ ] Confirm the page shows student name, subject name, attendance status, date, and submit button.
- [ ] Confirm browser console has no red errors.
- [ ] Confirm Network has no related 4xx/5xx for Student / Subject / Attendance requests.
- [ ] Repeat with `teacher02 / Teacher123456`.
- [ ] Desktop: confirm the permanent drawer still shows Home and Class.
- [ ] Desktop: confirm Class, View, and Take Attendance do not regress.

Acceptance note:

- Codex did not use browser automation as accepted/tag evidence for Hotfix-4.
- P1-C-B-3 accepted status must wait for user manual verification on real browser or phone.

## Final Manual Acceptance Record

Recorded after user real phone/browser manual acceptance.

Baseline commit:

- `6f8e53f fix: load teacher attendance page from route params`

Manual acceptance result:

- Mobile hamburger can open the drawer.
- Drawer can close.
- Main body remains interactive after drawer close.
- Class entry is clickable.
- View opens the student detail page and no longer stays on `Loading class students...`.
- Take Attendance opens.
- Take Attendance URL uses real `studentID` and `subjectID`, with no `undefined`.
- `StudentAttendance` page no longer stays on `Loading...`.
- The page displays student name, subject name, Attendance Status, date, and Submit button.
- Attendance statistics page can display the attendance table and pie chart.

Known non-blocking issue:

- After tapping Submit, there is no obvious feedback or no visible reaction.
- Attendance write behavior is not the focus of the current phase.
- Do not continue fixing Submit in Phase 2 P1-C-B-3.
- This does not block the P1-C-B-3 mobile navigation and loading-chain acceptance.

Acceptance boundary:

- Business code changed in this record: No.
- Submit fixed: No.
- Attendance system expanded: No.
- Tag created: No.
- Push executed: No.
- Browser automation used as acceptance evidence: No.
- P1-C-B-3 mobile navigation and loading-chain manual acceptance: Passed with known non-blocking Submit feedback issue.
