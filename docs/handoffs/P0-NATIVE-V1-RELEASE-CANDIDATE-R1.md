# 人话结论

ORPHEUS Class V1.0 本地独立发布候选已完成实现与自动自检，已形成可审查的精确候选树。它只暴露老师核心教学闭环，Task 9/10、私教、反馈和未验收入口没有注册进首发页面；外部输出默认关闭。此结论不等于开发者工具、真机、微信上传、production 或用户验收通过。

# 当前任务与状态

- 任务：`P0-NATIVE-V1-RELEASE-CANDIDATE-R1`
- 状态：`GPT_REVIEW`
- `IMPLEMENTATION_COMPLETE=true`
- `SELF_CHECKING=PASS`
- `RELEASE_CANDIDATE_CREATED=true`
- `DEVTOOLS_REAL_DEVICE_ACCEPTANCE=NOT_RUN`
- Candidate commit：包含本 handoff 的提交；用 `git rev-parse HEAD` 解析。

# 用户目标

从已核验的 Native/Backend accepted 输入形成独立 V1.0 RC，补齐评价修改与完成补课 PATCH 合同，锁定生产 API，默认关闭外部输出，隐藏未验收功能，完成自动测试、build、manifest 和本地候选提交后交给 GPT Review。

# 约束与偏好

只允许本地集成、测试与候选提交。不 Push、不 tag、不部署、不写真实数据库或外部平台，不创建真实审核账号，不把自动检查写成真机或用户验收。

# 已完成

- 起始树、三个输入 commit、父关系、文件范围和 Task 9/10 ancestry 已核验。
- 已保存评价 PATCH 与完成补课 PATCH 已接入鉴权、角色、租户/成员所有权与 default-deny 策略。
- Native production API 只允许 `https://api.orpheusclass.cn`，错误/缺失/localhost/staging/路径/端口在网络请求前失败。
- 外部文案只允许显式开关后的草稿；默认开关关闭、禁止自动发送、必须教师确认、provider 失败安全降级。
- `app.json` 只注册 7 个已验收核心页面；私教、feedback、Task 9/10 首次使用/邀请链未进入首发。
- manifest：`docs/release/V1_RELEASE_CANDIDATE_MANIFEST.json`
- 外部清单：`docs/release/V1_RELEASE_CHECKLIST.md`

# 正在进行

无本地实现工作。下一接收方是 GPT Review。

# 阻塞

- 微信开发者工具编译和同一精确 RC commit 真机回归未运行。
- DNS、TLS、ICP、小程序备案、正式 AppID、服务类目、隐私指引、request 合法域名、审核教师账号和提审资料均未外部核验。
- 依赖真实 authz 环境文件的动态 transition/legacy/web-authz 脚本未运行；本任务没有读取或复制 secret，也没有连接真实数据库。等价核心合同、鉴权和跨租户拒绝已由自包含自动测试覆盖。

# 关键决策

- `7290867` 是集成起点，不伪称其直接包含 `2237db5`；其直接 parents 是 `da0556d` 与 `105eb1b`，Native accepted 文件按核验清单精确移植。
- `2237db5` 和 `105eb1b` 分别保留其已记录的人工/accepted 证据边界；本 RC 的新增集成仍需独立 Review 和真机验收。
- production endpoint 使用精确 guard commit `c43946e`，不使用“production 分支最新版”。
- 家长草稿入口默认隐藏；已有教学记录保存和成长回读不依赖 provider。

# Git 与运行环境

- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-v1-release-candidate-r1`
- Branch：`codex/p0-native-v1-release-candidate-r1`
- Starting HEAD：`72908676b52b1563cd83588fadf47d4c012e2481`
- Final HEAD：包含本 handoff 的本地候选提交，以 `git rev-parse HEAD` 为准。
- Backend 测试复用主工作区现有 `node_modules`，未安装依赖。
- Frontend production build 临时复用主工作区现有依赖；临时符号链接已移除。

# 验证证据

- JS syntax：全部修改 JS `node --check` PASS。
- Native 页面完整性：7 页 PASS。
- Native core/endpoint：92/92；合法 origin 1/1；拒绝 19/19；网络调用 0。
- Native 相关静态/单元回归：calendar、core API、custom actions、draft、growth、guided evaluation、UI、preclass、private dormant compatibility、R7、slider、guidance、teaching memory 全部 PASS。
- Backend：Progress ownership/评价修改/缺勤补课/跨教师/跨租户 PASS；lesson/class contracts PASS；V1 contracts PASS（2 PATCH、providerCalls=0、pages=7）；classroom smoke 47 PASS。
- Frontend：`npm run build:prod` PASS；仅有 Browserslist 数据过期警告，未更新依赖。
- `git diff --check` PASS。
- Candidate manifest SHA 校验与 Task 9/10 ancestry validator：最终提交后运行并记录。

# 下一步唯一动作

GPT 对本地 RC commit 做只读独立审查：从 manifest/parent/ancestry、两个 PATCH 的鉴权与合同、V1 allowlist、外部输出 fail-closed、endpoint guard 和测试证据核对。审查通过后仍需在同一精确 commit 上由人工运行微信开发者工具与真机回归。

# 禁止重新执行或重新讨论

不要重新选择模糊基线，不要合入 Task 9/10，不要打开未验收入口，不要创建账号，不要 Push/tag/部署/上传/提审/发布，不要把自动 PASS 解释为真机或用户验收。
