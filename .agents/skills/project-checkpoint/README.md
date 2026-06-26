# project-checkpoint Skill

This directory contains a Codex skill designed for safe project version freezing.

## Files

- `SKILL.md`: The actual Codex skill.
- `tasks.md`: Evaluation tasks for future SkillOpt optimization.
- `evals.md`: Scoring rules for judging task success.
- `README.md`: Human-facing explanation.

## Intended Use

Use this skill when the user asks Codex to:

- freeze a version
- create a backup
- write checkpoint documentation
- commit verified project state
- create a Git tag
- prepare a release checkpoint

## SkillOpt Use

This skill is designed to be optimized later by SkillOpt or a similar execution-feedback optimizer.

The optimization loop should be:

1. Run Codex on tasks from `tasks.md`.
2. Compare behavior against `evals.md`.
3. Identify failure patterns.
4. Propose minimal edits to `SKILL.md`.
5. Accept edits only if evaluation score improves.
