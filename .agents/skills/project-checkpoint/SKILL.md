---
name: project-checkpoint
description: Use this skill when freezing a project version, creating a checkpoint, making backups, committing verified changes, creating Git tags, or preparing a release state.
---

# Project Checkpoint Skill

## Purpose

This skill helps Codex safely freeze a verified project state.

It is designed for workflows involving:

- Git status checks
- test verification
- E2E confirmation
- checkpoint documentation
- backup zip creation
- Git commits
- Git tags
- final state reporting

## Core Rule

Never mark a version as passed unless the relevant verification has actually succeeded.

If tests were not run, say clearly:

> Tests were not run.

Do not imply success without evidence.

## Required Workflow

When asked to freeze a version or create a checkpoint, follow this order:

1. Inspect current repository state.
2. Read relevant project documentation.
3. Check recent commits and branch name.
4. Check whether tests or E2E verification were run.
5. Update or create checkpoint documentation.
6. Create a local backup zip if requested or if this project uses backup checkpoints.
7. Commit only the intended files.
8. Create a tag only after the commit exists.
9. Do not push to GitHub unless explicitly requested.
10. Report final state.

## Required Commands

Use these checks before making changes:

```bash
pwd
git status --short
git branch --show-current
git log --oneline -5
```

When checking project files, prefer:

```bash
find . -maxdepth 3 -type f | sort
```

When creating a backup, prefer a local `_backups/` directory:

```bash
mkdir -p _backups
```

The backup filename should include:

* project name
* version
* checkpoint purpose
* status

Example:

```txt
_backups/dance-school-system-v0.4-jwt-foundation-passed.zip
```

## Checkpoint Document Requirements

A checkpoint document should include:

* version name
* date
* branch
* latest commit
* tag name
* backup file path
* tests run
* test result
* known limitations
* next recommended step

## Commit Rules

Before committing:

1. Run `git status --short`
2. Review changed files
3. Avoid committing unrelated files
4. Use a clear commit message

Recommended commit message format:

```txt
docs: update <version> checkpoint
```

or:

```txt
chore: freeze <version> checkpoint
```

## Tag Rules

Only create a tag after the commit is complete.

Recommended tag format:

```txt
vX.Y-<status>
```

Examples:

```txt
v0.4-e2e-passed
v0.5-jwt-foundation-passed
```

Do not move or delete existing tags unless explicitly requested.

## GitHub Rules

Do not push automatically.

If GitHub push is requested:

1. Check remote.
2. Check current branch.
3. Confirm the local commit and tag.
4. Push branch first.
5. Push tag second.
6. Report the exact result.

## Safety Rules

Never:

* delete backups
* delete branches
* rewrite history
* force push
* mark untested work as passed
* create fake test results
* hide errors
* make broad formatting-only changes
* modify unrelated files

## Final Report Format

At the end, report:

```md
## Checkpoint Result

| Item | Status |
|---|---|
| Branch | ... |
| Commit | ... |
| Tag | ... |
| Backup | ... |
| Tests | ... |
| Working tree | ... |

## Files Changed

- ...

## Notes

- ...

## Next Step

...
```
