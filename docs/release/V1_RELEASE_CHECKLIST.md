# ORPHEUS Class production RC 发布条件清单

本清单登记 `P0-ORPHEUS-PRODUCTION-RC-INTEGRATION-01-R1` 的独立门。当前候选是从 `86664fb81e6343848c200a008f77a91c6a50e00d` 形成的未提交本地审查状态；用户明确禁止本轮 commit、tag、push、deploy、微信上传、提审、发布和 production 数据写入。

## 已确认产品决策

- [x] 旧 production 业务数据不迁移；本 RC 从全新数据开始。
- [x] 不再以旧数据 manifest 或生产数据核验阻塞 RC。
- [x] production 不开放公众注册；微信老师身份采用真实 provider 与服务端预批准／邀请资格。
- [x] 首个 Owner 只允许唯一、服务端受控的预批准主体；正式创建属于后续独立 production 写入门。
- [x] Admin H5、Backend 和 Native 必须来自同一精确 RC。

## 本地 RC 集成门

| 条件 | 当前状态 | 说明 |
|---|---|---|
| 授权分支与独立 worktree | `PASS` | `codex/p0-production-rc-integration-r1`；起点 `86664fb` |
| production runtime fail-closed 合同 | `PASS` | 专属新库 `orpheus-class-production`、HTTPS 域名 CORS、强 JWT、认证本地 Mongo、release commit、公共 API gate、事务声明；系统／旧／staging／smoke 库名均拒绝 |
| production 微信真实 provider 合同 | `PASS` | synthetic 永久拒绝；占位 AppID/AppSecret、配置／网络／响应异常拒绝且不泄露身份值 |
| production 预批准与首个 Owner 合同 | `PASS` | 摘要 allowlist、唯一首 Owner、原子资格签发、重复／跨主体拒绝 |
| Account／Workspace／first-use 回归 | `PASS` | 仅 mock／合成数据，不连接 production |
| Native 实际选择 production API | `PASS` | 核心链 `96/96`；production origin 正例 `1/1`、拒绝 `19/19`、网络调用 `0` |
| Native 首次建班正式输入 | `PASS` | 班名、舞种、级别、星期、起止时间可填写；无 staging 验收固定值 |
| Native 基础库 pin | `PASS_DECLARED` | 2026-08-04 只读核对本机微信开发者工具 `WeappVendor/cfg.json`：`3.16.2` 在 catalog 中且 usageRate 为 `87.14`，本机亦有对应 vendor package；正式 DevTools 兼容性仍属外部门 |
| Admin H5 production-only surface | `PASS_LOCAL_BUILD` | 隔离临时目录 production build 成功，无 source map；实际 bundle 有 `/Adminlogin`，无 `/Teacherlogin`、`/Studentlogin`、`/Parentlogin` |
| Backend + Admin H5 发布骨架 | `PASS_LOCAL_CONTRACT` | exact-commit 临时源码、最小构建环境、双 archive SHA、规范路径、commit/lock、Linux/arch/glibc/Node ABI、bcrypt 加载、原子激活／回滚合同；未部署 |
| production frontend build | `PASS_LOCAL_BUILD` | 首次直接构建因活动 worktree 无完整依赖失败；改用同 lockfile 的既有依赖在隔离临时源码构建后通过，不安装／修改依赖；只证明当前前端源码可构建 |
| RC manifest 与 payload hash | `PASS_PRE_FREEZE` | 当前 Backend、Admin H5 源码、Native 和 production deploy 源码的 mode + SHA-256；不是 frozen commit attestation |
| `git diff --check` 与范围复核 | `PASS` | 36 个 dirty 路径与任务卡源码／证据范围一致，staged 为 0；ignored build/node_modules 不进入 payload |
| Codex 独立安全 Review | `PASS_FINDINGS_RESOLVED` | 初审 P1/P2 已定向修复并二次回归；不等于正式 GPT Review |
| 独立 GPT Review | `READY_FOR_GPT_REVIEW` | 本清单与交接已就绪；不得写成 Review 通过 |

## 数据边界

| 项目 | 当前状态 | 发布含义 |
|---|---|---|
| 旧数据迁移 | `WAIVED_BY_OWNER` | 不再是本 RC 前置条件 |
| production 数据读取／核验 | `NOT_PERFORMED` | 本轮未连接、未读取；不影响“全新数据启动”方案 |
| production 数据写入 | `NOT_AUTHORIZED` | 首个 Owner／Workspace 的真实创建仍需独立授权 |
| 新数据库连接与事务能力 | `REQUIRES_DEPLOYMENT_GATE` | 本地合同不能替代目标 production runtime 的实际启动检查 |

## 外部 production 与微信门

| 条件 | 当前状态 | 阻断动作 |
|---|---|---|
| 精确 RC commit | `NOT_AUTHORIZED` | frozen RC、exact artifact build |
| RC tag | `NOT_AUTHORIZED` | 版本命名 |
| Git push | `NOT_AUTHORIZED` | 远端备份／协作 |
| post-commit 外部 attestation | `NOT_RUN` | 精确 final HEAD 与 clean payload 证明；pre-freeze manifest 不自引用 commit hash |
| exact-commit release archive build | `NOT_RUN` | 本轮无 commit 且本机不是受控 Linux builder |
| release archive SHA-256 | `NOT_GENERATED` | 部署输入完整性 |
| dependency archive SHA-256 | `NOT_GENERATED` | Backend 依赖完整性 |
| Linux／arch／glibc／Node ABI／bcrypt 兼容 | `NOT_VERIFIED_ON_TARGET` | production 激活前依赖兼容门 |
| production 配置逐项装载（不回显值） | `NOT_VERIFIED_FOR_RC` | Backend 启动、微信登录 |
| production Backend + Admin H5 部署 | `NOT_RUN` | production 验收 |
| `/api/health` 回读精确 release commit | `NOT_RUN_FOR_RC` | 同版本确认 |
| production Mongo 连接与 transaction capability | `NOT_RUN_FOR_RC` | 首次 Owner／Workspace |
| 正式 AppID | `NOT_REVERIFIED_FOR_RC` | DevTools 正式编译、上传 |
| 微信 `request` 合法域名保存 | `NOT_VERIFIED` | production 真机 API、提审 |
| ICP 备案 | `NOT_VERIFIED` | 正式发布 |
| 小程序备案 | `NOT_VERIFIED` | 提审、发布 |
| 服务类目 | `NOT_VERIFIED` | 提审 |
| 隐私指引 | `NOT_VERIFIED` | 提审 |
| 审核账号与材料 | `NOT_PREPARED` | 提审 |
| production DevTools 编译 | `NOT_RUN` | 真机回归 |
| 同一精确 RC production 真机闭环 | `NOT_RUN` | 用户验收、上传／提审决策 |
| 用户 production 验收 | `NOT_RUN` | 上传、提审、发布 |
| 微信上传 | `NOT_AUTHORIZED` | 提审 |
| 微信提审 | `NOT_AUTHORIZED` | 发布 |
| 微信正式发布 | `NOT_AUTHORIZED` | 上线完成 |

## 同版本人工闭环

后续必须在同一精确 RC 上验证：真实微信登录 → 预批准首个 Owner → 新 Workspace → 未成年人数据声明 → 创建班级与固定课表 → 添加脱敏测试学员 → 课堂记录 → 课后评价 → 家长文案／成长回读 → 退出重进恢复。自动合同、build、health、DevTools 和真机各自只证明对应层级，不能互相替代。

## 已声明的本地例外与未运行项

- `test-native-core-api.js --local-guards` 是 staging 验收专用旧守卫，要求 production 界面继续出现“Staging 合成验收数据”等文案；本 RC 的 production validator 明确禁止这些文案，因此该旧命令标记为 `NOT_APPLICABLE_TO_PRODUCTION_RC`，未修改范围外测试文件来伪造 PASS。
- `test-native-teaching-memory.js`、`test-native-orpheus-ui.js` 与 `testStudentLessonRecordContract.js` 在本 RC 和干净 `86664fb` 基线均以同一断言失败，登记为继承基线，不把它们伪装成当前改动通过；当前任务未扩大到这些基线模块。
- Transition Public API Gate 只运行 `--static-only`：152 条路由、45 条 `SECURED_CORE`、83 条 `BLOCKED_TRANSITION`、0 未分类。完整集成测试需要私有 authz sandbox 环境并写入合成数据库，本轮未运行。
- exact-commit builder 按设计拒绝 dirty worktree，且 Backend native dependency builder 强制 Linux/glibc；本轮禁止 commit，当前主机为 macOS，因此只完成语法、行为夹具和合同 Review，未生成可部署 archive。
- `frontend/build-prod` 与 `frontend/node_modules` 是 ignored 本地验证状态，不进入 Git payload；未发现 frontend runtime `.env*`。正式 builder 改为从 exact commit 临时归档并用最小白名单环境构建，不读取这些本地状态。

## Codex Review 修复记录

- 已关闭：任意自洽数据库名可绕过“全新 production”隔离；现固定专属新库名并拒绝系统、旧、staging、smoke/test 目标。
- 已关闭：微信占位配置可假启动、CORS 可接受其他 loopback/IP literal。
- 已关闭：任意 `node_modules` 目录仅凭 lockfile 即可被复制进 release；现改为 commit-bound dependency archive + 独立 SHA-256。
- 已关闭：Frontend 读取 ignored 依赖／`.env*`、Backend bcrypt 目标平台不匹配、tar 非规范重复路径与 digest-to-extract 路径替换风险。
- 已关闭：`latest` 基础库漂移；当前 RC pin 为 `3.16.2`，但正式 DevTools 编译／兼容仍未验证。
- 状态机已收窄：仓库内 manifest 只表示未提交的 pre-freeze 本地证据；未来 commit 后必须另建外部 attestation，不再用同一 manifest 自引用最终 commit。

## 明确未发生

本轮未 commit、未 tag、未 push、未 deploy、未访问或写入 production 数据、未读取或回显凭据／环境变量值、未微信上传、未提审、未发布。
