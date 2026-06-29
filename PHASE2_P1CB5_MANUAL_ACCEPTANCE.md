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
