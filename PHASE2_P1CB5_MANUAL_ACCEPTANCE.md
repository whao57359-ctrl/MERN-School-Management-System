# Phase 2 P1-C-B-5 Manual Acceptance

## Scope

Mobile Growth Report Input Cleanup for the teacher phone/browser workflow.

Baseline:

- Branch: `codex/phase-2-parent-safe-api`
- Start commit: `ab4ba94 fix: improve mobile growth report flow`
- Previous accepted tag: `v0.2-phase2-p1cb3-accepted`
- Current status: P1-C-B-4 was not accepted. P1-C-B-5 requires real phone/browser manual verification before acceptance.

## Modified Files

- `frontend/src/pages/teacher/TrainingRecord.js`
- `PHASE2_P1CB5_MANUAL_ACCEPTANCE.md`

## Deleted From Input Area

- Mobile slider scoring interaction.
- Three-lesson growth trend input card.
- Rhythm explanation block.
- Parent-friendly summary text block.
- `课后成长反馈` manual input section title.
- Manual text fields:
  - `本节课手动补充`
  - `孩子完成情况补充`
  - `老师观察到的一个变化补充`
  - `下一步目标补充`
  - `家长在家如何配合补充`
- Upper read-only `微信直发文案` text field.
- Upper `生成微信文案` and `复制微信文案` buttons.
- Standalone `这段时间的小变化` preview block.
- Visual card `老师一句话观察` long text block.

## Kept Or Reworked

- Kept teacher sidebar growth report entry unchanged.
- Student selector now displays `班级（上课时间）- 学生姓名`.
- Student name, class, and course time are auto-derived and shown as read-only confirmation fields.
- Five-dimension scoring uses buttons: `-5`, `+5`, `40`, `60`, `80`, `100`.
- Classroom content quick selection is split into three visible layers:
  - Type
  - Category
  - Action item
- Selected course chips keep delete behavior and use type-linked colors:
  - Latin: blue
  - Dance foundation: green
  - Physical training: orange
  - Expression/other: purple/gray
- Quick feedback buttons remain for completion, good performance, improvement, next goal, and parent support.
- Expression behavior is now a multi-select button group.
- Growth feedback is generated automatically from selected course content, five-dimension scores, quick feedback, expression behavior, and recent small-change history.
- Only the parent-readable preview keeps `复制微信文字`.
- Copy success message: `微信文字已复制，可以粘贴到微信`.
- Copy failure message: `复制失败，请长按预览文字手动复制`.
- Small-change history is merged into the WeChat text instead of shown as a separate module.
- Visual growth report remains.
- Expression behavior is included in the visual report.
- Chart 3 now uses fewer history points to reduce mobile date overflow risk.
- Image export keeps `toPng(reportCardRef.current)`.
- Image save messages explain browser download behavior instead of promising direct system album saving.

## Not Done

- Backend changed: No.
- API changed: No.
- Schema/model changed: No.
- New dependency added: No.
- Attendance Submit fixed: No.
- Miniapp added: No.
- Parent portal added: No.
- Permission system added: No.
- Database cleared: No.
- Students deleted: No.
- Training records deleted: No.
- Tag created: No.
- Push executed: No.
- Accepted status marked: No.

## Verification By Codex

Codex only runs static/build checks:

```bash
git diff --check
cd frontend && npm run build
```

Headless/browser automation is not used as acceptance evidence.

## Manual Acceptance Checklist

- [ ] Phone: open the teacher web app in a real mobile browser.
- [ ] Log in as a teacher test account.
- [ ] Open `成长报告`.
- [ ] Confirm no horizontal page drift during vertical scrolling.
- [ ] Confirm student selector shows `班级（上课时间）- 学生姓名`.
- [ ] Confirm student name, class, and course time are shown as read-only confirmation fields.
- [ ] Confirm five-dimension scoring has no Slider and uses button scoring only.
- [ ] Select course content through Type, Category, and Action item layers.
- [ ] Confirm selected chips use different colors by content type and can be deleted.
- [ ] Confirm the removed manual text fields are no longer visible.
- [ ] Select completion, good performance, improvement, next goal, and parent support quick buttons.
- [ ] Select multiple expression behavior options.
- [ ] Confirm parent-readable preview updates automatically.
- [ ] Confirm only the preview area has `复制微信文字`.
- [ ] Tap `复制微信文字` and confirm success or clear failure popup.
- [ ] Confirm WeChat text includes recent small-change content when history exists.
- [ ] Confirm visual growth report is visible.
- [ ] Confirm expression behavior appears in the visual report.
- [ ] Confirm there is no `老师一句话观察` long text block.
- [ ] Confirm Chart 3 date row stays within a 390px-width card.
- [ ] Tap `保存成长图片`.
- [ ] Confirm image download starts or shows a clear browser permission/download fallback message.
- [ ] Submit one test growth report only if the user intentionally wants to create a real training record.
- [ ] Confirm there is no blocking console error or related Network 4xx/5xx.

## Acceptance Rule

P1-C-B-5 can only be accepted after user real phone/browser manual verification. Do not create an accepted tag until the user confirms the checklist passes.

## Hotfix-1 Scope

P1-C-B-5 Hotfix-1 addresses real phone feedback after the first P1-C-B-5 implementation.

Hotfix-1 changes:

- Removed the visible `课堂试用信息` Paper block and read-only TextFields.
- Kept internal student, class, course time, `reportMeta`, submit payload, image filename, and WeChat text data.
- Kept a compact `当前录入对象` display so the teacher can confirm `班级（上课时间）- 学生姓名`.
- Added best-effort previous lesson continuation:
  - Only runs when `selectedCourseItems` is empty.
  - Does not overwrite teacher-selected items.
  - Only reads the latest valid existing student record.
  - Only matches against existing `COURSE_CONTENT_PRESETS`.
  - Deduplicates matched preset items.
  - Does nothing when no reliable match is found.
  - Does not change backend/API/schema/model.
- Added colored quick-feedback sections for completion, good performance, expression behavior, improvement, next goal, and parent support.
- Kept the existing successful WeChat copy chain.
- Reworked WeChat text with clear numbered sections:
  - `1️⃣ 老师专业观察`
  - `2️⃣ 今天练习内容`
  - `3️⃣ 小变化`
  - `4️⃣ 下节课目标`
  - `5️⃣ 家长配合建议`
- Removed the visual image card's standalone `表达行为观察` block.
- Kept expression behavior multi-select in the input area.
- Kept expression behavior available in WeChat text.
- Replaced the old page `Popup` feedback with fixed MUI `Snackbar` + `Alert`.
- Unified success/failure/warning feedback for copy, image save, submit, and validation.

Hotfix-1 still does not handle:

- Weekly class schedule model.
- Fixed weekday plus start/end time display.
- Backend/API/schema/model changes.
- New dependencies.
- Accepted tag or push.

## Hotfix-1 Manual Acceptance Addendum

- [ ] Confirm `课堂试用信息` is no longer visible.
- [ ] Hotfix-1 only: confirm `当前录入对象` still clearly shows the selected class, time, and student. Superseded by Hotfix-2, where this box is removed.
- [ ] Select a student with previous records and confirm previous lesson content is only auto-filled when a reliable preset match exists.
- [ ] Confirm auto-filled previous lesson chips can be deleted and new chips can be added.
- [ ] Confirm deleting all auto-filled chips does not immediately refill them again.
- [ ] Confirm quick feedback areas have distinct background colors.
- [ ] Confirm `复制微信文字` still succeeds.
- [ ] Confirm WeChat text has numbered section labels and no `undefined/null/NaN/[object Object]`.
- [ ] Confirm the visual image card no longer has a standalone `表达行为观察` block.
- [ ] Confirm expression behavior multi-select still exists in the input area.
- [ ] Confirm image save success/failure notice is visible on phone.
- [ ] Confirm submit success/failure notice is visible on phone.

## Hotfix-2 Scope

P1-C-B-5 Hotfix-2 addresses additional real phone feedback after Hotfix-1.

Hotfix-2 changes:

- Removed the visible `当前录入对象` box.
- Kept the student selector display as `班级（上课时间）- 学生姓名`.
- Kept `reportMeta`, submit payload, image filename, and WeChat text data intact.
- Kept the Hotfix-1 WeChat text structure unchanged.
- Updated the five-dimension growth chart:
  - Uses all valid history records with scores.
  - Shows every date when valid record count is 5 or fewer.
  - Uses all points but only first/last date labels when valid record count is greater than 5.
  - Reduces dense point markers for longer histories so the chart reads more like a continuous wave.
- Replaced the regular MUI Snackbar with a `ReactDOM.createPortal` global mobile notice mounted directly to `document.body`.
- Global notice uses fixed positioning and maximum z-index to avoid Teacher Dashboard or drawer stacking/overflow issues.
- Added a portal-based image preview layer mounted to `document.body`.
- Split image actions into:
  - `显示成长图片`: generate a preview that can be long-pressed and saved.
  - `保存/分享图片`: use Web Share API with image file when supported, otherwise fall back to browser download.
- Clarified that mobile web cannot guarantee automatic saving to the phone album.
- Added explicit `type="button"` to non-submit buttons inside the form.
- Kept only the main submit button as `type="submit"`.

Hotfix-2 still does not handle:

- Weekly class schedule model.
- Fixed weekday plus start/end time display.
- Backend/API/schema/model changes.
- New dependencies.
- Accepted tag or push.

## Hotfix-2 Manual Acceptance Addendum

- [ ] Confirm `当前录入对象` box is no longer visible.
- [ ] Confirm selecting a student still shows `班级（上课时间）- 学生姓名` in the student selector.
- [ ] Confirm WeChat text keeps the Hotfix-1 numbered section format.
- [ ] With 5 or fewer valid history records, confirm Chart 3 shows each available date.
- [ ] With more than 5 valid history records, confirm Chart 3 uses the full line but only shows first and last dates.
- [ ] Confirm save/share/copy/submit validation notices appear above Teacher Dashboard and are readable on phone.
- [ ] Tap `显示成长图片` and confirm a full-screen image preview appears above the dashboard.
- [ ] Confirm the preview explains long-press save/share behavior.
- [ ] Tap `保存/分享图片` and confirm supported phones open share sheet, or unsupported browsers fall back to download/preview.
- [ ] Confirm the UI does not promise automatic saving to the system album.
- [ ] Submit one intentional test record and confirm the submit result notice is visible without the page jumping away from the result.

## Hotfix-2 Real Phone Acceptance Notes (2026-06-29)

User real phone verification result for Hotfix-2 commit `78962df`.

Core path acceptance:

- `显示成长图片` works correctly and can serve as the primary image save path for now.
- Global portal notice layer is visible and no longer blocked by Teacher Dashboard or drawer.
- Submit result notice is visible through the global notice layer.
- WeChat copy, five-dimension chart range expansion, chart date truncation, `当前录入对象` removal, and express-behavior multi-select cleanup all passed real phone check.

Known deferrals:

- `保存/分享图片` still fails to load content on the test phone. This will be addressed in a future "Mobile image save/share to album experience improvement" task. The `显示成长图片` flow is the recommended save path for this iteration.
- After submitting a training record the page still bounces once. Because the result notice is now reliably visible through the global portal layer, this bounce is treated as acceptable for this iteration.

Decision:

- Core mobile growth report path is acceptable with known deferrals.
- Do not mark this iteration as "all issues resolved."
- Do not mark accepted unless explicitly confirmed by GPT.
- Do not tag.
- Do not push.
