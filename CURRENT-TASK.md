# 当前唯一任务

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
