# 当前唯一任务

## P1-NATIVE-DS-11-ORPHEUS-GUIDANCE-ORB-01-R1

- 人话任务名：ORPHEUS 品牌页眉与提示圆环真机无位移修复
- 当前状态：`ACCEPTED`
- 目标状态：`ACCEPTED`
- Starting HEAD：`bddc3df8d493a8771b388d08e88830330a24be36`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-17`
- 授权来源：用户真机确认 R0 收起后出现大面积纵向空白，并明确要求以选定预览为唯一视觉目标，恢复左上 `ORPHEUS Class` 下划线页眉、缩小圆环置于页眉旁、气泡向右展开，完成检测后再交人工审阅。
- 验收来源：用户于 `2026-07-17` 明确回复“手机验收通过”，授权完成 Git、Obsidian 与记忆收口。

### 唯一目标

保持 Design System 1.0 五份冻结文件和九页调用接口不变，在共享组件内恢复左上 `ORPHEUS Class` 下划线品牌页眉，把缩小后的官方圆环作为紧邻页眉的常驻提示按钮，并让提示从圆环右侧非阻断展开。展开、收起和异步文案更新不得改变组件固定占位高度或下方标题、日历、卡片的纵向坐标；其余自动展开、手动控制和文案真实性契约保持不变。

### R1 真机失败证据与精确修复批

- R0 自动验证和开发者工具检查不能替代真机：用户真机点击收起后，下方“我的课表”和日历整体被推至屏幕下方，形成大面积空白，因此 R0 的 `WAITING_MANUAL_TEST` 结论已被真机证据否决，不得继续视为可验收实现。
- 已确认根因：气泡仍处于正常 flex 文档流，并在状态变化中同时动画 `width / max-width / margin / padding`，真机重新排版影响父级高度和正文起点。
- R1 只允许修改本文件、Design System 1.1 说明、共享组件 `index.wxml` / `index.wxss` 和既有 Design System 守卫，共 5 个文件；组件 JS、九页 WXML、Design System 1.0、业务代码和 Backend 全部不改。
- 修复方式：品牌页眉和圆环保留在固定高度正常流；气泡改为锚定圆环右侧的绝对定位视觉层，只过渡 `opacity / transform`，禁止任何会触发布局重排的尺寸、边距或内边距动画。

### 本轮允许修改

1. 本 `CURRENT-TASK.md`。
2. `docs/design-system/DESIGN-SYSTEM-1.1-GUIDANCE-ORB.md`。
3. `miniprogram-webview-shell/components/orpheus-guidance-orb/index.wxml`。
4. `miniprogram-webview-shell/components/orpheus-guidance-orb/index.wxss`。
5. `miniprogram-webview-shell/scripts/validate-design-system-foundation.js`，只增加 R1 固定宿主高度、视觉层和禁止布局动画守卫。

### 分批边界

- 批次 1：本文件与 Design System 1.1 说明，共 2 个文件。
- 批次 2：共享组件 4 文件与 `app.json`，共 5 个文件。
- 批次 3：课表、班级、成长、我的 4 个主导航 WXML。
- 批次 4：班级详情、学员点评、学生反馈、私教课、问题反馈 5 个二级页 WXML。
- 批次 5：Design System 守卫与本文件收口，共 2 个文件。

### 视觉、交互与真实性规则

- 只使用现有 `/assets/orpheus/A2_brand-teal_64.png`；Logo 本身不做动画。
- `ORPHEUS Class` 左对齐常驻并保留下划线；可见 Logo 缩小为 `40rpx`，触控区仍至少 `88rpx`；图标按钮必须提供动态无障碍标签。
- 提示正文左对齐，使用冻结 token、`24rpx` 及以上说明字号、弱阴影和非阻断柔和表面；不使用遮罩、模态框、角标、红点或 CSS 伪造图形。
- 组件使用固定占位高度；提示以绝对定位从圆环右侧展开，只允许 `opacity / transform` 使用 `320ms ease`，`prefers-reduced-motion` 时降级为 `0ms`。
- 登录态外的课表登录页保持现有完整品牌区，不重复出现提示圆环。
- 现有 `guidanceText` 成功读取后作为动态文案；加载、失败或缺数据时只显示不含数量、身份、完成度推断的固定兜底。
- 同一组件实例只自动展开一次；用户手动收起后，异步文案更新不得再次强制展开。组件不写本地存储。

### 禁止范围

- 禁止修改 Design System 1.0 五份冻结文件、现有官方 Logo 资产、页面 JS/WXSS/JSON、业务顺序、导航、表单、保存、读回或登录逻辑。
- 禁止修改 Backend、API、schema、model、依赖、环境、staging、生产、正式数据、Secret、Token 或密码。
- 禁止覆盖、清理、回滚、格式化或暂存既有 Native/Backend dirty 文件。
- 禁止 stage、commit、tag、push、上传、审核、发布、reset、restore、stash 或 rewrite history。

### 验收矩阵与下一动作

1. 九个已登录教师页都显示同一官方提示圆环；登录页不重复显示。
2. 首次进入自动展开一次；Logo/提示均可收起，Logo 可反复重开；异步文案更新不违背用户手动收起。
3. 320/375/430 宽度无横向滚动、遮挡、裁切或主操作位移；正文左对齐，点击区和动态无障碍标签合规。
4. 动态文案只来自现有真实 `guidanceText`；兜底不伪造数量或完成状态。
5. JavaScript 语法、原生 9 页、Design System Foundation、核心原生链、相关组件交互守卫与 `git diff --check` 通过。
6. 微信开发者工具正确 Native 项目普通编译，Problems 为 0；自动证据不替代用户真机验收。
- 下一动作：本任务已完成真机验收与本地 accepted checkpoint；不自动进入下一任务，后续目标由用户另行确认。

### R1 实现与质检证据（2026-07-17）

- 左上恢复常驻 `ORPHEUS Class` 品牌页眉和品牌色下划线；官方圆环可见尺寸缩为 `40rpx`，实际按钮仍保持不小于 `88rpx × 88rpx`，九页既有调用接口与组件 JS 状态机均未修改。
- 气泡现为圆环右侧的绝对定位视觉层，只过渡 `opacity / transform`。组件内部容器与自定义组件宿主同时固定为 `160rpx`，展开、收起和重新打开不再参与父级高度计算；气泡正文保持左对齐和响应式换行。
- 自动验证：相关 JavaScript 语法通过；Design System Foundation `24/24`；原生页面完整性 `9` 页；核心原生链 `71/71`；精确五文件 `git diff --check` 通过。
- 微信开发者工具正确 Native 项目普通编译完成，Problems 为 `0`。320、375、430 三档分别完成“首次展开 → 点击收起 → 点击圆环重开”；对标题与正文区域做图像对齐比较，三档最佳偏移均为 `dx=0 / dy=0`，证明状态切换没有改变“我的课表”、日历和课程卡片的纵向位置。
- 375 宽度依次进入课表、班级、成长、我的四个主导航页，均确认存在同一 `ORPHEUS Class` 圆环页眉；九页完整接入由静态守卫逐页核对。长文案在 320 宽度正常多行换行，没有横向滚动；375/430 的右侧教师标记保持可见。
- 既有 `test-native-orpheus-ui.js` 仍保留 Design System 1.0“业务页不得出现品牌图形”的旧 R6 断言，与本次已批准的 Design System 1.1 明确例外冲突；`test-native-teacher-guidance.js` 还会被工作区既有 training-record dirty 改动触发。两项均未伪造为通过，也未越过本轮五文件边界顺手修改；本轮新增 1.1 守卫和直接相关主链均已通过。
- Design System 1.0 五份冻结文件、组件 JS、九页页面业务逻辑、Backend、API、schema、依赖、登录、保存/读回、staging 与生产均未修改。用户已经完成真机验收并明确 PASS；Git checkpoint 仅纳入本功能相关文件，push、上传、审核与发布仍不在本轮范围。

### R0 实现证据（2026-07-17，已被真机失败推翻）

- 新增全局 `orpheus-guidance-orb` 四文件组件并注册到 `app.json`：只使用现有官方 `A2_brand-teal_64.png`，当时可见 Logo `52rpx`、触控区 `88rpx`，正文 `24rpx` 左对齐，提示以 `320ms ease` 展开，减少动态效果降级为 `0ms`；没有 Logo 动画、存储、接口或业务耦合。
- 组件同一实例只自动展开一次；提示或 Logo 可收起，Logo 可再次展开；用户手动收起后异步动态文案更新不强制重开。Logo 与提示的无障碍标签会随展开状态和实际文案更新。
- 九个教师页均只接入一次：课表、班级、成长、我的、班级详情、学员点评、学生反馈、私教课、问题反馈。六个已有动态页继续只读复用 `guidanceText`；其余页面使用不含数量推断的固定兜底。原有重复大提示已删除，登录页完整品牌区保持不变。
- `validate-design-system-foundation.js` 扩展到 `24/24`，覆盖官方资产、全局注册、88rpx 点击区、左对齐、展开/收起与异步状态、动态无障碍标签、减少动态效果和九页完整性。原生页面完整性 `9` 页、核心原生链 `71/71`、相关 JavaScript 语法和 `git diff --check` 全部通过。
- 微信开发者工具正确 Native 项目普通编译完成，Debugger 在编译完成点为 `0 errors / 0 warnings`，Problems 为 `0`。后续逐页导航期间只有既有 DevTools 平台 timeout、域名校验关闭、HarmonyOS/getSystemInfo、旧 canvas 与热重载提示；没有新增组件选择器警告或业务源码栈。
- 开发者工具巡检曾显示九页和三档宽度无明显异常，但用户真机收起后出现严重纵向位移；该项只能保留为 R0 自动/模拟证据，不能继续作为通过结论。
- Design System 1.0 五份锁定文件、Backend、API、schema、依赖、登录、保存/读回、staging 与生产均未修改；未 stage、commit、tag、push、上传、审核或发布。最终结论只到 `WAITING_MANUAL_TEST`。

---

# 前置任务档案：P0-MP-NATIVE-STAGING-LOGIN-RECOVERY-01

- 人话任务名：修复原生老师端测试账号与当前 staging 环境错配
- 当前状态：`ACCEPTED`
- 目标状态：`ACCEPTED`
- Starting HEAD：`bddc3df8d493a8771b388d08e88830330a24be36`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-16`
- 授权来源：用户提供多组失败登录截图并明确要求“P0 修复这个问题”。
- 验收来源：用户于 `2026-07-17` 明确确认已在正确 Native 小程序中成功进入老师端。

### 唯一目标

把当前原生小程序、固定公网 staging 与唯一私有 staging 测试凭据重新锁定为同一条可验证登录链；停止把本地 classroom 账号或临时 authz-sandbox 账号交给当前 staging 小程序。完成公网 `TeacherLogin`、`Teacher/Profile` 和正确微信开发者工具项目的验证后，停在用户人工审查门。

### 已确认根因

- Native `teacher-request.js` 固定请求 `https://dance-2026-staging.vip.cpolar.cn/api`，公网健康检查返回 `environment=staging`。
- 截图中的账号至少来自三套不同环境：本地 classroom、临时 authz-sandbox、独立公网 staging；前两套凭据不能用于当前小程序。
- 当前微信开发者工具进程打开的是旧主工作区 `miniprogram-webview-shell`，不是 `/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild/miniprogram-webview-shell`。
- 本机私有 `real-device-test.env` 中的当前 staging 凭据已通过公网 `TeacherLogin=200` 与 `Teacher/Profile=200`，Backend 账号本身可用。

### 本轮允许修改

1. 本 `CURRENT-TASK.md`。
2. `miniprogram-webview-shell/scripts/verify-staging-real-device-login.js`：只读取显式指定的本机 `600` 私有 env 文件，核对固定 staging health、TeacherLogin 与 Profile；不得输出账号、密码或 Token。

### 允许运行时动作

- 只读检查公网 staging health、登录与 Profile。
- 通过既有 SSH 密钥只读核对 staging 服务与受保护数据工具状态；只有现有唯一凭据动态失败时才允许使用服务器既有受保护恢复工具，不允许临时直接改 MongoDB。
- 重新打开正确 Native 项目并普通编译；使用唯一 staging 测试凭据验证登录。敏感值不得进入聊天、代码、Git、控制台历史或日志。

### 禁止范围

- 禁止生产、正式业务账号、真实学生数据、注册新账号、绕过登录、在代码中预填密码或降低鉴权。
- 禁止修改 Backend 业务代码、API、schema、model、依赖、Design System 或 Guided Data 逻辑。
- 禁止 stage、commit、tag、push、上传、审核或发布。

### 验收矩阵与下一动作

1. `teacher-request.js` 的固定 URL 与公网 `/api/health` 必须同时证明为 staging。
2. 唯一私有 staging env 必须为 `600`，守卫只输出 PASS/FAIL，不输出敏感值。
3. 公网 `TeacherLogin` 必须返回 Teacher token，随后 `/Teacher/Profile` 必须返回本人和校区。
4. 微信开发者工具必须打开正确 Native worktree；普通编译后完成一次正常登录，不再尝试其他环境账号。
5. 最终转 `WAITING_MANUAL_TEST`；只有用户明确 PASS 后才可写 `ACCEPTED`。
- 下一动作：用户只使用已在本机“文本编辑”打开的 `real-device-test.env` 中 `STAGING_REAL_DEVICE_EMAIL` 与 `STAGING_REAL_DEVICE_PASSWORD` 两行，在已经打开的正确 Native 项目登录；回传登录结果，明确 PASS 前不得写 `ACCEPTED`。

### P0 收口证据（2026-07-16）

- 固定公网 `/api/health` 返回 `200 / environment=staging`；服务器受保护数据工具返回 `BACKUP=VALID API=active MONGO=active CPOLAR=active`。
- 本机私有 `real-device-test.env` 权限为 `600`。新增守卫使用该文件完成 `STAGING_HEALTH / TEACHER_LOGIN / TEACHER_PROFILE / STAGING_LOGIN_BINDING` 四项 PASS，且明确 `secrets_output=none`。
- 没有恢复数据库或重置密码：动态证据证明当前唯一 staging 凭据本身有效，不需要修改 staging 数据。
- 微信开发者工具已纠正为 `/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild/miniprogram-webview-shell`，普通编译后 Problems 为 `0`。
- Computer Use 直接写值与逐键事件都未触发小程序嵌入输入框的 `bindinput`，页面正确保留“请填写账号和密码”；未使用控制台注入、剪贴板或登录绕过，不能伪造 UI 登录 PASS。
- 正确 `real-device-test.env` 已在本机“文本编辑”中打开。用户只需复制 `STAGING_REAL_DEVICE_EMAIL` 与 `STAGING_REAL_DEVICE_PASSWORD` 的值进行一次正常登录；其他本地 classroom 与 authz-sandbox 凭据均不适用于当前小程序。
- 未修改 Backend 代码、数据库、生产或正式业务数据；未 stage、commit、tag、push、上传、审核或发布。

---

# 前置任务档案：P1-MP-NATIVE-ORPHEUS-COMPLIANCE-AUDIT-01

## 当前执行任务：P1-MP-NATIVE-ORPHEUS-COMPLIANCE-AUDIT-01

### 任务身份

- 人话任务名：原生小程序 ORPHEUS 战略、Design System、Guided Data 与登录鉴权综合合规审计
- 当前状态：`WAITING_MANUAL_TEST`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`bddc3df8d493a8771b388d08e88830330a24be36`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-16`
- 授权来源：用户明确回复“P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1 真机验收 PASS，并授权创建 P1-MP-NATIVE-ORPHEUS-COMPLIANCE-AUDIT-01 任务卡。给你一切授权，直到任务结束让我人工审查”。
- 权限边界：授权本任务卡内的启动门禁、只读审计、有证据的最小修复、相关守卫、隔离环境与微信开发者工具验证；不授权 commit、tag、push、体验版上传、发布或正式 staging/生产变更。

### 唯一目标

以 Native 与 Backend 当前磁盘事实为准，按“启动门禁 → 登录/鉴权会话 → ORPHEUS/Design System/Guided Data 审计 → 有证据最小修复 → 自动化 → 微信开发者工具”顺序，证明原生老师端符合 Teacher Operating System 战略、Design System 1.0 冻结规则和 Guided Data R1 真实性契约。只修复审计证据已证明的 `FAIL` 或有明确证据的 `PARTIAL`，最终停在用户人工审查门。

### 战略定位与事实边界

- 所属阶段：Phase 1 / P0 主链可靠性、权限、数据真实性和工程治理；不进入 DS-02B、Phase 2 或 Phase 3。
- 老师工作时刻：登录进入当日课表、查看班级与学生成长、完成课后真实记录与下一课上下文。
- 输入事实：固定课表、真实课次、Teacher 身份、老师明确点选、历史记录与冻结设计规则；缺失不得补 `0` 或猜测。
- 分层：课堂事实、老师观察、原因假设、系统候选建议和老师确认决定继续分开；不新增自动决策或家长外发。
- 失败降级：登录失败、API 离线、权限失败、空数据和读回失败必须分开呈现；不隐藏错误，不用鼓励语伪装恢复。
- 验收指标：事实可追溯、跨老师/校区拒绝、重复提交幂等、缺口保留、四页稳定巡检，且不破坏已验收 R1。

### 分批允许修改

1. 任务卡批：Native 与 Backend 的 `CURRENT-TASK.md`；归档前置 PASS 并建立本审计边界。
2. 启动门禁批：Native 根 `AGENTS.md` 与本文件；只允许最小合并战略/Design System/验收必读清单，不改既有工程、安全或 Git 规则。
3. 审计阶段默认只读。只有审计矩阵证明 `FAIL` 或有明确证据的 `PARTIAL` 时，才允许先在本文件追加“精确修复批”，每批列明 1–4 个既有实现/守卫文件后再修改。
4. Backend 默认只读；若证据明确指向后端契约缺陷，先在两端任务卡写入精确路径、修复理由和回归范围，不得直接实施。
5. 验收收口只允许修改本文件与最相关的 1–4 个既有守卫；任一批始终保持 2–5 个文件。

### 当前已知合规缺口

- `CAPABILITY_STATUS.md`、`DECISION_LOG.md`、`NEXT_90_DAYS.md` 未在相关 worktree 中找到；不伪造已读。
- Native 根 `AGENTS.md` 原未完整列出白皮书、路线图、上述战略状态/决策文件、UI Design System 和当前验收记录的永久启动门禁；本任务已做最小合并，保留既有工程、安全、验收和 Git 规则。
- Native/Backend 都没有可复用 `graphify-out/graph.json`；本任务不生成大量范围外图谱文件，改用只读源码追踪。

### 审计确认的精确修复批

- 批次 A（Teacher 偏好契约）：`miniprogram-webview-shell/pages/profile/index.js`、`miniprogram-webview-shell/scripts/test-native-core-api.js`。证据：Native 发送 `professional / warm_detailed`，Backend schema 与 controller 只接受 `warm / concise / encouraging`，导致两个可见选项必然返回 `400`；只把可见标签映射到既有后端枚举并补请求契约断言。
- 批次 B（班课草稿安全读回）：`miniprogram-webview-shell/pages/training-record/index.js`、`miniprogram-webview-shell/scripts/test-native-slider-draft.js`。证据：当前代码在 POST 返回记录 ID 后、完整课次/归属/评分证据读回前清除草稿，并在发现未完成上下文核对的已有记录时清除草稿；只把清理动作后移到 `verifySavedRecord` 全量核对成功之后，并补失败保留、成功清除反例。
- 批次 A/B 合并修改连同本任务卡共 5 个 Native 文件；Backend schema 与 controller 枚举本身已一致，后续 Backend 变更仅限批次 C/D 的门禁缺口。
- 批次 C（Teacher 偏好过渡门禁）：Backend `CURRENT-TASK.md`、`backend/security/transitionPublicApiPolicy.js`、`backend/scripts/testTransitionPublicApiGate.js`，并由本任务卡同步记录。证据：隔离动态请求证明 `PATCH /Teacher/Profile/Preferences` 在真实路由、controller 与 schema 都已受 Teacher 鉴权和枚举约束，但因 transition policy 遗漏被误挡为 `503`；只将该精确路由归入 `SECURED_CORE`，补计数与动态 `200` 断言，不放开其他路由。
- 批次 D（隔离启动 fail-closed）：Backend `CURRENT-TASK.md`、`backend/scripts/authzSandboxGuard.js`、`backend/scripts/smokeAuthzSandbox.js`，并由本任务卡同步记录。证据：标准 sandbox guard 启动若未显式附加 `TRANSITION_PUBLIC_API_GATE=true`，已分类阻断接口会被实际放行；只在 authz sandbox 强制现有门禁为 true、新建隔离 env 默认写入该值，并补缺失/false 拒绝测试，不改变正式 staging/生产启动语义。

### 禁止范围

- 禁止触碰生产、正式 staging、`27017`、真实业务数据、密码、Token、AppID、Secret 和任何冻结标签。
- 禁止进入 DS-02B、Phase 2、Phase 3，禁止新增 Admin/家长端功能、AI 自动决策、自动外发、成长预测或登录绕过。
- 禁止安装依赖、批量重构、顺手清理、`git add .`、stage、commit、tag、push、reset、restore、stash、体验版上传、审核或发布。

### 验收矩阵与下一动作

1. 输出启动检查报告，明确已读文件、MISSING、dirty 归属、写入权限和禁止范围。
2. 代码证明登录表单、token 返回/存储、Teacher 身份读回、路由守卫和并发失效会话的实际路径。
3. 按“规则 → 入口 → 页面状态 → 写入 → 服务端校验 → 读回 → 权限 → 失败 → 测试 → 实际页面”建立 PASS/PARTIAL/FAIL 矩阵。
4. 只对有证据的 `FAIL/PARTIAL` 实施最小修复，跑直接专项与现有核心守卫。
5. `AUTH_SESSION_READY` 后按“课表 → 班级 → 成长 → 我的”巡检开发者工具，分开记录 `LOGIN_UI_PASS` 与 token 引导。
6. 完成后转 `WAITING_MANUAL_TEST`，用户审查前不写 `ACCEPTED`。
- 下一动作：用户人工审查下述矩阵和改动，并在安全输入环境中完成正常登录与“课表 → 班级 → 成长 → 我的”四页复核；明确 PASS 前不得写 `ACCEPTED`、commit、tag、push、上传或发布。

### 审计收口矩阵（2026-07-16）

- 启动门禁：`PARTIAL`。Native `AGENTS.md` 已永久补入白皮书、路线图、能力/决策状态、Design System、当前任务与验收证据必读门禁；`CAPABILITY_STATUS.md`、`DECISION_LOG.md`、`NEXT_90_DAYS.md` 仍为 `MISSING`，不伪造内容。Native/Backend 均无 `graphify-out/graph.json`，因完整生成会产生大量范围外文件，本轮按 graphify skill 的安全回退使用源码与文档只读追踪。
- ORPHEUS / Teacher Operating System：`PASS`。当前主链仍是 Phase 1 / P0 的本人老师、真实固定课表、明确点选、课堂事实与老师观察分层；未进入 DS-02B、Phase 2/3、自动决策、自动外发或成长预测。
- 登录与会话代码：`PASS`。表单无绕过；登录必须返回 `Teacher + token`，随后读取 `/Teacher/Profile` 并以本人/校区身份重建会话；401 使用 token 感知的单次清理与单次 reLaunch，旧 token 的迟到 401 不能清除新会话。隔离 API 已证明正常登录、Profile、本人读取、无 token `401`、错角色/跨老师/跨学校 `403`、退役 `410`、迁移阻断 `503`。
- 过渡期 API 门禁：`PASS（修复后）`。隔离矩阵保持 `127` 条、`PUBLIC_AUTH 3 / SECURED_CORE 24 / RETIRED_410 21 / BLOCKED_TRANSITION 79 / unclassified 0`；只新增既有 `PATCH /Teacher/Profile/Preferences` 的精确 secured 分类。Authz sandbox 现强制 `TRANSITION_PUBLIC_API_GATE=true`，缺失或 false 均拒绝启动；正式 staging/生产启动代码未改。
- Teacher 偏好：`PASS（修复后）`。Native 可见标签现映射到 Backend 既有 `encouraging / concise / warm`；三值隔离动态 PATCH 均为 `200` 且逐项回显，测试后恢复原值。
- Guided Data / 草稿 / 安全读回：`PASS（修复后）`。缺失评分仍不是 0，显式 0/50 有证据；flag-only 不推断掌握状态；历史无证据私教不进入成长分析；班课草稿只在本人、学生、班级、lessonKey、课程时间、课次上下文、评分证据、动作与老师确认字段完整回读一致后清理，POST 成功但读回失败继续保留草稿；私教同样保持读回后清理。
- Design System Foundation：`PASS`。锁定 token、共享组件四文件契约、7 种按钮语义、状态/页头/固定操作栏与 reduced-motion 守卫 `21/21` 通过，四主导航结构与品牌/对象/状态颜色分层未被本轮改变。
- Design System 页面级采用：`PARTIAL（不在本轮修复）`。冻结迁移图仍把完整页面级采用放在后续 pilot；当前页面样式仍保留未完全 token 化的硬编码颜色与低于冻结排版层级的历史值。该差距属于 DS-02B / DS 1.1，按边界未擅自改视觉、触控或对比度规则。
- 微信开发者工具：`PARTIAL / LOGIN_UI_NOT_VERIFIED`。正确 Native 项目完成普通编译，Problems 为 `0`；第一次直接设值未触发 `bindinput`，第二次真实键入发生账号/密码丢字并被服务端明确拒绝，达到任务允许的表单尝试上限。无敏感信息的运行时引导代码虽执行，但因已输入密码同样缺字未得到 token；未把密码/token 放入剪贴板、日志或控制台。Debugger 最终 `4 errors / 4 warnings`：1 条既有 `WAServiceMainContext` 平台 timeout，3 条由本轮失败的控制台逐字引导产生的 SyntaxError；没有新的业务源码栈。因无安全会话，四主导航实际页面本轮没有伪造为已巡检。

### 自动化与环境收口证据

- Native：页面 `9`、核心链 `71/71`、R7 `23/23`、草稿重建 `26/26`、ORPHEUS `27/27`、课前记忆 `19/19`、Design System Foundation `21/21`，以及评分草稿、Guided Data、成长分析、私教、日历/配色、确定性鼓励语、自定义动作和请求并发/401 守卫全部通过；相关 JS 语法与 `git diff --check` 通过。
- Backend：班课 ownership、学生课次契约、私教 ownership/evidence/legacy GET+PUT、Progress ownership、公共敏感读关闭、transition policy、guard 拒绝 smoke、相关 JS 语法与 `git diff --check` 通过。
- 隔离纵向：`5102 / 27027` 完整登录、权限、固定课次、班课/私教并发幂等、评分证据、成长与课次上下文读回通过；测试新增 marker 均清理，最终合成数据计数回到 seed 基线。偏好三枚举逐项验证后恢复原值。
- 环境回收：临时 `18081 -> 5102` 代理、`5102` Backend、`27027` MongoDB 已停止；专用 staging `/api/health` 回到 `502`。仅本轮前已存在的 `27017` 继续监听，未连接或修改；既有其他 cpolar 进程未停止或改配。
- Git：Native 与 Backend HEAD 均未移动；未 stage、commit、tag、push、上传、审核或发布。当前交付只到 `WAITING_MANUAL_TEST`。

---

# 前置任务档案：P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1

## 前置执行任务：P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1

### 任务身份

- 人话任务名：原生老师端真实评分、连续点击稳定性与可用完整版收口
- 当前状态：`ACCEPTED`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`cd4c2ae7eda74533fa48873f2b377d6df9115097`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-16`
- 授权来源：用户明确回复“确认按 P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1 分批执行”。
- 验收事实：用户于 `2026-07-16` 明确回复“P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1 真机验收 PASS”；本档案据此记为 `ACCEPTED`，不产生 commit、tag、push、上传或发布授权。
- 权限边界：允许本任务卡内原生实现、隔离后端契约修复、多 Agent 独立质检和微信开发者工具验证；不自动授权 commit、tag、push、体验版上传、发布、密码修改或真实业务数据写入。

### 唯一目标

在不重写已经成熟的班课、私教、点选评价、成长趋势、五维图、家长反馈和下节课建议主链的前提下，修正默认五维 50 分可能被当成真实数据的问题；消除连续切换四个主导航时的重复请求、过期回写、重复跳转和鉴权跳转风暴；恢复旧老师移动端四个导航图标；让周历以清晰七列边界显示“周一—周日”；按真实页面状态提供克制、确定性的老师鼓励语。最终在隔离 `5102 / 27027` 中完成自动回归和微信开发者工具连续点击验收，再停在用户真机验收门。

### 分批允许修改

1. 任务卡批：本文件与后端 worktree 的 `CURRENT-TASK.md`；只记录本次已确认范围。
2. 班课评分真实性批：`pages/training-record/index.js`、`pages/training-record/index.wxml`、`scripts/test-native-slider-draft.js`、`scripts/test-native-draft-regeneration.js`。
3. 私教评分真实性批：`pages/private-lessons/index.js`、`pages/private-lessons/index.wxml`、`scripts/test-native-private-lesson.js`、`utils/growth-analysis.js`、`scripts/test-native-growth-analysis.js`，按 2–5 文件小批执行。
4. 统一请求稳定性批：`utils/teacher-request.js`、`scripts/test-native-core-api.js`；只增加单次失效会话跳转和可测试重置边界。
5. 页面并发与导航批：`pages/webview/index.js`、`pages/classes/index.js`、`pages/growth/index.js`、`pages/profile/index.js`、`scripts/test-native-core-api.js`。
6. 导航图标批：`assets/tabbar/` 下四个普通态与四个选中态 PNG，分两批生成；第二批可同时修改 `app.json`。
7. 周历批：`pages/webview/index.wxml`、`pages/webview/index.wxss`、`scripts/test-native-r7-ui.js`。
8. 鼓励语规则批：`utils/teacher-guidance.js`、`scripts/test-native-teacher-guidance.js`。
9. 鼓励语接入批：课表/班级、成长/我的、点评列表/学生评价分别执行，每批仅修改对应两个页面的 `.js/.wxml` 共 4 个文件。
10. 验收收口可修改本文件与最相关的 1–4 个既有守卫；每批始终保持 2–5 个文件。

### 禁止范围与事实边界

- 禁止修改账号密码、AppID、Secret、Token、环境文件、依赖、React frontend、生产、正式 staging 或真实业务数据。
- 旧版四个图标只沿用“月历 / 班级 / 趋势 / 个人”的线框语义；不恢复 H5 技术实现，不新增第五个导航。
- 页面鼓励语只能由真实页面状态选择；禁止随机数、每日轮换、虚构进度、评价老师好坏或承诺孩子必然进步。
- 默认滑杆可视觉居中，但未经过老师显式触碰确认不得成为有效评分；真实 0 分与显式 50 分必须可区分、可回读。
- 私教历史记录没有评分证据时保留记录展示，但不得进入成长折线、五维图或规则判断；不得迁移、覆盖或猜测历史数据。
- API 离线、隧道失效、权限失败和空数据必须保持不同状态；不得用隐藏错误或吞掉失败伪造“0 红错”。
- 禁止 stage、commit、tag、push、体验版上传、审核、发布、reset、restore、stash 或 rewrite history。

### 验收矩阵与下一动作

1. 班课与私教新评价未触碰任一五维时显示“未评分”，不能保存为默认 50；显式触碰 50 与真实 0 都带 `scoreEvidence` 并安全回读。
2. 历史无证据私教评分只显示“证据不足”，不进入折线、五维图、趋势结论或下节课规则。
3. 连续快速切换四个主导航时，同一页面不产生请求风暴；离开页面后的旧响应不得覆盖新页面状态；并发 401 只清理一次会话并只跳转一次登录页。
4. API 或临时隧道不可用时页面显示明确可恢复错误；调试器不再被同一业务请求的重复 404/网络失败刷屏。
5. 底部四项继续显示课表、班级、成长、我的文字，并恢复与旧老师端一致的线框语义图标及青蓝选中态。
6. 周历显示“周一—周日”，七个日期格有清晰边界、足够触控区和非纯颜色的今天/选中状态；月历既有能力不回退。
7. 课表、班级、成长、我的及学生记录入口按真实状态显示稳定鼓励语；错误态优先显示错误，不用鼓励语遮挡故障。
8. 已成熟班课/私教点选、草稿、幂等保存、安全回读、成长折线、有效维度图、家长文案与下节课建议专项全部回归通过。
9. 微信开发者工具普通编译、连续点击回归和 Problems 面板核对完成后，生成新的人工验收候选；不宣称手机验收通过。
10. 下一动作：由用户在真机按正常节奏复核“课表 → 班级 → 成长 → 我的 → 课表”，重点确认成长页可达、数据真实且无影响使用的异常；用户明确通过前不得写 `ACCEPTED` 或启动后续任务。

### R1 实现与交付证据（2026-07-16）

- 班课与私教新记录改为显式评分证据：未触碰维度不再保存默认 50；显式 0 / 50 / 100 均可区分并回读。历史无证据私教分值保持只读 `legacy_unknown`，不进入成长图、趋势结论或下节课规则；文本更新也不覆盖历史 ratings。
- 四主导航已增加页面请求单航班、可见性世代和过期响应抑制；统一请求层增加并发 401 单次清理/跳转及旧 Token 响应隔离。底部四项恢复 8 个 81×81 线框 PNG 图标；周历显示完整“周一—周日”、清晰格线及文字化今天/选中状态；鼓励语只由真实页面状态确定。
- 本地自动证据：原生页面 `9/9`、核心链 `71/71`、R7 `23/23`、草稿重建 `26/26`，评分、私教、成长、日历/配色、确定性鼓励语、请求稳定性专项均通过；全部 JavaScript 语法、运行时 JSON 与 `git diff --check` 通过。独立后端 ownership/evidence/legacy GET+PUT 专项、相关语法与 `git diff --check` 同时通过。
- 隔离 API 证据：`127.0.0.1:5102 / 27027` 的本机与临时公网完整纵向联调均通过 Teacher 登录、本人/跨老师/跨学校、`401 / 403 / 410 / 503`、课次保存、显式评分证据、成长回读、课次上下文回读及当前 marker 精确清理；未写生产、正式 staging 或真实业务数据。
- 微信开发者工具已使用后端隔离环境中既有的当前测试凭据成功登录；本轮没有修改、重置或输出账号密码。本机安全凭据文件与隔离后端当前密码存在漂移，只记录为凭据漂移，不用改密码掩盖问题。
- 正确项目普通编译后，按正常触控节奏依次切换“班级 → 成长 → 我的 → 课表”，四页路由、正文、状态鼓励语均正确出现且无加载残留；Debugger `0 errors / 5 warnings`、Problems `0`。5 条提示仅为 4 次自动热重载和 1 条成长页旧 canvas 2D 性能建议，不是业务请求或导航红错。
- 极端自动化 24 连击未产生红错，但曾触发微信开发者工具原生 tabBar 的可见页与逻辑路由短暂不同步；普通编译或一次正常切换可恢复。应用层重复请求、过期回写、并发 401 与重复导航已有动态守卫，本任务不把开发者工具平台级极端连击错位伪写成已消除，最终仍由用户真机复核。
- 完成度复审发现的旧历史卡片、同名无 ID 串联、私教 GET 失败草稿保留、班课课次可信上下文、班课/私教唯一索引和 flag-only 语义问题已完成最小修正与反例验证。独立后端 ownership / 迁移拒绝 / 索引并发 / transition gate / Teacher 会话稳定性回归均通过，后端任务同步停在 `WAITING_MANUAL_TEST`。
- 历史 R1 preview 证据：`/Users/wanghao/.codex/visualizations/2026/07/16/019f6933-7dc5-7b70-974f-b2f243bed61e/native-r1-preview-20260716/preview.png`；代码包 `424977 bytes`，二维码 SHA-256 `8f33f8f621d9128949922b42bd0da87e5bb229a6976db0ba428053f88a4b6d98`。该二维码只证明当时成功生成，现已不可作为新的手机入口；专用域名也已按下一条回滚为 `502`。
- 2026-07-16 收口回归：Native 页面 `9/9`、核心链 `71/71`、R7 `23/23`、草稿重建 `26/26`、ORPHEUS `27/27`、课前 `19/19`、Design System Foundation `21/21` 以及评分、私教、成长、日历、鼓励语、自定义课程动作专项全部通过；隔离核心 API 端到端回归通过，回收后班课报告、学生进度、私教排课和私教报告残留均为 `0`。
- 微信开发者工具使用正确项目、既有隔离测试账号和正常登录流程完成四主导航巡检；普通编译基线为 `0 errors / 0 warnings / Problems 0`，班级、成长、我的、课表的路由和正文均正确。成长页在当前开发者工具版本中可稳定复现 1 条仅指向 `WAServiceMainContext` 的平台超时错误，同时存在旧 canvas 2D 性能提示；当次页面 API 均为 `200`、Problems 为 `0`、无业务源码栈。该平台层现象不冒充为已修复，留给用户真机核对。
- 临时公网验收桥已回滚：本轮 cpolar、`18081 -> 5102` 代理、隔离后端 `5102` 和隔离 MongoDB `27027` 全部停止，专用 staging `/api/health` 回到 `502`；本机仅保留本轮前已存在的 `27017`，其他生产、正式 staging 与既有服务未改动。
- Git：本轮未 stage、未 commit、未 tag、未 push、未上传体验版、未审核、未发布；当前 HEAD 为 `bddc3df8d493a8771b388d08e88830330a24be36`。
- 当前交付状态：自动化和开发者工具候选证据已收口，任务转为 `WAITING_MANUAL_TEST`。下一动作只是用户真机复核并明确给出 PASS / FAIL；明确 PASS 前不得写 `ACCEPTED`，也不得创建或启动 `P1-MP-NATIVE-ORPHEUS-COMPLIANCE-AUDIT-01`。

---

# 前置任务档案：P1-MP-NATIVE-TEACHER-GUIDED-DATA-01

## 前置执行任务：P1-MP-NATIVE-TEACHER-GUIDED-DATA-01

### 任务身份

- 人话任务名：老师点选式课堂记录到真实成长图表和下节课建议闭环
- 当前状态：`FAILED`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`cd4c2ae7eda74533fa48873f2b377d6df9115097`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-16`
- 授权来源：用户明确回复“允许，接受，给你一切所需权限”；允许本任务实现和验证，但不自动授权 commit、tag、push、体验版上传、发布或真实业务数据写入。
- 临时运行授权：用户于 `2026-07-16` 明确确认允许临时接管 `dance-2026-staging`，只把隔离 `5102 / 27027` 接入真机验收；不得触碰生产或正式 staging 数据，验收后必须回滚临时隧道。该授权仍不包含 commit、tag、push、体验版上传或正式发布。
- 前序任务：下方 R7-R2 已由用户真机 `PASS` 并独立收口为 `ACCEPTED`，本任务不改写其验收范围。

### 唯一目标

在现有原生班课和私教主链中，使用当前已经存在的课堂动作库，最多优先展示 7 项并保留“更多”，让老师通过点击记录每个动作的“未完成 / 需提示 / 可独立”、是否有卡点、是否下节复习；保存为结构化数据并严格绑定本人老师、学生、班级或私教排课、课次日期和时间。安全回读后，以真实五维评分和动作评价形成时间序列、页面内成长折线图、五维图、可解释规则提示、家长文案和下节课建议。不得发明固定七项基本功，不得用缺失值补零，不得把图表或规则建议写成专业诊断。

### 分批允许修改

1. 点选规则批：本文件、`miniprogram-webview-shell/utils/guided-evaluation.js`、`miniprogram-webview-shell/scripts/test-native-guided-evaluation.js`。
2. 班课评价批：`pages/training-record/index.js`、`pages/training-record/index.wxml`、`pages/training-record/index.wxss`。
3. 私教评价批：`pages/private-lessons/index.js`、`pages/private-lessons/index.wxml`、`pages/private-lessons/index.wxss`。
4. 成长规则批：`utils/growth-analysis.js`、`scripts/test-native-growth-analysis.js`、`pages/growth/index.js`。
5. 成长展示批：`pages/growth/index.wxml`、`pages/growth/index.wxss`；如专项测试需要更新，只允许同时修改 `scripts/test-native-growth-analysis.js`。
6. 验收收口可回写本文件与最相关既有守卫；每批只修改 2–5 个文件。

### 禁止范围与事实边界

- 禁止修改 React frontend、backend worktree、API 地址、依赖、AppID、Secret、密码、真实账号或真实业务数据。
- 当前动作库每个类别约 4–6 项，没有老师确认过的固定 7 项标准；只做“最多 7 项优先展示”，不得升级候选知识库内容。
- 班课和私教历史记录缺少评分证据时只能显示数据不足；真实零分必须保留，图表不得补点、平滑或伪造趋势。
- 规则只比较真实时间序列，并明确展示样本数和依据；家长文案与下节课建议必须由老师确认。
- 禁止 stage、commit、tag、push、体验版上传、审核、发布、reset、restore、stash 或 rewrite history。

### 验收矩阵与下一动作

1. 班课老师可在当前课次动作中优先看到最多 7 项，点选掌握状态、卡点和复习；更多动作仍可展开，文字补充为可选。
2. 保存 payload 带可信 `lessonKey`、显式评分存在性和动作评价快照；本地草稿、服务器回读、重复保存都绑定同一学生与同一课次。
3. 私教动作评价绑定本人 schedule 和本节已选动作，重复保存继续幂等；班课数据不得写入私教，私教不得写入普通班课。
4. 成长页按学生分别汇总班课和私教真实历史；折线与五维图只画有效分数，数据不足时明确说明。
5. 规则提示能说明最近比较、提升/持平/回落、连续复习动作及样本数；只做老师决策辅助，不声称 AI 替代老师。
6. 家长反馈和下节课建议可由点选事实生成并继续允许老师编辑、复制；自动测试通过后停在老师手机人工验收门。

### 当前实现进度

- 班课已完成最多 7 项优先展示、文字状态与卡点/复习标记、点选生成可编辑文字、显式评分证据、课次键提交及服务器回读核对。
- 私教已完成本节已选动作内的点选评价、草稿恢复、排课绑定、保存响应核对和同一报告重复更新；班课与私教继续使用各自独立接口。
- 成长页已完成评分证据过滤、缺失值断线、真实零分保留、最近两次 5 分阈值说明、连续复习动作优先提示、页面内折线/有效维度图与数据表；班课和私教历史分别计算。
- 原生全部专项、JavaScript 语法、运行时 JSON 和 `git diff --check` 已通过：核心链 `71/71`、页面 `9/9`、ORPHEUS `27/27`、R7 `19/19`、课前记忆 `19/19`、草稿 `26/26`，以及点选、成长规则、私教、滑杆/安全回读、日历/配色和自定义动作专项。
- 本机真实 `authz-sandbox` 核心 API 通过登录/权限、本人班级/学生、私教 token 归属、班级课次保存、学生评价保存和成长回读；没有把班课写入私教或把私教写入普通进度。
- 临时 staging 域名现已只桥接隔离 `5102 / 27027`；公网 health 明确为 `environment=authz-sandbox`。公网 synthetic smoke 最终 `21` 项通过，覆盖班课与私教动作点选、真实零分/缺失值、幂等保存、老师隔离、安全回读和最终清理，四类 marker 残留均为 `0`；生产与正式 staging 数据均未触碰。
- 微信开发者工具已对正确 `native-rebuild/miniprogram-webview-shell` 于约 `2026-07-16 01:02 +0800` 重新普通编译；编译后 Problems `0`、调试器 `0 errors / 0 warnings`。preview 成功后代码包 `381 KB`，显示将于 `01:27` 失效；preview 后调试器恢复既有 `1 error / 2 warnings`，未指向本轮项目源文件，不伪写为零。
- `01:03` preview 在交付前完成逐项审计后已主动撤回：审计发现同一学生同一天有多节私教时，成长序列与上一节提醒只按日期排序，可能把较早课次当作最近一次。该二维码不得作为本任务验收证据。
- 已在 `growth-analysis` 中把私教课按可信 `lessonDate + lessonTime/startTime` 排序，并让私教上一节提醒复用同一精确时间；新增同日 `09:00 / 18:30 / 20:00` 逆序输入回归，确认成长趋势最近值与上一节提醒都选择正确课次。点选、成长、私教、滑杆/回读、草稿 `26/26`、页面 `9/9`、核心链 `71/71` 与 `git diff --check` 已重跑通过。
- 修正后已于约 `2026-07-16 01:15 +0800` 对正确项目重新普通编译：Problems `0`、编译后调试器 `0 errors / 3 warnings`。新 preview 成功，代码包 `381 KB`，显示将于 `01:40` 失效；preview 后调试器恢复既有 `1 error / 2 warnings`、Problems 仍为 `0`，未伪写为零。
- 当前唯一有效 preview 截图：`/Users/wanghao/.codex/visualizations/2026/07/15/019f6669-765c-7373-8430-0973e2f51345/P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-preview-20260716-0117.jpeg`；`96818 bytes`，SHA-256 `8af6a836975fed86fb3a971c45f290a3051cee9ed6469504f64845b2d39519b0`。修正后原生运行时代码指纹为 `0448bf6f0ccd2d75e8d1e7d2670469b1a7f979555efe36f5e5180078126cdb32`。
- 测试账号只写入本机权限 `600` 的安全文件 `/Users/wanghao/.codex/secrets/dance-school-staging/guided-data-real-device-test.env` 并已在 TextEdit 打开；密码未进入聊天、命令参数、Git、日志或任务卡。
- 失败证据：用户只在微信开发者工具完成基础测试并报告连续点击出现多条红错；后续独立审计确认临时 API/隧道已离线、页面缺少请求失效与跳转锁，并发现私教默认 50 分没有持久化评分证据却会被成长页当成真实评分。旧二维码已过期，不再作为验收入口；修复转入上方 R1。

---

# 前置任务档案：MP-RB-04-R7-R2-CALENDAR-REAL-DEVICE-REPAIR

## 当前执行任务：MP-RB-04-R7-R2-CALENDAR-REAL-DEVICE-REPAIR

### 任务身份

- 人话任务名：根据 R7-R1 真机截图修正周历按钮列位与日期标记布局
- 当前状态：`ACCEPTED`
- 目标状态：`ACCEPTED`
- Starting HEAD：`c4fe41453dfc667b719a567957dbd6cd767eb34b`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-15`
- 授权来源：用户提供 `截屏 2026-07-15 22.56.21.png` 并明确要求继续修改日历按钮、当日蓝线与多课程标记布局
- 任务关系：这是 R7-R1 同一真机验收轮的窄范围修复；下方 R7-R1 据本次真实手机截图改记为 `FAILED`，不进入新产品阶段。

### 唯一目标与证据

只修正首页日历三项真机问题：把月历开关从当前不稳定的工具栏绝对定位改成与七列日期同源的第七列插槽，使其中心固定在周日正上方；删除日期数字下方用于表达“今天”的青蓝短线；把单日课程 marker 从横向排列改为日期格内部纵向堆叠，最多直接显示四条，更多课程再显示数量，避免侵占相邻日期边界。

- 真机截图证明：日历按钮目前落在周五/周六上方而非周日列；15 日同时存在选中背景、青蓝文字与额外短线，短线视觉冗余；同日两条 marker 已横向接近日期格边界，四节课会进一步挤占相邻列。
- Apple 设计复核边界：保留不小于 `88rpx` 的按钮触控区；使用固定列位和几何形状而非仅靠颜色传达；日期内容必须在不同手机宽度下保持自己的布局边界。

### 允许修改与禁止项

- 只允许修改 4 个文件：`CURRENT-TASK.md`、`pages/webview/index.wxml`、`pages/webview/index.wxss`、`scripts/test-native-r7-ui.js`。
- 禁止修改首页数据计算、日期选择逻辑、排课数据、班课/私教语义、其他页面、frontend、backend、API、schema、依赖、AppID、Secret 或真实数据。
- 禁止 stage、commit、tag、push、体验版上传、审核、发布或写 `ACCEPTED / USER_ACCEPTED`。

### 验收矩阵与下一动作

1. 收起周历和展开月历两种状态下，日历按钮中心都位于第七列（周日）上方，按钮触控区不小于 `88rpx`。
2. 周历与月历均不再生成日期数字下方的“今天”青蓝短线；选中背景和月历“今”文字继续保留既有语义。
3. 单日 marker 在日期格内纵向排列；四节课直接显示四条同宽同厚标记，私教继续保留圆点特征；第五节起显示剩余数量。
4. 实现完成：工具栏新增与日期七列同源的 `calendar-toggle-slot`，固定占第七列 `14.285714%`，按钮取消绝对定位且保留 `88rpx` 触控区；周历和月历日期数字均不再生成“今天”短线。
5. 周历与月历的单日 marker 均改为纵向排列，直接显示前四节课，第五节起显示剩余数量；班课/私教继续共享宽高，私教继续保留圆点特征。
6. 自动证据通过：R7 专项 `19/19`、日历/颜色专项、原生页面 `9/9`、核心链 `71/71` 与 `git diff --check`。微信开发者工具对正确 native rebuild 项目完成普通编译，Problems `0`；调试器既有 `1 error / 2 warnings` 未指向本轮源文件。
7. 新 preview 于约 `2026-07-15 23:05 +0800` 生成，代码包 `344 KB`，显示将于 `23:30` 失效；二维码截图 `97154 bytes`、SHA-256 `f5da38a93c079c29e811e2398c1c60275a241d0960bb22729ec6b094850e2f05`，原生运行时代码指纹 `0dba351efd97ee7a42b2b42ff64af9163c49e559ff7b997e041e64342ea958d4`。
8. 用户于 `2026-07-15` 明确回报“人工测试已完成，结果 PASS。”；R7-R2 的三项真机验收要求据此通过，当前任务状态更新为 `ACCEPTED`。该结论只覆盖本任务与当前 R2–R7 合法原生成果，不升级为 tag、push、merge、cherry-pick、体验版上传、审核或发布授权。
9. 用户已单独授权更新本任务卡、显式暂存当前 R7-R2 全部合法成果并创建一个本地收口 commit。收口时必须排除日志、缓存、构建产物、DevTools 本机配置、战略文档提交 `8774fe36` 与其他无关文件；commit 后确认 worktree clean、index 为空并停止，不启动后续任务。

---

## 当前执行任务：MP-RB-04-R7-R1-REAL-DEVICE-UI-REPAIR

### 任务身份

- 人话任务名：根据 R7 真机复检修正首页、课堂内容、班级入口与添加表单
- 当前状态：`FAILED`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`c4fe41453dfc667b719a567957dbd6cd767eb34b`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-15`
- 授权来源：用户提交的 5 张真实手机截图、7 组明确修正意见与“依然最高权限”的实现授权
- 任务关系：这是未通过的 R7 同一验收轮修复，不是后续产品阶段；下方 R7 候选据本轮真机反馈改记为 `FAILED`。

### 唯一目标

只在当前已保护的 R2–R7 dirty 原生成果上完成同一轮可用性修复：所有业务页左上统一为 `Orpheus·教师端`；删除首页“老师今日任务”卡及其额外报告请求；把月历开关做成右侧、小型、Apple 风格日历图标；让班课与私教日历线条具有相同总长度与厚度，同时用私教圆点特征区分；让班级详情的“班课”标签不再独占一行；把班课与私教“具体动作”改成和训练方向/细分项目相同的独立按钮结构；“我的”只保留左对齐的问题反馈入口，并把私教排课入口移到班级页“添加班级”旁；修复添加班级表单的异常边框/层叠与弱取消态。完成自动验证、窄屏视觉检查、微信开发者工具编译和新 preview 后停在用户手机人工验收门。

### Phase 0 事实与保护

- 正确 worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`；`codex/native-miniprogram-rebuild @ c4fe41453dfc667b719a567957dbd6cd767eb34b`。
- 起始现场：33 个 tracked modified + 11 个 untracked status entries，index 为空；均为待验收的 R2–R7 原生成果，不得整体清理、回退或命名为 accepted baseline。
- 非侵入式 tracked diff 备份：`/tmp/mp-rb-04-r7-before-r7r1.patch`，SHA-256 `76ab42e89b4a9bb445e10a385680814503ac2af7d98d09e058a4befb77f4ad56`；未执行 stash、stage、restore、reset、clean 或切分支。
- 受保护公网站点根路径与 `/api/health` 为 HTTP `200`，staging `/api/health` 为 HTTP `200 / environment=staging`；本机 5001 安全迁移边界按既有设计返回 `503`，8080 返回 `200`，5001 / 8080 / 27017 / cpolar PID 仍为 `23460 / 23561 / 1519 / 84839`，未重启或改动服务。
- 5 张截图只证明 R7 真机视觉/交互问题，不等同于修复后验收。

### 允许修改与分批门禁

每批只修改 2–5 个文件：

1. 任务卡与专项守卫：`CURRENT-TASK.md`、`miniprogram-webview-shell/scripts/test-native-r7-ui.js`。
2. 首页：`pages/webview/index.js`、`pages/webview/index.wxml`、`pages/webview/index.wxss`。
3. 班课/私教课堂内容：`pages/class-detail/index.wxml`、`pages/class-detail/index.wxss`、`pages/private-lessons/index.wxml`、`pages/private-lessons/index.wxss`。
4. 班级管理：`pages/classes/index.js`、`pages/classes/index.wxml`、`pages/classes/index.wxss`。
5. 我的页：`pages/profile/index.js`、`pages/profile/index.wxml`、`pages/profile/index.wxss`。
6. 其余业务页 eyebrow、验收清单与视觉/preview 证据继续按 2–5 文件小批完成；二维码与截图保存在 Git 外。

### 禁止修改与保护边界

- 禁止修改 React frontend、backend、API、controller、schema、model、依赖、数据库结构、真实业务数据、cpolar、域名、AppID、Secret 或其他项目仓库。
- 删除“老师今日任务”时不得影响学员点评页继续使用的真实完成度环；不得删除班课/私教排课、课堂记录、服务器回读、自定义动作或已有 payload。
- 添加班级与私教排课只调整入口、表单容器与导航，不改变创建接口、字段、鉴权或写入契约。
- 禁止 reset、clean、restore、stash、切分支、stage、commit、tag、push、体验版上传、审核、发布或写 `ACCEPTED / USER_ACCEPTED`。

### 验收矩阵与下一动作

1. 九个主要业务页左上统一显示 `Orpheus·教师端` 与既有青蓝下划线。
2. 首页不再渲染或请求“老师今日任务”；学员点评完成度环保持不变。
3. 月历按钮视觉为小日历，点击区不小于 `88rpx`，固定在周历卡最右侧；班课/私教 marker 宽高一致，私教另有可见圆点特征且不只靠颜色。
4. 班级详情的“班课”标签与班名保持同一标题流；班课、私教“具体动作”移除额外 wrapper，改为独立两列按钮，每个边框、圆角和间距清楚。
5. “我的”移除“我的班级 / 学生成长 / 私教排课与报告”，仅保留左对齐“问题反馈”卡片。
6. 班级页在“添加班级”旁新增“私教排课”入口；二者均保持明确触控面积且不挤压页头。
7. 添加班级使用稳定的块级表单容器，不与班级卡重叠；取消按钮显示“取消添加”，具备清楚边框、对比与触控面积；创建 API 契约不变。
8. R7-R1 实现完成：九个主要业务页 eyebrow 统一为 `Orpheus·教师端`；首页“老师今日任务”及额外班课/私教报告请求已删除；日历按钮改为右侧小日历，班课/私教 marker 共享 `24rpx × 6rpx` 几何且私教保留圆点特征。
9. 班级详情“班课”标签已进入标题流；班课/私教具体动作均改为无额外 wrapper 的独立两列按钮。“我的”仅保留左对齐问题反馈；班级页并列提供“添加班级 / 私教排课”，新增班级表单改为稳定块级容器并显示清楚的“取消添加”。
10. 自动证据通过：R7-R1 专项 `18/18`、原生页面 `9/9`、核心链 `71/71`、草稿重新生成 `26/26`、课前教学记忆 `19/19`、ORPHEUS 专项 `27/27`，以及私教、五维滑杆/草稿、日历/颜色、自定义动作、全部 JavaScript 语法、运行时 JSON 与 `git diff --check`。320 / 375 / 430 三档 synthetic 页面已人工视觉核对，只作为布局证据，不替代手机验收。
11. 微信开发者工具已对正确 native rebuild 项目重新编译，Problems `0`；preview 成功，代码包 `344 KB`，生成时间约 `2026-07-15 22:47 +0800`，显示将于 `23:12` 失效。调试器显示的 `1 error / 2 warnings` 为 WeChatLib timeout 与平台提示，未指向本轮项目源文件，不伪写为零。二维码截图为 `97138 bytes`，SHA-256 `0e8d8d772055aa6ef6b2e936d1eafc9d7fc27023985191c6acae512aa15f4690`；原生运行时代码指纹为 `3671da442a51c8cc0eb953edaea134b0494f8b34f202e2995d774032b0af5efb`。
12. 当前下一动作仅为用户扫描 R7-R1 preview，按 `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md` 的 R7-R1 八项复检；状态保持 `WAITING_MANUAL_TEST`。用户明确“验收通过”前不得进入 accepted、commit、tag、push、体验版上传、审核或发布。

---

## 当前执行任务：MP-RB-04-R7-REAL-DEVICE-UI-USABILITY

### 任务身份

- 人话任务名：根据第七轮真机截图完成 ORPHEUS 原生界面可用性收口
- 当前状态：`FAILED`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`c4fe41453dfc667b719a567957dbd6cd767eb34b`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-15`
- 授权来源：用户提交的 14 项真机反馈、6 张真实手机截图，以及“依然给你所有权限，完成后发给我新的二维码”的明确实现授权

### 唯一目标

只在 native rebuild worktree 已保护的 R2–R6 合法 dirty 成果上，完成同一轮真实手机可用性收口：统一文字加下划线页眉、彻底禁止卡片左侧深色括号型点缀、修正窄屏按钮和资料页布局、压缩周/月历与班级详情上下文、增加只消费真实排课与记录数据的老师今日任务环、把五维评分新记录默认值置中，并把完成单个学员后的主动作改成继续点评本班学员或回到班级。完成最小自动验证、三档窄屏视觉检查、微信开发者工具编译和新 preview 后停在用户手机人工验收门，不自动接受、提交、打 tag、push、上传体验版或发布。

### Phase 0 基线事实

- 新 worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`；`codex/native-miniprogram-rebuild @ c4fe41453dfc667b719a567957dbd6cd767eb34b`。
- R6 现场为 31 个 tracked modified + 15 个 untracked，index 为空；全部属于待验收的 R2–R6 原生成果，必须原样保留并在其上小步追加。
- 非侵入式 tracked diff 备份：`/tmp/mp-rb-04-r6-before-r7.patch`，SHA-256 `2373c9a27902ff6398a7b44c14b3b28246dc9f1efb191b567d9960146c626203`；未执行 stash、stage、restore、reset、clean 或切分支。
- 受保护站点 `https://dance-2026.vip.cpolar.cn/` 与 `/api/health` 均为 HTTP 200；5001/8080/27017/cpolar PID 为 `23460 / 23561 / 1519 / 84839`。
- 原工作区 frontend/backend 无新增 diff；安全后端 worktree `codex/p0-backend-authz-boundary @ b28b3ce` clean。
- 本轮 6 张截图只证明真实手机视觉问题，不等同于业务验收；修正后仍必须由用户扫码复检。

### 允许修改与分批门禁

每一批只允许 2–5 个文件，且不得把聊天或截图自动扩大为后端、API 或产品路线变更：

1. 任务卡、公共页眉/卡片规则和 R7 静态守卫：`CURRENT-TASK.md`、`app.wxss`、`utils/card-preferences.js`、一个 R7 专项测试。
2. 首页与真实今日任务环：`pages/webview/index.js`、`pages/webview/index.wxml`、`pages/webview/index.wxss`、`components/progress-ring/index.js`、`components/progress-ring/index.wxml`、`components/progress-ring/index.wxss`，拆成不超过 5 文件的小批。
3. 班级列表、成长、我的和点评列表：对应页面的 `.wxml/.wxss`，每批 2–5 文件；仅调整视觉与已有字段呈现。
4. 班级详情与私教课堂内容：对应页面的 `.js/.wxml/.wxss`，每批 2–5 文件；保留 R5 自定义动作和现有 payload。
5. 学员训练记录：`pages/training-record/index.js`、`pages/training-record/index.wxml`、`pages/training-record/index.wxss`；默认置中只用于新记录，既有草稿/已保存分数不得覆盖。
6. 清单、专项测试、三档视觉夹具与 preview 证据按每批 2–5 文件推进；二维码与截图保存在 Git 外。

### 禁止修改与保护边界

- 禁止修改 React frontend、backend、API、controller、schema、model、依赖、数据库结构、真实业务数据、cpolar、域名、AppID、Secret 或其他项目仓库。
- 禁止伪造老师今日任务、完成数、漏课班级或五维分数；进度环只能由今天真实排课与今天真实记录关联计算，读取失败时必须显示不可用而不是误报未完成。
- 禁止覆盖既有草稿和已保存评分；禁止删除保存后的服务器回读校验，只替换老师可见的下一步导航。
- 禁止回退 R5 自定义动作、系统动作保护、对象色名称 `ORPHEUS 青蓝`、紧凑班级卡或成长卡。
- 禁止 reset、clean、restore、stash、切分支、`git add .`、stage、commit、tag、push、体验版上传、审核、发布或写 `USER_ACCEPTED / ACCEPTED`。

### R7 验收矩阵与下一动作

1. 所有主要原生业务页页眉统一为“文字 + 下划线”；所有卡片均不得出现左侧深色括号型边线。
2. `ORPHEUS 青蓝` 名称完整保留且配色工具窄屏不截断；“我的”的家长文案风格单行显示，原生功能列表统一为全宽行式布局。
3. 月历开关靠右、只显示小图标；本周日期格删除“今天”文字，只以日期高亮并保留排课 marker。
4. 班课与私教“具体动作”不得重叠；训练方向、课后评价和班级详情底部按钮文字水平/垂直居中且尺寸一致。
5. “复制班级群文案 / 更新班级记录”横排；“班级记录已就绪”按钮右置并保持窄屏可换行。
6. 老师今日任务环使用今天真实班课/私教排课与记录计算；有遗漏时列出待记录对象，全部完成时呈现闭合高亮/静态泛光且同时提供文字状态。
7. 新建班课/私教五维评分默认 `50` 居中；上节课四个教学记忆框不越界；旧草稿与已保存值保持原值。
8. 单个学生保存且服务器回读成功后，不再以“查看回读”为主动作，改为“继续点评本班学员”和“回到班级”；回读失败时仍保留重试保护。
9. R7 实现已完成：公共页眉统一为文字加青蓝下划线；卡片左侧深色边线已从共享规则与页面样式移除；窄屏配色、资料页、周/月历、班课/私教动作、班级详情底部操作、五维默认值、教学记忆四格及保存后双导航均按本任务矩阵收口。首页新增的“老师今日任务”只读取当天班课/私教排课与对应报告，关联不唯一或接口失败时安全降级，不把未知伪报为漏课。
10. 自动证据通过：R7 专项 `14/14`、ORPHEUS 专项 `27/27`、原生页面 `9/9`、核心链 `71/71`、草稿重新生成 `26/26`、课前教学记忆 `19/19`，以及日历/颜色、私教、五维滑杆/草稿、自定义动作、全部 JavaScript 语法、运行时 JSON 与 `git diff --check`。320 / 375 / 430 三档 synthetic 夹具已人工视觉检查，只作为布局证据，不替代真实手机验收。
11. 微信开发者工具于 `2026-07-15 22:06 +0800` 对正确 native rebuild 项目重新编译并成功生成 preview；Problems 为 `0`，代码包 `347 KB`，二维码将于 `22:31` 失效。preview 触发的一条 WeChatLib `Error: timeout` 为工具内部栈且 Problems 仍为 `0`；清空历史控制台后调试面板为 `0 errors / 0 warnings`。二维码截图 SHA-256 为 `e92b8ed92713450c01a5bcd2d3743898d34e17a3501cfc87e1b2f03729bd1b2c`，原生运行时代码指纹为 `172346acc18e3a9a24e79876bfed516b3c80002557b1fec475416912bf67884a`。
12. 当前下一动作仅为用户扫描 R7 preview，按 `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md` 的 R7 十项优先复检；状态保持 `WAITING_MANUAL_TEST`。收到用户明确“验收通过”前不得进入 accepted、commit、tag、push、体验版上传、审核或发布。

---

## 当前执行任务：MP-RB-04-R6-ORPHEUS-UI-SYSTEM

### 任务身份

- 人话任务名：统一 ORPHEUS Class 原生小程序整体视觉语言
- 当前状态：`WAITING_MANUAL_TEST`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`c4fe41453dfc667b719a567957dbd6cd767eb34b`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-15`
- 授权来源：用户提供的 R6 完整目标书、ORPHEUS Class V3.1 品牌规范图与冻结头像附件

### 唯一目标

只在 native rebuild worktree 的现有 R5 合法 dirty 成果上，建立克制、可维护、功能语义明确的 ORPHEUS Class 原生视觉系统；统一 token、对象色板、卡片、按钮、文字、日历 marker 与必要的真实数据进度表达，保留 R5 自定义动作、按钮居中、紧凑班级卡和紧凑成长卡，不改变 backend/API/schema/依赖/真实数据。完成自动验证、DevTools 构建和新 preview 后停在用户手机人工验收门，不自动接受、提交、打 tag、push、上传体验版或发布。

### Phase 0 基线事实

- 新 worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`；`codex/native-miniprogram-rebuild @ c4fe41453dfc667b719a567957dbd6cd767eb34b`。
- R5 起始现场精确为 19 个 modified + 6 个 untracked，`git diff --check PASS`；这些均为合法 R2–R5 原生成果，index 为空。
- 非侵入式 tracked diff 备份：`/tmp/mp-rb-04-r5-before-r6.patch`，SHA-256 `266636459f4b425aac6c6adb94815acfe15b9eb301ba5b16bf40bf4360db2c03`；未执行 stash、stage、restore、reset 或清理。
- 受保护站点 `https://dance-2026.vip.cpolar.cn/` 与 `/api/health` 均为 HTTP 200；5001/8080/27017 PID 为 `23460 / 23561 / 1519`；cpolar PID `84839`。
- 原工作区 frontend/backend 无新增 diff；安全后端 worktree `codex/p0-backend-authz-boundary @ b28b3ce` clean。
- DevTools 起始事实为 Problems `0`、debugger `2 errors / 4 warnings`：已登出 Profile 401、既有 WeChatLib timeout；HarmonyOS getSystemInfo、关闭合法域名校验、teacher-request 合法域名提示、自动热重载。不得伪写成任务书预估的 `1 / 4`。
- 正式品牌事实源：Open Design `brand-identity-v4.html`，标题为 `V3.1 无光晕交付版`；冻结 SVG `orpheus-assets/A2_brand-teal.svg`，314 bytes，SHA-256 `dc5b23ec17477d28af7480dad67f1eaf256a8e9861c6a1ad8b38696227bebefe`；附件 180 PNG 与正式导出字节一致，SHA-256 `ef734b2140f236fda3cceb46fc5459f40358fd67dc885d0b50ad0ff71376fd1d`。

### 允许修改与分批门禁

1. 任务卡与设计基础（5 文件）：`CURRENT-TASK.md`、`app.wxss`、`utils/orpheus-ui.js`、`utils/card-preferences.js`、`scripts/test-native-calendar-colors.js`。
2. 冻结品牌交付件与登录/品牌展示（2–5 文件）：只允许字节一致的正式 SVG/PNG 与其原生引用页面。
3. 首页/日历、班级/学员、私教/动作、点评/成长/我的按每批 2–5 个文件推进；页面只消费公共 token 与现有业务数据。
4. 必要进度组件、禁止模式守卫、三档视觉夹具、清单和 preview 继续按每批 2–5 个文件推进；二维码与截图保存在 Git 外。

### 禁止修改与保护边界

- 禁止修改 React frontend、backend、API、controller、schema、model、依赖、数据库结构、真实业务数据、cpolar、域名、AppID、Secret 或其他项目仓库。
- 禁止修改冻结 SVG path、开口、节点、比例和颜色；禁止制作品牌变体、光晕、Logo 动画或把 Logo 复制到业务卡片。
- 禁止回退 R5 自定义动作、系统动作保护、按钮居中、班级三按钮横排和成长紧凑卡片。
- 禁止 reset、clean、restore、stash、切分支、`git add .`、stage、commit、tag、push、体验版上传、审核、发布或写 `USER_ACCEPTED / ACCEPTED`。
- 视觉统一不得伪造课程、进度、成长分数或数据节点；涉及 API/数据源的私教日历缺陷必须保留为独立问题。

### 当前执行计划与下一动作

1. 已完成公共视觉 token、7 色安全对象色板、旧偏好迁移、冻结品牌资产接入，以及首页/周月历/班级/私教/点评/成长/我的页面的 R6 视觉统一；R5 自定义动作、按钮居中、班级三按钮横排和成长紧凑卡片均保留。
2. 已新增只消费真实 `completedCount / studentCards.length` 的共享进度环；总数为 0 时隐藏，只有真实完成态才允许出现 Coral 成功点。品牌图形只出现在登录页和“关于 ORPHEUS Class”。
3. 自动证据当前通过：ORPHEUS 专项 `27/27`、原生页面 `9/9`、核心链 `71/71`、自定义动作、日历/颜色、全部 JavaScript 语法、运行时 JSON 和 `git diff --check`。视觉夹具为显式 synthetic 数据，只用于三档宽度布局质检，不冒充 staging 业务数据或手机验收。
4. 微信开发者工具已完成 R6 编译，Problems 为 `0`；登录与 Bearer Profile 的 staging 只读接口均返回 `200`。自动化输入未形成可稳定复用的模拟器登录态，因此真实业务页证据继续由用户手机扫码完成，不注入 Token、不执行业务写入。
5. R6 preview 已于 `2026-07-15 16:09 +0800` 刷新，开发者工具报告代码包 `334 KB`，二维码将于 `16:34` 失效；二维码截图 SHA-256 为 `559c5b58c0d8110521000b97c1d9bbb33dcb66d8dce4d6a59faf9db4bc679ed9`，原生运行时代码指纹为 `dd5f8409d4d36d23a480043363eed789846fa88c6b7c6bfea4f45f472670fac1`。下一动作仅为扫描 R6 preview，按 `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md` 优先检查 R6 视觉规则。收到用户明确“验收通过”前保持 `WAITING_MANUAL_TEST`；不得 commit、tag、push、上传体验版、审核或发布。

---

## 当前执行任务：MP-RB-04-R5-COMPACT-CARDS-CUSTOM-ACTIONS

### 任务身份

- 人话任务名：恢复班课/私教自定义动作，并压缩班级与成长卡片
- 当前状态：`WAITING_MANUAL_TEST`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`c4fe41453dfc667b719a567957dbd6cd767eb34b`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-15`

### 唯一目标

保持 R2-R4 已验证的 staging 数据链、老师权限、草稿、课堂内容 payload、月历和配色规则不变，完成本轮三项同一视觉可用性闭环：班课与私教的“具体动作”均恢复老师本机自定义动作的新增/删除；修正相关按钮文字的水平与垂直居中；把“我的班级”三个工具按钮稳定为同一横排，并通过日期与详情入口重新排布压缩“成长”卡片高度。完成最小自动验证和微信 preview 后，仅交用户真机复检，不自动升级为验收通过。

### 实现授权与设计规则

- 用户明确指出旧版本已有“自定义/删除自定义”并要求本轮恢复，同时要求班级、成长卡片以老师愿意使用、首屏易读和操作方便为准；本轮截图与补充文字构成实现授权。
- 自定义动作仅保存在当前老师本机，按训练方向/舞种/类别隔离；新增后自动加入本节课，删除只允许删除自定义动作，系统预置动作不可删除。
- 自定义动作继续复用既有课堂内容 payload，不新增后端、API 或 schema；班课与私教共享同一老师本机动作库。
- 所有核心触控按钮保持至少 `88rpx`，文字明确水平/垂直居中；删除动作有文字与颜色双重提示，不只依赖颜色。

### 允许修改与分批顺序

1. 自定义动作公共能力与班课接入（5 文件）：`CURRENT-TASK.md`、`utils/custom-course-actions.js`、`pages/class-detail/index.js`、`pages/class-detail/index.wxml`、`pages/class-detail/index.wxss`。
2. 私教接入（4 文件）：`CURRENT-TASK.md`、`pages/private-lessons/index.js`、`pages/private-lessons/index.wxml`、`pages/private-lessons/index.wxss`。
3. 卡片压缩（4 文件）：`CURRENT-TASK.md`、`pages/classes/index.wxss`、`pages/growth/index.wxml`、`pages/growth/index.wxss`。
4. 守卫、专项测试与交接（2-5 文件）：`CURRENT-TASK.md`、`scripts/validate-native-core-chain.js`、一个自定义动作专项测试、`NATIVE_REAL_DEVICE_TEST_CHECKLIST.md`；二维码保存在 Git 外。

### 禁止修改与保护边界

- 禁止修改后端、API、schema、依赖、AppID、staging 配置、Secret、课堂内容正式预置词表和既有写入契约。
- 禁止删除系统预置动作；禁止把老师本机自定义动作写入其他老师空间或后端。
- 禁止触碰历史主工作区、受保护本机服务和旧公网链路。
- 禁止 commit、tag、push、上传体验版、审核或发布；自动检查、compile 和 preview 不得冒充用户手机验收。

### R5 实施与独立质检结果

1. 新增老师本机自定义课堂动作库：按老师 ID、训练方向、舞种和训练类别隔离；班课与私教共用同一来源。动作名限制 2–12 字，自动去空格、去重，且不允许与系统预置动作重名。
2. 班课和私教“具体动作”下方均增加“＋ 自定义 / 删除自定义”。新增动作后自动加入本节课；删除模式只把自定义项变成明确的红色文字删除按钮，系统预置动作不可删除；删除前需二次确认。
3. 已保存记录中的自定义动作按方向、舞种、类别和名称做语义匹配，避免保存回读后出现未选中或重复选择；私教新增/删除仍立即写入本节 schedule 隔离的本地草稿，班课仍只在用户明确保存记录时写后端。
4. 两条课堂内容链的动作、工具、输入、取消和确认按钮均使用有界两列 Flex、至少 `88rpx` 触控高度，并明确水平/垂直居中；删除同时使用文字和颜色提示。
5. “我的班级”卡片减少上下留白，配色、删除班级、设置/编辑排课稳定为同一横排三等分按钮；每个按钮保持至少 `88rpx` 并居中，卡片不再因工具按钮纵向堆叠而过度拉长。
6. “成长”卡片收紧头像、间距与内边距；日期固定右上并限制宽度，摘要与“查看完整记录”合并为同一底部行，未展开摘要最多两行，展开后恢复完整文本。
7. 自动证据：自定义动作专项通过老师/舞种/类别隔离、新增、去重、长度与删除；原生页面 `9/9`；核心链 `71/71`；草稿重新生成 `26/26`；日历/颜色、私教、五维滑杆/草稿专项均通过；全部 JavaScript `node --check` 与 `git diff --check` 通过；staging health 返回 `status=ok / environment=staging`。
8. 微信开发者工具 CLI 登录有效并成功生成 R5 preview，代码包 `298001 bytes`。来源为 `c4fe41453dfc667b719a567957dbd6cd767eb34b + MP-RB-04-R2/R3/R4/R5 未提交工作树`；包含未跟踪文件内容、排除 DevTools 本机配置的原生运行时代码指纹为 `eafb67c9573ccd72e746a8c15ae1a269de68f1e95cbfcad7d8a096660971d237`。二维码：`/Users/wanghao/.codex/visualizations/2026/07/15/019f6402-be0b-7bd3-ac3e-80bcab58ff7d/native-preview-r5-20260715-rc6-c4fe414-dirty/preview-r5.png`；本轮刷新后 SHA-256 `16c1740170053790e0938e3d91ff7be230c06ef445d8e0a8a2311e054ff5bd1a`。
9. 当前未 commit、未 tag、未 push、未上传体验版、未审核、未发布；自动检查与 preview 不代表手机视觉/交互验收，下一动作仅为用户扫描 R5 二维码复检，状态保持 `WAITING_MANUAL_TEST`。

---

## 任务身份

- 任务编号：`MP-RB-04-R4-CONTENT-BUTTON-LAYOUT-REPAIR`
- 人话任务名：根据第四轮真机截图修正班课/私教内容按钮重叠并统一私教排版
- 当前状态：`WAITING_MANUAL_TEST`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`c4fe41453dfc667b719a567957dbd6cd767eb34b`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-15`

## 唯一目标

保持 R2/R3 已成立的业务逻辑、月历、配色、JWT、草稿与 staging API 契约不变，只修正第四轮三张真实手机截图证明的两个共性问题：班课和私教“三段式课堂内容”按钮在真机继续发生横向重叠、截断与越界；私教列表及私教记录页的按钮宽度、字号和文字水平/垂直居中未与其他原生页面规则一致。Codex 必须把两条课堂内容链统一为有明确宽度上限的 Flex 布局，统一私教按钮排版，完成静态守卫、微信开发者工具自检并生成新 preview 后，再交用户手机复检；最终仍停在 `WAITING_MANUAL_TEST`。

## R4 用户真机结论与实现确认

- 用户明确反馈：`私教课和正常课程的按钮都是堆叠严重`，并要求私教课按钮和字体大小、居中方式按其他原生界面规则执行；三张 `2026-07-15 14:12–14:13` 真机截图构成本轮实现授权。
- 截图证明班课和私教共同使用的 `Grid + minmax()` 以及横向 `scroll-view + inline-flex` 在真实微信环境中继续失效：训练方向、细分项目和具体动作均出现按钮重叠或右侧截断。
- 私教列表截图证明 `width: 100%` 的小程序原生 `button` 未稳定拉伸，新增排课和进入记录只占约半幅；三个工具按钮虽然等宽，但文字贴近顶部，没有垂直居中。
- 本轮按移动端紧凑宽度规则处理：训练方向稳定三列，细分项目和具体动作稳定两列；按钮最小触控高度不低于 `88rpx`，文字与图标水平、垂直居中，不依赖 Grid 或横向滚动。

## R4 允许修改与分批顺序

1. 真机布局修正（5 文件）：`CURRENT-TASK.md`、`pages/class-detail/index.wxml`、`pages/class-detail/index.wxss`、`pages/private-lessons/index.wxml`、`pages/private-lessons/index.wxss`。
2. 守卫与交接（3 文件）：`CURRENT-TASK.md`、`scripts/validate-native-core-chain.js`、`NATIVE_REAL_DEVICE_TEST_CHECKLIST.md`；二维码保存在 Git 外。

## R4 禁止修改与保护边界

- 禁止修改任何 `.js` 业务逻辑、课堂内容数据、选择状态、排课/报告 payload、后端、API、schema、依赖、AppID、staging 配置或 Secret。
- 禁止用 `display: grid`、`minmax()`、横向滚动或未受限的 `inline-flex` 承担班课/私教课堂内容按钮的核心布局。
- 禁止 commit、tag、push、上传体验版、审核或发布；自动检查和 DevTools compile 不得冒充用户手机验收。

## R4 当前实施结果

1. 班课与私教的训练方向已统一为受限三列 Flex；舞种、训练类别和具体动作已统一为受限两列 Flex。两条链均已移除课堂内容按钮的 Grid、`minmax()`、横向 `scroll-view` 与 `inline-flex` 核心布局。
2. 所有课堂内容按钮明确设置 `box-sizing`、固定列宽、最小 `88rpx` 触控高度、水平/垂直居中和容器溢出保护；具体动作的加号/勾选与文字作为一个整体居中。
3. 私教页标题字号已与班级详情主标题规则对齐；新增排课和进入记录改为容器拉伸的自动宽度按钮，避免小程序原生 `button` 对百分比宽度的真机退化。主按钮、工具按钮、详情按钮和表单按钮均明确设置水平/垂直居中。
4. 当前仅修改 WXML/WXSS 和静态守卫；未修改任何 JS 业务逻辑、后端、API、schema、依赖或数据契约。
5. 自动证据：原生页面 `PASS 9 pages`；核心链 `PASS 68/68`；日历/颜色、私教、草稿重新生成 `26/26` 专项均 `PASS`；`git diff --check PASS`；staging health 返回 `status=ok / environment=staging`。
6. 微信开发者工具已重新编译正确原生项目，构建日志显示 `analyzing codes success`，Problems 为 `0`；未登录模拟器只能证明登录页和编译状态，不能代替用户手机对班课/私教业务页的最终视觉验收。
7. R4 preview 来源：`c4fe41453dfc667b719a567957dbd6cd767eb34b + MP-RB-04-R2/R3/R4 未提交工作树`；包含未跟踪文件内容的工作树指纹为 `892e3eead9a9ca0b563a0832ada9bd31ba1e194b263e11b922f3be300c6e0cce`；代码包 `278939 bytes`。二维码：`/Users/wanghao/.codex/visualizations/2026/07/15/019f6402-be0b-7bd3-ac3e-80bcab58ff7d/native-preview-r4-20260715-rc5-c4fe414-dirty/preview-r4.png`；SHA-256 `91932080937b158d3ed7d84e4b78910deb3a77292c8647034d94080942179fc4`。
8. 本轮未 commit、未 tag、未 push、未上传体验版、未审核、未发布；下一动作仅为用户扫描 R4 二维码，优先复检班课/私教三段式按钮及私教页全部按钮的宽度、字号和居中。收到明确“验收通过”前保持 `WAITING_MANUAL_TEST`。

## R3 用户真机结论与实现确认

- 用户明确反馈：`1.月历依然显示问题 2.私教课界面文字，按钮UI偏移问题 3.选择颜色按钮大小`，并要求修好后由 Codex 自己跑一遍检查，再交用户检查；这构成本轮实现和自检授权。
- 截图 1 证明月历的 `grid-template-columns: repeat(... minmax())` 在真实微信环境未形成稳定 7 列，日期按钮退化成大面积错位块。
- 截图 2 证明私教页头说明被右侧“新增排课”挤压换行，记录按钮宽度未占满卡片，底部三个操作按钮宽度和基线不稳定。
- 截图 3 证明颜色选项的三列 Grid 在真机发生横向越界；班级和学员页面复用了相同布局写法，必须一并改为有明确宽度上限的两列 Flex。
- 本轮不改任何 JS 业务逻辑、后端、API、schema、React frontend、依赖、AppID、staging Secret 或服务器；不把自动检查冒充手机验收。

## R3 允许修改与分批顺序

1. 真机布局修正（5 文件）：`CURRENT-TASK.md`、`pages/webview/index.wxml`、`pages/webview/index.wxss`、`pages/private-lessons/index.wxml`、`pages/private-lessons/index.wxss`。
2. 颜色按钮一致性与守卫（3 文件）：`pages/classes/index.wxss`、`pages/class-detail/index.wxss`、`scripts/validate-native-core-chain.js`。
3. 自检与交接（2–4 文件）：`CURRENT-TASK.md`、`NATIVE_REAL_DEVICE_TEST_CHECKLIST.md`，以及确有必要时更新一个既有专项脚本；二维码继续保存在 Git 外。

## R3 禁止修改与保护边界

- 禁止改变三段式业务数据、私教/班课写入边界、Teacher JWT、school/teacher/student/schedule 所有权、报告幂等、五维范围、草稿键的课次隔离。
- 禁止把本机颜色偏好写入后端或混入排课/成长报告 payload；禁止用颜色替代“班课/私教/今天/选中”文字和形状。
- 禁止触碰历史主工作区和受保护本机 `5001 / 8080 / 27017`；禁止启动旧 cpolar、localhost 或 synthetic Base URL。
- 禁止提交 `project.private.config.json`、二维码、Secret、Token、密码、私钥、Mongo URI、AppSecret 或公网 IP。
- 禁止 `git add .`、`git add -A`、commit、tag、push、上传体验版、微信审核和正式发布；若需要 commit，必须另行获得明确授权。

- 禁止修改本轮所有 `.js` 业务页面、颜色偏好存储、排课/报告 payload、路由和数据刷新逻辑；本轮仅处理 WXML/WXSS 布局与静态守卫。
- 禁止继续使用已在真机截图中失效的 `grid-template-columns: repeat(... minmax())` 承担月历或颜色选择按钮的核心布局。

## R3 实施与独立质检结果

1. 首页月历已改为固定七列 Flex：每格宽度与 `flex-basis` 均为 `14.285714%`，42 个日期格继续保持 6 周；月份标题禁止换行，上一月/下一月按钮占用受限，日期内容与标记禁止撑破格子。
2. 私教页头改为纵向稳定布局，“＋ 新增排课”“进入本节私教记录”均占满卡片可用宽度；三个次级操作等宽且最小高度为 `88rpx`，不再由文字长度决定按钮宽度。
3. 班级、学员、私教三处配色面板统一改为两列 Flex；每个选项宽 `48.5%`、最小高度 `88rpx`，容器限制为卡片宽度并裁切异常溢出。颜色名称与选中勾继续保留，颜色仍只存本机偏好。
4. 静态守卫已新增三项真机布局约束：七列月历、私教全宽操作区、三处两列配色面板。原生页面 `PASS 9 pages`；核心链 `PASS 67/67`；日历/颜色、五维滑杆/草稿、私教、草稿重新生成 `26/26` 专项均 `PASS`；全部 JavaScript `node --check PASS`、运行时 JSON `PASS 12`、`git diff --check PASS`。
5. 微信开发者工具已重新编译正确原生项目，Problems 为 `0`；CLI preview 成功，代码包 `278201 bytes`。当前没有可安全复用的已登录模拟器业务会话，因此自动守卫和登录页 compile 不能替代用户手机对月历、私教页及三处配色面板的最终视觉验收。
6. 新 preview 来源：`c4fe41453dfc667b719a567957dbd6cd767eb34b + MP-RB-04-R2/R3 未提交工作树`；包含未跟踪文件内容的工作树指纹为 `a84e772c7e325aece661c55f8266f4b9e2af648647e5415b6a94c6f01afe9f7c`。二维码：`/Users/wanghao/.codex/visualizations/2026/07/15/019f6402-be0b-7bd3-ac3e-80bcab58ff7d/native-preview-r3-20260715-rc4-c4fe414-dirty/preview-r3.png`；SHA-256 `5471a0677f7d8731c4a62bc5970d460515d6f1dd3951445af7f06f43b1549543`。
7. 本轮未 commit、未 tag、未 push、未上传体验版、未审核、未发布；状态仅为 `WAITING_MANUAL_TEST`，不代表 `ACCEPTED`。

## 实施与独立质检结果

1. 新增老师本机卡片配色偏好：按老师 ID + `class/private/student` + 对象 ID 隔离，提供 6 个带文字名称与选中勾的低饱和配色；班级详情、学员列表、私教列表和首页统一消费同一偏好。配色不写后端，也不进入排课或报告 payload。
2. 首页月历保持固定 6 周、42 个唯一日期格；今天、选中日和外月日期使用文字/边框/明暗层级，班课使用圆点、私教使用短条并保留“班课/私教”文字与数量，同日两类课程可以同时出现。
3. 首页增加 `onShow` 刷新：从私教页新建、编辑或删除排课后返回首页，会重新读取本人私教排课并刷新周历、月历、所选日期列表和数量；ISO 日期也先归一为 `YYYY-MM-DD` 再匹配。
4. 班课与私教的三段式业务数据和选择逻辑未改变；界面改为“1 训练方向 → 2 细分项目 → 3 具体动作”的渐进层级，并显示当前路径、已选状态、勾选与汇总。
5. 私教主操作已分级为“＋ 新增排课 / 进入本节私教记录 / 查看成长记录”，增加主按钮高度、对比、阴影和按压反馈；编辑、删除继续保持次级工具动作。
6. 自动证据：原生页面 `PASS 9 pages`；核心链 `PASS 64/64`；五维滑杆/草稿、私教专项、草稿重新生成 `26/26` 和新日历/颜色专项均 `PASS`；全部 JavaScript `node --check PASS`、运行时 JSON `PASS 10`、敏感信息/localhost/旧域名扫描无命中、`git diff --check PASS`。
7. 微信开发者工具已打开正确原生项目，当前 compile 的 Problems 为 `0`；未把历史 `12:57 timeout` 或既有选择器 warning 当作新错误。当前没有可安全复用的已登录模拟器会话，因此月历和私教同步的最终视觉与交互证据仍必须来自用户真实手机，不得由静态守卫代替。
8. 新 preview 已生成：来源为 `c4fe41453dfc667b719a567957dbd6cd767eb34b + MP-RB-04-R2 未提交工作树`，代码差异指纹 `ab3fe3f5fe34566c83e6d5147a14e5321979bdfc465688ed366f11ada75cef63`，包大小 `276674 bytes`。二维码：`/Users/wanghao/.codex/visualizations/2026/07/15/019f6402-be0b-7bd3-ac3e-80bcab58ff7d/native-preview-r2-20260715-134529-c4fe414-dirty/preview-r2.png`，SHA-256 `6ea76ed81274e24e559a4666bb353e8e3be50d91bdac5d722ee8715a9fd61300`。
9. 本轮未 commit、未 tag、未 push、未上传体验版、未审核、未发布；用户上一轮结论仍是“暂不验收通过”，本轮不得写成 `ACCEPTED`。

## 修复前审计事实与下一动作

1. 修复前首页只在 `onLoad/restoreSession` 读取私教排课，没有 `onShow` 刷新；从私教页创建或编辑后切回首页会继续使用旧 `privateSchedules`，这直接解释了周历、月历和列表不显示新排课。
2. 修复前班级、学员和私教颜色均由固定哈希或单一常量生成，没有老师可操作的颜色入口，也没有跨页面统一偏好源。
3. 修复前月历虽有 42 个日期格，但标记只有无标签圆点；班课/私教同日时只靠颜色区分，外月日期、选中日期、今天与下方课程列表的层级不够清楚。
4. 修复前班级和私教页面同时平铺一级分支、舞种、类别和动作按钮；逻辑正确，但没有步骤标题、当前路径与渐进分组。
5. 下一动作：用户扫描 R3 新二维码，优先按 `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md` 的 R3 三项复检确认月历、私教页对齐和三处配色按钮尺寸；通过后再按完整清单复核业务主链。请回报“验收通过”，或提供失败步骤、页面、可见现象和发生时间。在收到明确通过前，状态保持 `WAITING_MANUAL_TEST`。

# 前序候选档案：MP-RB-04-NATIVE-PRODUCT-COMPLETION-PRIVATE-LESSON

## 任务身份

- 任务编号：`MP-RB-04-NATIVE-PRODUCT-COMPLETION-PRIVATE-LESSON`
- 人话任务名：修正首轮真机问题，把原生小程序完善到可人工验收，并实装私教课完整闭环
- 当前状态：`WAITING_MANUAL_TEST`
- 目标状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`92d154a5de5d8fd5b994b8743be9216edcc63fb7`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-15`

## 唯一目标

在保持已验证数据绑定、草稿、回读、防重复、安全权限与 staging HTTPS 链不回归的前提下，一次完成首轮真机反馈中的 11 项产品修正、班级课次正确录入顺序、五维滑杆、课堂动作选择、统一顶部导航、日历展开收起、卡片视觉与移动端适配，并优先复用现有网页端和后端正式业务事实接入私教课老师端最小真实闭环；完成自动守卫、真实 staging、微信 compile/preview、候选扫描和二维码后，只停在 `WAITING_MANUAL_TEST`。

## 当前 Phase 0 门禁与允许操作

- 本阶段只读审计原生 7 个页面、相关组件与验证脚本；只读审计网页端、后端和历史文档中的动作选择、私教排课/审核/报告、API、权限和存储契约。
- 本阶段仓库内只允许修改本文件，用于建立和收紧后续每批 2–5 个文件的明确清单。
- 原生业务写入仅允许发生在 `/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`。
- 后端如确有极小必要缺口，只允许在 `/Users/wanghao/Documents/舞蹈老师教务系统-backend-authz` 另立 2–5 文件批次，并独立验证、独立 commit；Phase 0 不修改后端。
- 历史主工作区 `/Users/wanghao/Documents/舞蹈老师教务系统` 保持只读，保留既有 10 项 unstaged 与空 index。

## 禁止修改与保护边界

- 禁止推翻已验证的数据链，禁止重新设计后端权限、另起重复 API/schema、复用其他项目 CloudBase/数据库或降低老师与学校隔离。
- 禁止修改历史主工作区；禁止触碰受保护本机 `5001 / 8080 / 27017`；禁止恢复 Mac cpolar、旧域名、localhost 或 synthetic Base URL。
- 禁止提交 `project.private.config.json`、二维码、Secret、Token、密码、私钥、Mongo URI、AppSecret、公网 IP 或 SSH 配置。
- 禁止 `git add .`、`git add -A`、amend、rebase、reset、restore、stash、force push、push、accepted tag、微信审核和正式发布。
- 编译、接口探测、自动守卫、preview 和用户真机验收互不替代；只有用户明确验收通过才可进入 `ACCEPTED`。

## 已完成门禁事实

- Native worktree：`codex/native-miniprogram-rebuild @ 92d154a5de5d8fd5b994b8743be9216edcc63fb7`，clean、空 index。
- 安全后端 worktree：`codex/p0-backend-authz-boundary @ c924c77b2422c9133a5b6a6849782c8014bd8966`，clean、空 index。
- 历史主工作区：`codex/phase-2-parent-safe-api @ ad23a392aa6f`，原有 10 项 unstaged、空 index，本轮未触碰。
- 用户本轮目标文本已经构成实现、验证、分批 commit 与生成 preview 的明确授权；不授权 push、tag、审核或发布。

## 当前执行阶段与下一动作

1. Phase 0 只读审计已完成：当前原生为 7 页；首页只合并固定班课且周历不能展开；班级页在班级记录前和记录后各有学员点评入口；学员五维仍为手写数字；个人页私教入口仍是“安全迁移中”占位。
2. 网页端正式课堂内容事实为拉丁舞（恰恰、伦巴、桑巴、斗牛、牛仔）／舞蹈基础（含节奏感、协调性、身体控制等）／`素质训练` 三分支；现有班级记录 API 已支持 `danceTypes / actions / trainingFocus / fitnessItems`，无需复制知识库或新增动作 schema。
3. 现有后端私教排课/报告 CRUD、JWT Teacher、本人 schedule、school 隔离已存在；但私教报告只有 3 个 1–5 评分且无课堂内容快照。本轮先在安全后端 worktree 执行独立 4 文件最小契约批次，增加可选课堂内容、五维 0–100 与同一排课幂等保存；不新增路由。
4. 后端批次验证并 commit 后，原生按每批 2–5 文件依次进入：首页日历/统一导航；独立学员选择；班级动作与正确顺序；学员五维滑杆/草稿；私教详情与报告；课表/成长/个人私教接入；自动守卫与预览。

## 已完成原生批次 1

- Commit：`2d8c6c0 feat: add expandable native schedule calendar`
- 结果：首页无功能胶囊已删除；周历按所选日期定位；6 周月历可展开/收起、切换前后月并选日；原生页面 `PASS 7`、核心守卫 `PASS 53/53`。

## 已完成原生批次 2

- Commit：`89dce6e style: restore native class card hierarchy`
- 结果：班级主 Tab 重复“课表”入口已删除；班级卡片已有稳定浅色底、边框层级与点击态；原生页面 `PASS 7`、核心守卫 `PASS 53/53`。

## 已完成原生批次 3

- Commit：`a60dca1 style: unify native tab page hierarchy`
- 结果：成长与个人主 Tab 重复“课表”入口已删除；成长卡已有稳定浅色底、边框层级与点击态；原生页面 `PASS 7`、核心守卫 `PASS 53/53`。

## 已完成原生批次 4

- Commit：`1825c44 feat: add native student review step`
- 结果：独立学员选择页已建立，后端核对班级记录后显示班级、课次、已/未点评人数与个人状态，返回时刷新；原生页面 `PASS 8`、核心守卫 `PASS 53/53`。

## 当前原生批次 5（5 文件）

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/utils/lesson-content.js`
- `miniprogram-webview-shell/pages/class-detail/index.js`
- `miniprogram-webview-shell/pages/class-detail/index.wxml`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`

目标：按网页端已冻结术语实装拉丁舞／舞蹈基础／素质训练动作按钮；班级课次严格改为“教学提醒 → 班级记录/课堂内容 → 保存 → 下一步点评学员”；删除记录前与记录后的重复点评入口，并保持现有后端 `danceTypes/actions/trainingFocus/fitnessItems` 契约与回显。同步把旧静态守卫迁移为验证独立学员页的后端状态回读。

下一批已限定为 5 文件：`class-detail/index.wxss`、`training-record/index.js`、`training-record/index.wxml`、`training-record/index.wxss`、新的滑杆/草稿专项脚本；目标为动作区移动样式、保存按钮不出界、五维滑杆和本地草稿恢复。

## 已完成原生批次 5 与 6

- `48f9b24 feat: enforce class record before student reviews`：课堂动作按钮与正式顺序；独立学员页守卫替代旧重复入口守卫。
- `fa792c1 feat: add native score sliders and drafts`：动作区移动样式、保存按钮不出界、五维滑杆、精确课次本地草稿；专项 `PASS`，原生页面 `PASS 8`、核心守卫 `PASS 53/53`。

## 当前原生批次 7（5 文件）

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/private-lessons/index.js`
- `miniprogram-webview-shell/pages/private-lessons/index.wxml`
- `miniprogram-webview-shell/pages/private-lessons/index.wxss`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`

目标：创建老师端私教排课列表、本人班级学生排课 CRUD、单学员私教详情、上次私教提醒、课堂内容按钮、五维滑杆、观察/目标/家长反馈、精确 schedule 草稿和报告保存/编辑；同步守卫 JWT 路由、本人 schedule 和私教/班级隔离。本批不注册页面、不接主导航，避免未验证页面成为正式入口。

## 已完成原生批次 7

- `df2e59e feat: add native private lesson workflow`：私教排课 CRUD、单学员课堂记录、上次提醒、动作/五维/草稿/报告保存与 Teacher Bearer 隔离守卫；原生页面 `PASS 8`、核心守卫 `PASS 55/55`。

## 当前原生批次 8（5 文件）

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/app.json`
- `miniprogram-webview-shell/pages/webview/index.js`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/profile/index.js`

目标：只在私教页静态守卫通过后注册正式页面；把本人私教排课合并进首页周/月日历和当天课程卡，并让“我的”页私教入口进入真实页面。班级课与私教课继续保持不同进入路径和写入边界。

## 已完成原生批次 8

- `dcaaa9a feat: connect private lessons to native home`：私教页正式注册；首页周历、月历、当天课程卡合并本人私教排课；“我的”私教入口不再显示占位提示。原生页面 `PASS 9`、核心守卫 `PASS 55/55`。

## 当前原生批次 9（5 文件）

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/growth/index.js`
- `miniprogram-webview-shell/pages/growth/index.wxml`
- `miniprogram-webview-shell/pages/growth/index.wxss`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`

目标：把本人私教报告作为明确标记的独立记录合并进成长页，回读动作、五维、观察、下次目标和家长摘要；私教记录只返回对应私教 schedule，普通班级成长记录继续按后端确认的 class lesson context 返回。

## 已完成原生批次 9

- `2aa1f79 feat: show private reports in native growth`：成长页合并本人私教报告，明确“私教”标记并回读动作、五维、观察、下次目标、家长摘要；私教只返回原 schedule，班级记录仍要求后端确认的课次上下文。原生页面 `PASS 9`、核心守卫 `PASS 56/56`。

## 当前原生批次 10（5 文件）

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/scripts/test-native-private-lesson.js`
- `miniprogram-webview-shell/pages/webview/index.json`
- `miniprogram-webview-shell/project.config.json`
- `miniprogram-webview-shell/README.md`

目标：新增私教 schedule/报告/五维零分/精确草稿隔离专项测试；清除旧 web-view spike 名称和说明，把项目元数据改为 staging 原生老师端候选，同时保留“不发布、不生产化、不写 secrets”的边界。

## 已完成原生批次 10

- `c0812cd test: protect native private lesson candidate`：私教专项验证覆盖 owned schedule、动作、五维零分、精确草稿、报告保存与班级进度隔离；旧 web-view 项目标题和说明已归一为 staging 原生候选。专项 `PASS`、原生页面 `PASS 9`、核心守卫 `PASS 56/56`。

## 当前原生批次 11（5 文件）

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/growth/index.js`
- `miniprogram-webview-shell/pages/profile/index.js`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`

目标：清除登录页最后一处 H5 遗留文案；避免成长卡重复显示“私教”；把本周私教排课计入“我的”教学统计，并用静态守卫锁定这些产品化细节。

## 已完成原生批次 11

- `4fe64c2 fix: finish native teacher product details`：登录页 H5 遗留文案已清理；成长卡不再重复显示“私教”；“我的”本周教学统计已计入本人私教排课；原生页面 `PASS 9`、核心守卫 `PASS 58/58`。

## 最终自动与 staging 证据

- Native 专项：五维滑杆/精确草稿 `PASS`，私教 schedule/报告/动作/五维零分/班级进度隔离 `PASS`，草稿重新生成 `26/26 PASS`；全部 JavaScript `node --check PASS`，运行时 JSON 解析 `PASS 10`。
- Backend 候选：`dee03b8` 补齐可选课堂内容、五维 0–100 与同一 schedule 幂等报告；`cdb9c95` 只把 8 条 Teacher 私教 schedule/report 路由升为 `SECURED_CORE`，`LessonSnapshots` 继续 fail-closed。静态 policy、课堂主链 `47/47` 和 ownership 专项均通过。
- Staging 运行候选：`cdb9c95-private-routes`；API、Nginx、MongoDB、cpolar 均为 active，公网与本机 health 均返回 `status=ok / environment=staging`。
- 真实 staging 私教探针：使用受保护 synthetic 测试账号完成排课创建、报告动作/五维（含零分）保存、回读、幂等更新、删除；最终复查无 `NATIVE_PRIVATE_SMOKE_` 临时数据残留。
- 微信开发者工具：正确原生项目重新打开，登录卡在 iPhone 12/13 模拟器视口内无横向溢出；Problems `0`。CLI preview 基于代码 commit `4fe64c2fb7f9` 成功，包大小 `247964 bytes`。
- 新 preview 二维码：`/Users/wanghao/.codex/visualizations/2026/07/15/019f6402-be0b-7bd3-ac3e-80bcab58ff7d/native-preview-20260715-131028-4fe64c2fb7f9/preview-4fe64c2fb7f9.png`；SHA-256 `cb1fd0380cf6500b24616c79c8a179eb96e4b71e6f1e29da1a39bf7a3060051d`。
- 历史主工作区仍为 `ad23a392aa6f`，保留原有 10 项 unstaged 与空 index，本轮未触碰。

## 明确下一动作

用户按 `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md` 扫描本候选二维码完成真实手机验收。当前只允许保持 `WAITING_MANUAL_TEST / READY_FOR_USER_REAL_DEVICE_TEST`；收到用户明确“验收通过”前，不得写 `ACCEPTED`、创建 accepted tag、上传体验版、审核、正式发布或 push。

## 人工验收与最终边界

- 最终必须生成新的 Git 外 preview 二维码并更新 `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md`。
- 最终状态只能写 `READY_FOR_USER_REAL_DEVICE_TEST / WAITING_MANUAL_TEST`。
- 不得自行写 `USER_REAL_DEVICE_ACCEPTED = YES`、`ACCEPTED_TAG = YES` 或 `PUBLIC_RELEASED = YES`。

# 前序任务档案：P0-MP-NATIVE-REAL-DEVICE-RELEASE-CANDIDATE-AUTONOMOUS-01

## 任务身份

- 任务编号：`P0-MP-NATIVE-REAL-DEVICE-RELEASE-CANDIDATE-AUTONOMOUS-01`
- 人话任务名：把已验收原生老师端推进到真实手机可扫码测试的 staging 候选版
- 当前状态：`WAITING_MANUAL_TEST`
- 目标状态：`WAITING_MANUAL_TEST`
- 基础设施子状态：`READY_FOR_USER_REAL_DEVICE_TEST / NEXT=USER_PHONE_ACCEPTANCE`
- Resolved Starting HEAD：`480a3dc44187c0e1eaa92fe1785444c0016b00e5`
- Branch：`codex/native-miniprogram-rebuild`
- 当前日期：`2026-07-15`

## 唯一目标

在不接触生产数据、不复用其他项目云环境、不降低安全边界的前提下，把控制台实际保留的专用测试域名 `https://dance-2026-staging.vip.cpolar.cn` 的 cpolar 隧道固定运行在阿里云杭州 staging 服务器，并指向服务器 Nginx `http://127.0.0.1:80`；只有 HTTPS `/api/health`、服务器归属和 Mac 独立性均验证通过，才把原生小程序 staging API Base URL 切换到该无路径 origin。AppID、preview 二维码、手机实机验收、审核与发布继续作为后续人工门禁。

## 当前批次允许修改与操作

- 仓库内仅允许修改 `CURRENT-TASK.md`、`NATIVE_REAL_DEVICE_TEST_CHECKLIST.md`、`miniprogram-webview-shell/project.config.json`、`miniprogram-webview-shell/utils/teacher-request.js`、`miniprogram-webview-shell/README.md`、`miniprogram-webview-shell/scripts/validate-native-core-chain.js`；每批只修改 2–5 个文件。
- 允许只读使用安全后端工作树 `/Users/wanghao/Documents/舞蹈老师教务系统-backend-authz` 的已验收提交 `c924c77b2422c9133a5b6a6849782c8014bd8966` 作为部署源。
- 允许通过本机安全 SSH 配置或阿里云远程连接操作已购买的杭州 staging 服务器。
- 允许在服务器创建非 root 部署用户、SSH 公钥认证、swap、防火墙、Node、Nginx、独立 MongoDB、systemd 服务及 root-only Secret 文件。
- 允许在域名未准备完成前，通过公网 IP 临时 HTTP 验证 `/api/health`。
- 允许仅为本任务在阿里云服务器安装 cpolar、使用本机既有安全凭据完成认证、建立 systemd 开机恢复服务，并把唯一 tunnel target 设为 `http://127.0.0.1:80`。

## 禁止修改与保护边界

- 禁止修改历史主工作区、安全后端工作树的 tracked 文件、Backend/API/schema/model 业务逻辑、React frontend、生产 DNS、生产数据和其他项目环境。
- 禁止复用“进阶训练日志”CloudBase、其他项目数据库或本机 `27017`；cpolar 仅允许使用本任务专用域名并且必须运行在阿里云服务器，不得依赖 Mac。
- MongoDB `27017` 不得公网暴露；后端业务端口只监听服务器 `127.0.0.1`；公网仅保留实际需要的 `22/80/443`。
- Secret、私钥、密码、公网 IP、JWT、Mongo URI、AppSecret 和 Token 不得写入仓库、commit、聊天、日志或截图。
- 禁止 `git add .`、`git add -A`、push、accepted tag、amend、rebase、reset、stash、restore、force push、微信审核和正式发布。
- 受保护本机 `5001 / 8080 / 27017` 不得停止、重启、替换或写入。
- 禁止继续使用旧地址 `https://dance-2026.vip.cpolar.cn`；禁止把“不校验合法域名”当作正式审核或发布方案。

## 当前事实

- 用户已确认阿里云轻量应用服务器购买完成：华东 1（杭州）、Ubuntu 24.04、2 vCPU / 2 GiB / 40 GiB ESSD、运行中、到期 `2027-07-15`。
- 公网 IPv4 已分配，但只允许从阿里云控制台或本机安全配置读取，不进入任务文档或聊天。
- 用户已确认 staging 域名改用 `https://dance-2026-staging.vip.cpolar.cn` 并授权把该舞蹈项目隧道迁移到阿里云；`2026-07-15` 用户进一步明确确认当前 `project.config.json` 中的 AppID 可用于本项目开发版测试，并授权启用正常域名校验与 compile/preview。
- Native worktree 启动时为 `codex/native-miniprogram-rebuild @ 480a3dc44187`，clean、空 index。
- 安全部署源为 `codex/p0-backend-authz-boundary @ c924c77b2422`，clean、空 index。
- 历史主工作区保持 `codex/phase-2-parent-safe-api @ ad23a392aa6f` 的既有 10 项 unstaged dirty，空 index，不得整理。

## Staging bootstrap 实际结果（2026-07-15）

- 已通过本机独立 Ed25519 私钥连接服务器；私钥和公网 IPv4 仅保存在本机 `~/.ssh` 的 `600` 权限文件中，未进入仓库、commit、聊天或服务器。
- 已创建非 root 部署用户 `danceapp`，禁用 root 与密码 SSH 登录，仅允许 `admin / danceapp` 公钥登录；SSH 配置校验和重连均通过。
- Ubuntu 系统包已更新；时区为 `Asia/Shanghai`；已配置并持久化 `2 GiB` swap，`vm.swappiness=10`；一次受控重启后无待重启、无失败 systemd 服务。
- UFW 默认拒绝入站，仅允许 `22 / 80 / 443`；当前实际公网监听为 `22 / 80`，`443` 仅预留且尚未监听。
- 已安装 Node.js `22.23.1`、npm `10.9.8`、MongoDB `8.0.26`、mongosh `2.9.2`、Nginx；未升级到 npm 提示的非必要新主版本。
- 独立 MongoDB 使用专用数据库与应用账号，认证已启用，只监听 `127.0.0.1:27017`，WiredTiger cache 上限为 `0.5 GiB`；应用认证成功，未认证数据库枚举被拒绝。
- 安全部署源固定为 `c924c77b2422`；部署 artifact 为 93 个 tracked 文件，不含真实 `.env`、本地环境文件、`node_modules` 或 Git 元数据；服务器 release 位于 `/opt/dance-school-staging/releases/c924c77`。
- staging API 由 `danceapp` 通过 systemd 运行并开机启用，只监听 `127.0.0.1:5103`；Nginx 在公网 `80` 反向代理 `/api/`，MongoDB 与 API 业务端口均未公网监听。
- 服务器直连 `http://127.0.0.1:5103/health`、Nginx 本机 `http://127.0.0.1/api/health`、真实公网 IP 临时 HTTP `/api/health` 均返回 HTTP `200` 与 `{"status":"ok","environment":"staging"}`。
- `ssh / nginx / mongod / dance-school-staging-api` 均为 active；MongoDB 与 API 均 enabled；Nginx 配置校验、`dpkg --audit`、最终 systemd failed 检查均通过。
- 最终内存约 `1.6 GiB`，可用约 `1.0 GiB`；swap 使用 `0 B / 2.0 GiB`。当前未创建额外云数据库、负载均衡、CDN 或证书计费资源；持续计费仍只有用户已购买的轻量应用服务器及其套餐外可能产生的流量。

## 当前执行阶段与下一动作

1. cpolar `3.3.12` 已安装到阿里云服务器；专用 systemd unit 和 root-only 配置已创建，目标固定为 `http://127.0.0.1:80`，配置权限为 `640 root:cpolar-staging`。
2. 精确 hostname `dance-2026.vip.staging.cpolar.cn` 启动失败：cpolar 返回账号当前套餐不允许 `hostname` 自定义域名；该地址公网为 cpolar `404 domain doesn't exist`，现有证书仅覆盖 `cpolar.cn / *.cpolar.cn`，无法覆盖该多级主机名。
3. 用户确认使用控制台实际保留域名 `https://dance-2026-staging.vip.cpolar.cn`。阿里云 cpolar 已通过账号认证，专用 systemd service 为 `active / enabled / Restart=on-failure`，唯一 target 为 `http://127.0.0.1:80`。
4. 在 Mac 舞蹈 cpolar PID `24747` 仍运行时，阿里云隧道于 `2026-07-15 11:06:07 +0800` 建立；公网探针 TLS 校验为 `0`、HTTP `200`、响应精确为 `{"status":"ok","environment":"staging"}`，服务器 Nginx 于 `11:06:31 +0800` 记录对应 `GET /api/health`。
5. 首次服务器归属验证通过后，仅向 Mac PID `24747` 发送 `TERM` 并确认退出；另一 cpolar PID `84839` 未停止，受保护 `5001 / 8080 / 27017` 继续由原 PID `23460 / 23561 / 1519` 监听。
6. 旧 Mac 会话退出后域名曾短暂回到 cpolar `404`；重启阿里云专用 service 后，于 `11:07:09 +0800` 重新建立隧道，随后独立公网探针再次得到 TLS 校验 `0`、HTTP `200` 和精确 staging JSON，服务器 Nginx 于 `11:07:10 +0800` 记录对应请求。最终入口不再依赖 Mac。
7. 原生小程序集中 Base URL 已切换为无路径 origin `https://dance-2026-staging.vip.cpolar.cn`；README 与核心链 validator 同步禁止旧域名和 localhost fallback。
8. 修改后静态/构建相关校验：原生页面 `PASS 7 pages`、核心链守卫 `PASS 49/49`、草稿回归 `PASS 26/26`、全部 JavaScript 语法 `PASS`、10 个非私有 JSON 解析 `PASS`；候选目录约 `364 KiB`，运行时代码仅包含上述 staging HTTPS origin，不含 localhost、旧域名或受保护端口 fallback。
9. 用户截图已证明微信公众平台 request 合法域名精确保存为 `https://dance-2026-staging.vip.cpolar.cn`，随后用户明确确认当前 AppID 可用于本项目开发版测试。本批允许把 `project.config.json` 的 `setting.urlCheck` 改为 `true`，执行真实 DevTools compile/preview，并把二维码保存到 Git 外；仍禁止上传体验版、提交审核、发布、accepted tag 或 push。

## 实机候选就绪证据（2026-07-15）

- 正常域名校验已启用：`project.config.json` 的 `setting.urlCheck=true`；AppID 已由用户确认，微信公众平台 request 合法域名已由用户保存为 staging origin。
- 小程序统一请求层使用无路径 Base URL `https://dance-2026-staging.vip.cpolar.cn`，并由请求层统一添加 `/api` 前缀；公网空载 `POST /api/TeacherLogin` 实际命中后端而非 Nginx 404。
- 微信开发者工具 Stable `2.01.2510290` 的服务端口已开启，CLI 登录检查通过；正常 compile 已执行，问题面板为 `0`。Debugger 仍保留一条历史 `timeout` 和两条非阻塞提示，未出现在本次 CLI preview 的阻塞错误中。
- 固定候选运行时代码 commit 为 `dd56d859e70cae724218930640c13dba601d7e16`：在 `473cccf` 的公网 `/api` 修复之上，明确从 preview 包排除 `scripts/`、`README.md` 和 `project.private.config.json`，核心守卫提升为 `53/53`。CLI image preview 于 `2026-07-15 11:54:03 +0800` 成功，代码包 `186587 bytes`。当前二维码保存在 Git 外：`/Users/wanghao/.codex/artifacts/dance-school/native-preview-20260715-115400-dd56d859e70c/preview-dd56d859e70c.png`，SHA-256 为 `92587c50c48603ebb8954bfbce8971c19b97dd1c52d11a24ae92d9227c266654`。此前所有二维码均已被本次候选替代，不得用于验收。
- staging synthetic 数据只存在于项目专用 `dance_school_staging`：2 个学校、2 个老师、3 个课程班、4 个虚拟学生；主测试班有 3 名学生，其中 2 名拥有彼此不同的历史提醒，1 名无历史。另有其他老师、其他学校和隔离班级用于权限验证。
- 测试密码仅位于本机 `600` 权限文件 `/Users/wanghao/.codex/secrets/dance-school-staging/real-device-test.env` 和服务器 `640 root:danceapp` Secret；密码与 Token 未打印、未写入 Git。手机验收时由用户在本机安全文件读取，不在聊天回传。
- 公网核心链只读审计通过：health `200`、Teacher 登录 `200 + Token`、Profile `200`、课程 `200`、学生 `200`、成长记录 `200`、班级记录 `200`；无 Token `401`、错误 Token `401`、跨老师 `403`、跨学校 `403`、退役接口 `410`、迁移接口 `503`。Token 仅在进程内使用且未打印。
- 公网核心链写入补证通过：经真实 HTTPS 依次完成 synthetic 班级共性记录 `PUT`、学生评价 `POST`、成长记录回读和班级课次回读，均为 HTTP `200`；回读确认学生评价关联服务器保存的 `classLessonRecordId`，测试账号、密码与 Token 均未打印。该补证使用 `2026-07-13` 的历史 synthetic 课次，不占用用户待验收的当前课程。
- 已生成手机候选数据 root-only 快照 `/var/backups/dance-school-staging/real-device-rc-20260715.archive.gz`，权限 `600`，`mongorestore --dryRun` 验证通过；服务器 `/usr/local/sbin/dance-school-staging-data` 权限 `750 root:root`，提供带精确确认值的 `status / restore-rc / cleanup`，本轮只执行 `status`，未执行恢复或清理，手机验收数据继续保留。
- 最终入口已收口为 HTTPS-only：Nginx 仅监听服务器 `127.0.0.1:80 / [::1]:80`，UFW 已移除公网 `80/tcp` 放行，公网 IP 临时 HTTP 已不可访问；cpolar 专用 service 重连后，保留域名 TLS 校验 `0`、HTTP `200`、staging JSON 精确通过。API `5103` 和 MongoDB `27017` 继续只监听 loopback。
- 最终公网探针：TLS 校验 `0`、HTTP `200`、响应精确为 `{"status":"ok","environment":"staging"}`；阿里云 API、Nginx、MongoDB、cpolar 均为 active，cpolar enabled 且 `Restart=on-failure`，协议 `http`、目标 `127.0.0.1:80`。服务器 Nginx 于 `2026-07-15 11:38:16 +0800` 记录 `GET /api/health` 200。
- Mac 舞蹈项目旧 cpolar PID `24747` 已停止；其他项目 cpolar PID `84839` 未触碰。受保护本机 `5001 / 8080 / 27017` 仍由原 PID `23460 / 23561 / 1519` 监听；公网入口不依赖 Mac。
- 手机验收清单见 `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md`。当前只等待用户使用真实手机扫码完成业务与生命周期验收；compile、preview、接口探测和自动守卫均不替代该人工证据。

## 验收与状态边界

- 服务器 bootstrap、构建或公网健康检查不等于手机实机验收。
- 只有用户完成真实微信扫码业务验收后，任务才可进入 `ACCEPTED`。
- staging、HTTPS、微信合法域名、DevTools compile、preview 二维码和 synthetic 核心 API 均已有实际证据，因此基础设施子状态可写为 `READY_FOR_USER_REAL_DEVICE_TEST`；任务状态仍必须保持 `WAITING_MANUAL_TEST`。
- 下一动作：用户扫描固定候选二维码，按 `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md` 完成手机人工验收并回传通过或具体失败点。本轮不得继续进入审核、发布、accepted tag、push 或生产切换。

# 已验收任务档案：P1-MP-NATIVE-PRECLASS-TEACHING-MEMORY-RETURN-AUTONOMOUS-01

## 任务身份

- 任务编号：`P1-MP-NATIVE-PRECLASS-TEACHING-MEMORY-RETURN-AUTONOMOUS-01`
- 人话任务名：把上一节课沉淀的教学记忆安全送回下一节明确课程
- 当前状态：`USER_ACCEPTED`
- 目标状态：`USER_ACCEPTED`
- Resolved Starting HEAD：`b9b946c632aa28604c0d57242e0b987056abcb88`
- Branch：`codex/native-miniprogram-rebuild`
- 启动状态：允许状态 B；前序 acceptance commit 已存在，无需补建

## 唯一目标

只在 native rebuild worktree 内，使用已有 Teacher Bearer 安全 API 和后端已保存记录，让老师从首页选择当前或未来的明确课程后，在班级详情看到上一节相关班级共性记录、每名学生最近一次下节课教学提醒，并保持当前新课次 lessonContext 进入点评。不得猜测同班同日歧义课次，不修改 backend/API/schema/model，不使用真实数据，不 tag、push 或部署。

## 允许修改与分批门禁

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/class-detail/index.js`
- `miniprogram-webview-shell/pages/class-detail/index.wxml`
- `miniprogram-webview-shell/pages/class-detail/index.wxss`
- `miniprogram-webview-shell/utils/preclass-memory.js`
- `miniprogram-webview-shell/scripts/test-native-preclass-memory.js`
- 每批仅修改 2–5 个文件；只用文件清单式 staging；禁止 `git add .` 和 `git add -A`。

## 禁止修改与保护边界

- 禁止修改历史主工作区、安全后端 worktree、React frontend、backend/API/schema/model、依赖、build 配置、`AGENTS.md`、`project.config.json` 和 `project.private.config.json`。
- 只允许 synthetic `5102 / 27027 / 27028`；不得访问真实数据库或真实账号，不得写入或重启 `5001 / 8080 / 27017`。
- 禁止 tag、push、deploy、amend、rebase、reset、stash、restore 和不可逆清理。

## Phase 0 只读能力审计

- lessonContext 由首页明确课程卡保存 `classId / lessonDate / startTime / endTime`，班级详情与点评页均通过统一请求层严格匹配；退出登录会同时清理 Token 与 lessonContext。
- 班级共性记录由 `PUT /Teacher/ClassSessionReport` 保存；学生评价由 `POST /Teacher/StudentProgress` 保存，并由后端可信关联 `classLessonRecordId`。
- `GET /Teacher/StudentProgress?page=1&limit=200` 只返回当前 Teacher 所授班级记录，并回传精确 `classId / student.id / courseTime / classLessonRecordId`、班级记录快照 `inheritedLessonContent` 及学生 `internalAdviceCard`；足以在客户端按当前明确课程开始时间严格筛选早于当前课次的后端记录。
- 班级课次快照含训练舞种、动作、训练重点和班级整体观察；学生提醒实际存储在 `internalAdviceCard.nextLessonFocus`，个人观察在 `teacherObservationText / internalAdviceCard.lessonObservation`。
- 安全错误由统一请求层区分 `401 SESSION_EXPIRED / 403 FORBIDDEN / 410 RETIRED / 503 MIGRATING / NETWORK_ERROR / SERVER_ERROR`。
- 已知限制：班级课次报告当前按 `class + teacher + reportDate` 唯一；如同班同日出现无法由 `classLessonRecordId + courseTime` 唯一确定的冲突，客户端必须显示 ambiguous 安全态，不展示猜测内容。若 API `total` 超过本次安全读取的 200 条，也不得把不完整窗口伪装成“无历史记录”。

## 当前阶段与下一动作

- 当前阶段：用户已在微信开发者工具完成人工验收并明确回复“验收通过”；本轮仅记录 acceptance 并创建 docs-only commit。
- 下一动作：交给 GPT Review 检阅 acceptance commit。accepted tag、push、部署及下一功能均须另行授权，本轮不得继续。

## 实现结果

- `6d4955e docs: start native preclass memory return`：建立本任务事实源，记录允许状态 B、审计结论、文件白名单和保护边界。
- `c6d2156 feat: return teaching memory to upcoming native lessons`：新增纯函数历史匹配器、class-detail 课前教学提醒区和专项 synthetic 守卫。
- 班级详情使用 `GET /Teacher/StudentProgress?page=1&limit=200` 回读当前 Teacher 授课范围内的后端记录；不使用页面内存、写死 fixture、今天或页面打开时间。
- 匹配只接受同班、可信 `classLessonRecordId`、已保存状态且 `courseTime` 严格早于当前 lessonContext 开始时间的记录；未来、其他班级和无课次关联记录均排除。
- 班级提醒从最近一个可唯一确定的后端课次快照读取舞种、动作、训练重点、体能项目、音乐速度和班级整体观察；学生提醒按每名学生分别选择最近一条符合条件的个人观察与 `nextLessonFocus`。
- 同一 `classLessonRecordId` 出现多个课次时间、同一最近时间出现多个课次 ID、同课次快照不一致或 API 窗口不完整时统一进入 ambiguous 安全态，不展示猜测内容。
- 学生 A/B 的提醒分别计算；无历史学生显示正常空态。每名学生均可从提醒卡点击“开始本节课点评”，跳转继续使用当前新课程的 `classId / lessonDate / startTime / endTime`；返回班级页时重新核对存储中的 lessonContext 并刷新后端提醒。
- 401 清理会话并返回登录；403、410、503、network、server、empty、ambiguous 保持不同状态，不把权限或网络错误伪装成无历史记录。

## 自动验证证据

- 原生课前教学记忆纯函数与静态专项：`PASS 19/19`。
- Synthetic API 纵向闭环：`PASS 49/49`。实际完成上一课班级记录与学生 A/B 不同提醒写入、后端重新读取、下一课严格过滤、学生 C 空态、未来记录排除、跨班排除、同班同日冲突隐藏、401/403/410/503 检查。
- Synthetic 既有原生主链 API：`PASS`；保存和回读精确 `classLessonRecordId / courseTime / lessonKey / scheduleText`，记录数 `3 -> 4`。
- 原生页面完整性：`PASS 7 pages`；原生老师核心链守卫：`PASS 48/48`，包含 network 独立状态、401 清理 Token/lessonContext、403/410/503 区分和退出清理。
- 后端既有老师兼容验证：`PASS`；公开敏感读取关闭：`PASS 38 requests` 且受保护读取不改变数据库；学生课次契约：`PASS`。
- `testTransitionPublicApiGate.js`：`KNOWN FAIL`，脚本仍期待旧策略统计；当前实际为 `PUBLIC_AUTH=3 / SECURED_CORE=15 / RETIRED_410=21 / BLOCKED_TRANSITION=88`。本任务未修改后端迎合旧断言，实际受保护接口状态已由上述 API 证据覆盖。
- 全部原生 JavaScript `node --check PASS`；全部原生 JSON 解析 `PASS`；`git diff --check PASS`。
- secret literal、Bearer 集中化、H5/web-view/Admin 路由边界、`project.private.config.json` 未跟踪、DevTools 配置无漂移：全部 `PASS`。

## Synthetic 清理与现场保护

- 测试结束前数据为学校 2、管理员 2、老师 3、班级 3、学生 5、评价 8；已 guarded reset/reseed 回基线：学校 2、管理员 2、老师 3、班级 3、学生 4、家长 2、评价 2、成长记录 1、私教排课 1、私教报告 1、一次性学生 1。
- reset/reseed 后专项临时学生 `0`、专项临时评价 `0`、班级课次报告 `0`，证明临时写入已消失。
- 本轮启动的 `5102 / 27027` 已停止；`27028` 未启动且最终无监听。
- 受保护 `5001 / 8080 / 27017` 前后 PID 均为 `23460 / 23561 / 1519`；5001、8080 最终健康检查均为 `200`。
- 安全后端 worktree 保持 `codex/p0-backend-authz-boundary / c924c77` 且 Git clean；历史主工作区保持 `codex/phase-2-parent-safe-api / ad23a39` 原有 10 项 unstaged dirty 与空 index，未写入、整理、stash、restore、stage 或 commit。

## 已知限制

- 当前安全列表 API 单页最多返回 200 条；若 Teacher 历史总数超过本次完整窗口，页面显示 ambiguous 安全态，不把不完整结果当作最近记录。
- 历史班级共性内容通过已关联学生评价中的后端可信 `inheritedLessonContent` 快照回流；如果某次只保存班级记录、没有任何学生评价与其关联，现有安全 API 无法跨日期枚举该孤立记录，本页显示无历史而不猜测。
- `ClassSessionReport` 当前按班级、老师、日期唯一；同班同日多课次仍不是完整后端能力。本实现只在 `classLessonRecordId + courseTime` 唯一一致时展示，否则明确进入 ambiguous。
- 微信开发者工具编译与真实交互仍需用户人工完成；自动测试不等于移动端验收。

## 用户人工验收清单

1. 启动既有 synthetic `27027 / 5102` 安全环境，微信开发者工具打开 native rebuild 的 `miniprogram-webview-shell`。
2. 使用 synthetic 老师登录，在首页周日历选择一节拥有此前记录的后续课程。
3. 进入班级详情，确认“当前课程”与“上一节相关课程”日期时间可清楚区分。
4. 核对课前教学提醒中的上次班级训练和班级共性问题来自此前已保存记录。
5. 核对学生 A 的个人观察和下节课教学提醒；切换学生 B，确认内容不同且不串人。
6. 查看无历史记录学生，确认显示正常空态而不是网络错误。
7. 点击“开始本节课点评”，确认点评页使用当前新课次，而不是上一课次日期、时间或 lessonId。
8. 返回班级详情，确认当前 lessonContext 和课前提醒仍正确；再次进入不串课。
9. 选择无历史课程，确认显示班级/学生无历史空态且仍可开始当前课程点评。
10. 在可构造的歧义数据下确认显示“暂时无法确定关联课次”，不展示猜测内容。
11. 断开 synthetic 网络后确认显示网络失败和重试；恢复后可重新读取，不能变成“暂无历史”。
12. 退出登录，确认 Token 与课程上下文清理，受保护页面不再显示旧教学记忆。

## 用户人工验收结果

- 验收日期：`2026-07-14`
- 用户原话：`验收通过`
- 验收范围：本任务人工验收清单所覆盖的课前教学记忆回流主链；验收结论来自用户在微信开发者工具中的实际操作，不以自动测试替代。
- 收线清理：人工验收期间 synthetic 评价数由 `3` reset/reseed 回基线 `2`；最终 `5102 / 27027 / 27028` 均无监听。
- 现场保护：受保护 `5001 / 8080 / 27017` 继续由原 PID `23460 / 23561 / 1519` 监听；安全后端 worktree clean；历史主工作区保留原有 10 项 unstaged dirty 与空 index。
- 结论：`USER_ACCEPTED`；本轮只创建 docs-only acceptance commit，不创建 accepted tag、不 push、不部署、不进入下一功能。

## 最终边界

- `USER_ACCEPTED = YES`
- `CURRENT_TASK_ACCEPTED_TAG = NO`
- `PUSH = NO`
- `DEPLOY = NO`
- `NEXT_FEATURE = NO`
- 最终状态：`USER_ACCEPTED`
- 下一接收方：GPT Review

# 已验收任务档案：P1-MP-NATIVE-TEACHING-MEMORY-HOTFIX-01-REGENERATE-DRAFT

## 任务身份

- 任务编号：`P1-MP-NATIVE-TEACHING-MEMORY-HOTFIX-01-REGENERATE-DRAFT`
- 人话任务名：只修复原生老师端“重新生成草稿”暂不可用
- 当前状态：`USER_ACCEPTED`
- 目标状态：`USER_ACCEPTED`
- 起始版本：`b12577f46b6304d1d1aa15888d6f0bb905c76ab3`
- Hotfix commit：`03a6c2da20bf34652cdc5cc1db6c121238a45b2c`
- Branch：`codex/native-miniprogram-rebuild`

## 唯一目标

只修复个人家长微信文案的重新生成：AI 可用时继续安全请求并防止并发、串学生和串课次；AI unavailable 或网络异常时，仍基于当前明确班级内容和学生观察生成至少两种可编辑、可复制且不编造事实的基础文案。保留用户已人工验收通过的班级记录、学生评价、成长回读、下节课提醒、课次保护和退出清理，不重新要求全量验收。

## 允许修改

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/training-record/index.js`
- `miniprogram-webview-shell/pages/training-record/index.wxml`
- `miniprogram-webview-shell/utils/parent-draft.js`
- `miniprogram-webview-shell/scripts/test-native-draft-regeneration.js`

## 禁止修改与保护边界

- 禁止修改历史主工作区、安全后端 worktree、React frontend、Backend/API/schema/model、依赖、build 配置、`project.config.json` 和 `project.private.config.json`。
- 只允许 synthetic `5102 / 27027`；不得使用真实数据库、真实账号或真实 `5001` 写入。
- 保护 `5001 / 8080 / 27017` 原进程；不得停止、重启或替换。
- 禁止 tag、push、deploy、amend、rebase、reset、stash、`git add .` 和 `git add -A`。

## 下一动作

本任务已由用户明确回复“验收通过”，正式状态更新为 `USER_ACCEPTED`。本轮只提交 acceptance 记录，不创建 accepted tag、不 push、不部署、不进入下一功能。

- 下一状态：`WAITING_USER_TAG_DECISION`

## 用户人工验收结果

- 验收日期：`2026-07-14`
- 用户原话：`验收通过`
- 验收范围：本 hotfix 的“重新生成草稿”缺口；此前已通过的班级记录、学生评价、成长回读、下节课提醒、课次保护和退出清理保持原结论。
- 收线清理：人工验收产生的 synthetic 数据已 reset/reseed 回基线，本轮 5102/27027 已停止，27028 无监听。
- 结论：`USER_ACCEPTED`；未创建 accepted tag，未 push，未部署。

## 根因与修复

- 根因一：synthetic 环境未配置真实 AI key，后端对相同输入透明返回同一版 deterministic fallback；原页面每次直接采用该响应，因此“重新生成”内容不变。
- 根因二：页面把正式评价的 `saved` 状态同时用于禁用草稿按钮和草稿文本编辑；加载已有评价后，草稿这一独立临时内容被错误锁死。
- 修复：AI source 为 `ai` 且返回新内容时继续采用授权 AI 结果；AI unavailable、空响应或重复响应时，用同一明确班级内容和学生观察在两个事实约束结构间轮换，不伪装为 AI 成功。
- 修复：正式评价已保存后仍允许重新生成、编辑和复制临时家长草稿，但不解锁五维、个人观察、成长字段或再次提交，不修改已保存正式数据。
- 修复：补齐 `parentSupport / currentBlocker / generationAngle` 请求事实；保留请求锁，并增加 request id 与 `classId / studentId / lessonDate / startTime / endTime` 回包核对，防止快速连点、跨学生和跨课次污染。
- 修复：缺少班级内容或学生观察时不发请求；401、403 保留现有草稿并显示各自错误；network 明确提示网络异常并生成可编辑基础文案；AI unavailable 明确标记基础文案。

## 自动验证证据

- 专项 hotfix：`PASS 26/26`，覆盖两种基础结构、saved 后重新生成与编辑、AI 两次新稿、network 降级、401/403 区分、快速连点单请求、学生上下文变更拒绝回包、正式评价字段不变和 WXML 可操作状态。
- Synthetic API：无 Token `401`、非老师 `403`、老师登录 `200`、草稿接口 `200`；当前 synthetic 未配置 AI provider，实际返回 `source=fallback`，并确认同输入服务端 fallback 为 deterministic，客户端轮换修复针对该真实契约。
- AI 可用路径采用专项 mock 验证两次 AI 新稿和 source 标记；未新增、读取或提交真实 AI secret。
- 原生页面完整性：`PASS 7 pages`；原生老师核心链守卫：`PASS 48/48`；统计来自本次实际脚本输出。
- 全部原生 JavaScript：语法 `PASS`；全部 11 个原生 JSON：解析 `PASS`；`git diff --check PASS`。
- Secret literal、Bearer 集中化、H5/web-view/Admin 路由边界、`project.private.config.json` 未跟踪、DevTools 配置无漂移：全部 `PASS`。
- Synthetic 已 guarded reset/reseed 回基线：学校 2、管理员 2、老师 3、班级 3、学生 4、家长 2、评价 2、成长记录 1、私教排课 1、私教报告 1、一次性学生 1。
- `5102 / 27027 / 27028` 最终均无监听；受保护 `5001 / 8080 / 27017` 前后 PID 均为 `23460 / 23561 / 1519`，5001 和 8080 健康检查为 `200`。
- 安全后端 worktree 保持 clean；历史主工作区未写入、整理、restore、stash、stage、commit 或清理。
- 当前结论：用户已明确验收通过，任务正式状态为 `USER_ACCEPTED`；未创建 accepted tag，未 push、未部署。

## 最小人工验收

1. 按既有 synthetic 启动流程打开同一学生、同一明确课次的课后评价，保留班级内容和学生观察。
2. AI unavailable 状态下生成基础文案，再点“重新生成草稿”，确认第二版结构不同且仍只使用页面已有事实。
3. 手动编辑草稿并复制，确认可操作；正式评价已保存时，其他评价字段仍锁定且已保存数据不变。
4. 快速连续点击重新生成，确认只有一个 loading，请求完成后按钮恢复可操作。

# 前序任务档案：P1-MP-NATIVE-TEACHING-MEMORY-CLOSED-LOOP-AUTONOMOUS-01

## 任务身份

- 任务编号：`P1-MP-NATIVE-TEACHING-MEMORY-CLOSED-LOOP-AUTONOMOUS-01`
- 人话任务名：原生老师端最小教学记忆闭环
- 当前状态：`READY_FOR_USER_MANUAL_TEST`
- Mode：`AUTONOMOUS_TARGET_MODE`
- Previous task：`USER_ACCEPTED_AND_TAGGED`
- Target：`READY_FOR_USER_MANUAL_TEST`
- 起始版本：`b4bcd25d079392226ff2a6c21c5fc3bdaf7986ec`
- 上一阶段 accepted tag：`v0.2-p1-mp-native-teacher-core-closed-loop-accepted`

## 唯一目标

只在 native rebuild worktree 内，把已验收的原生老师核心链升级为最小教学记忆闭环：明确课次的班级共性课后记录 → 学生继承班级内容并补充个性观察 → 成长记录从 synthetic 后端回读 → 后续课程显示上次变化、当前卡点和本次建议重点。完成自动工程验证后只停在 `READY_FOR_USER_MANUAL_TEST`，不得写成 `USER_ACCEPTED`。

## 产品边界

- 班级共性内容只填写一次，并清楚标记为班级记录来源。
- 学生个性记录区分：个人观察、可见变化、当前卡点、下节课重点、家长配合建议。
- 下节课提醒只供老师参考，使用“继续巩固、重点加强、尝试连接、逐步过渡、观察是否稳定完成”等非保证表达。
- 所有记录必须关联明确 `classId / lessonDate / startTime / endTime / classLessonRecordId`；不得用今天、页面打开时间或最近课程兜底。
- 同班同日多课次在后端能力不足时保持安全阻止，不得错误覆盖。
- 从底部“班级”无课次上下文直达时只允许查看班级和学生，禁止填写班级记录或学生评价，并提示“请先从课表选择一节课程”。

## 执行位置与保护边界

- 唯一业务写入 worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`
- Branch：`codex/native-miniprogram-rebuild`
- 只读安全 API 事实源：`/Users/wanghao/Documents/舞蹈老师教务系统-backend-authz` @ `c924c77b2422c9133a5b6a6849782c8014bd8966`
- synthetic 环境：Backend `127.0.0.1:5102`；MongoDB `127.0.0.1:27027`；database `dance-school-authz-sandbox`；`TRANSITION_PUBLIC_API_GATE=true`
- 老师旧网页保护服务：`5001 / 8080 / 27017` 必须持续运行且不得停止、重启或修改。
- 历史主工作区 `/Users/wanghao/Documents/舞蹈老师教务系统` 禁止写入、整理、restore、stash、stage、commit 或清理。

## 允许修改与分批门禁

每批只修改 2–5 个明确文件，验证后只按完整文件清单暂存并创建范围清晰的 commit：

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/utils/teacher-request.js`
- `miniprogram-webview-shell/pages/webview/index.js`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/class-detail/index.js`
- `miniprogram-webview-shell/pages/class-detail/index.wxml`
- `miniprogram-webview-shell/pages/training-record/index.js`
- `miniprogram-webview-shell/pages/training-record/index.wxml`
- `miniprogram-webview-shell/pages/growth/index.js`
- `miniprogram-webview-shell/pages/growth/index.wxml`
- `miniprogram-webview-shell/pages/profile/index.js`
- `miniprogram-webview-shell/scripts/validate-native-pages.js`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`
- `miniprogram-webview-shell/scripts/test-native-core-api.js`
- 现有 validator 无法覆盖时，本任务确有必要的同目录轻量测试脚本。

## 禁止修改与禁止动作

- 禁止修改 backend、API、schema、model、过渡门禁允许清单、React frontend、Admin Web、依赖与运行配置。
- 禁止修改 `project.private.config.json`，禁止提交 AppID、Token、密码、JWT secret 或 Mongo URI。
- 禁止真实数据、真实老师账号写入、真实 `5001` 原生开发测试、公开部署与 cpolar 管理。
- 禁止解锁 `LessonSnapshots` 或 `PrivateLessonSchedules`。
- 禁止收费、课包、考勤、招生、作业、家长端、月历、复杂排课、私教课、成长图片、语音、动作知识库、自动知识沉淀和完整 AI Agent。
- 禁止 `git add .`、`git add -A`、rebase、amend、reset、restore、stash、push；本任务不创建 accepted tag。

## 实施阶段

1. 审计现有原生页面、统一请求层和安全 API 契约，确认无需修改后端。
2. 增加班级课后记录填写、保存、回读和学生完成状态。
3. 增加学生继承班级内容、个性观察、当前卡点、下节课重点和家长配合建议。
4. 增加成长记录的后端回读与后续课程教学提醒。
5. 扩展轻量守卫，执行 synthetic 行为、权限、错误状态、语法、JSON、secret、原生完整性与 diff 验证。
6. reset/reseed synthetic 数据，停止本轮启动的 `5102 / 27027`，确认 `27028` 无监听、`5001 / 8080 / 27017` 持续运行，native worktree clean。

## Phase 0 已完成证据

- 老师旧网页安全 worktree：`codex/p0-backend-authz-boundary / c924c77`，Git clean，未修改 tracked 文件。
- 正式前端包 `main.d803f317.js` SHA-256 为 `d684582508566e948bbde02435d53cadd2c262f80a00fe8fed6e2991772f35ff`。
- 已恢复 `127.0.0.1:5001` 与 `8080`；后端健康、代理健康、静态入口均为 `200`，无 Token 的 `/Teacher/Profile` 为 `401`。
- 真实 MongoDB `27017` 保持原 PID `1519`，未停止或重启。
- 已创建本地 annotated tag `v0.2-p1-mp-native-teacher-core-closed-loop-accepted`，精确指向 `b4bcd25d079392226ff2a6c21c5fc3bdaf7986ec`；未 push。

## 下一动作

交给 GPT Review 检阅本任务的实现与自动验证证据；通过检阅后，由用户在微信开发者工具按下方清单执行人工验收。不得把自动验证写成 `USER_ACCEPTED`，不得自动创建本任务 accepted tag、push 或部署。

## 实施与自动验证结果

- `edd7865`：建立本任务卡并锁定 autonomous、synthetic 与保护边界。
- `1a8e1ac`：班级详情增加明确课次的班级共性记录保存、回读及学生评价完成状态。
- `f1ff53e`：学生评价继承班级记录，并分别保存个人观察、可见变化、当前卡点、下节课重点和家长配合建议；保存后执行安全 API 精确回读。
- `06f33de`：成长记录回读并展示可见变化、家长配合建议和班级记录来源；后续课程显示上次变化、当前卡点与本次建议重点，明确标记“仅供参考，老师可调整”。
- `1f06a99`：扩展原生闭环静态守卫和 synthetic API 集成断言；未修改 backend、API、schema、model、门禁允许清单、React frontend 或运行配置。
- 原生页面完整性：`PASS 7 pages`；原生老师核心链守卫：`PASS 48/48`。
- 全部原生 JavaScript：`node --check PASS`；全部原生 JSON：解析 `PASS`；`git diff --check PASS`。
- 禁止项扫描：无 `<web-view>`、外部 H5 老师/管理入口、`/Admin/*` 页面入口、业务页自行拼接 Bearer、空参数 `new Date()` 课次兜底或明文 secret；`project.private.config.json` 未被 Git 跟踪。
- Synthetic 教学记忆闭环：合法登录、Profile、班级、学生、班级记录保存、学生评价保存、成长回读、后续课记忆回读均为 `PASS`；无 Token `401`、跨老师/跨校/非老师 `403`、旧成长接口 `410`、LessonSnapshots/PrivateLessonSchedules `503` 均保持明确且互不混淆。
- 后端既有兼容验证：`testTeacherWebAuthzCompat.js PASS`；公开敏感读取关闭验证：`38 requests PASS` 且数据库数量不变；学生课次契约：`PASS`。
- 已知限制：既有 `testClassLessonRecordOwnership.js` 在当前安全控制器正确返回跨老师 `403` 时仍期待 `200`，属于旧脚本断言滞后；本任务未修改后端来迎合该断言，且主链 synthetic 权限矩阵已独立验证跨老师为 `403`。
- Synthetic 数据已 guarded reset/reseed 到基线：学校 2、管理员 2、老师 3、班级 3、学生 4、家长 2、课后评价 2、成长记录 1、私教排课 1、私教报告 1、一次性学生 1。
- 本轮启动的 `5102 / 27027` 已停止，`27028` 无监听；受保护的 `5001 / 8080 / 27017` 仍由原 PID `23460 / 23561 / 1519` 监听，5001 与 8080 健康检查均为 `200`，27017 启动时间仍为 `2026-07-12 13:31:01`。
- 安全后端 worktree 保持 clean；历史主工作区原有 10 项 dirty 保持未暂存，未整理、restore、stash、stage、commit 或清理。
- 当前结论：`READY_FOR_USER_MANUAL_TEST`；不是 `USER_ACCEPTED`，本任务未 tag、未 push、未部署。

## 用户人工验收清单

1. 在微信开发者工具使用 synthetic 老师账号登录，从课表明确选择 `2026-07-13 10:00-11:00` 课程进入班级。
2. 填写并保存班级共性课后记录，确认刷新后仍能回读，学生列表显示待评价/已评价状态。
3. 进入同班学生评价，确认班级内容有清楚来源标识，分别填写个人观察、可见变化、当前卡点、下节课重点和家长配合建议并保存。
4. 打开成长记录，确认刷新后回读同一明确课次和上述个人字段，不混入其他日期、班级或学生记录。
5. 再进入该学生后续课程，确认显示上次变化、当前卡点和本次建议重点，并显示“仅供参考，老师可调整”。
6. 从底部“班级”无课次上下文进入，确认只能查看班级与学生，评价入口被阻止并提示“请先从课表选择一节课程”。

# 已验收任务档案：P1-MP-NATIVE-TEACHER-CORE-CLOSED-LOOP-AUTONOMOUS-01

## 任务身份

- 任务编号：`P1-MP-NATIVE-TEACHER-CORE-CLOSED-LOOP-AUTONOMOUS-01`
- 人话任务名：原生老师端安全登录到 synthetic 评价回读最小闭环
- 当前状态：`ACCEPTED`
- 目标状态：`USER_ACCEPTED`
- 任务类型：autonomous native implementation and verification
- 起始版本：`dc2f496d841d1bf498f813ed4ff01ca6050fac0c`

## 前序任务处置

- Previous task：`MP-RB-02-P0-HOME-RECOVERY`
- Previous task result：`SUPERSEDED_NOT_ACCEPTED`
- Reason：原任务的人工验收前提已被后端安全接口、Teacher Token 契约和课程日期上下文变化取代，不再具备独立验收意义。
- 边界：不得把前序任务记录为 `ACCEPTED`，也不得用其自动测试证据代替本任务闭环验证。

## 唯一目标

只在 native rebuild worktree 内完成并验证：老师安全登录与会话恢复 → 周日历明确选课 → 携带 `classId / lessonDate / startTime / endTime` 进入本人班级 → 读取班内学生 → 进入单学生原生点评 → 向 `dance-school-authz-sandbox` 保存 synthetic 评价 → 成长记录回读相同课程上下文 → 退出并清理本地会话。最终只推进到用户微信开发者工具人工验收准备，不宣称用户已验收。

## 执行位置与保护边界

- 唯一写入 worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`
- Branch：`codex/native-miniprogram-rebuild`
- 原生源码目录：`miniprogram-webview-shell/`（仅为历史目录名；不得使用 `<web-view>`、H5 跳转或旧网页嵌入）
- 只读安全 API 事实源：`/Users/wanghao/Documents/舞蹈老师教务系统-backend-authz` @ `c924c77b2422c9133a5b6a6849782c8014bd8966`
- synthetic 环境：Backend `127.0.0.1:5102`；MongoDB `127.0.0.1:27027`；database `dance-school-authz-sandbox`；`TRANSITION_PUBLIC_API_GATE=true`
- 必须保护：5001、8080、27017；安全后端 worktree；历史主工作区原有 10 项 dirty。

## 允许修改与分批门禁

每批只修改 2–5 个明确文件，验证后使用文件清单式 staging；允许根据源码审计在以下白名单内分批推进：

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/utils/teacher-request.js`
- `miniprogram-webview-shell/pages/webview/index.js`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/class-detail/index.js`
- `miniprogram-webview-shell/pages/class-detail/index.wxml`
- `miniprogram-webview-shell/pages/training-record/index.js`
- `miniprogram-webview-shell/pages/training-record/index.wxml`
- `miniprogram-webview-shell/pages/growth/index.js`
- `miniprogram-webview-shell/pages/growth/index.wxml`
- `miniprogram-webview-shell/pages/profile/index.js`
- `miniprogram-webview-shell/app.json`（仅移除本任务禁止的私教页面注册）
- `miniprogram-webview-shell/scripts/validate-native-pages.js`
- 本任务确有必要的同目录轻量测试脚本（新增前必须先证明现有 validator 无法覆盖）

允许删除已从 `app.json` 注销、仅调用 `BLOCKED_TRANSITION` 私教接口且不属于本任务目标的四个 `pages/private-lessons/index.*` 临时页面文件；不得删除其他页面。

## 禁止修改与禁止动作

- `backend/`、React frontend、Admin Web、schema、model、依赖、数据库结构、门禁允许清单
- `/Users/wanghao/Documents/舞蹈老师教务系统-backend-authz` 的任何写入
- `/Users/wanghao/Documents/舞蹈老师教务系统` 的任何写入、暂存、清理或提交
- `project.private.config.json`、真实 AppID、Token、密码、JWT secret、Mongo URI、真实账号与真实数据
- `GET /Teacher/LessonSnapshots`、`GET /Teacher/PrivateLessonSchedules/:teacherId`
- 使用老师姓名作为身份、无 Token 回退、公开旧学生接口、当前日期作为评价课次兜底
- 连接或停止 5001、8080、27017；公网部署；cpolar；tag；push；merge；reset；restore；stash；rebase；amend

## 实施阶段

1. 审计真实原生入口、页面关系、统一请求层与安全后端 API 契约。
2. 收敛 Teacher 登录、Bearer 客户端、会话恢复、状态码和退出清理。
3. 建立明确课程上下文，打通课程 → 班级 → 学生 → 点评入口；无上下文时阻止点评。
4. 在 synthetic 环境完成评价保存和成长回读，验证老师/学校/班级/学生/日期时间归属。
5. 扩展轻量静态守卫并执行语法、权限矩阵、secret、tracked 文件和原生工程检查。
6. reset/reseed synthetic 数据，停止本轮 5102/27027，确认保护现场未变且 native worktree clean。

## 当前证据

- 起始 branch、HEAD 与 clean 状态已核对符合正式任务卡。
- 5001、8080、27017 起始时正常监听；5102、27027、27028 未监听。
- 历史主工作区保持原有 10 项 unstaged dirty；index 为空。
- 安全后端 worktree 位于 `codex/p0-backend-authz-boundary / c924c77` 且 clean。
- 当前 `project.config.json` 位于历史命名目录 `miniprogram-webview-shell/`，未声明 `miniprogramRoot`；该目录内注册 8 个原生页面，无需恢复历史事故 tag。
- 第一批已把统一请求层切到 `127.0.0.1:5102`，补齐学校身份摘要、401/403/410/503/网络错误语义、退出清理课程上下文；首页登录改走统一客户端并在进入首页前读取 `/Teacher/Profile`。
- 首页课程卡已从固定课表生成 `classId / lessonDate / startTime / endTime`，仅在老师明确点击课程卡时保存课程上下文并进入班级。
- 首页已显示选中日期所属年月和本月第几周；点评页会按 student/class/courseTime 回读并展示同一课程已有评价，避免重复创建。

## 已核对安全 API 契约

| 用途 | 方法与实际路径 | 门禁 | 身份与请求 | 响应关键字段 |
|---|---|---|---|---|
| 老师登录 | `POST /TeacherLogin` | `PUBLIC_AUTH` | 无 Token；`email / password` | `_id / role / school / token` |
| 老师本人信息 | `GET /Teacher/Profile` | `SECURED_CORE` | Teacher Bearer Token | `_id / name / email / school` |
| 本人班级与固定课表 | `GET /Teacher/DanceClasses/:teacherId` | `SECURED_CORE` | Teacher Bearer Token；路径 ID 只来自会话 | 班级 `_id`、名称、`weeklyScheduleSlots` 或 `scheduleDays/startTime/endTime` |
| 班内学生 | `GET /DanceClass/Students/:id` | `SECURED_CORE` | Teacher Bearer Token；后端验证授课归属 | 学生 `_id / name / danceClass / school` |
| 完整课次上下文 | `PUT /Teacher/ClassSessionReport`、`GET /Teacher/ClassSessionReports/:teacherId?reportDate=...` | `SECURED_CORE` | Teacher Bearer Token；`classId / reportDate / lessonKey / scheduleText` | 可信 `teacher / school / danceClass / lessonKey / scheduleText` |
| 保存评价 | `POST /Teacher/StudentProgress` | `SECURED_CORE` | Teacher Bearer Token；`student / danceClass / courseTime / attendance / scores` | 已保存记录及可信 `teacher / school / date / courseTime` |
| 成长回读 | `GET /Teacher/StudentProgress?studentId=...` | `SECURED_CORE` | Teacher Bearer Token；后端限制本人班级学生 | `records[]`，含学生、班级、老师、日期、评价和成长字段 |
| 退出 | 客户端 | — | 清理 Token、课程上下文和页面状态 | `CLIENT_LOGOUT_ONLY` |

- `GET /Teacher/LessonSnapshots` 与 `GET /Teacher/PrivateLessonSchedules/:teacherId` 保持 `BLOCKED_TRANSITION / 503`。
- 历史 `GET /Progress/Student/:studentId` 为 `RETIRED_410`；`POST /ProgressCreate` 不在安全核心允许清单，本任务不得调用。

## 下一动作

交给 GPT Review 检阅本任务证据；随后由用户在微信开发者工具执行下方人工验收。不得把自动测试记录为用户已验收，也不得自动进入 AI 文案、成长图片、班级群文案、Admin、真实数据、部署、tag 或 push。

## 实施与自动验证结果

- 旧任务 `MP-RB-02-P0-HOME-RECOVERY` 保持 `SUPERSEDED_NOT_ACCEPTED`，未冒充已验收。
- Teacher 登录统一走本地 synthetic API；会话仅保存 Token、老师稳定 ID/摘要和学校稳定 ID/摘要，不保存密码或完整响应。
- 登录成功后读取 `GET /Teacher/Profile`；重启页面时用同一安全接口恢复会话；401 清理 Token 和课程上下文并返回登录页。
- 首页固定课表只在老师明确点击课程卡后建立 `classId / lessonDate / startTime / endTime`；班级、学生和点评页逐层校验同一课程上下文。
- 无课程上下文时仍可查看本人班级和班内学生，但点评按钮禁用，直接进入点评页也会被拦截。
- 点评保存先用安全核心 `PUT /Teacher/ClassSessionReport` 持久化完整 `lessonKey / scheduleText`，再把返回的 `classLessonRecordId` 关联到安全核心 `POST /Teacher/StudentProgress`；`courseTime` 精确由 `lessonDate + startTime` 生成，不使用页面打开时刻、保存点击时刻或“今天”兜底。
- 保存后同时回读 `GET /Teacher/StudentProgress` 和对应日期的 `GET /Teacher/ClassSessionReports/:teacherId`，核对 record/student/class/courseTime/classLessonRecordId/lessonKey/scheduleText；成长页只允许使用后端关联记录恢复并重新进入相同开始、结束时间的课程。
- 同班同日若已有不同 `lessonKey`，班级记录和学生评价都会阻止覆盖；历史记录若只有当前固定课表推算结果，会明确标注且不能恢复入口，避免不同课次混用。
- 已移除 app 注册和源码中仅调用禁用私教接口的 4 个临时私教页面；“我的”页不再调用 `PrivateLessonSchedules`。
- 原生页面完整性：`PASS 7 pages`。
- 原生老师核心链守卫：`PASS 36/36`，包含运行时 mock 会话/课程上下文/Bearer/401/403、后端课次关联、同日冲突阻止、历史课次恢复与跨文件静态边界。
- 全部原生 JavaScript：`node --check PASS`；全部原生 JSON：解析 `PASS`；`git diff --check PASS`。
- ESLint：`NOT_AVAILABLE`（原生目录没有 package.json 或 ESLint 配置；未安装依赖）。
- 微信开发者工具 CLI：已检测到，但 CLI 不提供独立 compile 命令；未自动操作 IDE，原生编译与交互仍需用户人工验证。
- `project.private.config.json` 未纳入任何提交；`project.config.json` 未修改。

## 最终独立质检结论

- 首轮质检确认 `StudentProgress` 本体没有 `endTime`，因此拒绝用当前固定课表反推结果冒充完整后端回读。
- 继续审计后确认安全核心已存在专用关联：`ClassSessionReport` 可持久化 `lessonKey / scheduleText`，`StudentProgress.classLessonRecordId` 可将学生评价绑定到该后端课次记录；无需修改后端、schema、门禁或数据库结构。
- 原生实现只允许评价关联与当前 `classId / lessonDate / startTime / endTime` 完全一致的后端课次记录；同班同日出现不同 `lessonKey` 时阻止覆盖，避免不同课次混用。
- synthetic 保存与刷新回读已验证 `classLessonRecordId -> lessonKey / scheduleText` 关联，课程结束时间来自后端课次记录而不是当前课表反推；测试数据已 reset/reseed，隔离服务已停止。
- 自动工程证据已满足任务卡要求，当前进入 `WAITING_MANUAL_TEST`；这只表示可以交给用户测试，不表示 `USER_ACCEPTED`。

## Synthetic 闭环证据

- 环境：Backend `127.0.0.1:5102`、MongoDB `127.0.0.1:27027`、database `dance-school-authz-sandbox`、`TRANSITION_PUBLIC_API_GATE=true`。
- 明确课程上下文：`2026-07-13 / 10:00-11:00`；来自 synthetic 老师 A 本人固定周一课表。
- 合法老师登录、本人 Profile、本人课程、本人班级学生：`200`。
- 错误密码：未签发 Token；无 Token：`401`；非老师、跨老师、跨校：`403`。
- 历史学生成长读取：`410`；LessonSnapshots：`503`；PrivateLessonSchedules：`503`。
- synthetic 完整课次保存：`200`；评价保存：`200`；成长与课次关联回读：`200`；目标 student/class/teacher/courseTime/classLessonRecordId/lessonKey/scheduleText 一致；该学生记录数精确 `1 -> 2`。
- 后端既有 `testTeacherWebAuthzCompat.js`：`PASS`，覆盖无 Token/伪造/过期、同校未授课、跨校、合法写入与回读。
- 后端既有 `testPublicSensitiveReadClosure.js`：`PASS 38 requests`，数据库在受保护读取/410 验证中不变。
- 后端既有 `testTransitionPublicApiGate.js`：`FAIL`，仅因脚本仍硬编码旧统计 `SECURED_CORE=14 / BLOCKED=89`，而当前已接受策略为 `15 / 88`；任务禁止修改安全后端，实际 401/403/410/503 已由上述集成测试验证。

## 清理与保护现场

- 测试写入前 synthetic evaluation 为 2 条，测试后为 4 条；已执行 guarded reset + reseed，恢复基准 2 条评价、1 条成长记录。
- 本轮启动的 5102、27027 已停止；27028 未启动且最终关闭。
- 5001 `/health`：`200`；8080：`200`；5001、8080、27017 持续监听，未停止、重启或修改。
- 安全后端 worktree：`codex/p0-backend-authz-boundary / c924c77`，Git clean。
- 历史主工作区：`codex/phase-2-parent-safe-api / ad23a39`，原有 10 项 unstaged dirty 与空 index 保持不变。
- accepted tag：未创建；push：未执行；公网部署：未执行；真实数据库：未访问。

## 用户人工验收清单

1. 微信开发者工具打开 `/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild/miniprogram-webview-shell`。
2. 普通编译，确认没有新增 error。
3. 使用 synthetic 老师账号登录，确认显示本人资料。
4. 周日历选择有课日期，确认课程卡日期和 `10:00-11:00`。
5. 点击明确课程进入本人班级，确认页面继续显示同一日期和时间。
6. 查看班内 synthetic 学生并进入其中一名学生点评。
7. 确认点评页显示学生、班级、课程日期和开始/结束时间。
8. 填写 synthetic 个人观察和至少一项五维评分并保存。
9. 确认页面提示已保存且安全回读成功，然后进入“成长”。
10. 展开刚保存记录，确认学生、班级、日期、时间和内容一致。
11. 点击“重新进入这节课”，确认课程上下文恢复且未变成今天或页面打开时刻。
12. 返回后再次进入，确认上下文不丢失。
13. 从底部“班级”Tab 直接进入班级，确认学生可查看但点评入口显示“请先选课”。
14. 退出登录，确认回到登录页；再次访问受保护页面时不能看到旧会话数据。

人工验证前不得记录 `USER_ACCEPTED`，不得创建 accepted tag。

## 用户人工验收结果（2026-07-14）

- 用户明确结论：其余验收通过；从底部“班级”直接进入时，评价入口仍提示“请先选课”。
- 人工验收结果：`USER_ACCEPTED`。
- 真实微信开发者工具首次验证发现 `navigateTo` 的时间参数以 `10%3A00 / 11%3A00` 进入 `onLoad(options)`，与本地课程上下文 `10:00 / 11:00` 严格比较后被误判为不一致。
- `P1-MP-NATIVE-LESSON-CONTEXT-NAVIGATION-FIX-01` 已把安全解码和课程上下文匹配集中到统一请求层，班级页与点评页共同复用；课表进入、班级到点评、成长记录重新进入同一课次均已人工验证通过。
- 班级课次记录、学生个人评价、安全接口回读、成长记录同课次上下文与重新进入均通过；无课程上下文的直达入口继续正确阻止评价。
- 微信开发者工具的启动超时、组件按需注入和 Canvas 2D 提示未被用于替代业务验收；当前业务请求证据为 `200`。
- 本轮未创建 commit、tag 或 push；接受结论不等于已创建 Git checkpoint 或 accepted tag。
- 微信开发者工具自动产生的 `project.config.json` 修改和未跟踪 `project.private.config.json` 仍保留现场，未清理、未暂存、未提交。
- Synthetic `5102 / 27027` 按运行任务要求继续保持，等待用户明确要求收线后再 reset/reseed 和停止。
