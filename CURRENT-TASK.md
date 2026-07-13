# 当前唯一任务

## 任务身份

- 任务编号：`MP-RB-01-AUDIT`
- 任务名称：native rebuild 前当前系统只读审计
- 当前状态：`ACCEPTED`
- 任务类型：read-only system audit
- 前序任务：`MP-RB-00G-WORKTREE-BOOTSTRAP ACCEPTED / commit 362a5a5`

## 执行位置

- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`
- Branch：`codex/native-miniprogram-rebuild`
- 起始 HEAD：`362a5a53a4970b42d2164f079e08e3e36d438e09`
- Candidate 来源：`v0.2-pre-native-rebuild-candidate / ad23a39`

## 唯一目标

只读审计 candidate checkpoint 中 Admin、教师 H5、原生小程序壳、backend 权限/守卫、验证器和文档事实，回答“当前实际有什么、哪些证据有效、哪些主链缺失、进入重构前最小下一任务是什么”。不修改业务代码，不设计最终 UI，不执行产品验收。

## 本轮允许修改

- `CURRENT-TASK.md`（仅任务卡与审计证据）

## 禁止修改与禁止动作

- frontend、backend、小程序业务代码、样式、manifest、配置、依赖和运行环境
- 原工作区 `/Users/wanghao/Documents/舞蹈老师教务系统` 的任何文件或 C/D dirty 现场
- staging/production 数据与外部服务
- tag、push、其他 branch/worktree、stash、restore、reset、revert、amend
- 把 build、静态守卫或历史 accepted 证据扩大为当前产品通过

## 审计问题

1. 当前 Admin、教师 H5 和小程序分别有哪些真实入口与路由？
2. Candidate A/B/E/M 提供了什么，明确没有提供什么？
3. 当前小程序 manifest、页面注册和 validator 实际证明什么？
4. 老师主链 `Teacher home -> TeacherClassDetails -> TrainingRecord -> 反馈输出` 的代码与验证证据到哪一层？
5. 当前阻止“可运行移动产品基线”的缺口是什么？
6. 下一张最小任务卡应是事实/契约修复、结构实现、视觉实现还是人工验收？

## 验证方法

- Git/manifest/路由/入口文件只读清单与关系追踪。
- 现有静态守卫、validator、语法检查和最相关 build；逐项保留证据边界。
- 对照 `AGENTS.md`、closeout、OD GAP 与当前源码，区分历史证据、candidate 证据和当前运行证据。
- 不使用原工作区 C/D dirty 改动作为新分支事实。

## 当前已知边界

- 最新 H5 E2E 仍为 `FAILED`。
- 原生 validator 不维护预期页面清单或 tabBar 契约，不能证明原生主链完整。
- 当前没有已确认的可运行移动产品基线。
- 本轮不做视觉设计；如审计收敛到需要视觉方向或真机确认，停下交给用户。

## 下一动作

审计已由 Codex 独立质检完成。下一张最小任务应为 `MP-RB-02-P0-HOME-RECOVERY-PLAN`：只规划恢复损坏的原生首页 JS 与加强对应回归证据；不进入 Open Design 视觉实现。

## 2026-07-13 只读审计结论

### 1. Git 与 candidate 范围

- 当前 branch/HEAD 为 `codex/native-miniprogram-rebuild / 362a5a5`；除本审计任务卡外，worktree 无其他改动。
- A commit `614adbf` 只保护四个教师 H5 修复文件；B/E commit `ff8288a` 只保护静态守卫、validator 与 OD GAP；M commit `ad23a39` 只保护三份元数据。
- C/D 的未提交 dirty 改动没有进入本 branch。Candidate tag 只表示保护点，不表示 runnable baseline。

### 2. Admin 与教师 H5

- Admin 产品主入口真实存在于 `/Admin/danceclasses`，详情为 `/Admin/danceclasses/class/:id`；legacy `/Admin/classes` 仍存在但不在主导航。
- 教师 H5 真实路由包含 `/Teacher/dashboard`、`/Teacher/classes`、`/Teacher/class`、`/Teacher/training-record`、`/Teacher/growth` 与私教报告入口。
- 静态课堂守卫 `43/43 PASS`，证明这些路由、Bearer、等待条件和课程上下文关键字符串仍存在；它不证明运行接口、E2E 或真机行为。
- 使用当前 HEAD 的 `git archive`、仓库外临时目录和原工作区既有 `node_modules` 完成 staging build：`Compiled successfully`。未安装或更新依赖；该 build 仍不能覆盖最新 H5 E2E `FAILED`。

### 3. 原生小程序实际状态

- `app.json` 注册 8 个页面与课表/班级/成长/我的四项 tabBar；班级详情、课后评价、私教和问题反馈页面文件也存在。
- 但 `pages/webview/index.js` 在当前 HEAD 中精确为 2 字节文本 `60`；对应 WXML 需要登录、周历、选日和重试等事件处理器。
- `validate-native-pages.js` 对当前 worktree 明确失败：页面逻辑异常短、缺少 `Page(...)`，并缺少 `handleLogin`、`onFieldInput`、`retryPlannedTodayLessons`、`selectScheduleDate`、`togglePasswordVisibility`。
- 其他原生 JS 语法检查与全部 JSON 解析通过；这些结果不能绕过首页 P0 损坏。
- `project.config.json` 描述仍为 disposable H5 web-view spike，与当前 8 页原生 manifest 不一致，属于后续元数据修正，不应和首页 P0 修复混在一起。

### 4. 可恢复证据

- Git 历史确认损坏由 `a7daf4a` 引入；其父提交 `d1e1ff7` 的首页 JS 可解析，但已落后于当前 WXML 的周历/头像契约，不能直接整文件恢复。
- Git 对象库存在两个未提交历史 blob 能与当前 8 页 manifest/WXML 一起通过 validator；其中 `6d1dfcb65c7f4cf3780058cd69257dba7fddc784` 同时包含 `teacherInitial`、周历、选日、重试、登录和退出逻辑，与当前 WXML 契约更完整。
- dangling blob 只能作为恢复证据，不能直接被称为已验收产品实现；正式修复仍需形成可读 diff、语法/validator/守卫验证和微信开发者工具人工检查。

### 5. 产品与设计边界

- OD GAP 的 14 卡映射仍有效：当前原生页面职责、交互节奏和视觉 token 未完成 Open Design 对齐。
- Open Design 继续拥有最终 token、组件状态和关键页面结构的设计权；Codex 不自行选择 sage/blue、圆角或最终页面布局。
- 首页 2 字节损坏是技术完整性 P0，可在视觉重构前先修；修复成功也只能得到“可进入人工检查的技术基础”，不能宣称原生迁移完成。

## 独立质检判定

- 审计任务：`ACCEPTED`。
- 当前移动产品基线：`FAILED / NOT RUNNABLE`，直接证据为首页 validator 失败。
- 下一最小动作：先制定并确认一张 2 文件以内的首页技术恢复任务（`CURRENT-TASK.md` + `pages/webview/index.js`），恢复后运行 `node --check`、8 页 validator、43 项静态守卫和仓库外 H5 build，再停在微信开发者工具人工视觉/交互验证门。
- 在首页技术恢复完成前，不开始 14 卡视觉实施；在 Open Design 最终 token/结构未确认前，不执行视觉重构。

## 已验收前序：MP-RB-00G-WORKTREE-BOOTSTRAP

- 最终状态：`ACCEPTED`
- Commit：`362a5a53a4970b42d2164f079e08e3e36d438e09`
- Commit message：`docs: bootstrap native rebuild worktree task gate`
- 仅提交 `CURRENT-TASK.md`；新 worktree 随后保持干净。
- 原工作区的 `CURRENT-TASK.md` 与 C/D 九项 dirty 改动继续隔离保留。
