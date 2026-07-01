# Current Mainline Dashboard

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Current accepted commit: `65b68ba docs: mark phase 2 p1cb46 manual acceptance passed`

Current accepted tag: `v0.2-phase2-p1cb46-accepted`

Purpose: this file is the first-read dashboard for future Codex / GPT work in this repo. It records the current accepted classroom mainline and the boundaries that prevent the project from drifting back into generic school-management work.

## 1. Current Accepted Mainline

The current accepted classroom path is:

```text
Admin /Admin/danceclasses
-> view / maintain dance class facts
-> view read-only dance class detail
-> set or confirm fixed class schedule
-> teacher homepage reads the same class facts
-> TeacherClassDetails shows the same class facts and student list
-> post-class evaluation opens TrainingRecord
```

This is the only accepted classroom mainline for the current phase.

## 2. Current Entry Ownership

| Entry | Status | Rule |
|---|---|---|
| `/Admin/danceclasses` | Current Admin dance-class main entry | Preserve as the primary Admin classroom-management entry. |
| `/Admin/danceclasses/class/:id` | Current read-only dance-class detail | Preserve consistency with Admin list and teacher pages. |
| `/Teacher/dashboard` and teacher root | Current teacher homepage | Must keep local class entry visible even when LessonSnapshot is unavailable. |
| `/Teacher/class` | Current teacher classroom detail | Must show class context, fixed schedule, student list, and `TrainingRecord` entry. |
| `/Teacher/training-record` | Current post-class growth-feedback entry | Must remain a teacher growth-report workflow, not a generic教务 owner. |
| `/Admin/classes` | Legacy generic school class entry | Keep available unless a separate accepted plan changes it. Do not treat it as the current mainline. |

## 3. Source Of Truth Boundaries

| Source | Current role | Boundary |
|---|---|---|
| `danceClass` | Current local classroom fact path | Can support class facts, fixed schedule, and current student list context. |
| `sclass` | Legacy generic school model | Keep for compatibility. Do not expand it for the dance-school mainline. |
| LessonSnapshot | Optional read-only context | Must not block the local class entry when unavailable. |
| Feishu / CSV / Google Sheets | Future external fact source | Plan or smoke only unless a separate implementation task is approved. |
| `TrainingRecord` | Growth-feedback workflow | Owns teacher observation, parent-readable report content, and post-class feedback. It does not own full class-management data. |

## 4. Do Not Reopen Automatically

Do not reopen these tracks without a separate plan and user confirmation:

- Expanding `sclass` into the dance-school mainline.
- Repairing Attendance or Take Attendance as the classroom source of truth.
- Adding course packages, billing, make-up lessons, generic parent binding, or a new permission system.
- Deleting legacy `/Admin/classes` routes or files.
- Turning LessonSnapshot, Feishu, CSV, or Google Sheets into a blocking runtime dependency.
- Moving `guardianName`, `guardianContact`, billing, package, or permission facts into `TrainingRecord` report content.

## 5. Next Allowed Work Types

Allowed next work should stay in one of these lanes:

| Lane | Allowed scope |
|---|---|
| Mainline regression | Run or update the accepted Admin-to-teacher classroom checklist. |
| Small confirmed repair | Fix only a blocking regression discovered by manual or smoke evidence. |
| Minimum input planning | Plan the smallest dance-class information and student-list input improvement. |
| Fact-source validation | Validate external fact fields without changing business behavior. |
| Workflow tooling | Improve dashboards, smoke checks, handoff templates, or memory sync. |

## 6. Acceptance Rule

Build success or static smoke success is not accepted-state evidence by itself.

Accepted/tag decisions require explicit user manual acceptance or a separately approved acceptance record. Codex may record evidence and run smoke checks, but it must not claim real classroom acceptance from automation alone.
