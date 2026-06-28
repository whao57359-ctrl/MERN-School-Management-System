# Phase 2 P1-A Minimal Visual Task

## 1. Purpose

This document defines the minimum visual growth report task after Day 1 classroom testing.

The goal is not to build a full visual reporting system. The goal is to help the teacher and parents understand recent growth more clearly while preserving the existing P0 feedback loop.

## 2. Day 1 Evidence

| Item | Result |
|---|---|
| Trial classes | 1 |
| Trial students | 6 |
| Average teacher input time | 5 min |
| Hardest field | 动作内容 |
| Most edited message part | 学生姓名 |
| Most understandable parent signal | 打分 |
| Least understood parent part | 节奏到底该怎么数 |

## 3. Product Decision

P0 remains valid.

The system should not enter full P1 yet.

The project can enter:

```text
P1-A: minimal visual growth support
```

## 4. P1-A Priority

### P1-A-1: 最近三次课变化

Reason:

Parents need to see change over time, not only one isolated feedback message.

First version should show:

- recent 3 class dates
- one key observation per class
- one growth signal per class
- teacher note per class

Do not use a chart library yet.

### P1-A-2: 表达行为打分 / 等级展示

Reason:

Day 1 showed parents understand 打分 most easily.

First version should use simple parent-friendly levels:

```text
未观察到
开始出现
明显进步
稳定表现
```

The five behavior metrics should remain:

- 敢发声
- 敢数节奏
- 敢跳
- 敢完整展示
- 敢表演

### P1-A-3: 节奏怎么数的家长说明

Reason:

Day 1 showed parents do not clearly understand “节奏到底该怎么数”.

First version should include a short parent-friendly explanation such as:

```text
节奏不是要求孩子数得很专业，而是看孩子能不能跟着音乐或老师的口令，知道什么时候开始、什么时候停、什么时候换动作。
```

### P1-A-4: 学生姓名自动带入 / 减少手动修改

Reason:

Day 1 showed the most edited part of generated messages was 学生姓名.

This is a small P0 polish item that supports P1-A usability.

### P1-A-5: 动作内容填写辅助

Reason:

Day 1 showed the hardest field was 动作内容.

First version should consider examples or placeholders before adding new data models.

## 5. Out of Scope

Do not include in the next implementation task:

- image weekly report
- image export
- CSV bulk import
- mini-program display
- full parent page
- complex chart library
- dashboard
- multi-class comparison
- teacher performance analysis

## 6. Minimal UI Direction

First implementation should prefer:

```text
teacher-side recent growth card
```

Not:

```text
full visual report system
```

Suggested display structure:

```text
Student name
Recent 3 classes
Key growth summary
Five behavior levels
Rhythm explanation
Parent-friendly summary text
```

## 7. Data Rule

Use existing records first.

Do not change database models in the first step unless absolutely necessary.

If data is incomplete, use existing six-field feedback text and teacher observations first.

## 8. Engineering Rule

Before writing code, inspect existing data structure and components.

If the current code already stores student, date, training content, progress, expression change, issue, next goal, and parent suggestion, reuse those fields.

Do not introduce new dependencies in the first implementation unless required.

Do not add chart libraries in the first implementation.

## 9. Suggested Next Code Task

The next code task, if approved, should be:

```text
Add a teacher-side recent growth card that shows the selected student's latest three records and a simple parent-friendly behavior-level summary, without adding a chart library or image export.
```

## 10. Stop Conditions

Stop and ask the user before coding if:

- existing records do not contain enough date / student data
- student name cannot be reliably resolved
- latest three records cannot be queried safely
- implementation requires database schema changes
- implementation requires adding dependencies
- implementation requires large route/API changes
