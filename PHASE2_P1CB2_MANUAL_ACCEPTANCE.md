# Phase 2 P1-C-B-2 Manual Acceptance

## Reason

P1-C-B-1 did not pass manual browser acceptance. The visual growth report card needed clearer teacher input entry points and clearer parent-facing charts.

## Manual Feedback

1. The classroom content quick selector did not have a clear physical training entry.
2. Figure 2 did not clearly distinguish Latin dance actions, dance foundations, physical training, performance/cooperation, and other classroom training.
3. Figure 3 stacked all five dimensions into one chart, making the trend hard to read.

## Scope

- Modified `frontend/src/pages/teacher/TrainingRecord.js`.
- Added this manual acceptance document.
- No backend/API/schema/model/package changes.
- No dependency added.
- No new teacher text input field.
- No PNG export, screenshot button, download button, or image clipboard feature.

## Changes

### Classroom Content Quick Selection

- Added `体能训练` as a visible first-level entry beside `拉丁舞五舞种` and `舞蹈基础`.
- Added three physical training categories:
  - `静态体能`
  - `动态体能`
  - `舞蹈专项体能`
- Added selectable physical training items such as `平板支撑`, `靠墙蹲`, `跳跃`, `高抬腿`, `核心力量`, `脚踝力量`, and `连续组合耐力`.
- Selected items display as `体能训练 · 分类 · 内容`.

### Figure 2 Training Composition

- Reworked the composition categories to:
  - `拉丁舞动作`
  - `舞蹈基础`
  - `体能训练`
  - `表现与配合`
  - `其他课堂训练`
- The chart uses visible color differences and keeps percentage totals explainable.
- Physical training only appears when the selected/current content supports it.

### Figure 3 Five-Dimension Track Chart

- Reworked Figure 3 into a five-dimension track chart.
- Each dimension owns one horizontal track.
- Dimensions no longer overlap in one shared plot area.
- The X-axis labels each historical record date.
- The Y-axis is used mainly for dimension names.
- Point values are not displayed.
- The chart uses only existing historical `scores` fields.

## Data Truth Boundary

- No fake historical data.
- No random trend generation.
- No current-input scores are copied into history.
- No horizontal split / vertical split / backbend values are invented.
- If historical records are insufficient, the card shows an empty-state message.

## Prohibited Items Confirmed

- No PNG export.
- No screenshot/download button.
- No copy-image-to-clipboard feature.
- No `html2canvas` or `html-to-image`.
- No ECharts / Chart.js / Recharts.
- No package changes.
- No backend/API/schema/model changes.
- No new database fields.
- No miniapp, parent portal, share-poster system, or template editor.
- No tag.
- No push.

## Build Result

```bash
npm run build
```

Result:

```text
Passed. react-scripts build compiled successfully.

Note: build output included the existing Browserslist caniuse-lite outdated warning.
```

## Browser Acceptance Checklist

- [ ] Classroom content quick selection shows `体能训练`.
- [ ] `体能训练` shows `静态体能`, `动态体能`, and `舞蹈专项体能`.
- [ ] Physical training items can be selected.
- [ ] Selected physical items appear in the selected content area.
- [ ] Figure 2 clearly distinguishes `拉丁舞动作`, `舞蹈基础`, `体能训练`, `表现与配合`, and `其他课堂训练` when data supports them.
- [ ] Figure 2 has clear color separation.
- [ ] Figure 2 does not fabricate physical training if none is selected or recorded.
- [ ] Figure 3 shows each dimension on its own horizontal track.
- [ ] Figure 3 no longer stacks multiple dimensions into one overlapping plot.
- [ ] Figure 3 labels each historical record date on the X-axis.
- [ ] Figure 3 uses only real historical `scores` data.
- [ ] Visual card does not show confusing old standalone ability wording.
- [ ] Console has no red errors.
- [ ] Network has no 4xx / 5xx errors.
