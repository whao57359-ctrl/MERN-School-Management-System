# 人话结论

ORPHEUS Class V1.0 原候选 `c0fd33a` 的独立 Review 发现两项 P1，已在原白名单内完成定向修复和本地回归。本文件所在提交即精确修复候选，等待独立复审；Task 9/10、私教、反馈和未验收入口仍未注册进首发页面，外部输出仍默认关闭。此结论不等于开发者工具、真机、微信上传、production 或用户验收通过。

# 当前任务与状态

- 任务：`P0-NATIVE-V1-RELEASE-CANDIDATE-R1`
- 状态：`GPT_REVIEW`
- `ORIGINAL_CANDIDATE_REVIEW=CHANGES_REQUIRED / P0=0 / P1=2`
- `REPAIR_IMPLEMENTATION_COMPLETE=true`
- `REPAIR_SELF_CHECKING=PASS`
- `REPAIR_CANDIDATE_COMMIT=SELF`
- `DEVTOOLS_REAL_DEVICE_ACCEPTANCE=NOT_RUN`
- 原 Candidate commit：`c0fd33a617d7d8d598b5fd3df065faa6ae112c52`。

# 用户目标

从已核验的 Native/Backend accepted 输入形成独立 V1.0 RC，补齐评价修改与完成补课 PATCH 合同，锁定生产 API，默认关闭外部输出，隐藏未验收功能，完成自动测试、build、manifest 和本地候选提交后交给 GPT Review。

# 约束与偏好

只允许本地集成、测试与候选提交。不 Push、不 tag、不部署、不写真实数据库或外部平台，不创建真实审核账号，不把自动检查写成真机或用户验收。

# 已完成

- 起始树、三个输入 commit、父关系、文件范围和 Task 9/10 ancestry 已核验。
- 已保存评价 PATCH 与完成补课 PATCH 已接入鉴权、角色、租户/成员所有权与 default-deny 策略。
- 修改评价已改为以 `expectedUpdatedAt`、Teacher、Student、DanceClass 和 School 为条件的原子 compare-and-set；并发更新或归属漂移返回 `409`。
- 完成补课会重新核对当前班级负责人和当前校区，班级改派后的原老师及跨校区记录均拒绝。
- Native production API 只允许 `https://api.orpheusclass.cn`，错误/缺失/localhost/staging/路径/端口在网络请求前失败。
- 外部文案只允许显式开关后的草稿；默认开关关闭、禁止自动发送、必须教师确认、provider 失败安全降级。
- `app.json` 只注册 7 个已验收核心页面；私教、feedback、Task 9/10 首次使用/邀请链未进入首发。
- manifest：`docs/release/V1_RELEASE_CANDIDATE_MANIFEST.json`
- 外部清单：`docs/release/V1_RELEASE_CHECKLIST.md`
- Review 修复自检：`docs/release/P0-NATIVE-V1-RC-REPAIR-SELF-CHECK-20260729.md`

# 正在进行

修复代码、回归测试和 manifest 已准备完成；用户已明确授权创建仅含 7 个文件的本地 scoped candidate commit，不 tag、不 Push。本文件所在提交必须先重跑 candidate validator，再交给独立 GPT Review。

# 阻塞

- 微信开发者工具编译和同一精确 RC commit 真机回归未运行。
- Cloudflare 与 Google 公共 DoH 均返回 `api.orpheusclass.cn` `NXDOMAIN`；正式 HTTPS health 当前不可达，真实设备 production API 闭环因此不能开始。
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
- 原候选 HEAD：`c0fd33a617d7d8d598b5fd3df065faa6ae112c52`。
- 修复 Candidate：`SELF`，即包含本文件的提交；精确 SHA 由该提交上的 `git rev-parse HEAD` 解析。
- Backend 测试复用主工作区现有 `node_modules`，未安装依赖。
- Frontend production build 临时复用主工作区现有依赖；临时符号链接已移除。

# 验证证据

- JS syntax：全部修改 JS `node --check` PASS。
- Native 页面完整性：7 页 PASS。
- Native core/endpoint：92/92；合法 origin 1/1；拒绝 19/19；网络调用 0。
- Native 相关静态/单元回归：calendar、core API、custom actions、draft、growth、guided evaluation、UI、preclass、private dormant compatibility、R7、slider、guidance、teaching memory 全部 PASS。
- Backend：Progress ownership/评价修改/缺勤补课/跨教师/跨租户 PASS；lesson/class contracts PASS；V1 contracts PASS（2 PATCH、providerCalls=0、pages=7）；classroom smoke 47 PASS。
- 新增反向行为：并发评价 CAS、学生/班级跨校区、班级改派后原老师补课、补课跨校区均 PASS。
- Frontend：`npm run build:prod` PASS；仅有 Browserslist 数据过期警告，未更新依赖。
- `git diff --check` PASS。
- Candidate manifest 的三个修复 payload SHA 已更新；Task 9/10 ancestry validator 必须在本文件所在提交上运行并记录。

# 下一步唯一动作

在本文件所在的精确候选提交上运行 manifest/ancestry validator，并交给 GPT 只读独立复审。复审通过且正式 API DNS/TLS/Backend 部署及 `/api/health` 具备后，仍需在同一精确 commit 上由人工运行微信开发者工具与真机回归。

# 禁止重新执行或重新讨论

不要重新选择模糊基线，不要合入 Task 9/10，不要打开未验收入口，不要创建账号，不要 Push/tag/部署/上传/提审/发布，不要把自动 PASS 解释为真机或用户验收。
