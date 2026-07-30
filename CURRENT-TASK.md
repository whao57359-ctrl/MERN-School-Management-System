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

## 下一动作

Codex 完成 staging 合成验收数据受控豁免：

1. 豁免必须同时满足 `NODE_ENV=staging`、真实设备验收开关、独立合成数据豁免开关，以及服务端创建的精确 staging 验收校区标记；任一条件缺失均继续要求有效声明。
2. 豁免只跳过合成数据的监护授权声明检查；可信账号、workspace、membership、资源归属及停止处理/删除限制继续执行。
3. 老师“我的”页只读显示管理员合规状态或 staging 合成验收状态，不再提供确认、撤回监护授权依据的控件。
4. 运行 Backend 合同、Native 合同、部署模板、课堂主链与静态检查；复核 production、错误校区和缺少开关时均 fail-closed。
5. 创建精确 scoped commit，备份并更新 staging 环境开关，部署同一 commit、确认健康与重启恢复，再用正式 AppID 重新生成真机入口。
6. 不得上传、提审、发布、真实外发、production deploy 或迁移真实数据。
