# Classroom Fact Source Map

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Purpose: this map explains which data path owns the current classroom mainline and which paths are legacy or optional context. Use it before proposing changes to class, student, schedule, LessonSnapshot, Feishu, or `TrainingRecord` behavior.

## 1. Current Relationship Map

```mermaid
flowchart TD
    AdminDance["Admin /Admin/danceclasses"]
    DanceClass["danceClass local facts"]
    DanceDetail["Admin dance class detail"]
    Schedule["Fixed class schedule"]
    TeacherHome["Teacher homepage"]
    TeacherClass["TeacherClassDetails /Teacher/class"]
    TrainingRecord["TrainingRecord /Teacher/training-record"]
    GrowthReport["Growth feedback and parent-readable report"]

    Sclass["sclass legacy model"]
    AdminClasses["Admin /Admin/classes legacy entry"]
    LessonSnapshot["LessonSnapshot optional read-only context"]
    ExternalFacts["Feishu / CSV / Google Sheets future facts"]

    AdminDance --> DanceClass
    DanceClass --> DanceDetail
    DanceClass --> Schedule
    DanceClass --> TeacherHome
    TeacherHome --> TeacherClass
    TeacherClass --> TrainingRecord
    TrainingRecord --> GrowthReport

    LessonSnapshot -. "fallback only; must not block local class entry" .-> TeacherHome
    ExternalFacts -. "future read-only or prefill context" .-> LessonSnapshot
    ExternalFacts -. "future optional context after separate approval" .-> TeacherClass

    AdminClasses --> Sclass
    Sclass -. "legacy compatibility, not current mainline" .-> AdminClasses
```

## 2. Current Mainline Facts

| Fact | Current source | Consumer |
|---|---|---|
| Dance class name | `danceClass` | Admin list, Admin detail, teacher homepage, `TeacherClassDetails` |
| Dance style / level | `danceClass` | Admin list and detail |
| Fixed schedule | `danceClass.scheduleDays`, `startTime`, `endTime` | Admin list, Admin detail, teacher homepage, `TeacherClassDetails` |
| Student list for classroom entry | Current dance-class student path | `TeacherClassDetails`, `TrainingRecord` entry |
| Post-class observations | Teacher input in `TrainingRecord` | Growth report and parent-facing copy |

## 3. Legacy And Optional Paths

| Path | Status | Safe handling |
|---|---|---|
| `/Admin/classes` | Legacy generic school route | Keep available. Do not use as current dance-school mainline. |
| `sclass` | Legacy school model | Keep for compatibility with old pages and seed data. Do not expand for current classroom flow. |
| Attendance / Take Attendance | Frozen old direction | Do not repair or expand as part of current growth-report work. |
| LessonSnapshot | Optional read-only lesson context | Can improve homepage context, but local class entry must remain visible when unavailable. |
| Feishu / CSV / Google Sheets | Future external fact source | Use for planning, smoke, or read-only validation unless separately approved for implementation. |

## 4. TrainingRecord Boundary

`TrainingRecord` owns:

- Classroom content recorded by the teacher.
- Completion status and performance observations.
- Expression behavior and five-dimension growth signals.
- Teacher professional observations.
- Next lesson goal and parent suggestion.
- Parent-readable text and image-report content.

`TrainingRecord` does not own:

- Full class-management master data.
- Billing, packages, make-up lessons, or attendance accounting.
- Guardian contact management.
- Generic permissions.
- External fact-source writeback.

## 5. Practical Rule For Future Agents

If a proposed change starts by modifying `sclass`, Attendance, billing, parent binding, or permissions, stop and re-check whether the task is actually about the accepted classroom growth-feedback mainline.

If the change is about helping the teacher reach `TrainingRecord` faster or with clearer class context, prefer the smallest change that preserves:

```text
/Admin/danceclasses -> teacher homepage -> /Teacher/class -> /Teacher/training-record
```
