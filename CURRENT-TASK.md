# 当前唯一任务

## P0-NATIVE-V1-RELEASE-CANDIDATE-R1

- 人话任务名：ORPHEUS Class V1.0 独立本地发布候选集成与验证
- 当前状态：`GPT_REVIEW`
- 目标状态：`GPT_REVIEW`
- Starting HEAD：`72908676b52b1563cd83588fadf47d4c012e2481`
- Branch：`codex/p0-native-v1-release-candidate-r1`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-v1-release-candidate-r1`
- Native accepted input：`2237db541981644825dc045e14c839201e65ef24`
- Backend accepted input：`105eb1b72933bcb35b21a774c9dce1edb26612f3`
- Production endpoint guard input：`c43946e7fa58bf7b4b7bd74eb5e3ed2aecfebb2c`
- 明确排除：Task 9 `eb9ecad5940e212da73e8877d565367e8d9f76d8`、Task 10 `6aaaabdaa2e2da7cce5a561f7f013ed86764ed02`
- 当前日期：`2026-07-28`
- 授权来源：用户明确启动本地 V1 RC，授权独立 branch/worktree、独立任务卡、本地代码、测试、发布证据和候选提交；另明确授权一次性替换继承的旧生产任务卡以解除 branch/worktree drift。

### 唯一目标

以 `7290867` 为起点，精确集成已真机验收的 Native 输入 `2237db5`、已 accepted 的 Backend 输入 `105eb1b` 与 production endpoint 守卫 `c43946e`，形成不包含 Task 9/10 及后继功能的本地 V1.0 release candidate。补齐并验证评价修改与完成补课两个 PATCH 合同，保留鉴权、租户隔离、成员状态和 default-deny；外部输出默认关闭；首发只暴露已验收核心教学闭环；完成自动验证、candidate manifest、release checklist、handoff validator 和本地候选提交后停在 GPT Review。

### V1.0 产品 allowlist

- 老师登录与退出。
- 今日/本周课表。
- 班级、学员和精确课次。
- 班级课堂记录和学员评价。
- 修改已保存评价。
- 缺勤与完成补课。
- 成长记录回读。
- 家长文案草稿或成长图片的安全受控入口；无法满足关闭条件时直接隐藏。

### 允许修改

- 本任务全部自检通过后创建一个本地候选 commit；不得 amend、tag 或 Push。
- `CURRENT-TASK.md`
- `backend/controllers/miniappParentController.js`
- `backend/controllers/studentProgress-controller.js`
- `backend/models/studentProgressSchema.js`
- `backend/routes/route.js`
- `backend/security/transitionPublicApiPolicy.js`
- `backend/services/parentFeedbackDraftService.js`
- `backend/scripts/testProgressCreateOwnership.js`
- `backend/scripts/testTransitionPublicApiGate.js`
- `backend/scripts/testV1ReleaseContracts.js`
- `design-qa.md`
- `miniprogram-webview-shell/app.json`
- `miniprogram-webview-shell/pages/class-detail/**`
- `miniprogram-webview-shell/pages/classes/**`
- `miniprogram-webview-shell/pages/growth/**`
- `miniprogram-webview-shell/pages/profile/**`
- `miniprogram-webview-shell/pages/training-record/**`
- `miniprogram-webview-shell/pages/webview/**`
- `miniprogram-webview-shell/scripts/test-native-core-api.js`
- `miniprogram-webview-shell/scripts/test-native-draft-regeneration.js`
- `miniprogram-webview-shell/scripts/test-native-growth-analysis.js`
- `miniprogram-webview-shell/scripts/test-native-growth-preview.js`
- `miniprogram-webview-shell/scripts/test-native-orpheus-ui.js`
- `miniprogram-webview-shell/scripts/test-native-parent-image.js`
- `miniprogram-webview-shell/scripts/test-native-preclass-memory.js`
- `miniprogram-webview-shell/scripts/test-native-r7-ui.js`
- `miniprogram-webview-shell/scripts/test-native-slider-draft.js`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`
- `miniprogram-webview-shell/scripts/validate-native-pages.js`
- `miniprogram-webview-shell/scripts/validate-v1-release-candidate.js`
- `miniprogram-webview-shell/utils/growth-analysis.js`
- `miniprogram-webview-shell/utils/growth.js`
- `miniprogram-webview-shell/utils/lesson-content.js`
- `miniprogram-webview-shell/utils/lesson.js`
- `miniprogram-webview-shell/utils/preclass-memory.js`
- `miniprogram-webview-shell/utils/runtime-config.js`
- `miniprogram-webview-shell/utils/teacher-request.js`
- `miniprogram-webview-shell/utils/teaching-memory.js`
- `miniprogram-webview-shell/utils/teaching-ui.js`
- `docs/release/**`
- `docs/handoffs/**`

### 禁止修改与禁止动作

- 不引入 Owner bootstrap、Workspace/School 首次使用 UX、教师邀请/终止/重邀、synthetic review runtime、裂变奖励分享、未完成管理员功能或其他未经人工验收的新功能。
- 不修改其他 schema、API、依赖、package、构建配置、部署脚本或外部平台配置。
- 不读取、记录或提交 secret、真实账号、真实学生/家长隐私数据。
- 不 Push、tag、部署、写 production/staging、写真实数据库、微信上传、提审或发布。
- 不写 DNS、TLS、备案或微信后台；不创建真实审核账号。
- 不宣称 `DEVTOOLS_PASS`、`REAL_DEVICE_PASS`、`WECHAT_UPLOAD_READY` 或 `PRODUCTION_READY`。

### 强制安全条件

- `EXTERNAL_AUTO_SEND=false`
- `TEACHER_CONFIRMATION_REQUIRED=true`
- `FEATURE_FLAG_DEFAULT=false`
- `PROVIDER_FAILURE_FAIL_CLOSED=true`
- production API 仅允许 `https://api.orpheusclass.cn`；缺失、localhost、staging、非 HTTPS、错误 host/path/query/port 必须在请求前失败。
- Provider 缺失或开关关闭不得影响已保存教学记录，不得自动发送或绕过教师确认。
- Backend 必须兼容 V1 客户端既有字段语义。

### 验证要求

- Native 与 Backend 语法检查。
- 全部相关自动测试。
- 两个 PATCH API 合同、鉴权和跨租户拒绝测试。
- production endpoint 守卫测试。
- 外部输出关闭测试。
- 首发页面 allowlist 检查。
- Task 9/10 ancestry 与代码排除检查。
- `git diff --check`。
- 相关 build。
- candidate manifest 与 handoff validator。

### 外部发布条件登记

只在本地 release checklist 记录、不得写外部平台：`api.orpheusclass.cn` DNS、TLS、ICP 备案、小程序备案、正式 AppID、服务类目、隐私指引、request 合法域名、synthetic 审核教师账号、微信提审资料与截图。

### 当前证据与停止点

- 已完成第一阶段只读提交身份、parent、范围、Task 9/10 ancestry、production endpoint guard 与 schema/API 冲突核验。
- 已完成 Native/Backend 精确集成、两个 PATCH 合同、production endpoint fail-closed、外部输出默认关闭与 7 页 V1 allowlist。
- JS syntax、Native 页面/核心链/相关回归、Backend 合同/鉴权/跨租户/47 项 smoke、Frontend production build、`git diff --check` 均 PASS。
- Candidate manifest：`docs/release/V1_RELEASE_CANDIDATE_MANIFEST.json`。
- Release checklist：`docs/release/V1_RELEASE_CHECKLIST.md`。
- GPT Review handoff：`docs/handoffs/P0-NATIVE-V1-RELEASE-CANDIDATE-R1.md`。
- 依赖真实 authz 环境文件的 transition/legacy/web-authz 动态脚本未运行；未读取 secret、未连接真实数据库。
- 当前停止点：`IMPLEMENTATION_COMPLETE`、`SELF_CHECKING=PASS`、`RELEASE_CANDIDATE_CREATED=true`、`DEVTOOLS_REAL_DEVICE_ACCEPTANCE=NOT_RUN`、`NEXT=GPT_REVIEW`。

### 下一动作

GPT 对本地候选 commit 做只读独立审查；审查通过后仍须在同一精确 commit 上运行微信开发者工具和真机回归。本任务不得自动进入上传、提审或发布。
