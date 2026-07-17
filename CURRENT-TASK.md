# 当前唯一任务

## P1-MP-NATIVE-TEACHING-MEMORY-01-R1

- 人话任务名：Native 教学记忆闭环与课前一分钟 Brief
- 当前状态：`WAITING_MANUAL_TEST`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`17287e2f4e815e2652327b74d79b928897a88a81`
- Branch：`codex/p1-native-teaching-memory-r1`
- 当前日期：`2026-07-17`
- 授权来源：用户明确批准实施已确认的 P1-MP-NATIVE-TEACHING-MEMORY-01-R1 计划；2026-07-17 再次明确授权只提交本任务 13 个 scoped implementation 文件，并要求 commit 与任务卡保留 `VISUAL NOT RUN / WAITING_MANUAL_TEST`，继续禁止 accepted、tag、push、upload、release 与 deploy。

### 唯一目标

在不修改 Backend、API、schema、依赖和 Design System 1.0 冻结文件的前提下，用教师确认且可安全读回的班课/私教事实建立教学记忆：同一学生只继承自己的最新历史记录；班级详情和私教页提供课前一分钟 Brief；成长时间线保持班课/私教来源与事实谱系；班级群文案、家长文案和 Brief 始终是派生输出，不能反写或替代教师事实。

### 本轮允许修改

1. 本 `CURRENT-TASK.md`。
2. `miniprogram-webview-shell/utils/teaching-memory.js`。
3. `miniprogram-webview-shell/utils/preclass-memory.js`。
4. `miniprogram-webview-shell/scripts/test-native-teaching-memory.js`。
5. `miniprogram-webview-shell/scripts/test-native-preclass-memory.js`，只同步新的 Brief UI 契约。
6. `miniprogram-webview-shell/scripts/test-native-private-lesson.js`，只让测试夹具显式符合 Backend `ready` 状态契约。
7. `miniprogram-webview-shell/scripts/validate-native-core-chain.js`，只把“上一课教学记忆”旧内联守卫迁移到共享选择器契约。
8. `miniprogram-webview-shell/pages/training-record/index.js`。
9. `miniprogram-webview-shell/pages/class-detail/index.js`。
10. `miniprogram-webview-shell/pages/class-detail/index.wxml`。
11. `miniprogram-webview-shell/pages/private-lessons/index.js`。
12. `miniprogram-webview-shell/pages/private-lessons/index.wxml`。
13. `miniprogram-webview-shell/pages/growth/index.js`。
14. Obsidian 当前状态：`/Users/wanghao/Documents/knowledge/10-projects/舞蹈老师教务系统-当前状态.md`，只记录本任务自动证据、缺失证据和下一动作。

### 分批边界

- 批次 1：共享教学记忆适配层、现有课前记忆适配、确定性测试与既有课前测试契约，共 4 个文件。
- 批次 2：TrainingRecord 学生隔离、班级详情控制器与视图，共 3 个文件。
- 批次 3：私教控制器与视图、成长时间线控制器、既有私教测试夹具，共 4 个文件。
- 批次 4：核心链旧守卫迁移、本任务卡与 Obsidian 当前状态收口，共 3 个文件。

### 数据真实性与选择规则

- 班课只读取同一 `studentId + classId`、早于当前精确上课时间、具有稳定课次标识且 `saveStatus` 为 `saved/confirmed` 的记录。
- 私教只读取同一学生、属于当前教师已加载课表、早于当前精确上课时间且状态为 `ready/review_pending/approved` 的报告；草稿、身份不明和未来记录必须忽略。
- 同一最高时间存在不同课次竞争时返回 `ambiguous`，不得猜测一条记录。
- `parentWechatCopy`、`parentSummary`、AI 建议、班级群草稿和 Brief 是派生输出，不得成为历史事实源。
- 事实不足时明确显示不足；不得用占位文案冒充真实教学记忆。

### 禁止范围

- 禁止修改原工作树及其既有 dirty 文件；禁止把其他任务变更带入本提交。
- 禁止修改 Backend、API、schema、model、依赖、package、环境、staging 配置、生产或正式数据。
- 禁止触碰已有 `5001/8080/27017` 服务；隔离集成验证只能使用独立端口并清理本轮测试数据和进程。
- 禁止修改 Design System 1.0 五份冻结文件、Guidance Orb 组件契约、登录、上传和发布流程。
- 禁止 accepted tag、push、upload、审核、release、deploy、reset、restore、stash、amend 或 rewrite history。

### Scoped implementation checkpoint

- 本次 Git commit 只包含本任务卡和上方列出的 12 个 Native implementation/test 文件，共 13 个 repo 文件；Obsidian、原 Native dirty 工作树、Backend 和 Error Book Candidate 均不进入该 commit。
- Commit subject 固定为 `feat: add native teaching memory closed loop`；commit body 必须明确 `Authenticated business-page visual checks: NOT RUN` 与 `Task remains WAITING_MANUAL_TEST`。
- 该 commit 只保护自动验证通过的 scoped implementation，不表示产品验收、视觉验收、真机验收或 accepted baseline。

### 自动证据

- 共享适配层确定性测试通过：学生/班级隔离、未来记录排除、稳定课次标识、同时间歧义、私教精确时间与课表归属、草稿排除、旧数据不足、家长文案不回流事实、班级群草稿事实边界。
- 变更 JavaScript 文件 `node --check` 通过；`test-native-teaching-memory.js`、preclass-memory `23/23`、guided-evaluation、growth-analysis、private-lesson、slider-draft 与 core-api local guards 均通过。
- Design System Foundation `24/24`、Native 页面完整性 `9` 页、核心链 `71/71`、`git diff --check` 均通过。
- 仅在 `5102/27027` 隔离沙箱执行完整 core-api 集成验证：班课/私教写入、回读、刷新持久化、鉴权、并发幂等与清理均通过；结束后集合计数恢复基线，端口已关闭，既有 `5001/8080/27017` 进程未变化。
- 正确隔离工作树已在微信开发者工具执行普通编译，Problems 为 `0`；模拟器仍停在未登录入口，因此这只属于编译证据，不属于任何已登录业务页视觉证据。控制台存在基础库/网络层已知 `timeout`，不能把它描述为业务源码编译错误。
- 证据分层：自动测试 `PASS`；`5102/27027` 隔离 API `PASS`；已登录业务页视觉 `NOT RUN`；320/375/430 业务页视觉 `NOT RUN`；用户真机验收 `NOT RUN`。

### 缺失证据

- 两个微信开发者工具项目窗口会互相抢占焦点，且两个窗口都没有进入已登录业务页；课前 Brief、私教页、成长时间线和 320/375/430 三档业务页视觉均为 `NOT RUN`，不得补写任何视觉 PASS。
- 尚无用户真机证据：班课与私教保存后重进、成长时间线来源、下节课重点继承、课前 Brief、跨学生隔离、Guidance Orb 遮挡、空态/错误态均需用户明确验收。
- 当前结论只允许是 `WAITING_MANUAL_TEST`，不得写为 `ACCEPTED`，不得创建 accepted tag。

### 验收矩阵与下一动作

1. 学生 A 不读取学生 B 的班课或私教记忆；班级、未来课次和草稿记录同样隔离。
2. 最新有效记录和已确认的下节课重点可在重进页面后从 Backend 读回并用于 Brief。
3. 班级详情展示班级记忆及最多 3 名学生重点，并能仅按本节事实生成可编辑的班级群草稿。
4. 私教 Brief 展示上次练习、教师观察、当前卡点、确认重点和本节起点；成长时间线不把家长文案当事实。
5. 相关语法、确定性测试、现有回归、Design System Foundation、页面完整性、核心链与 `git diff --check` 通过。
6. 微信开发者工具普通编译和 320/375/430 自动检查不替代用户真机验收。
- 下一动作：完成唯一 scoped implementation commit 后交 GPT 审阅，并由用户在正常登录后的业务页执行三档与真机验收。未获用户明确 PASS 前保持 `WAITING_MANUAL_TEST`，不得创建 accepted tag 或执行 push/upload/release/deploy。
