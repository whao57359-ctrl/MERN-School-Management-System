# 当前唯一任务

## P0-ORPHEUS-PRODUCTION-RC-INTEGRATION-01-R1

- 人话任务名：ORPHEUS Class 不迁移旧数据的 production RC 本地集成与验证
- 当前状态：`IMPLEMENTING`
- Starting HEAD：`86664fb81e6343848c200a008f77a91c6a50e00d`
- Branch：`codex/p0-production-rc-integration-r1`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-production-rc-integration-r1`
- Task run ID：`orpheus-production-rc-integration-20260804-r1`
- 授权来源：用户明确接受不迁移旧数据，并于 2026-08-04 授权创建本分支及独立 worktree，按已确认范围实施本地 RC 集成与验证；用户随后明确要求持续推进至上线、授权真机测试前的每一步动作。该持续授权覆盖本任务在正式 Review 通过后所需的精确 RC commit、RC tag、Git push、post-commit attestation、受控 Linux 构建、production 配置／DNS／部署与正式 DevTools 编译；仍须逐门验证、失败即停，不覆盖真实业务数据迁移、微信上传／提审／正式发布或代替用户真机验收。本次退回只处理正式 Review 发现，不在发现关闭前执行上述高风险动作。

## 唯一目标

以已完成 staging 真机验收的 `86664fb` 为业务底座，形成一个可交给独立审查和后续 production 外部门验证的本地 ORPHEUS Class production release candidate：Native 实际选择 production API；Backend 具备 fail-closed production 运行合同、真实微信身份交换和邀请／预批准制账号启动合同；首次 Owner 可在服务端受控资格下完成全新 Workspace 建立；Admin H5 生产构建只开放 Admin；production 发布骨架、RC manifest、检查清单和验证器与当前代码一致。旧 production 数据不迁移、不读取、不核验。

## 已确认实现边界

- 生产微信登录只允许真实 provider；production 永久拒绝 synthetic、配置缺失、超时和异常响应，不记录或输出 code、AppSecret、openid、unionid、token 或环境变量值。
- production 不开放公众自助注册。Teacher 采用服务端预批准／邀请资格；首次 Owner 采用一次性、服务端受控资格。资格只以不可逆身份摘要匹配，不把原始微信主体标识写入日志、文档或测试输出。
- 新 production 从空数据开始；不迁移旧老师、班级、学生、课表、课堂、评价、家长或附件数据。首次 Owner 的正式生产执行属于后续独立生产写入门，本轮只实现并用合成数据验证合同。
- 复用既有 Account、Verification、Workspace、Membership、legacy Teacher 和 first-use 原子事务，不复制 staging 自动批准逻辑；未预批准、资格重复／失效、跨主体、跨 Workspace 或事务能力不足均 fail-closed。
- Native 首次建班改为真实可填写的班名、舞种、级别、星期和起止时间；移除 staging／验收专用文案和固定测试值，不改变已验收课堂反馈、成长回读与未成年人数据保护链。
- production runtime 强制精确 HTTPS CORS、强 JWT、本地认证 Mongo、公共写入口保护、精确 release commit、数据库健康和事务能力合同；Admin email allowlist 与 Teacher 微信身份授权分离。
- production 发布物在同一精确源码状态下包含 Backend 与 Admin H5，并保留可校验哈希、原子激活和回滚骨架；本轮只做本地语法、模板与构建验证，不部署。
- RC validator/manifest/checklist 只记录当前本地证据；DevTools、真机、production 部署、上传、提审、发布和用户验收分别保留为未完成独立门。

## 允许修改

- `CURRENT-TASK.md`
- `backend/.env.example`
- `backend/index.js`
- `backend/routes/route.js`
- `backend/security/productionRuntimePolicy.js`
- `backend/services/wechatIdentityService.js`
- `backend/services/productionIdentityBootstrapService.js`
- `backend/services/workspaceContextService.js`
- `backend/controllers/teacher-controller.js`
- `backend/scripts/testProductionRuntimePolicy.js`
- `backend/scripts/testProductionWechatIdentityContract.js`
- `backend/scripts/testProductionAccountBootstrapContract.js`
- `backend/scripts/testAccountWorkspaceContract.js`
- `backend/scripts/testFirstUseOnboardingContract.js`
- `backend/scripts/authzSandboxData.js`（仅补齐当前 Account／Workspace 会话所需的合成 fixture，不改变 production 数据工具）
- `backend/scripts/testTeacherWebAuthzCompat.js`（仅让合成写入先建立并绑定现行已确认班级课堂事实）
- `backend/.env.authz.local`（仅由既有 guard 生成的 gitignored 本地合成测试配置；不得读取、回显、复制或提交其值）
- `deploy/production/README.md`
- `deploy/production/build-backend-release.sh`
- `deploy/production/activate-release.sh`
- `deploy/production/dance-school.service.template`
- `deploy/production/nginx-http-bootstrap.conf.template`
- `deploy/production/nginx.conf.template`
- `deploy/production/testDeploymentTemplates.js`
- `frontend/package.json`
- `frontend/src/config/publicAuthEntry.js`
- `frontend/src/App.js`
- `frontend/scripts/testProductionAdminSurface.js`
- `frontend/build-prod`、`frontend/build-prod/**`（仅 `build:prod` 生成的本地 ignored 验证产物，不纳入 Git payload）
- `miniprogram-webview-shell/project.config.json`
- `miniprogram-webview-shell/utils/runtime-config.js`
- `miniprogram-webview-shell/pages/webview/index.js`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/webview/index.wxss`
- `miniprogram-webview-shell/pages/profile/index.wxml`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`
- `miniprogram-webview-shell/scripts/test-native-real-device-first-use.js`
- `miniprogram-webview-shell/scripts/validate-v1-release-candidate.js`
- `docs/release/V1_RELEASE_CANDIDATE_MANIFEST.json`
- `docs/release/V1_RELEASE_CHECKLIST.md`

## 受控运行与发布授权

- 允许使用既有 guard 创建本地 gitignored authz sandbox 配置，在固定 `127.0.0.1:27027`／`127.0.0.1:5102` 和全新合成数据库中完成集成合同；只允许合成数据，结束时必须确认端口关闭，配置值不得读取、回显、复制或提交。
- 只有 fresh 独立 Review 明确 `PASS / NO_OPEN_P0_P1_P2` 且完整本地矩阵通过后，才允许显式暂存任务卡列出的精确路径并创建一个 RC commit；随后才允许创建非覆盖 RC tag、push 当前分支与该 tag，并生成仓库外 post-commit attestation。
- 只有 clean exact commit 与 attestation 一致后，才允许在受控 Linux/glibc builder 生成双 archive／双 SHA-256，并在不回显凭据值的前提下检查和补齐本 RC 所需 production 配置、Admin DNS/TLS、systemd/Nginx 与发布目录。
- production 只允许激活该 exact RC，并由服务启动创建／核验全新 `orpheus-class-production` 数据库的关键唯一索引；禁止读取、迁移、备份、恢复或改写旧 production 业务数据。部署后必须回读 `/api/health` 精确 commit、Admin H5 与回滚能力。
- 部署与正式 DevTools 编译完成后，状态必须停在 `WAITING_MANUAL_TEST`，由用户执行同版本真机登录与业务闭环；本任务在用户真机验收前不执行微信上传、提审或正式发布。

## 禁止修改与禁止动作

- 不读取、不核验、不迁移、不备份、不恢复、不 seed 旧 production 数据；除上述全新专属数据库的服务启动索引合同外，不执行 production bootstrap 或人工生产数据写命令。
- 不读取、回显、复制或保存连接串、用户名、密码、token、cookie、微信 code、AppSecret、openid、unionid、真实身份信息、真实教师／学生／家长正文或环境变量值。
- 不恢复公众注册、Guest、旧 Teacher/Student/Parent H5 主线，不降低 Account、Verification、Membership、Workspace、ownership、minor-data 或 Transition Public API Gate。
- 不复制 staging synthetic 身份、自动审批、自动绑老师或验收数据准备逻辑到 production；不把 allowlist 原始身份值提交到 Git。
- 不处理 Harness 状态机、命令助手 shell、通用运维工具或新治理任务；SSH、sudo、systemd、Nginx 仅限上述 exact RC 的只读预检、受控激活、健康回读与失败回滚，不扩大为通用服务器管理。
- 不修改未列入范围的业务模块、schema、依赖或本地私有配置；不清理其他 worktree 或未知 dirty/untracked。
- 不 merge、rebase、改写历史、force push、删除旧 release、微信上传、提审或正式发布；commit、tag、push、deploy 只能在上述独立门通过后按持续授权顺序执行。

## 最小验证与验收边界

- Backend：production runtime、真实微信 provider、production 账号预批准／首个 Owner bootstrap、Account/Workspace、first-use、minor-data、V1 contract、classroom smoke 均使用静态、mock 或合成数据验证。
- Native：页面注册、production runtime 实际选择、首次真实建班输入、登录／Workspace／课堂／评价／成长核心链静态和 mocked 合同通过；不得把 staging profile PASS 当作 production PASS。
- Admin H5：`build:prod` 只产出 Admin surface，public Teacher/Student/Parent auth 路由在生产构建中不可达。
- 发布骨架：shell 语法、发布合同与正／负行为夹具通过；exact-commit Backend + Admin H5 archive、双 digest 和目标平台兼容验证属于后续 post-freeze 外部门，本轮不生成、不触碰服务器。
- RC 证据：manifest 与当前工作树 payload hash 一致；checklist 明确本地自动证据、缺失的 production/平台/真机/用户门；自动结果不冒充人工验收或上线。
- 收口前运行最小相关语法/合同/构建、`git diff --check`、`git status --short --untracked-files=all` 和独立安全复核。

## 实现结果与本地证据

- Backend production runtime 已固定专属新数据库 `orpheus-class-production`，拒绝系统库、旧库、staging/smoke/test 目标、IP literal CORS 和微信占位配置；真实微信 provider、预批准／首 Owner、Account／Workspace、first-use、minor-data、V1、课堂主线与 ownership 适用合同均通过。
- Native 实际选择 `https://api.orpheusclass.cn`；页面 `7/7`、核心链 `96/96`、production origin 正例 `1/1`／拒绝 `19/19`、mock 网络调用 `0`，production first-use、账号／Workspace、课堂／评价／成长适用合同通过。基础库固定为 `3.16.2`；正式 DevTools 兼容仍是外部门。
- Admin H5 production build 在隔离临时源码中使用与当前 lockfile 一致的既有依赖完成，未安装或修改依赖；产物无 source map，bundle 仅保留 `/Adminlogin`，不含 `/Teacherlogin`、`/Studentlogin`、`/Parentlogin`。活动 worktree 的 `build-prod` 仅为 ignored 本地验证产物，不进 Git payload。
- 发布骨架改为 exact-commit 临时 frontend + 最小环境构建、commit-bound Backend dependency archive、双 SHA-256、规范 tar 路径、root-owned 输入与 FD pin、commit/lock、Linux／arch／glibc／Node ABI、`bcrypt` service-user 加载、原子激活与回滚；shell 语法、正／负行为夹具和模板合同通过。因本轮无 commit 且本机非受控 Linux builder，未生成可部署 archive。
- RC pre-freeze manifest 已刷新并复验：`payloadFiles=373`、`dirtyFiles=36`、staged `0`，payload mode + SHA-256 与当前源码一致；manifest 明确不充当 frozen commit attestation，未来 commit 后需独立外部 attestation。
- 前一轮 Codex 三路独立 Review 已修复数据库隔离、微信占位/CORS、依赖 artifact、frontend 封闭构建、native dependency 平台、tar 规范化／TOCTOU 和基础库漂移等发现；但 2026-08-04 fresh 正式独立 Review 重新发现发布链 `P1 × 4`、行为证据 `P2 × 1`，以及 Backend index readiness／未知登录异常脱敏候选 `P2 × 2`，因此正式结论为 `REJECT`，任务已退回 `IMPLEMENTING`。
- 当前明确待修：激活单飞锁；`/opt/dance-school`／`releases` 完整可信路径链；builder 输出目录所有权、权限、并发锁与无覆盖原子发布；exact-commit Admin-only bundle 校验进入打包门；补路径／锁／发布行为夹具；production 关键身份索引建成并核验后才监听／健康；`TeacherLogin` 未知异常统一脱敏。
- fresh authz sandbox 首次真正运行后确认既有合成 fixture 仍只签发旧 Teacher token，现行 Workspace 中间件按设计以 401 拒绝，导致三个集成脚本无法验证预期的 200／403 分支；允许仅在 `NODE_ENV=authz-sandbox + AUTHZ_SANDBOX=true` 下为合成老师补齐 Account／Verification／Workspace／Membership／Mapping，并让既有 sandbox 登录签发实时解析后的 Workspace token。production 和 staging 的登录合同不得改变。
- Workspace token 与声明补齐后，Teacher authz 集成继续推进到合法本人评价写入时因旧夹具未提交 `classLessonRecordId` 得到现行合同预期的 400；测试只能先通过受保护 API 建立已确认班级课堂事实，再用其服务端返回 ID 创建个人评价，不得放宽“个人评价必须关联已确认班级课堂事实”。
- 已声明例外：staging 专用 `test-native-core-api.js --local-guards` 与 production 文案合同冲突，标记 `NOT_APPLICABLE_TO_PRODUCTION_RC`；`test-native-teaching-memory.js`、`test-native-orpheus-ui.js`、`testStudentLessonRecordContract.js` 在当前 RC 与干净 `86664fb` 均同样失败，登记为继承基线；Transition gate 仅运行 `--static-only`，完整 authz sandbox 集成未运行。详情见 `docs/release/V1_RELEASE_CHECKLIST.md`。
- 本轮未连接、读取或写入 production；未读取或回显凭据／真实身份值；未 staging、commit、tag、push、deploy、微信上传、提审或发布。

## 下一动作

在本任务既有允许文件内定向关闭 fresh 正式 Review 的 `P1/P2`，补足行为夹具与 Backend 合同并重跑完整本地矩阵；再次提交独立 Review。只有 Review 明确 `PASS / NO_OPEN_P0_P1_P2` 后才进入精确 RC 冻结，随后依序完成 post-commit attestation、受控 Linux exact-artifact build、production 部署与 DevTools，最终停在用户真机测试门。

---

# 前序任务档案

## ORPHEUS-BETA-TEACHER-SELF-SERVICE-01-R1

- 人话任务名：Beta 新教师最小自助建班、固定课表、合成学员与未成年人数据声明恢复
- 当前状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`0168f16539d6fb7150683c1f75293cc2e6fbaab1`
- Branch：`DETACHED`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-beta-teacher-self-service-r1`
- 授权来源：用户在本对话明确授权恢复第二位受邀教师从空状态完成首节课教学闭环，并于 2026-08-03 明确确认个人 Workspace OWNER 未成年人数据声明边界及 Transition Public API Gate 的四条精确教师写路由放行；不授权 commit、tag、push、deploy、生产或真实未成年人数据。

## 唯一目标

让个人教学 Workspace 的第二位受邀教师在空状态下，使用既有 Native handler 和既有后端能力创建自己的班级、设置固定课表，并在本人以 Workspace OWNER 身份完成既有未成年人数据授权声明后添加脱敏测试学员；保持课堂记录、学生评价、成长回读和退出重进恢复既有链路，以及跨教师、跨班级、跨 Workspace 的 fail-closed 保护。

## 已确认实现边界

- Native 仅恢复既有班级创建与固定课表入口，复用 `pages/classes/index.js` 的 `submitCreateClass`、`submitSchedule`；不恢复删除、归档、基础资料编辑、私教或完整排课。
- 采用 Workspace 级、一次确认方式接入既有 `GET/PATCH /Workspace/MinorData/Declaration`：首次添加、切换 Workspace 或本机确认缓存失效时读取服务端状态；只有服务端已判定为当前个人 Workspace OWNER 的会话可确认。确认内容覆盖教学数据管理权、十四周岁以下监护人授权、最小必要信息；服务端既有记录保留 Account、Workspace、lifecycleVersion、确认时间和有效状态。已确认后的后续表单不重复弹窗或勾选，只由服务端 `minorDataGate` 静默复核；服务端返回声明撤回或失效时清除仅作 UX 用的本机确认提示并引导重新确认。过期的同范围既有声明只在 Owner 主动重新确认时复用既有 `REVOKE → CONFIRM` 生命周期，不暴露通用撤回入口。现有服务端没有独立于撤回/失效的“声明政策版本”信号；其现有 lifecycleVersion 在撤回时递增，若未来需要独立版本升级后强制重确认，必须另行授权服务端合同，不能在本轮推断或新建。
- 未完成有效声明时，班级创建和课表设置继续可用，添加学员 fail-closed；普通 `WORKSPACE_TEACHER` 不能确认、不能替其他 Workspace 确认；不降低 `minorDataGate`。
- Transition Public API Gate 仅将以下四条精确路由列为 `SECURED_CORE`：`POST /Teacher/DanceClasses`、`PUT /Teacher/DanceClasses/:id/schedule`、`POST /Teacher/DanceClass/Students/:id`、`PATCH /Teacher/DanceClasses/students/:id`。微信身份、Account、Membership、Workspace、legacyTeacher、minorDataGate 和 teacher ownership 均保留。
- `DELETE /Teacher/DanceClasses/:id`、私教、移班、删除学员及其他非上述精确路由继续为 `BLOCKED_TRANSITION`。当前策略中既有误列为 `SECURED_CORE` 的八条私教路由将移回默认阻断，避免扩展本轮能力。
- 新建班、课表、添加和编辑归属仅从服务端受信任 Workspace/Membership/legacyTeacher 上下文取得；不得使用请求体的 `teacherId`、`teacherEmail`、`teacherName`、Account 或 Workspace 字段。

## 允许修改

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/classes/index.wxml`
- `miniprogram-webview-shell/pages/classes/index.wxss`
- `miniprogram-webview-shell/pages/class-detail/index.js`
- `miniprogram-webview-shell/pages/class-detail/index.wxml`
- `miniprogram-webview-shell/pages/profile/index.js`
- `miniprogram-webview-shell/pages/profile/index.wxml`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`
- `miniprogram-webview-shell/scripts/test-native-r7-ui.js`
- `miniprogram-webview-shell/scripts/test-native-core-api.js`
- `backend/controllers/danceClass-controller.js`
- `backend/controllers/student_controller.js`
- `backend/security/transitionPublicApiPolicy.js`
- `backend/scripts/testTransitionPublicApiGate.js`
- `backend/scripts/smokeClassroomMainlineGuard.js`
- `backend/scripts/testTeacherSelfManagementControllerContract.js`

## 禁止修改与禁止动作

- 不修改声明 controller、service、route、schema、数据库、生产／staging 配置或数据；不连接 production；不使用真实未成年人数据、凭证、cookie 或 token。
- 不恢复或实现校长端、校区管理、家长端、招生、缴费、课消、财务、教室/教师排班、私教、移班、删除学员、批量导入、公众注册或整体 UI 重构。
- 不处理、使用、提交或清理任何其他 worktree 的 155 个 untracked 文件；不修改 DevTools 本地配置；不混入 Impeccable、critique 或 staging 运维脚本。
- 不 commit、tag、push、上传、提审、发布或 deploy；不创建候选 commit 或验收副本，除非用户后续另行授权。

## 最小验证与验收边界

- 自动合同至少覆盖：空教师建班及受信任归属、本人固定课表、本人班添加合成学员、伪造教师字段无效、未登录/无 Membership/无有效声明/跨教师/跨 Workspace 拒绝、学生编辑暂停不回退、四条精确路由放行且删除和私教继续阻断、Native 无关入口静态守卫。
- 自动检查只使用本地 mock、静态源码或合成/脱敏数据；不替代真机、真实微信账号或业务验收。
- 完成自动检查后更新状态为 `WAITING_MANUAL_TEST`，停在第二个真实教师账号的人工链路：登录 → 个人 Workspace 声明 → 创建班级 → 设置课表 → 添加脱敏测试学员 → 课堂记录 → 评价 → 成长回读 → 退出重进 → 验证无法访问第一位教师数据。

## 下一动作

实现、离线合同和独立安全复核已完成，停在 `WAITING_MANUAL_TEST`。人工链路应由第二个真实教师账号使用脱敏学员执行；但“exact-commit 干净验收副本”仍需要用户单独授权创建候选 commit，当前不进行任何 Git 写操作。未获该授权前，不开始新的功能、staging、deploy 或下一阶段。

---

# 已验收任务档案

## P0-RC-STUDENT-PROGRESS-OWNERSHIP-HOTFIX-01-R1

- 人话任务名：RC 课后评价历史老师归属最小修复与回归验收
- 当前状态：`ACCEPTED`
- Starting HEAD：`ab7f1a0c9dd1f86f4d069fd93cf272e0d602c7d9`
- Branch：`codex/p0-native-real-device-acceptance-r1`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-real-device-acceptance-r1`
- 授权来源：用户于 2026-08-02 明确授权将已结束旧任务切换为本任务；仅覆盖旧任务状态造成的 `TASK_STATE_READ_ONLY / IMPLEMENTATION_NOT_AUTHORIZED_BY_STATE` 治理阻断，不覆盖其他安全门。
- 验收登记授权：用户于 2026-08-02 明确确认“人工验收通过”，随后再次确认仅将本任务登记为 `ACCEPTED`；只覆盖本次状态转换造成的 `TASK_STATE_READ_ONLY / IMPLEMENTATION_NOT_AUTHORIZED_BY_STATE` 阻断，不覆盖其他安全门。

## 唯一目标

修复班级从旧老师转交给当前老师后，小程序把旧老师提交的同课次学生评价误当成当前老师可编辑记录、继而发送跨老师 `PATCH` 并收到 403 的 RC 阻断。旧老师评价继续保持只读历史；当前老师只能编辑本人评价，没有本人评价时按既有 `POST` 协议创建本人记录。不得放宽后端所有权校验。

## 已确认根因

- 真机/开发者工具复现请求为 `PATCH /api/Teacher/StudentProgress/:id`，响应 `403`，后端原始消息为“只能修改本人提交的学生评价”；拒绝发生在写入前，旧评价未被覆盖。
- staging 验收班级此前从其他 legacy Teacher 精确转交给当前验收老师；历史 `StudentProgress.teacher` 保留原提交人符合安全要求。
- `progressListByTeacher` 按当前老师所带班级返回历史记录；评价页的同课次记录选择没有先限定 `record.teacher === 当前 session teacher`，导致旧老师记录进入修改态。

## 允许修改

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/training-record/index.js`
- `miniprogram-webview-shell/scripts/test-native-core-api.js`

## 禁止修改与禁止动作

- 不修改 backend、API、schema、数据库、权限策略、保存协议、登录、Workspace、Membership、其他页面或构建配置。
- 不修改、删除或迁移 staging/production 数据；不连接 production，不放宽“只能修改本人提交评价”的后端保护。
- 不处理或清理既有 155 个 untracked 文件，不做无关重构。
- 不 commit、tag、push、上传、提审、发布或 deploy。

## 最小实现与验证边界

- 同课次可编辑记录只允许从当前 session teacher 本人提交的记录中选择；旧老师记录仍可作为历史教学记忆来源，但不得触发修改按钮或 `PATCH`。
- 当前老师没有本人同课次评价时，页面沿用现有新建态和 `POST /Teacher/StudentProgress`，关联当前老师本人已确认的班级课堂事实。
- 回归至少覆盖：旧老师同课次记录不能成为 `existingRecord`；当前老师本人记录仍可进入编辑；后端跨老师更新保护保持通过；Native 静态检查通过。
- 自动检查通过后状态停在 `WAITING_MANUAL_TEST`；自动结果不代替真实手机重新保存、回读与退出重进验收。

## 实现结果与自动验证

- 评价页新增同课次记录所有权选择器：显式属于其他老师的记录不会成为 `existingRecord`；当前老师本人记录仍优先选择与当前班级课堂事实精确关联的一条。
- 为兼容后端旧读回形状，评价记录未重复返回老师 ID 时，只有它精确关联当前老师已取得的本节班级课堂事实才可作为本人历史记录；其他无老师 ID 的历史记录也不会进入编辑态。
- 全量历史记录仍保留给既有教学记忆读取；没有当前老师本人记录时，页面保持新建态并沿用既有 `POST /Teacher/StudentProgress`，未修改后端 `PATCH` 所有权保护。
- `node --check`：两份修改 JS 均 PASS。
- `node miniprogram-webview-shell/scripts/test-native-core-api.js --local-guards`：PASS，新增覆盖旧老师精确同课次记录拒绝、当前老师精确记录优先、本人 legacy fallback 与当前课次绑定旧响应兼容。
- `node backend/scripts/testProgressCreateOwnership.js`：PASS，后端跨老师更新继续 fail-closed。
- `validate-native-pages.js`：7/7 PASS；`validate-native-core-chain.js`：93/93 PASS；真实设备首次使用 fail-closed contract PASS。
- 滑块/课次草稿与安全回读、内部草稿再生成、引导式评价、成长分析定向检查均 PASS；`git diff --check` PASS。
- `test-native-teaching-memory.js` 在本任务分支和干净 `ab7f1a0` 副本均以同一既有断言失败，确认不是本轮三文件改动引入；本任务未扩大修改该基线外文件。
- 2026-08-02 用户明确确认本任务人工真机验收通过：旧老师历史评价不再进入当前老师的修改态；当前老师可按新建流程保存、完成成长回读，并在退出重进后恢复本人评价，未再触发跨老师更新 403。
- 本次 `ACCEPTED` 仅覆盖上述 RC 所有权 hotfix 及其当前正式 AppID staging 真机链路；不代表 production、上线、代码冻结、上传、提审、发布或部署验收。
- Codex 未通过命令、脚本或工具修改 staging/production 数据；未 commit、tag、push、上传、提审、发布或 deploy。

## 下一动作

该任务已结束，不自动进入下一任务；未经独立授权不做代码冻结、commit、tag、push、上传、提审、发布、deploy 或 production 操作。

---

# 已验收任务档案

## P1-NATIVE-IMPECCABLE-FINAL-POLISH-01-R1

- 人话任务名：ORPHEUS Class 原生小程序 Impeccable 上线前 UI 最终收口
- 当前状态：`ACCEPTED`
- Starting HEAD：`19ab2272752703fbeae300e3fbf328476a22a47a`
- Branch：`codex/p0-native-real-device-acceptance-r1`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-real-device-acceptance-r1`
- 授权来源：用户于 2026-08-02 明确表示上一轮三级菜单与学员课后评价真机“验收通过”，并明确授权项目级安装 Impeccable、读取既有 ORPHEUS Design System，按 `critique → distill → quieter → adapt → harden → polish` 完成上线前 UI 最终收口。
- Impeccable 来源：官方 GitHub `https://github.com/pbakaus/impeccable`，下载 commit `c5e1ddd054dc093ef2546c36b82eddf2c4e84bb9`，技能版本 `4.0.4`；项目内副本已与该 commit 的 `.agents/skills/impeccable/` 逐文件核对一致。

## 唯一目标

在不改变现有产品框架、业务顺序、数据事实、保存协议和接口的前提下，为当前即将上线的原生小程序做一次受 ORPHEUS Design System 约束的 UI 终检与小步收口：降低层级堆砌和认知压力，压低过度突出的非主操作，验证 320/375/430 手机宽度、长中文、溢出与边界状态，并把结果推进到新的真实手机人工验收门。

## 本轮范围

- 从官方 GitHub 仓库 `pbakaus/impeccable` 的已核验 commit 安装完整 Codex 项目级技能到 `.agents/skills/impeccable/`；不运行 `init` 重建 Design System，不安装全局依赖或全局技能。
- 既有 `docs/design-system/` 为权威设计约束，只读使用；Design System 1.0 锁定文件不修改。
- 对 7 个已注册 Native 页面做 `critique / adapt / harden` 只读审查；只实施少量、可由现有 Design System 明确支持且不改变业务结构的高影响修正。
- 重点收口当前长流程页面：班级详情、学员课后评价；私教源页面仅保持与已验收三级菜单样式一致，不新增路由或入口。
- 不启动 Design System Phase 2/3，不拆路由、不重构页面职责、不创建新业务组件。

## 允许修改

- `CURRENT-TASK.md`
- `.agents/skills/impeccable`
- `.agents/skills/impeccable/**`
- `.agents/skills/impeccable-design-polish/SKILL.md`（仅删除本轮误建的本机简化副本）
- `.impeccable/critique/**`（仅官方 critique 生成的项目审查快照）
- `.impeccable/critique`（仅创建上述快照目录）
- `miniprogram-webview-shell/app.wxss`（仅现有 Design System 基础样式的必要收敛）
- `miniprogram-webview-shell/pages/*/index.wxml`（仅已注册 Native 页的无业务视觉结构修正）
- `miniprogram-webview-shell/pages/*/index.wxss`（仅 UI、响应式与边界状态）
- `miniprogram-webview-shell/pages/private-lessons/index.wxml`
- `miniprogram-webview-shell/pages/private-lessons/index.wxss`
- `miniprogram-webview-shell/scripts/test-native-r7-ui.js`
- `miniprogram-webview-shell/scripts/validate-native-pages.js`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`（仅现有 UI 守卫必须同步时）

## 禁止修改与禁止动作

- 不修改 JS 业务逻辑、backend、API、schema、数据库、保存协议、AI 提示词、文案生成、账号、权限、staging 数据或 production。
- 不改变页面业务顺序、三级菜单业务含义、旧数据兼容、评价事实或现有入口；不扩大为 Design System 迁移或全产品重构。
- 不引入新依赖，不改 `app.json`、路由、构建配置或包文件。
- 不 commit、tag、push、上传、提审、发布、deploy 或 production 操作；“上线前收口”不等于授权上线。

## 验证与人工门

- 官方安装证据：从 `https://github.com/pbakaus/impeccable` 实际克隆 commit `c5e1ddd054dc093ef2546c36b82eddf2c4e84bb9`；项目内 `.agents/skills/impeccable/` 共 152 个文件，与下载源逐项一致，入口 `SKILL.md` SHA-256 一致；本轮误建的本机简化副本已删除，未运行 `impeccable init`，未重建或改写 ORPHEUS Design System。
- 六步收口结果：
  - `critique`：定位班级记录四操作挤压、评价页多主按钮竞争、卡片同权重与关键字号偏小；
  - `distill / quieter`：保留全部业务事实与三级菜单，只压低草稿、复制、重试等非主操作，保存/确认继续作为唯一主操作；
  - `adapt`：在微信开发者工具实测 iPhone 5（320）、iPhone 12/13 Pro（约 390）与 iPhone 14 Pro Max（430）；320 巡检发现班级页旧 `width: 0` 使底部按钮塌成竖条，已修为全宽窄屏纵排并复验；
  - `harden`：补齐 88rpx 触控下限、长中文自然换行、状态项不裁字、成长详情异常文本换行、删除弹窗安全区/最大高度、处理中按钮禁用；
  - `polish`：班级记录、学员评价与私教页只保留唯一强主操作，辅助卡片降噪，不改变路由、事实、保存或生成逻辑。
- 自动验证：Native 页面完整性 `7/7`、核心链 `93/93`、Design System foundation `24/24`、R7 UI `33/33`，三级菜单、引导式评价、私教、首次使用、成长分析检查全部 PASS，`git diff --check` PASS。
- 官方 Impeccable detector 输出 `[]`；该 detector 只覆盖其支持的源码扩展名，不能替代 WXML/WXSS、模拟器或真机证据。
- 微信开发者工具证据：320 下三级状态文字完整，评价编辑态的复制/重试为次操作、确认保存为唯一品牌色主操作；320/约 390/430 未见本轮引入的横向溢出。模拟器仍显示既有首次使用状态接口 `409`，与本轮 UI 修改无关，未在本轮扩大处理。
- 正式 AppID staging 预览：2026-08-02 13:00 +0800 使用 `wx98ca394b60483908` 生成最终新预览，代码包 `438.7 KB`（449226 bytes）；未上传、提审、发布或 deploy，二维码载荷不写入仓库或任务卡。
- 2026-08-02 13:11–13:14 真机复验未通过，用户提供四张真实手机截图并要求同任务返工：
  1. 顶部当前路径“组合与表现 › 组合”与一级“组合与表现”均发生换行，必须保持单行；
  2. 三级长词条发生两行折行；`完整套路展示`只允许做展示层缩写为`完整套路`，真实菜单值、保存和旧数据不得改变；
  3. “＋ 自定义”与“删除自定义”在最终级联中均呈白底，添加、危险删除及删除激活态必须视觉可辨；
  4. “已选择 5 项”真机渲染为单列大按钮，必须改为与上方菜单一致的横向双列紧凑排列，并保留取消点选能力。
- 上述反馈属于当前 Impeccable UI 收口的真机失败证据，不创建新任务；任务据此退回 `IMPLEMENTING`。仅允许修改班级详情 WXML/WXSS、对应 UI 静态守卫和本任务卡，不修改 JS、菜单数据、保存协议或其他页面业务。
- 2026-08-02 返工已按上述四项完成：路径与一级标签强制单行；三级标签保持真实值不变，仅将 `完整套路展示` 在界面层缩写为 `完整套路` 并为异常长值保留单行省略兜底；添加自定义使用青蓝虚线浅底，删除自定义使用危险色实线并保留激活态；已选内容改为横向双列紧凑按钮，点击取消能力不变。
- 微信开发者工具复验：iPhone 5（320）下一级、三级词条均保持单行，自定义添加/删除视觉可辨，已选 5 项为横向双列；iPhone 12/13 Pro（390）下路径 `组合与表现 › 组合`、一级与三级均保持单行；iPhone 14 Pro Max（430）下三级、自定义与已选双列无横向溢出。复验过程未保存或改写课堂数据。
- 新正式 AppID staging 预览：2026-08-02 14:00 +0800 使用 `wx98ca394b60483908` 重新生成，代码包 `441.4 KB`（451969 bytes）；旧 13:00 二维码已被本轮修复版本取代，未上传、提审、发布或 deploy，二维码载荷不写入仓库或任务卡。
- 2026-08-02 13:16 真机复验补充未通过：用户截图显示课后评价页白底次级按钮描边在真机出现断线/似被遮盖；同时明确要求降低文字输入压力，将“本节课可见变化”并入“学生个人观察”的输入入口，并在“当前卡点”与“下节课重点”中只保留一个。经只读链路核对，本轮保留参与家长文案、教学记忆和成长提示的“下节课重点”，隐藏“当前卡点”输入入口；仅修改评价页 WXML/WXSS 与 UI 静态守卫，JS 中旧字段、自动草稿、保存、回读、接口和 schema 全部保留不变。
- 上述反馈仍属于当前 Impeccable UI 收口的真实手机失败证据，不创建新任务；任务据此再次退回 `IMPLEMENTING`。不修改 JS、backend、API、schema、数据库、AI 提示词、文案逻辑或 staging 数据。
- 13:16 定向返工已完成：课后评价页仅保留“学生个人观察”“下节课重点”“家长配合建议”三个补充输入；“本节课可见变化”与“当前卡点”只从当前展示层隐藏。JS 中旧字段、旧数据载入、草稿、保存、回读、家长文案和成长提示链均未修改；旧数据仍可读取和参与原有内部生成链路。
- 白底次级按钮使用 2rpx 稳定描边，并重置微信按钮默认 `::after` 伪元素描边；复制、重试、草稿与收起等按钮继续保持次级层级，确认保存仍是唯一品牌色主操作。
- 最新自动验证：R7 UI `35/35`、Native 页面完整性 `7/7`、核心链 `93/93`、Design System foundation `24/24`、滑块草稿与引导式评价全部 PASS，`git diff --check` PASS。
- 微信开发者工具最新复验：iPhone 5（320）、iPhone 12/13 Pro（390）和 iPhone 14 Pro Max（430）均只显示上述三个补充输入；复制与重试按钮四边描边连续，窄屏按钮纵向排列，无横向溢出。复验过程未点击保存，未改写课堂或评价数据。
- 最新正式 AppID staging 预览：2026-08-02 14:40 +0800 使用 `wx98ca394b60483908` 生成，代码包 `440.7 KB`（451243 bytes）；旧 14:00 二维码已由本轮定向修复版本取代。未上传、提审、发布或 deploy，二维码载荷不写入仓库或任务卡。
- 自动检查只证明代码与受控夹具；最终视觉层级、真机字号、触控、键盘、安全区和微信渲染仍需真实手机验收。
- 完成后状态必须停在 `WAITING_MANUAL_TEST`；不得把本轮开始前的验收结果冒充本轮 Impeccable 收口验收。
- 2026-08-02：用户明确回复“验收通过，收口”。据此仅记录本任务的真实手机验收为 `ACCEPTED`：三级菜单紧凑化、课后评价补充输入收敛、白底次级按钮描边修复及其当前正式 AppID staging 预览版本均在验收范围内。该结论不代表 commit、tag、本地冻结、push、上传、提审、发布、deploy 或 production 授权。

## 下一动作

该任务已结束，不自动开始下一任务；未经独立授权不 commit、tag、本地冻结、push、上传、提审、发布、deploy 或进入 production。

---

# 暂存任务档案（不执行）

## P1-STAGING-ACCEPTANCE-TEACHER-ACCESS-01-R1

- 人话任务名：为正式 AppID 真机验收补齐指定 staging 验收老师的最小班级与学员访问权限
- 当前状态：`WAITING_MANUAL_TEST`
- Starting HEAD：`19ab2272752703fbeae300e3fbf328476a22a47a`
- Branch：`codex/p0-native-real-device-acceptance-r1`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-real-device-acceptance-r1`
- 授权来源：用户明确授权“仅在 staging，将验收教师绑定到既有验收工作空间和验收班级，授予班级/学员读取及课堂记录、评价的保存回读权限；不授予全局 Admin，不改 production、schema、接口或真实数据。”用户随后确认已核验并授权登记 staging ED25519 主机密钥，并按 dry-run、备份、最小绑定、读回验证顺序继续。

## 唯一目标

在明确标记的 staging 验收工作空间与 `Staging 验收拉丁舞班` 中，将用户指定的现有验收老师账号安全地绑定为 `TEACHER` 成员，并将该班级精确指派给其既有 legacy Teacher；使其能读取该班级唯一的合成验收学员，并保存、重进回读课堂事实和评价。

## 数据与权限边界

- 目标账号选择器只在受控 staging 命令运行时传入，不写入任务卡、源码、测试输出或 Git。
- 仅允许目标账号在既有验收工作空间内拥有 `TEACHER / ACTIVE` membership；不创建或提升为 `OWNER`、`Admin` 或任何全局角色。
- 仅允许将既有验收班级的 `teacher` 指向该账号已绑定、且属于同一 staging 验收校区的 legacy Teacher。
- 仅检查该班级的合成验收学员计数；不得读取、创建、修改、迁移或删除任何真实学员、家长、历史课堂或成长数据。
- 若账号、membership、legacy Teacher、校区映射或班级标记不是唯一且完全匹配，必须 fail-closed，不做猜测性绑定。

## 允许修改

- `CURRENT-TASK.md`
- `backend/scripts/grantStagingAcceptanceTeacherAccess.js`
- `backend/scripts/testStagingAcceptanceTeacherAccess.js`

## 已授权的 staging 外部副作用

- 对精确 staging 数据库 `dance-school-staging-acceptance` 执行先 dry-run、再可恢复备份、再单次幂等绑定及读回校验。
- 只允许使用现有 staging 服务端运行环境；不得重启服务、修改环境变量、部署新 release、读取或回显凭证。

## 禁止修改与禁止动作

- 不修改 production 配置、数据库、数据、服务或网络入口。
- 不修改 API、schema、认证策略、角色枚举、前端、小程序、保存协议、AI 提示词或文案业务逻辑。
- 不授予全局 Admin/Owner，不处理其他账号、校区、班级或学员，不创建真实或伪装真实的数据。
- 不 commit、tag、push、上传、提审、发布、生产部署或真实外发；均需独立授权。

## 验证与人工门

- 自动验证：脚本语法、受控运行时拒绝、唯一匹配、membership / 班级映射、幂等性、无 production 触碰及 `git diff --check`。
- staging 验证：dry-run、私有可恢复备份、apply、读回、重复 dry-run；输出只包含计数和布尔结果。
- 人工门：老师需重新登录或刷新真机预览，确认班级、合成学员、课堂事实和评价的保存/回读；该人工门不会被脚本替代。

## 当前外部安全阻断

- 2026-08-02：已通过既有 staging SSH 入口完成只读主机/服务确认，staging health 正常，未触碰 production。
- 验收账号 `a877a7` 已确认存在唯一 `OWNER / ACTIVE` workspace membership；该身份保留，不降权、不创建全局 Admin。
- 既有 `Staging 验收拉丁舞班` 与唯一合成验收学员均已确认存在（1/1）；根因是班级原先指向其他 legacy Teacher。
- 已完成写前可恢复备份，并仅将该唯一验收班级绑定到 `a877a7` 对应 legacy Teacher；写后读回 `classTeacherMatchesTarget=true`、`classStudentCount=1`、`syntheticStudentCount=1`，`productionTouched=false`。

## 下一动作

用户刷新或重新登录正式 AppID staging 真机预览，确认验收班级、合成学员和课堂记录保存/回读；不进入 production、部署、commit、tag 或 push。

---

# 三级菜单任务详细档案

## P1-NATIVE-TRAINING-MENU-HIERARCHY-01-R1

- 交接说明：用户于 2026-08-02 明确回复“验收通过”；本验收只覆盖三级菜单、学员课后评价三状态及其 staging 真机链路，不代表当前 Impeccable 收口、production、上线或 Git 冻结。

- 人话任务名：ORPHEUS Class 训练内容三级菜单逐级展开与紧凑化
- 当前状态：`ACCEPTED`
- Starting HEAD：`19ab2272752703fbeae300e3fbf328476a22a47a`
- Branch：`codex/p0-native-real-device-acceptance-r1`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-real-device-acceptance-r1`
- 授权来源：用户明确确认视觉稿验收通过，并授权进入最新小程序版本实施；用户于 2026-08-02 进一步独立授权正式 AppID staging 预览与真机验收。此前正式 AppID staging 真机验收已通过，但 production、上传、提审、发布、commit、tag 与 push 继续未授权。

## 唯一目标

完整保留已有训练内容的三级可点选能力，将老师端课堂记录与私教记录中的训练内容菜单调整为“一级菜单 → 二级菜单 → 三级菜单”的逐级紧凑交互；不改变现有保存协议、后端接口、数据库字段、AI 提示词或文案生成业务逻辑。

## 已确认产品边界

- 一级菜单固定为：`身体基础`、`舞步`、`组合与表现`。
- 二级菜单固定为：
  - 身体基础：`站姿线条`、`手位`、`脚位`、`胯位`、`软开`、`体能`；
  - 舞步：`伦巴`、`恰恰`、`牛仔`、`桑巴`、`斗牛`；
  - 组合与表现：`组合`、`表演舞`、`音乐`、`表情`。
- 只调整当前已存在的三级项；本轮唯一由用户明确补充的三级项为：胯位（`平胯`、`开式位`、`闭式位`）与软开（`肩`、`腰`、`腿`、`胯`）。
- 旧值仍须由原有 `actions` / `fitnessItems` 读取、回显和进入原有文案流程；被移出新菜单的旧值只作历史兼容展示，不能重新作为新选项出现。
- 切换一级或二级不得清空已选项；补充文字继续选填；无补充文字不得阻断保存或生成。

## 本轮菜单纠偏

- 组合：删除协调性与组合与成品舞来源；牛仔的`集体配合`替换为`规定组合完成`；删除伦巴的`亮相动作`。
- 表演舞：将原组合与成品舞的三级项迁为`成品舞`；删除恰恰、桑巴、表达基础来源；`表现力与舞台感`为`身体打开`、`舞台站姿`、`结尾定格`、`自信展示`。
- 表情：删除恰恰、伦巴、牛仔来源；`表现力与舞台感`为`敢发声`、`敢展示`、`敢看老师`、`敢表演`。
- 站姿线条删除伦巴来源；手位删除恰恰、伦巴、桑巴来源；胯位删除恰恰、伦巴来源并显示用户确认的三项；体能删除恰恰、伦巴来源。

## 允许修改

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/utils/lesson-content.js`
- `miniprogram-webview-shell/pages/class-detail/index.js`
- `miniprogram-webview-shell/pages/class-detail/index.wxml`
- `miniprogram-webview-shell/pages/class-detail/index.wxss`
- `miniprogram-webview-shell/pages/private-lessons/index.js`
- `miniprogram-webview-shell/pages/private-lessons/index.wxml`
- `miniprogram-webview-shell/pages/private-lessons/index.wxss`
- `miniprogram-webview-shell/scripts/test-native-training-menu-hierarchy.js`
- `miniprogram-webview-shell/scripts/validate-native-core-chain.js`（仅在现有断言必须与本轮菜单语义同步时）
- `miniprogram-webview-shell/scripts/test-native-private-lesson.js`（仅将默认旧菜单前置选择改为本轮逐级选择回归）

## 禁止修改与禁止动作

- 不修改 backend、API、schema、数据库、保存协议、AI 提示词、文案业务逻辑、生产配置或真实数据。
- 不删除或迁移任何历史记录；不改变旧 `actions` / `fitnessItems` 格式。
- 不扩大到课程、学员、成长报告、点评、登录或其他页面重构。
- 不 commit、tag、push、部署、上传、提审、正式发布或 production 操作；均需独立授权。

## 验证与人工门

- 自动验证应覆盖三级菜单映射、删除项不可新选、旧数据兼容回显、切换不丢选、保存 payload 不变、原有文案输入可见继承与无横向溢出。
- 最小静态验证：触及 JS 语法、Native 页面注册检查、相关核心链与 `git diff --check`。
- 已完成自动验证：三级菜单映射与班级保存/重进回显、私教保存/回读、核心链（93/93）、Native 页面完整性、既有草稿/课堂事实链、R7 UI 与设计系统守卫、JS 语法和 `git diff --check` 均通过。
- 已完成正式 AppID staging 预览：2026-08-02 已由微信开发者工具打开本 worktree 的 `miniprogram-webview-shell`，正式 AppID 非游客模式、staging 配置生效，二维码真机调试代码包已生成（434 KB）。编译提示仅列出忽略/无依赖文件，未见编译错误；二维码及其载荷不写入仓库或任务卡。
- 用户已完成真实手机验收并于 2026-08-02 明确反馈“验收通过”；本结论不自动覆盖后续 UI 变更。

## 下一动作

该任务已结束，不自动冻结、commit、tag、push、上传、提审、发布或进入 production；后续仅按当前 Impeccable UI 收口任务执行。

---

# 历史任务档案

## P0-NATIVE-REAL-DEVICE-ACCEPTANCE-R1

- 人话任务名：ORPHEUS Class 正式 AppID 远程 staging 真机验收准备
- 最终状态：`ACCEPTED`（仅正式 AppID staging 真机验收；不代表 production、上线、tag、push 或真实数据迁移）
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
8. 本地脚本、合同、diff 和 scoped Git 复核通过，提交为 `19ab2272752703fbeae300e3fbf328476a22a47a`；当前进入 `WAITING_MANUAL_TEST`。本轮没有改 Native 包，无需重新扫码。
9. 下一动作：账号二在真机重新进入或刷新 `Staging 验收拉丁舞班`，确认出现且仅出现 `Staging 合成验收学员 01`；随后完成 Task 6 的本节课班级事实和该学员评价，保存后退出并重新进入，核对两类记录均由服务端恢复。

不得上传、提审、正式发布、真实外发、production deploy、迁移真实数据、创建 tag 或 Push。
