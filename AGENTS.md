# AGENTS.md

This file provides Codex with project-level operating instructions.

## 每次任务开头强制流程回显

在任何实现、修改或验收任务开始前，必须先读取并向用户回显：

- 已加载的项目流程文件名（至少包括本文件；若任务适用，还包括相关 `SKILL.md`、设计交接和验收文档）。
- 本轮将遵循的步骤：读取流程与事实源 → 明确单一目标和文件范围 → 评估风险/权限/依赖 → 获得实现确认（如需改代码）→ 小步实现 → 最小相关验证 → 汇报变更、证据和下一步。

如果任一必需流程文件无法读取，必须立即停止，不得进入实现，并明确说明缺失文件和阻塞原因。

## 单任务控制文件（强制）

仓库根目录的 `CURRENT-TASK.md` 是当前任务的唯一执行事实源。每次用户说“继续”、发送截图补充问题或要求恢复任务时，必须先读取该文件，再决定是否可以执行。

执行规则：

1. 只执行 `CURRENT-TASK.md` 中的“唯一目标”和“下一动作”。
2. 只允许修改“允许修改”列出的文件；截图和聊天补充不得自动扩大范围。
3. “禁止修改”优先于任何推断；需要越界时必须停止并等待用户重新确认任务卡。
4. 没有任务卡、任务卡字段缺失或“下一动作”不明确时，不得自行设计产品路线或继续改代码。
5. 编译、接口探测、代码检查、模拟器展示和人工业务验收是不同证据，不得相互替代。
6. 任务状态只允许：`IN_PROGRESS`、`IMPLEMENTING`、`WAITING_GPT_REVIEW`、`WAITING_MANUAL_TEST`、`FAILED`、`ACCEPTED`。`WAITING_GPT_REVIEW` 只表示文档或工程边界等待 GPT 审查，不表示用户验收。
7. 只有用户明确表示验收通过，状态才可以改为 `ACCEPTED`。
8. 一个任务未 `ACCEPTED` 前，不得进入后续任务。
9. Codex 固定承担工程师和独立质检，不承担未经确认的产品路线决策。
10. 每次交付必须回报任务状态、逐项验收证据、缺失证据和明确下一动作。

## User Context

The user is a non-programmer building a multi-agent workflow for a dance education / school management system.

This project is a children's Latin dance after-class growth feedback system. Keep the product focus on:

```text
Admin dance classes -> dance class detail -> fixed class schedule -> teacher home -> TeacherClassDetails -> TrainingRecord -> after-class feedback -> WeChat copy -> growth image/report -> five-dimension trend
```

Do not expand this project into a general-purpose school management system unless explicitly requested.

Current accepted mainline wording:

```text
Admin /Admin/danceclasses
-> 舞蹈班级详情
-> 固定课表
-> 老师首页
-> TeacherClassDetails
-> TrainingRecord
-> 家长微信文案 / 成长图片 / 五维趋势 / 下节课提醒
```

The user prefers:

- explicit step-by-step execution
- safe Git operations
- clear reports
- no hidden destructive actions
- no automatic push unless requested
- no fabricated test results

## Main Entry Rules

The main admin entry is:

```text
Admin /Admin/danceclasses
```

Do not treat legacy `/Admin/classes` as the product mainline unless explicitly requested.

The teacher mainline is:

```text
Teacher home -> today's/this week's course -> dance class -> student list -> TrainingRecord
```

## Scope Control

For each task, stay inside the named phase/task scope.

Do not enter the Latin dance knowledge-base project. That project belongs to kimiwork.

Do not modify unrelated modules, routes, schemas, package files, or build configuration unless the task explicitly requires it.

Do not perform opportunistic cleanup.

Do not refactor working code just because it looks imperfect.

## Memory Files

If present, read these files before making project-level decisions:

- `PERSONA.md`
- `MEMORY-INDEX.md`

## Current Baseline

- 当前工作区：后端身份认证、权限与数据归属专项 worktree（翻译成人话：后续只在这里安全收口谁能查看和修改哪些数据）。
- Branch：`codex/p0-backend-authz-boundary`；起始 baseline：`ad23a392aa6f16d6339d62b5bc4d4b799c735a00`。
- 历史主工作区：`/Users/wanghao/Documents/舞蹈老师教务系统` 仍在 `codex/phase-2-parent-safe-api / ad23a392...`，保留 10 项未提交修改；严禁触碰、暂存、覆盖或将其带入本 worktree。
- 原生工作区：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`，branch 为 `codex/native-miniprogram-rebuild`，已知 HEAD 为 `dc2f496d841d1bf498f813ed4ff01ca6050fac0c`；本专项不得修改该工作区。
- 原生微信小程序是老师移动端唯一正式路线。老师网页旧版本是原生小程序开发期间的过渡正式入口，必须保持可用；只允许安全、兼容、稳定性和阻断缺陷修复，不新增产品功能或视觉能力。Admin Web 继续作为正式管理入口。
- 当前阶段只允许后端权限、安全测试环境和客户端鉴权兼容相关工作；禁止新增原生页面、H5 老师功能、UI、AI 功能和公网部署。
- 所有任务必须遵守 `/Users/wanghao/Documents/knowledge/50-agent-memory/PROJECT_CONSTITUTION.md`；自动测试通过不等于用户验收，也不等于 accepted。
- 历史 accepted tag `v0.2-p1-mp-master-accepted` 只保留为历史记录，不能作为当前可运行原生基线。

Historical accepted milestone:

- P1-C-B-55 completed the docs-only plan for the minimum independent student-management entry.
- P1-C-B-56 moved that plan into accepted implementation for the minimum `/Admin/students` entry.
- Accepted commit: `422a308 feat: add phase 2 p1cb56 student management entry`.
- Accepted tag: `v0.2-phase2-p1cb56-accepted`.
- This remains a minimum student-management entry, not a full student-affairs, attendance, billing, import, transfer, deletion, or parent-portal system.

Next permitted sequence:

- Complete `MP-RB-00D-M` metadata normalization, explicit staging, commit review and separately authorized commit.
- Only after A/B/E/M candidate commits are independently reviewed may a separate candidate tag plan be requested.
- Do not start `MP-RB-01`, create a tag, create a rebuild branch or push before those separate gates pass.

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

## Communication Rules

Do not send optional commentary.

Do not narrate routine scanning, reading, or editing.

Only report when:

- the requested scope is unsafe or ambiguous
- files outside the expected scope would need to change
- a verification command fails
- the task is complete
- acceptance, tag, or push status must be summarized

## Verification Rules

Run only the smallest relevant verification for the current task.

For docs-only tasks:

- do not run build unless explicitly requested
- verify markdown/file status where relevant

For frontend or backend code changes:

- run the most relevant lint, test, smoke script, or build command that matches the touched area
- if a command cannot run because of environment limitations, report the exact limitation

Never claim mobile acceptance. Mobile acceptance requires the user's real phone test or explicit user confirmation.

## Acceptance and Git

Do not create accepted tags unless the user explicitly says the task passed review or acceptance.

Do not push unless explicitly requested.

Do not amend commits unless explicitly requested.

Do not reset or revert unless explicitly requested.

After completing work, report:

- branch
- starting HEAD
- final HEAD
- changed files
- commands run
- verification result
- git status
- whether commit/tag/push was performed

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
