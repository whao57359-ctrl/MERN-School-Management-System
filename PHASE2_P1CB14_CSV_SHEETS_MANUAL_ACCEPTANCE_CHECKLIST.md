# Phase 2 P1-C-B-14 CSV / Google Sheets Manual Acceptance Checklist

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `a56e541 docs: add phase 2 p1cb13 external fact source checklist`

Current accepted tag: `v0.2-phase2-p1cb13-accepted`

Scope: docs-only planning. This round defines a manual acceptance checklist for CSV / Google Sheets sample data. It does not create CSV files, does not write a parser, does not connect Google Sheets API, does not change `TrainingRecord`, frontend, backend, API, schema, packages, build state, test state, commit state, tag state, push state, or accepted status.

## 1. Purpose

P1-C-B-14 turns the P1-C-B-13 external fact source gate into a teacher-readable manual checklist.

The checklist answers one question:

```text
Can a non-technical teacher or operator inspect a CSV / Google Sheets sample table and decide whether it is safe to use as the next planning input for external fact source reading?
```

Passing this checklist does not mean any import, parser, API, UI, database write, permission flow, or parent-side feature exists.

## 2. Scope

This checklist applies only to sample tables that describe stable class-student-schedule facts.

One row should represent:

```text
one stable class + one student + one fixed lesson time fact
```

The sample table may be a CSV export, an Excel export, a Google Sheets table, or a manually maintained worksheet.

## 3. Non-Goals

This round explicitly does not:

- Create a real CSV file.
- Write a CSV parser.
- Connect Google Sheets API.
- Write API / Webhook / Zapier / Make sync.
- Create an import page.
- Change `TrainingRecord`.
- Change frontend, backend, API, schema, package files, or database migrations.
- Repair Attendance or Take Attendance.
- Build, test, commit, tag, push, or mark accepted.

## 4. Source Baseline From P1-C-B-13

P1-C-B-14 inherits the P1-C-B-13 recommended camelCase fields:

```text
className
classType
studentName
studentAge
guardianName
guardianContact
teacherName
weekday
startTime
endTime
campus
classStatus
studentStatus
scheduleStatus
```

New fields are not allowed unless they are first added to a planning document and included in manual sample acceptance. A future parser, API, or frontend implementation must not silently accept undocumented fields.

## 5. Manual Acceptance Checklist

Use this section for a whole-table review.

| Check item | Pass | Fail | Needs manual confirmation |
|---|---|---|---|
| Row meaning | Each row clearly represents one stable class-student-lesson-time fact | A row mixes multiple students, classes, or schedules | A row may represent repeated lessons but needs human clarification |
| Header clarity | Table headers use documented field names and are easy to read | Headers are missing, duplicated, or use unclear names | Headers are readable but use legacy or exported names that require mapping |
| Non-technical readability | A teacher can explain the main fields without code knowledge | Main fields require database or developer terms to understand | Some optional fields need a short written explanation |
| No hidden fields | All fields are documented before review | Unknown fields appear without explanation | Unknown fields may be useful but require planning before acceptance |
| No report content | Table only stores class, student, schedule, teacher, status, and contact context | Table stores growth report text, scores, teacher observations, or parent advice | Notes contain content that may need to be moved to manual remarks |

## 6. Field-Level Checklist

Required fields must be present and non-empty for a row to pass.

| Field group | Fields | Pass standard | Fail standard |
|---|---|---|---|
| Class fields | `className`, `classType`, `classStatus` | Class identity and current class state are clear | Missing class name, class type, or class status |
| Student fields | `studentName`, `studentStatus` | Student can be identified and student state is clear | Missing student name or student status |
| Schedule fields | `weekday`, `startTime`, `endTime`, `scheduleStatus` | Fixed lesson day, start time, end time, and schedule state are clear | Missing weekday, time, or schedule status |
| Teacher field | `teacherName` | Responsible teacher is clear | Missing teacher name when teacher context is needed for selection |
| Manual identification fields | `guardianName`, `guardianContact`, `studentAge`, `campus` | Optional fields help humans distinguish similar rows | Optional fields are blank but required fields still identify the row |

Optional fields may be blank, but the reviewer must understand the impact:

- Blank `guardianName` / `guardianContact` means the row cannot use guardian information for manual contact or same-name disambiguation.
- Blank `studentAge` means the row cannot use age as a manual reference.
- Blank `campus` means the row cannot use location as a manual reference.

## 7. Status Enum Checklist

Only the following status values are valid.

```text
classStatus:
- active
- paused
- closed

studentStatus:
- trial
- active
- paused
- dropped

scheduleStatus:
- active
- paused
- cancelled
```

| Check item | Pass | Fail | Needs manual confirmation |
|---|---|---|---|
| Exact value | Status values match the allowed list exactly | Status values use Chinese, abbreviations, natural language, or different spelling | Exported status can be mapped only after a written mapping table exists |
| Case | Lowercase values match exactly | Values such as `Active`, `PAUSED`, `Trial`, or `cancel` appear | Source system has fixed casing that requires a documented mapping |
| New status | No undocumented status appears | A new status appears without prior documentation | New status may be valid but must first update docs and sample acceptance |

New or adjusted status values must be documented before any parser, API, or frontend work. Implementation must not invent hidden status values.

## 8. Time And Weekday Checklist

`startTime` and `endTime` must use 24-hour `HH:mm` format.

Allowed examples:

```text
17:30
18:45
09:00
```

Invalid examples:

```text
下午五点半
周三晚上
5:30pm
17点30
晚上6点
```

`weekday` must use one of:

```text
Monday
Tuesday
Wednesday
Thursday
Friday
Saturday
Sunday
```

| Check item | Pass | Fail | Needs manual confirmation |
|---|---|---|---|
| Time format | `startTime` and `endTime` use `HH:mm` | Natural language, 12-hour suffixes, or mixed formats appear | Exported time can be normalized only after a written mapping rule exists |
| Weekday value | Weekday uses the full English value | `Mon`, `周一`, `星期一`, `Monday/周一`, or mixed formats appear | Chinese weekday may be accepted only after a Chinese weekday mapping table is planned |
| Time meaning | Start and end time describe a fixed lesson slot | Time text describes loose availability or an approximate habit | Human review is needed when the source row describes an exception |

Before a Chinese weekday mapping table exists, Chinese weekday values must not pass acceptance.

## 9. Natural Language Exclusion Checklist

Natural language notes must not be accepted as structured class, status, weekday, or time facts.

Invalid structured values include:

```text
每周三晚上六点左右
孩子一般周六来
这个班暂时停一下
小明试试看
```

These may be moved to an optional manual remarks area, but they cannot directly pass as `weekday`, `startTime`, `endTime`, `classStatus`, `studentStatus`, or `scheduleStatus`.

## 10. Privacy Boundary Checklist

`guardianName` and `guardianContact` may exist in the sample table only as manual contact or manual identification context.

They must not enter:

```text
TrainingRecord 主录入
家长端展示
成长报告文案
权限系统
公开 API
老师观察
五维评分
家长建议
```

| Check item | Pass | Fail | Needs manual confirmation |
|---|---|---|---|
| Purpose | Guardian fields are only used for manual contact or row identification | Guardian fields drive report text, scoring, permissions, or parent-side behavior | Future parent-side use is requested but has no privacy design yet |
| Visibility | Guardian fields are not part of TrainingRecord main input or report output | Guardian fields appear in parent-facing or report-facing content | Internal visibility needs a separate privacy review |
| Future expansion | Any parent account or permission use is deferred to a separate task | Current sample implies login, permission, or public API use | Product intent is unclear and must be decided before implementation |

## 11. Invalid / Empty / Ambiguous Row Handling

| Row issue | Acceptance result | Manual action |
|---|---|---|
| Missing required field | Fail | Fill the field or remove the row from sample acceptance |
| Empty required field | Fail | Fill the field or remove the row from sample acceptance |
| Illegal status value | Fail | Replace with an allowed enum or update documentation first |
| Illegal time format | Fail | Convert to `HH:mm` or reject the row |
| Illegal weekday value | Fail unless a mapping table exists | Use full English weekday or create a planned mapping table |
| Empty optional field | Pass with noted limitation | Record what manual context is unavailable |
| Entire row cannot be understood | Needs manual confirmation | Do not import, auto-map, or guess |
| Conflicting values in one row | Needs manual confirmation | Human reviewer must choose the correct fact before implementation |

No future parser should automatically import, merge, normalize, or guess rows that fail this checklist.

## 12. Same-Name Student Handling

The sample table must not treat `studentName` alone as a unique student identity.

Same-name students must be manually distinguished with additional context such as:

- `className`
- `weekday`
- `startTime`
- `endTime`
- `guardianName`
- `guardianContact`
- `teacherName`
- `campus`

Acceptance rules:

| Check item | Pass | Fail | Needs manual confirmation |
|---|---|---|---|
| Same-name visibility | Same-name rows remain separate and visibly distinguishable | Same-name students are merged into one row | Reviewer cannot tell whether rows are one student or multiple students |
| Parser behavior | Future parser is not expected to guess identity | Documentation implies automatic guessing or merging | Stable external ID may be needed and must be planned separately |
| Human confirmation | Ambiguous same-name cases are flagged for review | Ambiguous rows pass without review | Reviewer needs guardian, class, teacher, or schedule context |

## 13. Fallback Rule

When the CSV / Google Sheets fact source is unavailable, incomplete, invalid, disconnected, or not manually confirmed:

```text
老师仍然必须能手动完成成长反馈。
```

The external fact source can reduce repeated entry and improve context accuracy, but it must not block `TrainingRecord` or the growth report main workflow.

## 14. Explicit Exclusions

The sample table must not maintain:

```text
成长报告文案
五维评分
老师观察
家长建议
课堂表现总结
表达行为观察
图片化报告内容
```

These remain teacher-entered, class-session-specific growth feedback fields. They must not be derived from a class-student-schedule fact source.

CSV / Google Sheets sample acceptance is not an Attendance repair task:

- Do not restore Attendance.
- Do not restore Take Attendance.
- Do not use attendance as this round's external fact source acceptance target.
- Do not make attendance a prerequisite for growth feedback.

## 15. Acceptance Decision

Use one of the following decisions at the end of manual review.

| Decision | Applies when | Next step |
|---|---|---|
| Pass | Required fields are present, enums are valid, time and weekday formats are valid, privacy boundaries are respected, and ambiguous rows are resolved | Sample data format can enter the next planning step |
| Fail | Required fields are missing or empty, status values are invalid, time / weekday values are invalid, privacy boundaries are violated, or report content appears in the table | Fix the sample table and repeat manual acceptance |
| Needs Manual Confirmation | Rows are understandable only with human judgment, same-name students are ambiguous, optional context is insufficient, or source-system mapping is unclear | Resolve the ambiguity before any implementation planning |

## 16. Next Step After Acceptance

CSV / Google Sheets sample manual acceptance only means the sample format and business boundaries are ready for the next planning discussion.

It does not mean:

```text
parser 已可用
Google Sheets API 已接通
导入功能已完成
数据库写入已完成
前端已接入
权限已完成
家长端已可见
```

Any real reading, parsing, syncing, importing, UI, API, schema, permission, or parent-side work must be created as a separate task after review.
