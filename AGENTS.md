# AGENTS.md

This file provides Codex with project-level operating instructions.

## User Context

The user is a non-programmer building a multi-agent workflow for a dance education / school management system.

The user prefers:

- explicit step-by-step execution
- safe Git operations
- clear reports
- no hidden destructive actions
- no automatic push unless requested
- no fabricated test results

## Memory Files

If present, read these files before making project-level decisions:

- `PERSONA.md`
- `MEMORY-INDEX.md`

## Current Baseline

- Branch: `codex/phase-2-parent-safe-api`
- Accepted commit: `f486231 feat: finalize phase 2 v1c input cleanup`
- Accepted tag: `v0.2-phase2-v1c-accepted`
- Current stage: Phase 2 V1.0-C accepted 后真实课堂试用 / 反馈收集阶段

## GPT-Codex Handoff Marker Protocol

For dance school management system / Codex collaboration, every new handoff prompt must start with:

```text
【建议 GPT 对话标题】
```

Title format:

```text
项目名｜阶段｜任务类型｜接收方
```

Required routing markers:

- GPT to Codex execution task: `【任务转发至Codex执行｜NEXT=CODEX_EXECUTE】`
- Codex execution result to GPT review: `【任务转发至GPT检阅｜NEXT=GPT_REVIEW】`
- Obsidian archive handoff: `【任务转发至Obsidian归档｜NEXT=OBSIDIAN_ARCHIVE】`
- Pause for user decision: `【暂停推进，等待用户决策｜NEXT=USER_DECISION】`
- New chat handoff when context is too long: `【上下文过长，生成新对话接力｜NEXT=NEW_CHAT_HANDOFF】`

Codex final responses for project tasks must include a final handoff marker with project, stage, branch, start commit, final commit, modified files, code/frontend/backend/API/schema/build/commit/tag/push status, final git status, next receiver, and receiver action. The final routing line must match the actual next receiver.

## Available Codex Skills

### project-checkpoint

Use `.agents/skills/project-checkpoint/SKILL.md` when the task involves:

- freezing a project version
- creating checkpoint documentation
- creating local backups
- committing verified project state
- creating Git tags
- preparing release checkpoints
- diagnosing GitHub push preparation

Before using this skill, inspect repository state with:

```bash
git status --short
git branch --show-current
git log --oneline -5
```

Do not push to GitHub, create tags, delete files, rewrite history, or install dependencies unless the user explicitly requests it.

## Safety Rules

Never:

* delete backups
* delete branches
* rewrite Git history
* force push
* mark untested work as passed
* hide errors
* install dependencies without request
* modify unrelated files
* modify frontend/backend/API/schema/model/package/dependencies unless the explicit task says so
