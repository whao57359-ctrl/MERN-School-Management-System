# 当前唯一任务

## P1-MP-NATIVE-TEACHING-MEMORY-01-R1

- 人话任务名：Native 教学记忆闭环与课前一分钟 Brief
- 当前状态：`ACCEPTED`
- 目标状态：`ACCEPTED`
- Starting HEAD：`17287e2f4e815e2652327b74d79b928897a88a81`
- Branch：`codex/p1-native-teaching-memory-r1`
- 当前日期：`2026-07-17`
- 授权来源：用户明确批准实施已确认的 P1-MP-NATIVE-TEACHING-MEMORY-01-R1 计划；2026-07-17 再次明确授权只提交本任务 13 个 scoped implementation 文件，并要求 commit 与任务卡保留 `VISUAL NOT RUN / WAITING_MANUAL_TEST`，继续禁止 accepted、tag、push、upload、release 与 deploy。用户随后在正常登录后的业务页提供 TrainingRecord 与班级详情截图，确认按钮横向溢出和课程上下文重复占高均需修正，并明确批准按两批执行视觉返工；本轮返工不提交。用户确认前述验收项通过后，又提供 Guidance Orb 品牌文字与 Logo 重叠证据，并明确授权将任务卡、组件 WXML/WXSS 和 Design System Foundation 守卫共 4 个文件加入本任务执行间距修正。Guidance Orb 修正完成后，用户明确回复“验收通过”，并在已确认的 `P0-PROD-PUBLIC-BETA-01` R2 计划中授权将当前 10 个已验收文件创建独立视觉收口 commit、更新本任务为 `ACCEPTED` 并创建本地 accepted tag；该授权不包含 push、upload、release 或 deploy。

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
9. `miniprogram-webview-shell/pages/training-record/index.wxml`，只压缩重复课程上下文与修正动作点评布局。
10. `miniprogram-webview-shell/pages/training-record/index.wxss`，只修正窄屏按钮宽度和信息密度。
11. `miniprogram-webview-shell/pages/class-detail/index.js`。
12. `miniprogram-webview-shell/pages/class-detail/index.wxml`。
13. `miniprogram-webview-shell/pages/class-detail/index.wxss`，只压缩当前课次中的固定排课、课程上下文和 Brief 间距。
14. `miniprogram-webview-shell/pages/private-lessons/index.js`。
15. `miniprogram-webview-shell/pages/private-lessons/index.wxml`。
16. `miniprogram-webview-shell/pages/private-lessons/index.wxss`，只压缩已选课次详情并修正动作点评窄屏按钮宽度。
17. `miniprogram-webview-shell/pages/growth/index.js`。
18. Obsidian 当前状态：`/Users/wanghao/Documents/knowledge/10-projects/舞蹈老师教务系统-当前状态.md`，只记录本任务自动证据、缺失证据和下一动作。
19. `miniprogram-webview-shell/components/orpheus-guidance-orb/index.wxml`，只增加 Logo 与消息共同使用的自适应锚点。
20. `miniprogram-webview-shell/components/orpheus-guidance-orb/index.wxss`，只修正品牌文字、Logo 触控区和消息之间的间距与锚定关系。
21. `miniprogram-webview-shell/scripts/validate-design-system-foundation.js`，只增加 Guidance Orb 文字与 Logo 不重叠的静态守卫。

### 分批边界

- 批次 1：共享教学记忆适配层、现有课前记忆适配、确定性测试与既有课前测试契约，共 4 个文件。
- 批次 2：TrainingRecord 学生隔离、班级详情控制器与视图，共 3 个文件。
- 批次 3：私教控制器与视图、成长时间线控制器、既有私教测试夹具，共 4 个文件。
- 批次 4：核心链旧守卫迁移、本任务卡与 Obsidian 当前状态收口，共 3 个文件。
- 视觉返工批次 1：本任务卡、TrainingRecord 视图/样式、班级详情视图/样式，共 5 个文件。
- 视觉返工批次 2：私教视图/样式，共 2 个文件。
- Guidance Orb 间距修正：本任务卡、组件 WXML/WXSS、Design System Foundation 守卫，共 4 个文件。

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
- 禁止修改 Design System 1.0 五份冻结文件；除本轮已授权的 Guidance Orb 文字/Logo/消息自适应间距外，禁止修改组件资产、尺寸、交互、动效、文案和状态契约；禁止修改登录、上传和发布流程。
- 本任务收口只允许创建一个独立视觉收口 commit 和本地 accepted tag；禁止 push、upload、审核、release、deploy、reset、restore、stash、amend 或 rewrite history。

### Scoped implementation checkpoint

- 本次 Git commit 只包含本任务卡和上方列出的 12 个 Native implementation/test 文件，共 13 个 repo 文件；Obsidian、原 Native dirty 工作树、Backend 和 Error Book Candidate 均不进入该 commit。
- Commit subject 固定为 `feat: add native teaching memory closed loop`；commit body 必须明确 `Authenticated business-page visual checks: NOT RUN` 与 `Task remains WAITING_MANUAL_TEST`。
- 该 commit 只保护自动验证通过的 scoped implementation，不表示产品验收、视觉验收、真机验收或 accepted baseline。
- `e745c4d` 之后的视觉返工当前只保留在工作树；用户未授权第二个 commit，也禁止 amend 既有 scoped implementation commit。
- Guidance Orb 间距修正同样只保留在工作树；不进入既有 `e745c4d`，也不创建第二个 commit。
- 2026-07-17 的生产公开测试 R2 计划已另行授权把上述视觉返工与 Guidance Orb 间距修正合并为一个独立收口 commit；不得 amend `e745c4d`，不得夹带原 Native 工作树或 Backend 文件。
- 独立视觉收口 commit subject：`fix: polish native teaching memory layouts`；本地 accepted tag：`v0.2-p1-native-teaching-memory-r1-accepted`。

### 自动证据

- 共享适配层确定性测试通过：学生/班级隔离、未来记录排除、稳定课次标识、同时间歧义、私教精确时间与课表归属、草稿排除、旧数据不足、家长文案不回流事实、班级群草稿事实边界。
- 变更 JavaScript 文件 `node --check` 通过；`test-native-teaching-memory.js`、preclass-memory `23/23`、guided-evaluation、growth-analysis、private-lesson、slider-draft 与 core-api local guards 均通过。
- Design System Foundation `24/24`、Native 页面完整性 `9` 页、核心链 `71/71`、`git diff --check` 均通过。
- 仅在 `5102/27027` 隔离沙箱执行完整 core-api 集成验证：班课/私教写入、回读、刷新持久化、鉴权、并发幂等与清理均通过；结束后集合计数恢复基线，端口已关闭，既有 `5001/8080/27017` 进程未变化。
- 正确隔离工作树已在微信开发者工具执行普通编译，Problems 为 `0`；控制台仍存在基础库/网络层已知 `timeout`、`getSystemInfo` 和 SharedArrayBuffer 提示，不能把它们描述为本轮业务源码编译错误。
- 视觉返工后已在正常登录的微信开发者工具业务页复查：320、375、430 三档下，班级详情不再重复展示固定排课与独立“当前课程”大卡，当前课次压缩为单行，Brief 前移；TrainingRecord 的三态按钮和两个标记按钮均保持在动作卡片内。该证据属于 Codex 模拟器视觉检查，不替代用户验收。
- 视觉返工最小回归通过：private-lesson、guided-evaluation、preclass-memory `23/23`、Design System Foundation `24/24`、Native 页面完整性 `9` 页、核心链 `71/71`、视觉返工静态断言与 `git diff --check`。
- 两个历史视觉守卫仍失败且未纳入本轮范围：`test-native-r7-ui.js` 仍要求所有业务页使用已经被现有 Guidance Orb/页头取代的统一 eyebrow；`test-native-orpheus-ui.js` 未计入既有 Guidance Orb 组件的品牌图引用。本轮间距修正不修改 eyebrow，也没有新增、删除或替换品牌图引用，未为通过旧守卫而越界改动。
- 证据分层：教学记忆自动测试与隔离 API `PASS`；本轮最小相关回归 `PASS`；320/375/430 两个报告问题的模拟器复查 `RUN / PASS`；私教页与成长时间线业务页视觉 `NOT RUN`；用户真机验收 `NOT RUN`。
- 用户已提供 iPhone 12/13 模拟器中的已登录业务页证据：TrainingRecord 动作按钮横向溢出，班级详情固定排课、当前课程与 Brief 重复占高；该轮视觉结论为 `RUN / FAIL`，不是 PASS。
- 用户明确确认前述验收项通过，但未声明证据设备类型；这里只记录 `USER PASS`，不反推为真机证据。用户同时提供 Guidance Orb 品牌文字与 Logo 重叠截图，该补充项初始结论为 `RUN / FAIL`。
- Guidance Orb 间距修正后不再使用 `190rpx` 固定品牌文字槽：文字按实际宽度占位，Logo 与消息共用自适应锚点，Logo 保留独立 `88rpx` 触控区，消息继续从 Logo 右侧绝对定位；资产、文案、状态、固定高度和动效契约未改变。
- Guidance Orb 修正验证通过：Design System Foundation `24/24`、Native 页面完整性 `9` 页、核心链 `71/71`、`node --check`、`git diff --check`；微信开发者工具普通编译 Problems 为 `0`。
- Guidance Orb 已在 320、375、430 三档检查展开状态，并在 375 档检查收起与再次展开：品牌文字和 Logo 无重叠，消息保持锚定，后续页面纵坐标不移动。该证据属于 Codex 模拟器视觉 `RUN / PASS`，仍需用户复查。

### 缺失证据

- 用户已明确确认本任务验收通过，但没有说明验收设备是否为真机；任务卡只记录 `USER PASS`，不得自行补写真机 PASS。
- 320/375/430 的模拟器 PASS 只覆盖用户截图指出的班级详情重复占高、TrainingRecord 按钮溢出和 Guidance Orb 品牌重叠，不扩大为全应用、真机或产品验收 PASS。
- 本任务依据用户明确 `PASS` 收口为 `ACCEPTED`；真机证据类型未知仍保留为证据边界，不影响用户验收事实，也不得反写为 Codex 真机验证。

### 验收矩阵与下一动作

1. 学生 A 不读取学生 B 的班课或私教记忆；班级、未来课次和草稿记录同样隔离。
2. 最新有效记录和已确认的下节课重点可在重进页面后从 Backend 读回并用于 Brief。
3. 班级详情展示班级记忆及最多 3 名学生重点，并能仅按本节事实生成可编辑的班级群草稿。
4. 私教 Brief 展示上次练习、教师观察、当前卡点、确认重点和本节起点；成长时间线不把家长文案当事实。
5. 相关语法、确定性测试、现有回归、Design System Foundation、页面完整性、核心链与 `git diff --check` 通过。
6. 微信开发者工具普通编译和 320/375/430 自动检查不替代用户真机验收。
- 下一动作：完成精确视觉收口 commit 和本地 accepted tag 后，回到 `P0-PROD-PUBLIC-BETA-01` 的 Backend candidate 保护门；本任务不执行 push/upload/release/deploy。
