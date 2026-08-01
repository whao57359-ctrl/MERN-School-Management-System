# 当前唯一任务

## P0-NATIVE-REAL-DEVICE-ACCEPTANCE-R1

- 人话任务名：ORPHEUS Class 正式 AppID 远程 staging 真机验收准备
- 当前状态：`SELF_CHECKING`
- 最终人工门：`WAITING_REAL_DEVICE_ACCEPTANCE`
- Starting HEAD：`eb4194fd6f94becd3088e7029ac0a0bdfcaf2b38`
- Branch：`codex/p0-native-real-device-acceptance-r1`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-real-device-acceptance-r1`
- 统一 RC 参考：`c0fd33a617d7d8d598b5fd3df065faa6ae112c52`
- RC Review 修复输入：`eb4194fd6f94becd3088e7029ac0a0bdfcaf2b38`
- 首次使用实现参考：`7210537afe154314b03973f476e53cfd622f7c89`
- 首次使用治理登记参考：`e06114c471e53f6f565d2718b83302c9cb5b1304`
- Backend 部署参考：`79a0c52d5bc6e51fe38c9e570a78daca38c0eca7`
- 授权来源：用户于 `2026-07-29` 明确启动本目标模式长任务，并授权独立 worktree/branch、范围内代码与测试修复、scoped commits、远程 staging 部署与数据、正式 AppID DevTools 编译及预览；production、真实外部发送、微信提审和正式发布继续禁止。
- 本轮纠偏授权：用户于 `2026-07-30` 明确确认，仅为服务端明确标记的 staging 合成验收数据增加受控豁免；production 与真实未成年人数据继续 fail-closed；老师端不再承担监护授权自我声明。

## 唯一目标

将 ORPHEUS Class 推进到：使用正式 AppID、真实微信授权、远程 HTTPS staging Backend 和持久化 staging 数据库，在至少一台真实手机上可以直接完成最终人工验收。

在代码、自动验证、staging 部署、DevTools 编译和手机入口全部准备完成前，不停在中间计划、Review、自动测试失败或本地模拟门；仅在无法通过本机、代码、服务器或现有登录状态解决的外部条件下使用 `HARD_EXTERNAL_BLOCKER`，否则持续推进到最终人工门 `WAITING_REAL_DEVICE_ACCEPTANCE`。

## 已冻结背景结论

- `production-data-reconciliation`、`production-data-classification` 和 143 条 `PROBABLE_BUSINESS` 权威确认不属于本任务。
- `MIGRATION_AUTHORIZATION=NOT_GRANTED`。
- `PRODUCTION_WRITE=PROHIBITED`。
- 25 条异常成长记录与 2 个 parent 关联继续隔离。
- 不迁移本机 181 条历史数据到 staging 或 production。
- 不修改 production 数据库，不进行 production deploy。

## 允许修改

- 本任务允许为已验证的精确范围创建 scoped 提交（commit）；不得 amend，tag 仍需另行授权。
- `CURRENT-TASK.md`
- `backend/.env.example`
- `backend/index.js`
- `backend/package.json`
- `backend/package-lock.json`
- `backend/controllers/**`
- `backend/fixtures/**`（仅明确标记、去标识化的 staging acceptance 数据；不得复制本机 181 条历史数据）
- `backend/middleware/**`
- `backend/models/**`
- `backend/routes/**`
- `backend/scripts/**`
- `backend/security/**`
- `backend/services/**`
- `backend/utils/generateToken.js`
- `miniprogram-webview-shell/app.js`
- `miniprogram-webview-shell/app.json`
- `miniprogram-webview-shell/project.config.json`
- `miniprogram-webview-shell/components/**`
- `miniprogram-webview-shell/pages/**`
- `miniprogram-webview-shell/scripts/**`
- `miniprogram-webview-shell/utils/**`
- `deploy/staging/**`
- `docs/handoffs/P0-NATIVE-REAL-DEVICE-ACCEPTANCE-R1*`
- `docs/release/P0-NATIVE-REAL-DEVICE-ACCEPTANCE-R1*`
- `docs/testing/P0-NATIVE-REAL-DEVICE-ACCEPTANCE-R1*`

## 已授权运行与外部副作用

- 在本 worktree 内小步实现、运行最小相关自动测试并修复普通工程阻断。
- 建立明确标记的 staging acceptance 数据；修改前做可恢复备份。
- 部署及重启远程 staging Backend；仅连接 staging 数据库。
- 打开微信开发者工具，使用正式 AppID 编译并生成预览入口。
- 创建精确 scoped commits；不得 amend。
- 只有部署流程确实依赖远端分支时，才 Push 当前验收分支；Push 前必须复核 exact branch、exact commit、目标 remote 和 staging 依赖。
- 可安装本任务确实缺失且已在项目清单声明的依赖；不得升级或替换无关依赖。

## 禁止修改与禁止动作

- 禁止修改 production 配置、production 数据库或 production 数据。
- 禁止把本机 181 条历史数据迁入 staging 或 production。
- 禁止切换 production 数据库、production deploy、微信提审、正式发布或上线。
- 禁止开启真实外部发送、调用真实外部 provider、向家长或第三方发送消息。
- 禁止修改真实用户密码、删除历史数据或把 fixture 伪装为真实业务数据。
- 禁止读取、回显、写入文档或提交 secret、token、cookie、私钥、真实学生或家长隐私数据。
- 禁止修改 `miniprogram-webview-shell/project.private.config.json`、无关 frontend、无关项目、全局配置、accepted tag 或其他 worktree。
- 禁止整体 merge 不相关历史分支、强制 Push、改写历史、broad staging 或 `git add .`。

## 验收环境硬条件

1. 正式 AppID，不使用 `touristappid`。
2. 真实 `wx.login` / 微信身份链，不使用合成 Owner/Teacher 选择代替真实身份。
3. 手机只连接远程 HTTPS staging API，不依赖 `127.0.0.1`、localhost 或 5102 loopback。
4. 微信 request 合法域名真实生效。
5. staging Backend、数据库和登录状态持久化；刷新、重进和 Backend 正常重启后关键状态可恢复。
6. 外部输出保持关闭：`directUseApproved=false`，不真实发送，不调用真实 provider。
7. 验收数据明确标记为 staging acceptance 数据。

## 必须准备的手机主链

### A. 真实身份和环境

- 正式 AppID 小程序通过预览或体验入口打开。
- 真实微信身份完成授权/登录；服务端决定账号、workspace 和 membership。
- 不出现合成 Owner/Teacher 身份选择页；不依赖 loopback。

### B. 首次使用闭环

1. 首次进入并创建或进入 staging 验收工作空间。
2. 创建验收班级。
3. 创建固定课次或进入明确课次。
4. 进入班级课堂记录并记录 Task 6 课堂事实。
5. 进入 Task 7 草稿确认。
6. 到达“验证外部输出仍关闭”入口。
7. 点击后进入 `WAITING_EXTERNAL_OUTPUT_GATE`，保持 `directUseApproved=false` 且未外部发送。
8. 退出或刷新后重新进入，由服务端恢复上述状态。
9. 若正式首次使用必经链包含邀请，则准备创建、撤销、重签发、旧邀请永久失效和新邀请由另一真实微信账号接受的最终物理步骤。

### C. 核心页面

- 首页、课表或周日历、班级、学员、班级记录、学员评价、成长回读、我的/账号页面可达。
- 无阻断白屏、主要按钮失效、安全区遮挡、关键越界或异常返回路径。
- 请求失败反馈可理解；staging/fixture 不误标为 production 真实数据。

## 自动验证与证据

- 精确核对 `7210537...` 18 路径实现与当前基线；只移植当前 schema 和正式登录链真正需要的内容。
- Native/Backend 触及 JS 语法检查。
- 正式 AppID、staging HTTPS origin、loopback 拒绝和 request 合法域名静态/行为检查。
- 真实微信登录、workspace/membership、邀请和状态恢复相关合同测试。
- 首次使用、Task 6/7、外部输出关闭和 persistence 合同测试。
- 注册 Native 页面静态检查、核心链与相关回归。
- Backend 课堂主链 smoke 与触及合同测试。
- DevTools 正式 AppID 编译/预览证据。
- 远程 staging `/api/health`、Backend 日志和重启恢复证据。
- `git diff --check`、显式 changed/untracked set 和 scoped commit 复核。
- 自动结果、DevTools、服务器探测和用户真机验收分开陈述。

## HARD_EXTERNAL_BLOCKER

仅以下无法由本机、代码、服务器或现有登录状态解决的外部条件可提前停止：

- 正式 AppID 不存在或当前微信账号无项目权限。
- 微信公众平台合法域名必须由管理员人工确认。
- HTTPS 域名或备案状态不允许微信真机请求。
- 微信开发者工具登录失效且必须用户扫码。
- 最终手机扫码或第二微信账号必须由用户本人完成。
- 缺少无法从现有安全存储获得的凭据。

出现时只返回一个最小人工动作；用户完成后继续本任务，不新建任务。

## 本轮受控豁免候选证据（2026-07-30）

- 实现提交：`650f6be946b19a7a1b00edb508038c9df22d0a43`。
- staging 已部署代码 HEAD：`72f459ac8c4876a69e504038fef4469f8e8e3db0`；包含 staging 部署授权证据。
- Backend 合同、账号工作空间合同、V1 相关合同、课堂主链 smoke、Native 核心链、注册页面静态检查、部署模板和相关事实合同均通过。
- staging 部署命令 ExitCode 为 `0`；服务端精确合成验收校区标记计数为 `1`。
- 公开 HTTPS `/api/health` 返回 `environment=staging`，`releaseCommit=72f459ac8c4876a69e504038fef4469f8e8e3db0`。
- staging 合成数据豁免开关已启用；部署证据明确记录 `productionTouched=false`。
- 微信开发者工具使用正式 AppID `wx98ca394b60483908`，从本 worktree 的 `miniprogram-webview-shell` 生成新预览，代码包约 `430.4 KB`。
- 上述自动、服务器和 DevTools 证据不等于真机或用户验收。

## 下一动作

用户于 `2026-07-31` 提供两台不同真机截图，确认老师首页存在可横向拖动的额外空间；人工验收未通过，本任务退回 `IMPLEMENTING`。

Codex 已完成老师首页横向溢出热修复候选：

1. 老师首页根容器和课表容器已限制为视口宽度并隐藏横向溢出，纵向滚动规则未改变。
2. 首次使用卡片、邀请卡片、长邀请引用和操作按钮已增加宽度收缩、强制换行及操作区换行边界。
3. 只修改老师首页 WXSS 和对应静态守卫；未改业务逻辑、Backend、API、schema、其他页面布局或颜色体系。
4. Native R7 守卫 `24/24`、页面完整性 `7/7`、老师核心链 `93/93`、首次使用及真实设备首次使用合同、当前 V1 路由合同和 `git diff --check` 均通过。
5. 历史 `validate-v1-release-candidate.js` 因未识别当前 `minorDataGate("PROGRESS_PARAM")` 安全中间件而失败；当前 V1 路由合同已确认相同路由仍存在且 `externalProviderCalls=0`，本热修复不修改该过期守卫。
6. 热修复提交：`bf43950dd80e09eb7eb2577075883854c9f4d791`。
7. 微信开发者工具使用正式 AppID `wx98ca394b60483908` 生成新预览成功，代码包约 `430.9 KB`；未上传、提审或发布。
8. 用户用本轮最新二维码在两台真机打开老师首页，分别尝试左右拖动页面、上下滚动长内容，并确认不再出现横向空白或横向滚动条；只有用户明确通过后才继续剩余真机主链。

用户于 `2026-08-01` 回报本轮真机结果：

1. 正式 AppID 真机进入账号二已分配的 `Staging 验收拉丁舞班` 通过。
2. 课前 Brief / 历史教学记录读取通过，未再出现授权错误。
3. Task 6 因该班级当前没有学生而阻断；老师端没有新增学生或班级入口。老师端管理入口不在本任务扩展范围，继续保持 Admin / 服务端受控配置边界。
4. 当前任务据此退回 `IMPLEMENTING`：先备份精确 staging 验收记录，再仅向上述明确标记的合成验收班级幂等补充去标识化合成学生；复核班级学员计数、老师归属和 `productionTouched=false` 后，交回真机刷新并继续 Task 6。

Codex 于 `2026-08-01` 完成受控 staging 合成学员补充：

1. 新增一次性 provision 脚本及独立合同守卫；脚本仅接受 `NODE_ENV=staging`、两个 staging 专用开关、精确 loopback MongoDB `dance-school-staging-acceptance` 和显式确认短语。
2. 写入前 dry-run（命令 `c-hz06sotb69albls`，执行 `t-hz06soteq391rsw`）确认精确校区和班级各 `1` 条、老师已分配、班级及目标合成学员均为 `0`，未写入。
3. apply（命令 `c-hz06sotv41wowsg`，执行 `t-hz06sotyt1k3474`）仅创建 `Staging 合成验收学员 01`：班级学员 `0 -> 1`、目标学员 `0 -> 1`、`changed=true`。
4. 写入前备份引用为 `acceptance-student-20260801T143855Z-100289`；目录权限 `0700`，写前快照与回执权限 `0600`，均为 root 所有。
5. apply 过程中 staging 服务未重启；production 服务状态和 PID 未变化；`externalProviderCalls=0`、`productionTouched=false`。
6. 写入后 dry-run（执行 `t-hz06sou3c1ijke8`）确认班级和目标合成学员均稳定为 `1`、`changed=false`，证明重复运行不会新增第二条。
7. 公开 HTTPS `/api/health` 继续返回 `environment=staging`、数据库已连接、`releaseCommit=72f459ac8c4876a69e504038fef4469f8e8e3db0`。
8. 当前进入 `SELF_CHECKING`：完成本地脚本、合同、diff 和 scoped Git 复核后，交回账号二真机刷新班级并继续 Task 6；本轮没有改 Native 包，无需重新扫码。

不得上传、提审、正式发布、真实外发、production deploy、迁移真实数据、创建 tag 或 Push。
