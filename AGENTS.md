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
