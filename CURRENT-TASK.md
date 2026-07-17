# 当前唯一任务

## P1-MP-NATIVE-ORPHEUS-COMPLIANCE-AUDIT-01-BACKEND-MINIMAL-FIX

- 状态：`ACCEPTED`
- 人话任务名：ORPHEUS 原生合规审计的 Backend 鉴权、数据契约对照与偏好门禁最小修复
- Starting HEAD：`b28b3ceaef139e9990473b4796923a148011754a`
- Branch：`codex/p0-backend-authz-boundary`
- 授权来源：用户明确验收 Native R1 `PASS`，并授权创建、执行 `P1-MP-NATIVE-ORPHEUS-COMPLIANCE-AUDIT-01` 直到人工审查门。2026-07-17 用户进一步确认实施 `P0-PROD-PUBLIC-BETA-01` R2 计划，授权将当前 Backend 鉴权、课次身份、幂等和评分证据修改继续按每批 2–5 个文件审查并创建 candidate commits。四个 candidate commits 完成后，用户明确回复“Backend candidate 验收 PASS，允许创建 Backend accepted tag，并创建生产隔离分支。后续不用让我授权，你按照最小风险持续推进”。
- 权限边界：本任务已获人工 PASS；只允许用本任务卡与 Obsidian 当前状态完成 accepted closeout commit，并创建本地 `v0.2-p1-backend-authz-r1-accepted` tag。生产改造必须转入独立分支/工作树；仍禁止 GitHub push、历史重写和把尚未完成的云端/微信动作写成已完成。

### 唯一目标

为 Native ORPHEUS 合规审计提供当前 Backend 磁盘事实：证明正常登录/token/身份读回链、跨老师与跨校区拒绝、课次只来自真实固定课表、班课/私教并发重试幂等、评分证据与历史缺口保留；并只修复已由隔离动态请求证明的 Teacher 偏好门禁分类遗漏。

### 当前允许修改与 candidate 保护批

1. 班课课次身份批（4 文件）：`backend/controllers/classSessionReport-controller.js`、`backend/models/classSessionReportSchema.js`、`backend/scripts/testClassLessonRecordOwnership.js`、`backend/scripts/migrateClassSessionLessonIdentity.js`。
2. 学生课次证据批（4 文件）：`backend/controllers/studentProgress-controller.js`、`backend/models/studentProgressSchema.js`、`backend/scripts/testProgressCreateOwnership.js`、`backend/scripts/testStudentLessonRecordContract.js`。
3. 私教课次证据批（3 文件）：`backend/controllers/privateLessonReport-controller.js`、`backend/models/privateLessonReportSchema.js`、`backend/scripts/testPrivateLessonReportOwnership.js`。
4. 过渡门禁收口批（5 文件）：本 `CURRENT-TASK.md`、`backend/security/transitionPublicApiPolicy.js`、`backend/scripts/testTransitionPublicApiGate.js`、`backend/scripts/authzSandboxGuard.js`、`backend/scripts/smokeAuthzSandbox.js`。
5. 四批只允许创建 candidate implementation commits；不得把其描述为 `accepted`，不得创建 Backend accepted tag。
6. 用户人工 PASS 后的收口批（2 文件）：本 `CURRENT-TASK.md` 与 `/Users/wanghao/Documents/knowledge/10-projects/舞蹈老师教务系统-当前状态.md`；Git commit 只包含本任务卡，Obsidian 不进入仓库。

### 审计确认的精确修复批

- 允许修改：本文件、`backend/security/transitionPublicApiPolicy.js`、`backend/scripts/testTransitionPublicApiGate.js`；Native 任务卡同步记录，但不扩大其他 Backend 范围。
- 证据：`PATCH /Teacher/Profile/Preferences` 已在真实路由上使用 `authenticateToken + requireRole("Teacher")`，controller/schema 也只接受既有三枚举，但当前 transition policy 未列入 `SECURED_CORE`，隔离动态请求稳定返回 `503`。
- 修复：只把该精确 PATCH 路由从派生的 `BLOCKED_TRANSITION` 调整为 `SECURED_CORE`，总路由数保持 `127`；对应计数从 `23/80` 调整为 `24/79`，并补动态 `200` 断言。不得放开任何其他路径。
- 启动 fail-closed 批：本文件、`backend/scripts/authzSandboxGuard.js`、`backend/scripts/smokeAuthzSandbox.js`，Native 任务卡同步记录。证据：不带 `TRANSITION_PUBLIC_API_GATE=true` 的标准 guard 启动曾令已分类阻断接口返回 `200`；只要求 authz sandbox 明确开启现有门禁，并让新建隔离 env 默认包含该值，补缺失/false 拒绝测试。正式 staging/生产启动语义不变。

### 禁止范围

- 禁止触碰生产、正式 staging、`27017`、真实数据、账号、密码、Token、路由新增、依赖、无关 API/schema/model/package、已冻结标签与历史。
- 只允许按上述 4 个 candidate commits 加 1 个 accepted closeout commit 精确 stage/commit，并创建本任务指定的本地 accepted tag；禁止其他 tag、push、reset、restore、stash、部署或发布。

### 验收与下一动作

1. 只读追踪登录路由、Teacher token 契约、Profile 身份读回、统一鉴权中间件和 Native 实际调用。
2. 只读核对固定课表、Guided Data 写入/读回、权限失败、历史缺口和并发幂等证据。
3. 只有当后端有修改时才重跑相关 Backend 专项；否则复用当前磁盘守卫并由 Native 隔离端到端验证。
- 下一动作：运行最小相关回归，创建 accepted closeout commit 和本地 tag；随后从 Native `da0556d` 与 Backend accepted tag 建立 `codex/p0-production-public-beta-r1` 隔离分支/工作树。生产任务继续保持自己的验证和外部门禁。

### Candidate commit 保护证据（2026-07-17）

- 班课课次 ownership、学生课次契约、进度 ownership、私教报告 ownership/evidence/legacy GET+PUT 共 4 组确定性专项通过。
- Authz sandbox fail-closed smoke 通过：错误数据库、非本机 HOST、错误端口、远程 Mongo、缺失/示例 JWT、公开注册/访客登录未禁用、transition gate 缺失/false、未确认备份的迁移 apply 均在连接或写入前拒绝；`5102` 保持关闭。
- 课堂主链静态守卫 `47/47 PASS`；过渡策略静态统计保持 `127` 条，`PUBLIC_AUTH 3 / SECURED_CORE 24 / RETIRED_410 21 / BLOCKED_TRANSITION 79`。
- 15 个变更 JavaScript 文件 `node --check` 与 `git diff --check` 通过。
- 本轮未启动 `27027/5102`，因此 `testTeacherWebAuthzCompat.js` 在连接 `127.0.0.1:27027` 时明确 `ECONNREFUSED`；不把它写为本轮 PASS。上方 2026-07-16 的完整隔离纵向证据继续保留，既有 `5001/27017` 未连接、未修改。
- Candidate commits 仅保护已完成代码与自动证据，不表示 Backend 人工验收、accepted baseline、可部署 release 或生产安全验收。
- 用户已于 2026-07-17 明确确认 Backend candidate `PASS`；四个 candidate commits 为 `80f8cfd / 74d20c2 / 422a7ee / 4acb865`。该 PASS 只把本任务代码基线升级为 `ACCEPTED`，不等于阿里云部署、数据迁移、微信审核或正式发布 PASS。

### 本轮收口证据（2026-07-16）

- `PATCH /Teacher/Profile/Preferences` 已从误分类的 `BLOCKED_TRANSITION` 精确调整为 `SECURED_CORE`；总策略仍为 `127` 条，统计为 `3 / 24 / 21 / 79 / 0`，其他路由分类不变。动态 Teacher PATCH 为 `200`，Native 使用的 `concise / warm / encouraging` 均通过且最终恢复原值。
- Authz sandbox guard 现强制 `TRANSITION_PUBLIC_API_GATE=true`；新建隔离 env 默认写入，现有 env 未修改。缺失或 false、错误数据库、非本机 HOST、错误端口、远程 Mongo、缺失/示例 JWT、开放注册/访客登录等均在启动前拒绝，`5102` 保持关闭。
- 完整隔离纵向再次通过登录/Profile、本人/跨老师/跨学校、`401 / 403 / 410 / 503`、真实固定课次、班课/私教并发幂等、评分证据、成长与课次读回及 marker 清理；合成数据计数回到 seed 基线。
- 临时 `5102 / 27027 / 18081` 均已停止，专用 staging 回到 `502`；既有 `27017` 未连接、未修改。未 stage、commit、tag、push、部署或发布；Backend HEAD 仍为 `b28b3ceaef139e9990473b4796923a148011754a`。

---

# 前置任务档案：P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1-TRUST-CLOSEOUT

## P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1-TRUST-CLOSEOUT

- 状态：`ACCEPTED`
- 人话任务名：补齐班课真实固定课次与班课/私教并发幂等硬门禁
- Starting HEAD：`b28b3ceaef139e9990473b4796923a148011754a`
- Branch：`codex/p0-backend-authz-boundary`
- 授权来源：用户明确回复“确认按 P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1 分批执行”，并允许隔离 `5102 / 27027` 验收。
- 验收事实：用户于 `2026-07-16` 明确回复“P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1 真机验收 PASS”；本 trust closeout 作为该主任务的 Backend 前置证据同步记为 `ACCEPTED`，不产生 commit、tag、push、部署或发布授权。
- 权限边界：只允许下列小批修正、测试及隔离库索引应用；不授权密码、账号、路由、门禁、依赖、生产、正式 staging、真实数据、commit、tag、push、部署或发布。

### 唯一目标

使原生老师端新班课课次只能来自本人班级的真实固定周课表；使班课与私教同一课次/排课的并发重试由数据库唯一索引兜底并稳定回读同一记录；补齐班课学生与班级学校一致性。保持历史兼容、Teacher JWT、本人老师、学校、班级、学生与私教排课归属，不回填或猜测历史评分。

### 分批允许修改

1. 任务卡批：本文件。
2. 班课真实课次批：`backend/controllers/classSessionReport-controller.js`、`backend/scripts/testClassLessonRecordOwnership.js`。
3. 唯一索引批：`backend/models/classSessionReportSchema.js`、`backend/models/privateLessonReportSchema.js`、`backend/scripts/migrateClassSessionLessonIdentity.js`，以及最相关的班课/私教 ownership test；每次仍保持 2–5 文件。
4. 私教并发回读批：`backend/controllers/privateLessonReport-controller.js`、`backend/scripts/testPrivateLessonReportOwnership.js`。
5. 学校一致性批：`backend/controllers/studentProgress-controller.js`、`backend/scripts/testStudentLessonRecordContract.js`。
6. 收口批：本文件与最相关 1–3 个既有守卫。

### 禁止范围与数据边界

- 禁止修改账号密码、AppID、Secret、Token、环境文件、依赖、路由、门禁 allowlist、React frontend、生产、正式 staging 或真实业务数据。
- 仅允许在已确认的 `dance-school-authz-sandbox / 27027` 先做本地备份，再显式创建班课与私教唯一索引；不得连接或修改 `27017`。
- 新 `native-v1` 班课课次必须由服务器按 `reportDate + startTime + endTime` 精确匹配班级固定周课表；旧无课次客户端继续使用稳定 legacy key，不伪装成已验证原生课次。
- 并发唯一键冲突必须回读同一记录，不得返回伪成功或创建第二条；存在重复数据时迁移必须拒绝应用。
- 禁止 stage、commit、tag、push、部署、发布、reset、restore、stash 或 rewrite history。

### 验收矩阵与下一动作

1. 任意客户端构造的非固定课表 `native-v1` 时间或错误星期返回 `400`；真实固定课次正常保存。
2. 班课唯一键为本人老师 + 班级 + lessonKey；私教唯一键为本人老师 + 学校 + schedule；模型声明与 27027 实际索引一致。
3. 班课/私教遇到并发唯一键冲突时返回已存在的同一记录；顺序与并发重试都不新增第二条。
4. 班课学生 school 与班级 school 不一致时拒绝写入。
5. ownership、契约、迁移审计/应用后复审、语法和 `git diff --check` 全部通过，再返回原生 R1 完整回归；自动测试不等于用户手机验收。
6. 下一动作：返回原生 R1 完整回归与微信开发者工具人工巡检；自动测试不替代用户手机验收。

### 自动化收口证据（2026-07-16）

- 班课固定周课表、同日多课、错误时间/错误星期、legacy key、跨老师读取专项通过；学生学校一致性、可信课次、评分证据和幂等契约专项通过；私教 ownership、评分证据、legacy GET/PUT 与并发冲突回读专项通过。
- 迁移脚本已在连接前强制复用 `authzSandboxGuard`，并在连接后再次核对数据库名；错误数据库、非本地 HOST、未声明备份的 `--apply` 均在连接/应用前拒绝。
- 隔离 `dance-school-authz-sandbox / 27027` 默认 audit 通过：班课缺失 lessonKey `0`、重复 lessonKey `0`、重复 backfill key `0`；班课与私教唯一索引及班课日期查询索引均与模型声明一致，`safeToApply=true`。学生课次唯一索引存在，重复课次键 `0`。
- 实际唯一索引并发探针通过：班课与私教各仅插入 `1` 条，第二条均以 `E11000` 拒绝，最终精确清理 marker 数据，残留 `0`。
- 过渡门禁动态矩阵通过：共 `127` 条，`PUBLIC_AUTH 3 / SECURED_CORE 23 / RETIRED_410 21 / BLOCKED_TRANSITION 80 / unclassified 0`，controller 执行前拦截且数据库指纹不变。
- 隔离 synthetic 教师连续登录 `5/5` 返回 `200 + token + Teacher`，每次受保护 `/Teacher/Profile` 均为 `200`；未修改账号、密码或 Token。
- 相关 JavaScript 语法、`git diff --check`、沙箱拒绝 smoke 和 4 组专项脚本均通过。最终 `5102 / 27027` 已关闭；仅既有 `27017` 仍监听，本轮未连接或修改。
- 未 stage、未 commit、未 tag、未 push、未部署、未发布。当前仅为 `WAITING_MANUAL_TEST`，不等于用户手机验收或 `ACCEPTED`。

---

## P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1-PRIVATE-SCORE-EVIDENCE

- 状态：`WAITING_MANUAL_TEST`
- 人话任务名：补齐私教真实评分存在性并隔离历史未知分值
- Starting HEAD：`b28b3ceaef139e9990473b4796923a148011754a`
- Branch：`codex/p0-backend-authz-boundary`
- 授权来源：用户明确回复“确认按 P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1 分批执行”。
- 权限边界：只允许本任务列出的私教 schema/controller/ownership test 与任务卡；不授权密码、路由、依赖、环境、真实数据、迁移执行、commit、tag、push、部署或发布。

### 唯一目标

为既有 `PrivateLessonReport` 五维评分增加与班课一致的显式评分存在性证据：新原生客户端只有在老师实际确认维度后才写入 `teacher_explicit`；显式 0 与显式 50 均保留；历史没有证据的私教数字一律标记为未知，不进入成长图表或规则判断。继续保持本人 Teacher JWT、学校、学生、schedule 与动作快照归属，禁止迁移或覆盖历史数据。

### 本批允许修改

- `CURRENT-TASK.md`
- `backend/models/privateLessonReportSchema.js`
- `backend/controllers/privateLessonReport-controller.js`
- `backend/scripts/testPrivateLessonReportOwnership.js`

### 禁止范围与数据边界

- 禁止修改路由、门禁 allowlist、其他 schema/controller、原生、React frontend、依赖、环境、密码、账号或任何真实数据。
- 不运行数据库迁移；不回填历史证据；历史无证据数字继续原样保留，只返回 `legacy_unknown` 与全 false presence。
- 只有 `version=v1` 且该维度值有效、presence 明确为 true 时才返回有效评分证据；非法或缺失值保持 `null` 与 false。
- 禁止 stage、commit、tag、push、部署、发布、reset、restore、stash 或 rewrite history。

### 验收矩阵与下一动作

1. schema 保存 `scoreEvidence.version/source/presence`，枚举只允许空、`teacher_explicit`、`legacy_unknown`。
2. 新客户端显式 0、50、100 均按维度保留并返回 true presence；未确认、非法或缺失维度保持 `null/false`。
3. 历史无 `scoreEvidence` 记录读取时返回 `source=legacy_unknown`、五维 presence 全 false，原始 scores 不被改写。
4. POST 幂等更新与 PUT 都采用同一规范化规则，继续只绑定本人 schedule 和本课动作快照。
5. 私教 ownership 专项、相关语法检查和 `git diff --check` 通过后，返回原生 R1 执行评分和图表过滤。
6. 下一动作：实现 schema/controller/test 三文件最小修复并独立质检。

### R1 后端完成证据（2026-07-16）

- `PrivateLessonReport` 已保存并返回五维 `scoreEvidence`；只有 `version=v1`、合法值和该维明确 `presence=true` 才标记 `teacher_explicit`。全未确认输入不再伪称老师显式证据。
- 历史无证据记录 GET 只映射为 `legacy_unknown / presence=false`，不改写数据库原值；PUT 未携带 scores/ratings 时保留历史 scores、scoreEvidence 与 ratings，避免文本更新覆盖未知历史数据。
- ownership/evidence/legacy GET+PUT 专项通过；相关语法与 `git diff --check` 通过。原生隔离 API 纵向联调同时通过本人/跨老师/跨学校、`401 / 403 / 410 / 503`、显式评分证据和安全回读。
- 本轮临时公网验收桥已回滚：cpolar `63089 / 63101`、`18081 -> 5102` 代理及临时配置均已停止/删除，专用 staging `/api/health` 回到 `502`；本机隔离 `5102 / 27027` 保留，生产、正式 staging 与其他既有隧道未改动。
- 未运行迁移、未写真实业务数据、未修改密码/路由/门禁/依赖/环境；未 stage、未 commit、未 tag、未 push、未部署、未发布。HEAD 仍为 `b28b3ceaef139e9990473b4796923a148011754a`。
- 下一动作：只等待原生 R1 真机验收；用户明确通过前保持 `WAITING_MANUAL_TEST`。

---

# 前置任务档案：P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-BACKEND-CONTRACT

## P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-BACKEND-CONTRACT

- 状态：`FAILED`
- 人话任务名：补齐老师点选式课堂记录所需的可靠课次身份、结构化动作评价、幂等保存和真实评分证据
- Starting HEAD：`b28b3ceaef139e9990473b4796923a148011754a`
- Branch：`codex/p0-backend-authz-boundary`
- 授权来源：用户于本轮明确表示“允许，接受，给你一切所需权限”；该授权允许本任务实现和验证，但不自动授权 commit、tag、push、生产发布或无备份的真实数据库迁移。
- 临时运行授权：用户于 `2026-07-16` 明确确认允许临时接管 `dance-2026-staging`，只把隔离 `5102 / 27027` 接入真机验收；不得触碰生产 `5001 / 8080 / 27017` 或正式 staging 数据，验收后必须回滚临时隧道。该授权仍不包含 commit、tag、push、体验版上传或正式发布。
- 前序门禁：下方 `MP-RB-04-BACKEND-PRIVATE-ROUTE-GATE` 据用户明确“接受”更新为 `ACCEPTED`；其接受范围只覆盖既有 8 条私教路由与私教最小契约。

### 唯一目标

只为原生老师端补齐以下后端事实闭环：同班同日多课按可信 `lessonKey` 独立保存；学生评价重复提交保持同一记录；新记录明确区分真实评分与未评分；班课和私教均保存本课动作快照上的个人掌握状态、问题和复习标记；读取接口稳定返回这些事实并兼容历史记录。不得生成预测分数、不得把缺失评分改成零、不得放宽 Teacher JWT、本人老师、学校、班级、学生或私教 schedule 归属校验。

### 分批允许修改

1. 课次身份批：本文件、`backend/models/classSessionReportSchema.js`、`backend/controllers/classSessionReport-controller.js`、`backend/scripts/testClassLessonRecordOwnership.js`、`backend/scripts/migrateClassSessionLessonIdentity.js`。
2. 班课学生评价批：`backend/models/studentProgressSchema.js`、`backend/controllers/studentProgress-controller.js`、`backend/scripts/testStudentLessonRecordContract.js`、`backend/scripts/testProgressCreateOwnership.js`。
3. 私教评价批：`backend/models/privateLessonReportSchema.js`、`backend/controllers/privateLessonReport-controller.js`、`backend/scripts/testPrivateLessonReportOwnership.js`。
4. 兼容验证批：本文件、`backend/scripts/testTransitionPublicApiGate.js`；只允许把路由源已实际减少的参数回退统计从过时 `28` 校正为 `27`，不得改变门禁分类或路由实现。
5. 任务收口仅允许回写本文件；每批保持 2–5 个文件。

### 禁止范围与数据边界

- 禁止修改前端、原生工作区、路由清单、依赖、环境文件、Secret、Token、密码或真实账号。
- 索引迁移脚本必须默认只审计；只有显式 `--apply` 才可执行，且不得删除业务文档。当前实现轮不连接或修改真实数据库。
- 旧记录缺少评分证据时只能标记为历史推断或未知；真实零分不得丢失，新图表不得使用未知值。
- 不新增 AI 自动决策；下节课建议继续是可解释规则和老师可编辑事实。
- 禁止 `git add .`、commit、tag、push、部署、发布、reset、restore、stash 或 rewrite history。

### 验收矩阵与下一动作

1. 同一老师同一班级同一天的不同 `lessonKey` 可形成独立班级课次；旧无 `lessonKey` 客户端仍落在稳定 legacy key。
2. 学生评价由服务器从可信班级课次取得 `lessonKey` 和 `courseTime`，结构化动作只能来自该课动作快照；重试不会创建重复记录。
3. 新班课记录显式返回评分存在性；历史非零分可保守推断，历史零分保持“证据未知”，不伪装成有效趋势点。
4. 私教结构化动作评价只绑定本人 schedule 已保存的课堂动作；五维缺失继续保留 `null`。
5. 相关 ownership、兼容、幂等、同日多课、零分/缺失值测试通过后，才可进入原生任务卡；自动测试不等于用户人工验收。
6. 独立 QA 发现既有 transition 动态测试仍写死 `28` 条参数身份回退路由，而当前 `route.js` 实际为 `27`；只校正测试统计并重跑完整默认拒绝矩阵，不把该漂移隐藏在新功能结果中。
7. 索引迁移审计从受保护的本地配置文件读取连接信息，不在命令参数、输出或 Git 中暴露连接串；本轮只运行默认 audit，不运行 `--apply`。

### 当前实现与验证证据

- 已完成同日多课 `lessonKey` 唯一身份、学生评价按学生/老师/课次幂等、显式评分证据、班课与私教动作评价快照及兼容读取；没有新增或放宽路由。
- 后端专项通过：班级课次 ownership/同日多课、学生课次契约、进度 ownership、私教报告 ownership；课堂主链静态守卫 `47/47 PASS`。
- 过渡门禁动态矩阵通过：127 条路由全部分类，`PUBLIC_AUTH 3 / SECURED_CORE 23 / RETIRED_410 21 / BLOCKED_TRANSITION 80`，未知及未迁移入口继续默认拒绝，数据库指纹未变化。
- 隔离 `authz-sandbox` API 已验证班课两节同日课次独立、显式零分、动作复习标记、重复保存同一记录，以及私教 schedule/report 动作评价和幂等；业务测试数据按专项流程清理。原生核心 API 守卫另在 synthetic fixture 上通过。
- 迁移脚本仅运行默认 audit：缺失课次键 `0`、重复课次键 `0`，新唯一索引与日期查询索引存在，`safeToApply=true`；未运行 `--apply`，未连接真实数据库。
- 临时代理 `18081 -> 5102` 与独立 cpolar staging 隧道已建立；公网 `https://dance-2026-staging.vip.cpolar.cn/api/health` 明确返回 `environment=authz-sandbox`。生产 `https://dance-2026.vip.cpolar.cn/api/health` 继续为 `200`，生产进程、端口和数据库均未重启或修改。
- 公网 synthetic smoke 最终 `21` 项通过：Teacher JWT、跨老师/跨校隔离、班课可信 `lessonKey`、结构化动作、显式真实零分、幂等重试同一记录、安全回读、私教 schedule 绑定、私教缺失分值 `null`、私教零分、幂等同一报告和 token 归属均通过。
- 首次公网 smoke 因验证器误用 schema 中不存在的 `summary` 字段而在私教回读断言处失败；当轮所有 marker 数据已精确清理。验证器改按真实 `professionalObservation / parentSummary` 字段重跑后通过；最终四类 synthetic 残留计数均为 `0`，未隐藏失败或遗留孤立数据。
- 失败证据：独立审计确认班课已有 `scoreEvidence`，但私教只有可空数字，无法区分旧显式评分与此前客户端未触碰便保存的默认 50；现有成长规则会把所有私教数字当成真实评分。原实现不得进入人工验收，修复转入上方 R1。

---

# 前置任务档案：MP-RB-04-BACKEND-PRIVATE-ROUTE-GATE

- 状态：`ACCEPTED`
- 唯一目标：在 Teacher JWT、本人老师/学校/学生/schedule 所有权校验已经通过后，只把 8 条老师私教 schedule/report 路由从 `BLOCKED_TRANSITION` 升级为 `SECURED_CORE`，继续保持 `LessonSnapshots` 与其他未确认路由 fail-closed。
- 允许修改：`CURRENT-TASK.md`、`backend/security/transitionPublicApiPolicy.js`、`backend/scripts/testTransitionPublicApiGate.js`、`backend/scripts/smokeClassroomMainlineGuard.js`
- 禁止修改：其他路由、controller、schema、前端、环境文件、依赖、生产配置。
- 已完成前置：`dee03b8 feat: extend private lesson report contract` 已通过本人 schedule、五维/动作快照和幂等报告专项测试；staging 首轮真实探针只命中 transition `503`，未创建临时数据。
- 完成提交：`cdb9c95 feat: secure teacher private lesson routes`；仅将 8 条 Teacher 私教 schedule/report 路由升级为 `SECURED_CORE`，`LessonSnapshots` 与其余未确认入口继续 fail-closed。
- 验证：静态 policy 测试通过，课堂主链守卫 `47/47 PASS`，私教 ownership 专项通过；最终路由矩阵为 `PUBLIC_AUTH 3 / SECURED_CORE 23 / RETIRED_410 21 / BLOCKED_TRANSITION 80`，共 127 条。
- staging：候选已部署为 `cdb9c95-private-routes`，保留 `dee03b8-private-lesson` 回滚点；公网/本机 health 通过，真实 synthetic 私教排课与报告 CRUD、动作、五维含零分、幂等更新和最终清理均通过。
- 用户接受：用户于本轮明确回复“允许，接受，给你一切所需权限”；据此只将本任务已有成果记为 `ACCEPTED`，不扩大到新数据契约、commit、tag、push 或发布。
- 下一动作：按上方新任务卡实现老师点选式记录所需的后端数据契约；继续不开放 `LessonSnapshots`，不 push、不 tag、不发布。

# 前置任务档案：MP-RB-04-BACKEND-PRIVATE-LESSON-MINIMUM-CONTRACT

## 任务身份

- 任务编号：`MP-RB-04-BACKEND-PRIVATE-LESSON-MINIMUM-CONTRACT`
- 人话任务名：为原生私教课补齐课堂内容快照、五维评分和幂等保存的最小后端契约
- 当前状态：`WAITING_GPT_REVIEW`
- 目标状态：`WAITING_GPT_REVIEW`
- Starting HEAD：`c924c77b2422c9133a5b6a6849782c8014bd8966`
- Branch：`codex/p0-backend-authz-boundary`

## 唯一目标

只在现有 Teacher 私教排课/报告 JWT 路由、老师归属和学校隔离之上，为 `PrivateLessonReport` 增加可选的课堂内容快照与五维 0–100 评分，并把老师对同一本人私教排课的顺序重复创建收口为幂等更新；不新增路由、不另起 schema、不改变正式状态枚举、不开放跨老师或跨学校数据。

## 本批允许修改

- `CURRENT-TASK.md`
- `backend/models/privateLessonReportSchema.js`
- `backend/controllers/privateLessonReport-controller.js`
- `backend/scripts/testPrivateLessonReportOwnership.js`

## 禁止范围

- 禁止修改其他 model、route、middleware、transition allowlist、StudentProgress、ClassSessionReport、前端、原生工作区、依赖或环境配置。
- 禁止真实账号/真实数据写入，禁止连接其他项目数据库，禁止打印 Secret、Token、密码、Mongo URI 或公网 IP。
- 禁止 `git add .`、`git add -A`、amend、rebase、reset、restore、stash、push、tag、审核或发布。

## 已核验事实

- Worktree 为 `codex/p0-backend-authz-boundary @ c924c77b2422c9133a5b6a6849782c8014bd8966`，启动时 clean、空 index。
- 现有私教排课按 JWT Teacher 与 school 过滤；私教报告创建/更新通过本人 schedule 重新绑定可信 student、teacher、danceClass、school、lessonDate 和 lessonTime。
- 现有 `PrivateLessonReport` 只有 `ratings.bodyControl/rhythm/detail` 的 1–5 分，无法保存本轮原生私教课堂内容和五维 0–100；本批只增加向后兼容的可选字段，不迁移历史数据。

## 下一动作

1. 已增加受限长度的 `lessonContent` 快照和五维 `scores`；均为向后兼容可选字段，不迁移历史数据。
2. controller 已规范化课堂内容和 0–100 分值，并继续只从本人 schedule 建立可信 student、teacher、class、school、日期与时间；老师同一 schedule 的 POST 使用幂等 upsert。
3. `node backend/scripts/testPrivateLessonReportOwnership.js`：`PASS`，覆盖伪造归属被覆盖、动作/列表清洗、越界/空/非法分数归一、同一 schedule 顺序重复提交只保留 1 条、无权 schedule `403`、非法 schedule `400`。
4. 3 个相关 JavaScript `node --check PASS`；`git diff --check PASS`。
5. 已显式提交为 `dee03b8 feat: extend private lesson report contract`；随后只在独立门禁任务中完成 8 条私教路由迁移。当前等待 GPT Review，不 push、不 tag。

# 前序任务档案：P0-TEACHER-WEB-MINIMAL-RESTORE-CLOSEOUT-COMMIT-01

## 任务身份

- 任务编号：`P0-TEACHER-WEB-MINIMAL-RESTORE-CLOSEOUT-COMMIT-01`
- 任务名称：老师旧网页最小恢复正式提交与冻结
- 当前状态：`ACCEPTED`
- 任务类型：accepted teacher web checkpoint commit + local tag freeze
- 起始 HEAD：`8cc4f60f73f73b0c50e6520f8939dbc728407cf8`
- 前序验收：`P0-TEACHER-WEB-MINIMAL-RESTORE-CLOSEOUT-01 ACCEPTED / 用户人工验收通过`

## 唯一目标与完成边界

只提交并冻结已人工验收通过的老师旧网页核心链：登录取得 Token → 本人课程/班级/学生 → 明确课程实例的点评入口 → 用户本人真实保存 → 成长回读 → 退出。后端继续只绑定 `127.0.0.1:5001`，并显式设置 `TRANSITION_PUBLIC_API_GATE=true`；只能经现有 H5 `/api` 代理访问，不能直接暴露后端端口。

已完成真实库加密备份和隔离恢复演练。私教课与课程快照继续保持 `BLOCKED_TRANSITION`，不允许请求失败、无限加载或首页错误阻断核心班级链。用户人工验收发现课程日期、学生所属班级和班级 AI 文案三个阻断点，并已明确授权修复；仅将现有老师 AI 文案接口按严格 Teacher JWT 纳入核心链，不开放其他被阻断接口。本轮不修改 schema、不批量操作真实数据、不做旧网页 UI/功能重构、不启用 MongoDB 认证改造；只允许创建本任务指定的本地 accepted tag，不 push。

## 当前事实与下一动作

- 登录路径、Token 返回字段与前端读取字段一致；在用户单次明确授权后，仅重置了已确认存在的该老师账户密码。经现有 H5 `/api` 代理复验：登录 `200`、已签发 Token、本人信息 `200`、本人课程 `200`、班级学生 `200`、成长记录读取 `200`；未输出或保存凭据、Token、身份或业务内容。
- 已验证候选真实库备份的 SHA-256，并在独立 `127.0.0.1:27028` 恢复库完成集合数量与索引数量一致性演练；恢复目录保留，未删除。
- 首页和个人中心已移除对 `LessonSnapshots`、`PrivateLessonSchedules` 的调用；两项仍保持门禁封锁，不再制造核心班级链错误。
- 首页选择课程时会把当前所选日期继续传入班级页；班级页会把学生所属舞蹈班级标识继续传入点评页，且仍禁止使用“今天”代替缺失课程日期。
- 班级 AI 文案接口已改为严格 Bearer JWT，仅允许 Teacher；过渡门禁仅将该接口归为 `SECURED_CORE`，课程快照和私教课仍为 `BLOCKED_TRANSITION`。公网代理实测：无 Token `401`、非 Teacher `403`、合法 Teacher `200`、返回 AI 文案非空。
- `frontend/build-prod` 已构建为 `main.d803f317.js`；本机和公网老师入口均实际加载该包，且 HTML 入口为 `no-store`。旧 `main.0f517ac9.js` 不再是当前入口包。
- 受控服务正在运行：后端仅绑定 `127.0.0.1:5001`，H5 代理监听 `8080` 并只将 `/api` 转发到该后端；公网入口只访问 H5 代理。门禁实测：健康检查 `200`、课程快照 `503`、无 Token 核心课程 `401`。
- 唯一过时静态断言已改为核验当前正式规则：课程快照与私教课继续为 `BLOCKED_TRANSITION`，首页不请求这两项可选接口，课程、班级、学生和点评入口保持存在。当前守卫实际共有 47 项，最终 `47/47 PASS`；没有删除另外 4 条有效守卫来伪造任务卡预估的 `43/43` 数量。
- 最终只读过渡门禁矩阵 `PASS`：127 条入口全部覆盖，`PUBLIC_AUTH 3 / SECURED_CORE 15 / RETIRED_410 21 / BLOCKED_TRANSITION 88`；健康检查 `200`，课程快照、私教课和未知路径均 `503`，AI 无 Token `401`。
- 最终只读老师权限矩阵 `PASS`：无 Token `401`、非老师 `403`、本人课程/班级学生 `200`、跨老师 `403`、合法老师 AI 文案 `200` 且返回非空 AI 结果；没有执行真实评价或其他业务数据写入。
- frontend production build `PASS`，最终主包仍为 `main.d803f317.js`；本地与公网文件 SHA-256 均为 `d684582508566e948bbde02435d53cadd2c262f80a00fe8fed6e2991772f35ff`，内容一致。
- 用户已明确确认公网老师网页人工验收通过：登录与 Token、本人课程、班级、学生、点评入口、本人真实评价保存、成长回读和退出均按本任务验收口径通过。
- 学生记录删除仍由过渡门禁返回 `503`，属于正在迁移的非核心删除能力，不纳入本次老师网页恢复验收，也未因验收通过而开放。
- 老师旧网页核心链已人工验收并冻结。
- 冻结后仅允许安全修复、稳定性修复和严重阻断 Bug 修复；禁止新增页面、AI 功能、UI 重做或独立业务规则。
- 下一动作：按明确文件清单提交并创建本地 `v0.2-p0-teacher-web-minimal-restore-accepted` tag；受控服务保持运行。后续工作返回 `/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild` 的原生微信小程序主线，不再继续旧网页功能开发，不 push。

## 本轮文件范围

- `frontend/src/pages/teacher/TeacherHomePage.js`
- `frontend/src/pages/teacher/TeacherProfile.js`（本任务前序可选功能兼容修复）
- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `backend/routes/route.js`
- `backend/security/transitionPublicApiPolicy.js`
- `backend/scripts/smokeClassroomMainlineGuard.js`（仅修正唯一过时静态守卫）
- 本文件

## 禁止范围

- 除 `POST /Teacher/ParentFeedbackDraft` 严格 Teacher JWT 门禁归类外的后端业务/API和门禁分类、schema、MongoDB 配置、Admin、原生小程序、私教课迁移、课程快照迁移、旧网页 UI 重构、cpolar 独立 API 隧道、任务指定 tag 以外的 tag、push。

# 历史任务档案：P0-TRANSITION-PUBLIC-API-ALLOWLIST-GATE-01（已完成，非当前任务）

## 任务身份

- 任务编号：`P0-TRANSITION-PUBLIC-API-ALLOWLIST-GATE-01`
- 任务名称：原生开发过渡期默认拒绝 API 允许清单门禁
- 当前状态：`WAITING_GPT_REVIEW`
- 任务类型：backend transition security gate + synthetic/API/browser regression
- 起始 HEAD：`cf299e0060cc4afdaaa928809e3f538f43927182`

## 唯一目标与完成边界

只建立一个仅在 `TRANSITION_PUBLIC_API_GATE=true` 时启用的、默认拒绝的过渡 API 门禁。它必须在业务控制器之前按方法与路径精确匹配，只放行登录、健康检查、已迁移的核心读取/写入与既有 `410` 退役接口；未纳入清单的请求统一返回 `503`。本轮不收口每条业务接口权限、不修改 `middleware/auth.js`、老师或 Admin 页面、原生、schema、依赖、公网或真实数据。

## 实现结果

- 新增机器可读的 127 条入口清单：`PUBLIC_AUTH` 3 条（`POST /AdminLogin`、`POST /TeacherLogin`、`GET /health`）、`SECURED_CORE` 14 条、`RETIRED_410` 21 条、`BLOCKED_TRANSITION` 89 条；未分类为 0。
- 启动时从 Express 实际挂载路由核对清单：空清单、冲突归类、残留清单项、未分类实际路由都会拒绝启动；路径匹配按 segment 精确比较，不使用前缀匹配。
- 门禁仅在环境变量精确等于 `true` 时开启；未设置保持本地开发兼容，任何其他显式值拒绝启动。开启时未知或 `BLOCKED_TRANSITION` 路由在进入控制器前返回 `503` 与固定安全提示；`RETIRED_410` 保持既有 `410`。
- `.env.example` 仅增加受控开关说明，未写入本机或生产密钥。

## 验证证据

- `testTransitionPublicApiGate.js` 开关开启通过：127 条清单全量映射、12 条未鉴权读取、28 条参数身份回退入口及代表性写入/未知路径全部 `503`；登录、健康检查、受保护核心链和退役 `410` 行为正确，synthetic 数据前后指纹一致且控制器不可达。
- 开关开启时重新通过老师核心权限矩阵、Admin 登录/读取矩阵、公开敏感读取收口矩阵及 10 条历史破坏接口矩阵；静态课堂主链守卫 `43/43 PASS`。
- 开关关闭后，上述四套既有矩阵重新通过；未纳入清单的 `GET /Teacher/LessonSnapshots` 回到既有鉴权 `401`（而非门禁 `503`），退役接口仍为 `410`。
- 本机浏览器：Admin 登录、老师/学生/班级读取、班级详情和退出成功；被门禁阻断的旧详情附属请求显示安全错误且不无限加载。老师可登录、进入本人班级和学生点评页并退出。
- 浏览器老师完整保存—成长回读未完成：正常入口未传课程日期，点评页显示“本次课程日期未带入”；为避免写入错误日期，未保存。该日期主链缺陷不在本任务允许修改范围，不能以自动 API 矩阵替代人工主链验收。

## 本轮文件范围

- 后端业务：`backend/index.js`、`backend/security/transitionPublicApiPolicy.js`、`backend/middleware/transitionPublicApiGate.js`。
- 配置说明：`backend/.env.example`。
- 测试与元数据：`backend/scripts/testTransitionPublicApiGate.js`、本文件。
- 未修改老师网页、Admin Web、原生、schema、数据库配置或历史主工作区；业务代码共 3 个文件，低于任务卡上限。

## 已知剩余风险

- 这是过渡期 allowlist，不是逐路由权限收口；`BLOCKED_TRANSITION` 功能必须按独立小批次迁移后才可加入清单。
- 老师网页的课程日期主链仍阻断真实网页保存和成长回读；原生同类日期链亦待独立任务。
- Admin 详情的附属旧请求现在安全失败但尚未迁移；正常 Admin 写入、单项删除关联保护、Token 服务端撤销、登录限速与依赖风险仍待授权任务。
- 当前仍禁止公网恢复、cpolar、部署、生产/远程数据库和真实数据测试。

## 下一动作

等待 GPT Review；不得自动放宽 allowlist、迁移 Admin/老师页面、修复日期链、恢复公网或进入下一任务。

# 历史任务档案：P0-PUBLIC-SENSITIVE-READ-CLOSURE-01（已完成，非当前任务）

## 任务身份

- 任务编号：`P0-PUBLIC-SENSITIVE-READ-CLOSURE-01`
- 任务名称：剩余公开敏感读取入口收口
- 当前状态：`WAITING_GPT_REVIEW`
- 任务类型：backend authz + legacy read quarantine + Admin/Teacher Web compatibility + synthetic/browser regression
- 起始 HEAD：`585d37d64c208d75eb56ecf038924835a0b33223`

## 唯一目标与完成边界

只关闭 6 条无当前正式客户端依赖的公开敏感读取，并将仍由正式 Admin 详情页面使用的教师/舞蹈班级详情读取迁移为严格 Bearer JWT、学校与老师归属校验。本轮不修改 `middleware/auth.js`、Admin 正常创建/更新/删除、老师业务页面、原生小程序、schema、依赖或公网配置。

## 实际路由与依赖核验

| 正式路由 | 实际客户端入口 | 迁移结果 |
| --- | --- | --- |
| `GET /Teacher/:id` | `TeacherDetails.js` | 严格 Token；Admin 仅同校，Teacher 仅本人；最小详情字段 |
| `GET /DanceClass/:id` | `DanceClassDetails.js` | 严格 Token；Admin 仅同校，Teacher 仅本人授课班级；最小详情字段 |
| `GET /Students/:id` | 无正式调用 | `410 Gone` |
| `GET /Student/:id` | 无正式调用 | `410 Gone` |
| `GET /Teachers/:id` | 无正式调用 | `410 Gone` |
| `GET /DanceClassList/:id` | 无正式调用 | `410 Gone` |
| `GET /Progress/Student/:studentId` | 无正式调用 | `410 Gone` |
| `GET /ComplainList/:id` | 无正式调用 | `410 Gone` |

路由、React Admin Web、老师网页、Redux/API helpers、原生小程序、脚本与测试均已交叉检索。旧 Admin 按钮即使残留也不保留危险读取；后续在独立 Admin Web 整理任务中清理。

## 实现结果

- 6 条退役读取直接挂载既有隔离处理器；无论是否携带 Token 都返回 `410`，不会进入旧控制器。
- `GET /Teacher/:id` 显式要求 Token；Teacher 只能读取本人，Admin/Teacher 都只能读取 Token 学校记录；响应不含密码、Token、时间戳或内部字段。
- `GET /DanceClass/:id` 显式要求 Token；Admin 只能读取 Token 学校班级，Teacher 还必须为该班授课老师；响应不含维护时间戳或内部字段。
- Admin Web 两处详情 Redux 请求已改为带 `Authorization: Bearer` 的现有 Admin helper；未改布局或写入逻辑。
- 课堂主链静态守卫按新的详情路由事实更新，最终 `43/43 PASS`。

## 动态安全与数据库证据

- 新增 `testPublicSensitiveReadClosure.js`：38 次请求覆盖 2 条严格读取和 6 条退役读取。
- 两条严格读取均验证无 Token、伪造 Token、过期 Token `401`，Student Token `403`，跨老师/跨校 `403`，合法 Admin/Teacher 本人或所属班级 `200`。
- 6 条退役读取在无 Token、Teacher Token、Admin Token 下共 18 次请求全部 `410`；路由源码检查确认旧读取控制器不可达。
- 请求前后 synthetic 数据全库指纹一致；严格读取响应不含 `password`、`token`、`internalAdviceCard`、`createdAt` 或 `updatedAt`。
- 历史破坏接口隔离回归：10 路由 × 3 身份共 30 次请求全部 `410`，数据库摘要一致。

## Admin Web 与老师网页回归

- 本机浏览器 synthetic Admin A 登录、School A 老师/学生/班级列表、教师详情与班级详情读取、退出均成功；School B 记录未显示。
- 老师网页浏览器补充检查确认只显示本人 A1 班级、进入班级与反馈入口，以及退出确认链正常；页面显示现有“课程日期未带入”提示，未将其误报为本轮修复。
- `testTeacherWebAuthzCompat.js` 自动主链通过：登录、本人课程、班级学生、评价保存、成长回读、课堂报告回读与退出客户端登录态均成功；无 Token `401`，跨老师/跨校/同校未授课 `403`。
- Admin 班级详情内的写入表单仍会请求未迁移的教师/校区列表而显示失败提示；这是既有 Admin 写入迁移阻断项，本轮明确禁止修改，详情读取本身正常。
- frontend `npm run build`：`Compiled successfully`；仅保留 `caniuse-lite` 过期提示，未升级依赖。
- synthetic 沙箱最终 reset/reseed，恢复学校/管理员 2、老师 3、班级 3、学生 4、家长 2、课后评价 2、成长记录 1、私教课表 1、私教记录 1、disposable 学生 1。
- 沙箱拒绝 smoke 全部通过；3102、3103、5102、27027 最终均未监听。

## 本轮文件范围

- 后端业务：`backend/routes/route.js`、`backend/controllers/teacher-controller.js`、`backend/controllers/danceClass-controller.js`。
- Admin Web：`frontend/src/redux/teacherRelated/teacherHandle.js`、`frontend/src/redux/danceClassRelated/danceClassHandle.js`。
- 验证与元数据：`backend/scripts/smokeClassroomMainlineGuard.js`、`backend/scripts/testPublicSensitiveReadClosure.js`、本文件。
- 共 5 个业务代码文件；测试脚本、静态守卫和本文件不计入任务卡业务文件上限。

## 已知剩余风险

- 本轮静态重新计数：仍有 12 条未挂鉴权的 `GET` 路由，和 28 条可经 `requireRole` 参数身份回退的已挂载路由；本轮未做全量 125 路由审计，也未修改中间件。
- Admin Web 正常创建、更新、删除及班级详情写入表单尚未迁移到严格 Admin Token 与关联保护。
- 其他公共敏感读取、`requireRole` 参数身份回退、单项删除关联保护和服务端 Token 撤销仍待独立小批次收口。
- 网页退出只清理客户端 Token；服务端 Token 撤销仍未完成。
- 当前仍禁止恢复公网后端、cpolar、部署或真实数据测试。

## 下一动作

等待 GPT Review；不自动进入 Admin CRUD 权限迁移、剩余公开读取收口、`requireRole` 改造、Token 服务端撤销、原生日期主链或公网恢复。

# 历史任务档案：P0-ADMIN-WEB-AUTHN-READ-SLICE-01（已完成，非当前任务）

# 历史任务档案：P0-LEGACY-DESTRUCTIVE-ROUTE-QUARANTINE-01（已完成，非当前任务）

## 任务身份

- 任务编号：`P0-LEGACY-DESTRUCTIVE-ROUTE-QUARANTINE-01`
- 任务名称：历史破坏性路由隔离退役
- 当前状态：`WAITING_GPT_REVIEW`
- 任务类型：backend legacy route quarantine + synthetic regression
- 起始 HEAD：`bd81104ab5a3b654e23edacecc5273537aa0e237`

## 唯一目标与边界

只将 10 条不符合当前产品主链的历史批量删除、级联删除和全量考勤清理路由改为统一 `410 Gone`；请求不再进入旧控制器。本轮未迁移 Admin Web、未修改老师网页或原生小程序、未修改正常单项 Student/Teacher/DanceClass CRUD、`middleware/auth.js`、schema、依赖或公网配置。

## 本轮文件范围

- `backend/routes/route.js`
- `backend/routes/legacyDestructiveRouteQuarantine.js`
- `backend/scripts/testLegacyDestructiveRouteQuarantine.js`
- `CURRENT-TASK.md`

## 路由依赖核验

| 路由 | 原控制器与数据影响 | 当前客户端调用 | 当前产品用途 | 退役方式 |
| --- | --- | --- | --- | --- |
| `DELETE /Students/:id` | `deleteStudents`；按学校 `Student.deleteMany` | 仅 `AdminProfile.js:38` 注释遗留 | 无；不提供全校学生批删 | `410` |
| `DELETE /StudentsClass/:id` | `deleteStudentsByClass`；按旧班级批删学生 | `ClassDetails.js:172` 保留按钮，但 `deleteHandler` 已禁用 | 无；旧管理能力退役 | `410` |
| `DELETE /Teachers/:id` | `deleteTeachers`；按学校批删老师并尝试改科目关联 | 未发现实际调用 | 无；不提供全校老师批删 | `410` |
| `DELETE /TeachersClass/:id` | `deleteTeachersByClass`；按旧班级批删老师并尝试改科目关联 | 未发现实际调用 | 无 | `410` |
| `DELETE /Sclasses/:id` | `deleteSclasses`；按学校删除旧班级并级联删除学生、科目、老师 | `ShowClasses.js:140` 保留按钮，但 `deleteHandler` 已禁用 | 无；旧管理能力退役 | `410` |
| `DELETE /Sclass/:id` | `deleteSclass`；删除单个旧班级并跨集合级联删除学生、科目、老师 | `ShowClasses.js:67` 保留按钮，但 `deleteHandler` 已禁用 | 无；正常舞蹈班级使用受保护的 `DanceClass` 流程 | `410` |
| `DELETE /Subjects/:id` | `deleteSubjects`；按学校批删科目并把全库学生成绩、考勤置空 | `ShowSubjects.js:81` 保留按钮，但 `deleteHandler` 已禁用 | 无 | `410` |
| `DELETE /SubjectsClass/:id` | `deleteSubjectsByClass`；按旧班级批删科目并把全库学生成绩、考勤置空 | `ClassDetails.js:98` 保留按钮，但 `deleteHandler` 已禁用 | 无；旧管理能力退役 | `410` |
| `PUT /RemoveAllStudentsSubAtten/:id` | `clearAllStudentsAttendanceBySubject`；清除所有学生指定科目考勤 | 未发现实际调用 | 无；不提供全量清理 | `410` |
| `PUT /RemoveAllStudentsAtten/:id` | `clearAllStudentsAttendance`；清空学校全部学生考勤 | 未发现实际调用 | 无；不提供全校清理 | `410` |

核验范围包括 React Admin Web、老师网页、Redux/API helpers、原生小程序、后端脚本/测试和路由内部调用。老师核心链使用 `/TeacherLogin`、`/Teacher/DanceClasses`、`/DanceClass/Students`、`/Teacher/StudentProgress` 和 `/Teacher/ClassSessionReport`，未命中上述 10 条路由。旧 Admin 删除按钮后续应在独立 Admin Web 整理任务中移除，不因其存在而保留危险后端能力。

## 实现结果

- 10 条实际挂载路由精确保持原 URL 和 HTTP method，但统一直接挂载 `quarantineLegacyDestructiveRoute`。
- 路由模块已移除对应 10 个旧控制器函数的导入；历史控制器文件仍保留，未删除或重构。
- 统一响应为 HTTP `410` 和 `{ "message": "该历史批量操作已停用，请使用受保护的单项管理流程。" }`。
- 处理器不读取 Token、请求参数或数据库；无 Token、合法 Teacher Token、合法 Admin synthetic Token 均不会重新开放操作。

## 验证证据

- 三个修改/新增 JS 文件 `node --check` 通过；`git diff --check` 通过。
- 目标路由 smoke：10 条路由 × 3 种身份共 30 次请求全部为 `410`，响应体一致；静态挂载检查确认原控制器不可达。
- synthetic 数据零变化：测试前后学生 `4->4`、老师 `3->3`、舞蹈班 `3->3`、旧班级 `1->1`、科目 `1->1`、课后评价/成长记录集合 `2->2`、课堂报告 `0->0`；考勤/成绩、成长/课后记录和课堂报告 SHA-256 摘要逐项一致。
- 老师网页核心自动回归通过：Teacher A/B 登录 `200`；无 Token `401`；跨老师、跨校、同校未授课 `403`；本人课程和班级学生 `200`；评价保存 `2->3` 且成长回读成功；课堂报告保存和回读成功。退出仍由既有前端 `/logout` 清除 localStorage，本轮未改前端；服务端 Token 撤销仍未实现。
- frontend `npm run build`：`Compiled successfully`；只有 `caniuse-lite` 过期提示，未升级依赖。
- 沙箱已 reset/reseed；最终恢复学校/管理员 2、老师 3、班级 3、学生 4、家长 2、课后评价 2、成长记录 1、私教课表 1、私教记录 1、disposable 学生 1。
- 沙箱拒绝 smoke 全部通过；后端和 MongoDB 已停止，3102、5102、27027 均关闭。
- 额外运行旧 `smokeClassroomMainlineGuard.js` 得到 `42/43`：唯一失败是守卫仍匹配旧的可选 Token 字符串，而当前已提交代码明确要求 Token。真实代码检查、动态核心回归和 frontend build 均通过；本轮不越界修改该非目标旧守卫。

## 已知剩余风险

- Admin Web 尚未迁移，旧批量删除按钮仍待独立任务移除。
- 正常单项学生、老师、班级删除仍待 Admin 权限和关联保护。
- 其他公共敏感读取与未迁移旧路由仍待收口。
- 网页退出仅清理客户端登录态，Token 服务端撤销尚未完成。
- 当前仍禁止恢复公网后端、cpolar 和正式公网使用环境。

## 下一动作

等待 GPT Review；不自动进入 Admin Web 权限迁移、其他路由权限收口、Token 撤销、原生日期链或公网恢复任务。

# 历史任务档案：P0-TEACHER-WEB-AUTHZ-COMPAT-SLICE-01（已完成，非当前任务）

## 任务身份

- 任务编号：`P0-TEACHER-WEB-AUTHZ-COMPAT-SLICE-01`
- 任务名称：老师旧网页核心主链严格 Token 兼容切片
- 当前状态：`WAITING_GPT_REVIEW`
- 任务类型：backend authz + teacher web compatibility implementation
- 起始 HEAD：`419ef6148f661a1d67785be495901a4737c6d087`

## 唯一目标

只将老师旧网页“登录—课程—班级—学生—评价—保存—成长回读—退出”核心链迁移到严格 Bearer JWT，并在本机 synthetic 沙箱证明合法使用成立、跨老师/跨校/同校未授课访问被拒绝。本轮不处理 Admin Web、原生小程序、家长端、全部旧路由或公网恢复。

## 本轮文件范围

- 后端：`backend/middleware/auth.js`、`backend/routes/route.js`、三个目标控制器、`backend/scripts/testTeacherWebAuthzCompat.js`。
- 老师网页：`TeacherDashboard.js`、`TeacherHomePage.js`、两个老师主链 Redux handle。
- 元数据：`CURRENT-TASK.md`。
- 共修改 10 个业务代码文件；测试脚本和本文件不计入任务卡 12 个业务文件上限。

## 严格身份结果

- JWT 验证函数现在只返回结构化验证结果，不再返回 Express response；缺失、伪造和过期 Token 均只响应一次 `401`，角色不符为 `403`。
- `authenticateToken` 成功后将 decoded identity 写入 `req.user`；目标路由的老师身份只来自 `req.user`。
- 老师课程路径中的 `teacherId`、班级课后记录读取路径中的 `teacherId` 必须与 Token 老师一致，否则 `403`。
- 新增严格 `POST /Teacher/StudentProgress`；客户端 body 中的 `teacher`、`teacherId`、`adminID` 不能覆盖 Token 老师和目标班级校区。
- `GET /Teacher/StudentProgress?studentId=...` 先验证学生属于当前老师授课班级，只返回当前老师班级范围记录；老师网页不再依赖公开 `GET /Progress/Student/:studentId`。
- `/Teacher/DanceClass/:classId/StudentProgress` 已补齐 `authenticateToken`；已有控制器继续校验目标班级归属。
- 本轮未全局删除旧 `requireRole` 参数回退；未迁移旧路由仍是已知风险，不得部署或恢复公网。

## 老师网页兼容结果

- 登录继续使用 `POST /TeacherLogin`，成功后由现有 Redux/localStorage 保存 Token。
- 课程、班级学生、老师新增学生兼容请求、创建成长记录和学生成长回读均要求 Token；缺失 Token 时 thunk 不发请求。
- 老师课程请求只使用登录老师 `_id` 作为业务目标路径，不再使用邮箱、姓名或 query 参数冒充身份。
- Teacher Dashboard 在 Token 缺失时清理登录态并退出受保护页面；任一老师页面请求收到 `401` 时同样清理登录态并进入失效处理。
- 现有 Logout 实际点击后回到公开首页；随后直达 `/Teacher/growth` 仍回到公开首页，证明受保护页不可继续访问。服务端 Token 撤销本轮未实现。

## 验证证据

- `backend/index.js` 前置复核通过：沙箱只绑定 `127.0.0.1:5102`，guard 在数据库连接和监听前；非沙箱保持原监听语义且不会自动加载 `.env.authz.local`。
- backend/frontend 各自在本 worktree 执行 `npm ci`；锁文件未变化，未使用历史工作区依赖或软链接。
- 5 个后端目标文件和测试脚本 `node --check` 通过；`git diff --check` 通过。
- frontend `npm run build`：`Compiled successfully`；只有 `caniuse-lite` 过期提示，未更新依赖。
- 动态 API 矩阵通过：无 Token 课程/学生/写入 `401`；伪造和过期 Token `401`；Teacher A + Teacher B 路径、同校未授课班级、School B 班级/学生/成长记录读写均 `403`。
- 三个拒绝写入场景数据库计数均为 `2->2`；合法 Teacher A 写入为 `2->3`，回读内容和 Token 老师身份一致。
- 真实网页回归完成：Teacher A 登录、只显示本人 `CLASS_A1`、进入本人班级、读取 2 名学生、填写最小评价、保存出现“已保存”、成长页刷新回读 `STUDENT_A1 / CLASS_A1`、退出后受保护页不可访问。
- 直接构造 School B 班级地址显示 0 名学生和“当前账号无权查看该内容”；直接构造 School B 学生地址不能加载合法选项并显示失败提示。后端对应请求由动态矩阵确认 `403`。
- 首页 Feishu 课程快照因沙箱没有 Feishu 私密配置而明确降级到本地班级入口；不影响本轮核心链，未接入外部服务。
- 动态验证结束后已 reset/reseed；最终 synthetic 数量恢复为学校/管理员 2、老师 3、班级 3、学生 4、家长 2、课后评价 2、成长记录 1、私教课表 1、私教记录 1、disposable 学生 1。
- 本机 frontend、backend 和 MongoDB 进程已显式停止；3102、5102、27027 不应继续监听。

## 已知剩余阻断

- 服务端退出凭证撤销未实现；网页退出只清理客户端登录态，旧 Token 在服务端仍可能有效，公网恢复前必须收口。
- Admin Web 尚未迁移；其他无认证、参数身份回退和危险删除路由尚未收口。
- 老师建班/删班现有路由 `/Teacher/DanceClasses`、`DELETE /Teacher/DanceClasses/:id` 及 `TeacherClassesPage` 入口未纳入成功主链，列为后续退役候选。
- 原生课程日期主链和完整人工验收未处理；网页 fallback 入口仍可能缺少课程日期，不在本权限切片中修复。
- 当前仍禁止公网后端、cpolar 和正式老师网页环境恢复。

## 下一动作

只允许显式暂存本任务文件并创建原子 commit `fix: secure teacher web core auth flow`；提交后继续停在 GPT Review，不自动进入 Admin、其他路由、退出凭证撤销、原生日期链或公网恢复任务。

# 历史任务档案：P0-BACKEND-AUTHZ-LOCAL-SANDBOX-01（已完成，非当前任务）

# 历史任务档案：P0-BACKEND-AUTHZ-BOOTSTRAP-01（已完成，非当前任务）

# 历史任务档案：MP-RB-00D-M（主工作区旧任务卡，仅供历史对照，非本 worktree 当前任务）

# 已验收任务档案：MP-RB-00D-BE

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00D-BE candidate commit ff8288a 通过；允许创建并执行 MP-RB-00D-M，仅核对和归一组 M 三份元数据，写入 A/B/E commit、candidate 范围、C/D 排除项及验证边界，并显式暂存组 M 三文件后停在 commit 前审查门；不修改或暂存 C/D，不 commit/tag/建分支/push。`
- 验收边界：接受组 B/E candidate commit `ff8288acc289d898a8ad5f796537ef7933080334` 并授权组 M 元数据归一与显式暂存；不代表 runnable baseline、native-complete、H5-passed 或 product-passed，也不授权 M commit、tag、建分支或 push。

## 原任务身份

- 任务编号：`MP-RB-00D-BE`
- 任务名称：组 B/E 守卫与历史差距资产验证和显式暂存
- 原交付时状态：`WAITING_MANUAL_TEST`
- commit：`ff8288acc289d898a8ad5f796537ef7933080334`
- commit message：`test: protect candidate guards and design gap map`
- commit 范围：组 B/E 三文件，`3 files changed, 380 insertions(+), 7 deletions(-)`。
- 验证边界：静态守卫 `43/43`；validator 仅证明当前注册的 1 个页面静态完整，不证明原生主链；H5 E2E 仍为 `FAILED`。
- Git 边界：提交后 index 为空；M/C/D 未进入 commit；未 tag、建分支或 push。

# 已验收任务档案：MP-RB-00D-A

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00D-A candidate commit 通过；允许创建并执行 MP-RB-00D-BE，仅重新验证并显式暂存组 B/E 三文件，停在 commit 前审查门；不暂存 M/C/D，不 commit/tag/建分支/push。`
- 验收边界：接受组 A candidate commit `614adbf` 并授权组 B/E 验证与显式暂存；不授权 B/E commit、tag、建分支或暂存 M/C/D。

## 原任务身份

- 任务编号：`MP-RB-00D-A`
- 任务名称：组 A H5 candidate 修复验证与显式暂存
- 原交付时状态：`ACCEPTED`
- 任务类型：candidate checkpoint staging
- 前序任务：`MP-RB-00D-CHECKPOINT ACCEPTED`

## 唯一目标

重新验证组 A 四个 H5 主链候选修复文件，只使用完整显式路径暂存这四个文件，核对 staged set 与 C/D 排除边界，并停在 commit 前审查门；不修改组 A 内容，不暂存 B/E/M/C/D，不 commit、tag、建分支或 push。

## 本轮允许修改

- `CURRENT-TASK.md`（仅任务卡与验证证据，不暂存）

## 本轮唯一允许暂存

- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `frontend/src/pages/teacher/TrainingRecord.js`
- `frontend/src/redux/danceClassRelated/danceClassHandle.js`
- `frontend/src/redux/danceClassRelated/danceClassSlice.js`

## 禁止修改与禁止动作

- 不修改上述组 A 文件内容
- B/E/M/C/D 及其他文件均不得暂存
- frontend/backend/小程序代码、数据、配置、依赖和运行环境不得新增修改
- 禁止 broad staging、commit、tag、push、branch、worktree、stash、restore、reset、revert、amend

## 验证项

- [x] 开始时 index 为空，branch/HEAD 与计划基线一致。
- [x] 组 A 四文件限定 `git diff --check` 通过。
- [x] 课堂主链静态守卫 `43/43` 通过，并保持静态证据边界。
- [x] frontend staging build 在仓库外临时目录编译通过。
- [x] 逐文件 diff review 未发现超出已批准 candidate 修复的内容。
- [x] staged set 与组 A 四文件白名单完全一致，B/E/M/C/D 均未 staged。
- [x] 停在 commit 前审查门，未执行 commit、tag、建分支或 push。

## 下一动作

组 A candidate commit 已按用户明确授权完成。等待下一段独立授权。建议下一条确认语：`确认 MP-RB-00D-A candidate commit 通过；允许创建并执行 MP-RB-00D-BE，仅重新验证并显式暂存组 B/E 三文件，停在 commit 前审查门；不暂存 M/C/D，不 commit/tag/建分支/push。`

## 2026-07-13 验证与显式暂存结果

- 开始时 Git index 为空；branch 为 `codex/phase-2-parent-safe-api`，HEAD 为 `a7daf4a7ebdbe004397baaadcea0acdb0a6a86c5`。
- 组 A 四文件逐项 diff review 仍只包含：班级级 TrainingRecord 入口上下文、回看请求等待、当前 Session Bearer token、成功后旧错误清除；未发现 backend/API/schema/model/package、样式扩展或 C/D 内容混入。
- 组 A 限定 `git diff --check`：`PASS`。
- `node backend/scripts/smokeClassroomMainlineGuard.js`：`PASS 43/43`；仍仅为字符串/静态契约证据，不替代 H5 E2E、接口或真机验收。
- staging frontend build：`Compiled successfully`；使用 `REACT_APP_BASE_URL=/api`、禁用公开认证入口，产物位于仓库外 `/tmp/mp-rb-00d-a-build-8401`。仅有 `caniuse-lite is outdated` 非阻塞提示，未更新依赖。
- 验证前后组 A SHA-256 不变：`TeacherClassDetails 1173cfa1...`、`TrainingRecord d5a2c93c...`、`danceClassHandle 98747b36...`、`danceClassSlice 9014fe1e...`。
- 已用四个完整显式路径执行 `git add --`；staged diff 为 `4 files changed, 26 insertions(+), 7 deletions(-)`，`git diff --cached --check` 通过。
- staged set 精确等于组 A 四文件；B/E/M 与 C/D 九文件均未 staged。`CURRENT-TASK.md` 的本任务记录保持 unstaged。
- 当前 H5 E2E 仍为 `FAILED`；本次 staging 只保护 candidate repairs，不表示 accepted、H5-passed、runnable baseline 或 product-passed。
- 截至 staged set 交付时未 commit、tag、建分支、push、amend、reset 或 stash，并停在 commit 前人工审查门；后续 commit 结果见下一节。

## 2026-07-13 commit 结果

- 用户明确回复：`确认 MP-RB-00D-A staged set 与验证证据通过；允许仅提交当前已暂存的组 A 四文件，commit message 使用 fix: protect teacher h5 candidate repairs；不暂存 B/E/M/C/D，不 tag/建分支/push。`
- commit：`614adbfbb7801da116231c7b20d5498eb1d11fc8`
- commit message：`fix: protect teacher h5 candidate repairs`
- commit 文件清单精确等于组 A 四文件，统计为 `4 files changed, 26 insertions(+), 7 deletions(-)`。
- 提交后 Git index 为空；B/E/M/C/D 与其他 dirty 文件均未进入 commit。
- Git 使用本机已配置的 committer identity，并提示该 identity 为自动配置；未按安全边界执行 amend。
- branch 保持 `codex/phase-2-parent-safe-api`；HEAD 从 `a7daf4a7ebdbe004397baaadcea0acdb0a6a86c5` 前移至 `614adbfbb7801da116231c7b20d5498eb1d11fc8`。
- 未创建 tag、branch、worktree、backup 或 push。该 commit 仅为 candidate 资产保护，不改变 H5 E2E `FAILED` 事实。

# 已验收任务档案：MP-RB-00D-CHECKPOINT

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00D-CHECKPOINT 执行计划；允许创建并执行 MP-RB-00D-A，仅重新验证并显式暂存组 A 四文件，停在 commit 前审查门；继续排除 B/E/M/C/D，不 commit/tag/建分支。`
- 验收边界：仅接受三段 candidate checkpoint 执行计划并授权组 A 验证与显式暂存；不授权 commit、tag、建分支或暂存 B/E/M/C/D。

## 原任务身份

- 任务编号：`MP-RB-00D-CHECKPOINT`
- 任务名称：A/B/E/M 显式路径 candidate checkpoint 执行计划
- 原交付时状态：`WAITING_MANUAL_TEST`
- 任务类型：docs-only checkpoint planning
- 前序任务：`MP-RB-00C-M-FIX ACCEPTED`

## 唯一目标

仅制定 A/B/E/M candidate checkpoint 的可执行 Git 保护计划：按 2–5 文件门禁拆分、逐组显式路径、逐组独立确认和提交，持续排除 C/D 及其他无关 dirty 文件；本轮不暂存、不 commit、tag、建分支或修改候选资产。

## 本轮允许修改

- `CURRENT-TASK.md`（仅任务卡与计划）

## 禁止修改与禁止动作

- A/B/C/D/E/M 中除 `CURRENT-TASK.md` 任务记录外的文件内容
- frontend、backend、小程序业务代码、数据、配置、依赖或运行环境
- `git add`、commit、tag、push、branch、worktree、stash、restore、reset、revert
- broad staging：`git add .`、`git add -A`、目录级 add 或任何未列明路径
- 把 candidate checkpoint 命名为 accepted、runnable baseline、native-complete、H5-passed 或 product-passed

## 当前 checkpoint 候选清单（10 文件）

### 组 A：H5 主链修复（4 文件）

- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `frontend/src/pages/teacher/TrainingRecord.js`
- `frontend/src/redux/danceClassRelated/danceClassHandle.js`
- `frontend/src/redux/danceClassRelated/danceClassSlice.js`

### 组 B/E：质量守卫与历史差距资产（3 文件）

- `backend/scripts/smokeClassroomMainlineGuard.js`
- `miniprogram-webview-shell/scripts/validate-native-pages.js`
- `PHASE2_P1_MP_OD_GAP_01_NATIVE_H5_OPEN_DESIGN_FULL_CHAIN_MAP.md`

### 组 M：元数据（3 文件）

- `AGENTS.md`
- `CURRENT-TASK.md`
- `PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md`

## 持续排除清单

### 包 C：H5 web-view 入口切换（5 文件）

- `miniprogram-webview-shell/app.json`
- `miniprogram-webview-shell/project.config.json`
- `miniprogram-webview-shell/pages/webview/index.js`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/webview/index.wxss`

### 包 D：原生视觉实验（4 文件）

- `miniprogram-webview-shell/app.wxss`
- `miniprogram-webview-shell/pages/classes/index.js`
- `miniprogram-webview-shell/pages/classes/index.wxml`
- `miniprogram-webview-shell/pages/classes/index.wxss`

## 执行设计：三段 candidate checkpoint 提交链

为遵守每轮 2–5 文件限制，不把 10 文件一次性提交。后续拆为三个独立任务，每段都需要用户单独授权：

1. `MP-RB-00D-A`：仅保护组 A 四文件。提交语义建议为 `fix: protect teacher h5 candidate repairs`；明确 H5 E2E 仍为 `FAILED`，该提交只保护候选修复。
2. `MP-RB-00D-BE`：仅保护组 B/E 三文件。提交语义建议为 `test: protect candidate guards and design gap map`；明确 validator 只证明当前注册页面静态完整，不证明原生主链。
3. `MP-RB-00D-M`：仅保护组 M 三文件。提交语义建议为 `docs: normalize pre-rebuild candidate checkpoint metadata`；在本组写入前两段 commit id、最终候选范围、排除清单和验证边界。

三个提交形成同一条连续 candidate checkpoint 链。任一段失败或 staged set 越界，立即停止；已完成提交不 amend、不 reset，由用户决定后续处理。三段全部完成并复核前，不申请 tag。

## 每段固定执行门

1. 读取 `CURRENT-TASK.md`，确认该段任务已获明确授权。
2. 记录 branch、HEAD、`git status --short`、`git diff --cached --name-only`；开始时 index 必须为空。
3. 重新运行该包已批准的最小验证：A 为限定 diff check、43 项静态守卫和仓库外 staging build；B/E 为两个 `node --check`、两个静态守卫执行和 Markdown whitespace；M 为三文件 diff check、唯一当前状态和事实关键词交叉核对。
4. 逐文件 review `git diff`，然后只用完整显式路径 `git add -- <file...>`；禁止目录路径与 broad add。
5. 检查 `git diff --cached --name-only` 必须与该段白名单完全一致，同时检查 C/D 九文件均未 staged。
6. 输出 staged diff/stat 与验证证据，停止等待独立 commit 授权；“允许 staging”不自动等于“允许 commit”。
7. 获得 commit 授权后才提交；提交后核对 commit 文件清单、branch、HEAD、剩余 dirty 状态和 C/D 未进入 commit。

## checkpoint、tag 与分支边界

- 三段提交名称均使用 `candidate`/`protect` 语义，不使用 `accepted` 或 `passed`。
- 三段提交完成只表示候选资产进入 Git 历史，不改变 H5 E2E `FAILED`、原生 validator 覆盖限制或 C/D 排除事实。
- 不创建 backup zip，除非用户另行要求；本计划以 Git 提交链作为本地保护方式。
- 三段提交全部通过人工复核后，才可另行建立 tag 计划；建议 tag `v0.2-pre-native-rebuild-candidate`，是否创建必须单独授权。
- tag 完成并复核后，重构 branch/worktree 仍须另行授权；不得让原 working tree 的 C/D dirty 改动自动进入新分支。
- `MP-RB-01` 不得在 candidate checkpoint、tag、branch 三个门完成前自动启动。

## 本轮计划验收项

- [x] A、B/E、M 已按 4/3/3 文件拆分，满足每段 2–5 文件限制。
- [x] 10 个候选文件已逐项列明，不使用 broad staging。
- [x] C/D 九文件已逐项列明并持续排除。
- [x] staging、commit、tag、branch 已拆为独立授权门。
- [x] 每段验证、staged-set 复核、失败停止与不可 amend/reset 边界已定义。
- [x] 本轮仅修改 `CURRENT-TASK.md`，未执行任何 Git 写动作。

## 下一动作

等待用户/GPT 审查 checkpoint 执行计划。建议下一条确认语：`确认 MP-RB-00D-CHECKPOINT 执行计划；允许创建并执行 MP-RB-00D-A，仅重新验证并显式暂存组 A 四文件，停在 commit 前审查门；继续排除 B/E/M/C/D，不 commit/tag/建分支。`

# 已验收任务档案：MP-RB-00C-M-FIX

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00C-M-FIX 文档事实归一通过；同意元数据包 M 保留为 candidate checkpoint 资产。允许建立 MP-RB-00D-CHECKPOINT 执行计划，仅规划 A/B/E/M 显式路径 checkpoint，继续排除 C/D，不暂存、不 commit/tag/建分支。`
- 验收边界：接受三份元数据的事实归一并允许 M 保留为 candidate checkpoint 资产；不代表当前产品通过，也不授权暂存、commit、tag 或建分支。

## 原任务身份

- 任务编号：`MP-RB-00C-M-FIX`
- 任务名称：元数据包 M 事实归一
- 原交付时状态：`WAITING_MANUAL_TEST`
- 任务类型：docs-only metadata normalization
- 前序任务：`MP-RB-00C-M ACCEPTED`

## 唯一目标

仅在三份元数据文档中统一“当前 baseline、历史 accepted、冻结后事故、H5 E2E FAILED、candidate checkpoint”五类状态，消除脱离上下文时的误读；保留全部历史证据，不修改业务代码，不产生新的产品验收结论，不执行任何 Git 写动作。

## 本轮允许修改

- `AGENTS.md`
- `CURRENT-TASK.md`
- `PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md`

## 禁止修改

- frontend、backend、小程序业务代码及 A/B/C/D/E 文件
- 数据、环境、运行进程、依赖、package、API、schema、model
- 删除或改写历史验收、staging、真机、事故与失败证据
- git add、commit、tag、push、branch、worktree、stash、restore、reset、revert

## 验证项

- [x] `AGENTS.md` 当前 baseline 已与 `a7daf4a`、历史 tag、MP-RB candidate 阶段一致。
- [x] closeout 顶部不再把历史 accepted 表述为当前可运行产品结论。
- [x] 历史 8 页 validator 与当前 1 页 H5 web-view 时间切片已明确分离。
- [x] H5 E2E `FAILED`、A/B/E candidate、C/D 排除边界在三文件中一致。
- [x] 归档任务状态已标为原交付时状态，文件顶部保持唯一当前状态。
- [x] 三文件限定 `git diff --check` 通过，且没有业务文件新增改动。

## 下一动作

等待用户/GPT 审查事实归一结果。建议下一条确认语：`确认 MP-RB-00C-M-FIX 文档事实归一通过；同意元数据包 M 保留为 candidate checkpoint 资产。允许建立 MP-RB-00D-CHECKPOINT 执行计划，仅规划 A/B/E/M 显式路径 checkpoint，继续排除 C/D，不暂存、不 commit/tag/建分支。`

## 2026-07-13 实施与验证结果

- `AGENTS.md` 已把 `P1-C-B-56 / 422a308` 降级为历史 accepted milestone；当前 Git 锚点改为 `a7daf4a` 与历史 tag `v0.2-p1-mp-master-accepted`，并明确没有已确认的当前可运行移动产品基线。
- `AGENTS.md` 已写明当前处于 MP-RB candidate checkpoint 阶段：A/B/E 仅为候选，C/D 排除，checkpoint、commit、tag、重构分支分别授权。
- closeout 顶部已改为“历史验收结论与当前状态”，保留 2026-07-12 历史验收证据，同时前置冻结后 P0 事故、旧 tag 失效边界和最新 H5 E2E `FAILED`。
- closeout 新增当前工作区事实覆盖层，明确历史 validator 8 页与当前 H5-only 注册表 1 页属于不同时间切片；当前 1 页通过不能证明原生主链完整。
- `CURRENT-TASK.md` 归档区的状态字段统一为“原交付时状态”，顶部 `当前状态` 字段检查为唯一 1 个，避免简单解析器误判。
- 三文件限定 `git diff --check`：`PASS`；事实关键词交叉核对通过。
- 本轮没有运行 build、接口、模拟器或真机验收；没有新增任何业务产品通过结论。
- 仅修改已授权的 `AGENTS.md`、`CURRENT-TASK.md`、`PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md`；未暂存、commit、tag、建分支或 push，原 mixed dirty 工作区其他文件保持原样。
- 本任务结论：`PASS FOR MANUAL REVIEW`。元数据语义已归一，但只有用户明确确认后才可将 `MP-RB-00C-M-FIX` 标记为 `ACCEPTED` 并进入 checkpoint 计划门。

# 已验收任务档案：MP-RB-00C-M

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00C-M 只读审查结论；允许建立 MP-RB-00C-M-FIX 文档修正计划，仅规划 AGENTS.md、CURRENT-TASK.md、PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md 的事实归一，不修改文件、不 commit/tag/建分支。`
- 后续实施授权：`确认 MP-RB-00C-M-FIX 文档修正计划；允许执行事实归一，仅修改 AGENTS.md、CURRENT-TASK.md、PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md，不修改业务代码、不 commit/tag/建分支。`
- 验收边界：接受包 M 只读审查结论与事实归一计划，不代表三份元数据已经修正通过，也不授权 checkpoint、commit、tag 或建分支。

## 原任务身份

- 任务编号：`MP-RB-00C-M`
- 任务名称：元数据包 M 只读审查
- 原交付时状态：`WAITING_MANUAL_TEST`
- 任务类型：docs-only candidate verification
- 前序任务：`MP-RB-00C-BE ACCEPTED AS CANDIDATE ASSETS`

## 唯一目标

只读审查元数据包 M 的流程规则、当前任务记录与原生/H5 收口事实是否一致，明确哪些内容适合纳入 candidate checkpoint、哪些陈旧或冲突内容必须保留为限制；除本任务卡外不修改三份元数据，不执行任何 Git 写动作。

## 本轮允许修改

- `CURRENT-TASK.md`（仅任务卡与审查证据）

## 只读审查文件

- `AGENTS.md`
- `CURRENT-TASK.md`
- `PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md`

## 禁止修改

- `AGENTS.md`、`PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md`
- frontend、backend、小程序业务代码及 A/B/C/D/E 文件
- 数据、环境、运行进程、依赖、package、API、schema、model
- git add、commit、tag、push、branch、worktree、stash、restore、reset、revert

## 验证项

- [x] 三份元数据的任务状态、分支、HEAD/tag、产品主线和验收边界已交叉核对。
- [x] `AGENTS.md` 中陈旧 baseline 与当前冻结事实的冲突已记录。
- [x] closeout 文档与最新 H5 E2E FAILED、candidate checkpoint 边界已核对。
- [x] 三文件 Markdown whitespace 与验证前后哈希状态已记录。
- [x] 未把元数据审查解释为业务、H5、原生或真机验收。

## 下一动作

等待用户/GPT 审查元数据包 M。建议下一条确认语：`确认 MP-RB-00C-M 只读审查结论；允许建立 MP-RB-00C-M-FIX 文档修正计划，仅规划 AGENTS.md、CURRENT-TASK.md、PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md 的事实归一，不修改文件、不 commit/tag/建分支。`

## 2026-07-13 元数据包 M 只读审查结果

### 一致事实

- 当前 Git 事实一致：分支为 `codex/phase-2-parent-safe-api`，HEAD 为 `a7daf4a7ebdbe004397baaadcea0acdb0a6a86c5`，HEAD 上 annotated tag 为 `v0.2-p1-mp-master-accepted`。
- 三份文档均保留产品主线、证据分层、安全 Git 边界和“不以自动检查替代人工/真机验收”的原则；没有发现密钥、Token 或密码写入。
- `CURRENT-TASK.md` 已记录旧 accepted tag 仅为历史冻结记录、最新 H5 E2E 为 `FAILED`、A/B/E 仅为 candidate assets、C/D 排除及 Git 写动作需要独立授权。这是当前最完整的执行事实源。

### 冲突与陈旧项

- `AGENTS.md` 的 `Current Baseline` 仍停留在 `P1-C-B-56 / 422a308 / v0.2-phase2-p1cb56-accepted`，与当前 HEAD、原生冻结后事故、H5 E2E FAILED 和 MP-RB candidate 阶段不一致。流程规则新增本身可保留，但该 baseline 段不能作为当前事实直接进入正式 checkpoint。
- `PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md` 开头仍以“当前结论”为名声明整包 `ACCEPTED`；第 8 节随后才说明冻结后 P0 事故、旧 tag 不再是可运行基线以及修复曾处于 `WAITING_MANUAL_TEST`。历史验收事实可以保留，但文档顶部的当前态会误导脱离上下文的读取者。
- closeout 第 8.4 节记录 validator 曾检查 8 个原生页面；当前 dirty `app.json` 已切成单个 H5 web-view，而最新 validator 运行只检查 1 页并仍通过。两者是不同时间切片，必须显式标为历史证据与当前工作区事实，不能合并成“当前原生完整”。
- `CURRENT-TASK.md` 的归档任务块保留了原任务结束前的 `WAITING_MANUAL_TEST` 字段，同时上层验收决定为 `ACCEPTED`。人工阅读可通过上层决定理解，但简单状态解析器可能误判；后续文档修正应把归档块统一标为“原交付时状态”，并保持顶部唯一当前状态。

### 验证证据与结论

- 三文件限定 `git diff --check`：`PASS`。
- 审查时 SHA-256：`AGENTS 02b5de4c...`、`CURRENT-TASK 040aa30c...`、`closeout 4498b41a...`；本轮未修改 `AGENTS.md` 或 closeout，`CURRENT-TASK.md` 仅写入已授权任务卡和审查证据。
- 未运行 build、接口、模拟器或真机验收；本任务不产生任何业务通过结论。
- 包 M 结论：`RETAIN AS CANDIDATE METADATA, NOT READY AS-IS FOR CHECKPOINT`。三份文件都具有追溯价值，不应删除；但在 checkpoint 前应先通过独立 docs-only 任务统一“当前 baseline、历史 accepted、冻结后事故、H5 FAILED、candidate”五类状态。未经该修正，不建议把包 M 作为权威 checkpoint 元数据提交。

# 已验收任务档案：MP-RB-00C-BE

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00C-BE 包 B/E 只读验证通过，仅同意保留为 candidate checkpoint 资产；允许创建并执行 MP-RB-00C-M，只读审查元数据包 M，不修改业务代码、不 commit/tag/建分支。`
- 验收边界：仅接受包 B/E 的只读验证结论并允许保留为 candidate checkpoint 资产；原生 validator 覆盖限制继续有效，不代表 runnable baseline、native-complete 或 product-passed。

## 原任务身份

- 任务编号：`MP-RB-00C-BE`
- 任务名称：包 B/E 质量守卫与文档资产只读验证
- 原交付时状态：`WAITING_MANUAL_TEST`
- 任务类型：read-only candidate verification
- 前序任务：`MP-RB-00C-A ACCEPTED AS CANDIDATE ASSET`

## 唯一目标

只读验证包 B/E 的两个质量守卫脚本与一份 Open Design 历史差距文档，确认语法、静态校验能力、覆盖边界与文档定位；不修改包 B/E，不把静态结果解释为运行、真机或产品验收，不执行任何 Git 写动作。

## 本轮允许修改

- `CURRENT-TASK.md`（仅任务卡与验证证据）

## 只读验证文件

- `backend/scripts/smokeClassroomMainlineGuard.js`
- `miniprogram-webview-shell/scripts/validate-native-pages.js`
- `PHASE2_P1_MP_OD_GAP_01_NATIVE_H5_OPEN_DESIGN_FULL_CHAIN_MAP.md`

## 禁止修改

- 上述包 B/E 文件及其他 frontend/backend/小程序代码
- 排除包 C/D、元数据包 M 中除 `CURRENT-TASK.md` 外的文件
- 数据、环境、运行进程、依赖、package、API、schema、model
- git add、commit、tag、push、branch、worktree、stash、restore、reset、revert

## 验证项

- [x] 两个脚本 `node --check` 通过。
- [x] 只读执行两个守卫脚本并记录其可证明与不可证明的边界。
- [x] OD GAP 文档结构、14 张历史候选卡及 Markdown whitespace 状态已核对。
- [x] 验证前后 branch、HEAD、包 B/E 文件哈希保持不变。
- [x] 仅记录 candidate asset 结论，不标记 runnable baseline 或 product accepted。

## 下一动作

等待用户/GPT 审查包 B/E 的 candidate verification。建议下一条确认语：`确认 MP-RB-00C-BE 包 B/E 只读验证通过，仅同意保留为 candidate checkpoint 资产；允许创建并执行 MP-RB-00C-M，只读审查元数据包 M，不修改业务代码、不 commit/tag/建分支。`

## 2026-07-13 包 B/E 只读验证结果

### 脚本审查与执行证据

- 两个脚本 `node --check` 均为 `PASS`。
- `node backend/scripts/smokeClassroomMainlineGuard.js`：`PASS 43/43`。脚本只读取仓库文件并检查关键字符串/静态契约，可证明当前候选代码仍保留指定路由、上下文、Bearer 与等待条件；不能证明接口运行、权限链、数据库事实、H5 E2E 或真机行为。
- `node miniprogram-webview-shell/scripts/validate-native-pages.js`：`PASS`，报告“1 个页面”。脚本只读取 `app.json` 当前已注册页面，并校验对应 JS/WXML 的非空、`Page(...)`、JS 语法和事件处理器引用。
- 原生 validator 存在关键覆盖边界：它没有维护预期原生页面清单，也不校验 tabBar/主链必须存在，因此当前 H5-only `app.json` 只注册一个 web-view 页面时仍会通过。该结果只能证明“当前注册的 1 页静态完整”，不能证明原生主链完整；进入正式 baseline gate 前应另卡补强契约，本轮不修改脚本或 C/D。

### 文档资产审查

- `PHASE2_P1_MP_OD_GAP_01_NATIVE_H5_OPEN_DESIGN_FULL_CHAIN_MAP.md` 具备文档身份、事实优先级、目标主链、三方逐页对照、交互契约、视觉/token 差距、数据/API 缺口、P0/P1/P2、实施序列和验收门等完整章节。
- 文档列出 14 张 `P1-MP-OD-*` 候选实施卡；它们属于冻结前的历史差距映射，只可作为重构输入和追溯资料，不得自动升级为新的 MP-RB 产品定义或直接执行队列。
- 包 B/E 三文件 whitespace 检查均为 `PASS`；两个未跟踪文件仍保持未跟踪，未执行暂存。

### 不变性证据与结论

- 验证前后 SHA-256 保持不变：`smokeClassroomMainlineGuard 6797cb5e...`、`validate-native-pages 5daf58ba...`、`OD GAP a309987d...`。
- branch 始终为 `codex/phase-2-parent-safe-api`，HEAD 始终为 `a7daf4a7ebdbe004397baaadcea0acdb0a6a86c5`；未修改包 B/E，未暂存、commit、tag、建分支或 push。
- 包 B/E 结论：`PASS AS CANDIDATE ASSETS WITH LIMITATION`。三文件可保留为 candidate checkpoint 资产；原生 validator 的页面集合覆盖缺口必须作为显式限制保留，不得命名为 runnable baseline、native-complete 或 product-passed。

# 已验收任务档案：MP-RB-00C-A

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00C-A 包 A 只读验证通过，仅同意保留为 candidate checkpoint 资产；允许创建并执行 MP-RB-00C-BE，只读验证包 B/E，不修改文件、不 commit/tag/建分支。`
- 验收边界：仅接受包 A 的只读验证结论并允许保留为 candidate checkpoint 资产；不代表 accepted baseline、产品验收或授权任何 Git 写动作。

## 任务身份

- 任务编号：`MP-RB-00C-A`
- 任务名称：包 A H5 主链修复只读验证
- 原交付时状态：`WAITING_MANUAL_TEST`
- 任务类型：read-only candidate verification
- 前序任务：`MP-RB-00B ACCEPTED`

## 唯一目标

只读验证包 A 的 4 个 H5 主链修复文件，确认 diff 范围、静态契约与 staging build 状态，识别剩余风险；不修改包 A，不把自动验证扩大为 H5 E2E、真机或产品验收，不执行任何 Git 写动作。

## 本轮允许修改

- `CURRENT-TASK.md`（仅任务卡与验证证据）

## 只读验证文件

- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `frontend/src/pages/teacher/TrainingRecord.js`
- `frontend/src/redux/danceClassRelated/danceClassHandle.js`
- `frontend/src/redux/danceClassRelated/danceClassSlice.js`

## 禁止修改

- 上述包 A 文件及其他 frontend/backend/小程序代码
- 包 B/E、排除包 C/D、元数据包 M 中除 `CURRENT-TASK.md` 外的文件
- 数据、环境、运行进程、依赖、package、API、schema、model
- git add、commit、tag、push、branch、worktree、stash、restore、reset、revert

## 验证项

- [x] 逐文件 diff review，确认改动意图与越界风险。
- [x] Bearer token 来源与登录 Session 数据结构一致。
- [x] `node backend/scripts/smokeClassroomMainlineGuard.js` 通过并明确仅为静态证据。
- [x] staging frontend build 通过；产物定向到仓库外临时目录，不改变项目工作区。
- [x] 包 A 限定 `git diff --check` 通过。
- [x] 验证前后 branch、HEAD、包 A 文件哈希与工作区文件集合保持不变（仅 `CURRENT-TASK.md` 新增记录）。
- [x] 剩余 H5 E2E/真机/并发风险已记录，不标记 product accepted。

## 下一动作

等待用户/GPT 审查包 A 的 candidate verification。建议下一条确认语：`确认 MP-RB-00C-A 包 A 只读验证通过，仅同意保留为 candidate checkpoint 资产；允许创建并执行 MP-RB-00C-BE，只读验证包 B/E，不修改文件、不 commit/tag/建分支。`

## 2026-07-13 包 A 只读验证结果

### Diff review

- `TeacherClassDetails.js`：`openTrainingRecord` 允许无学生参数进入班级级入口，只在存在 `row.id` 时写入 `studentId`；顶部课后点评按钮改为复用同一上下文构建函数，避免只传 `classId/className`。改动未改变 payload、API 或页面视觉。
- `TrainingRecord.js`：新增 `progressRequestedStudentId`，在回看匹配前等待 query 学生同步、对应学生请求已发出且 loading 结束；当 `reviewRecordId/studentId` 变化时重置 ready 状态。目标是避免真实记录返回前提前锁死“未找到”。
- `danceClassHandle.js`：`getDanceClassStudents` 从 Redux `state.user.currentUser.token` 读取当前 Session token，并仅在 token 存在时发送 Bearer header。backend `teacherLogIn` 明确把 `token` 合并进登录响应，和 Redux/localStorage 数据结构一致。
- `danceClassSlice.js`：学生列表请求成功时清除共享旧错误，避免成功数据与历史失败提示并存。
- 包 A diff 合计只覆盖上述四类修复，没有发现样式、文案扩展、backend/API/schema/model/package 或 C/D 文件混入。

### 自动验证证据

- 包 A 四文件限定 `git diff --check`：`PASS`。
- `node backend/scripts/smokeClassroomMainlineGuard.js`：`PASS 43/43`。该脚本为字符串/静态契约守卫，只证明关键路由、上下文、Bearer 和等待条件仍存在。
- staging build 第一次从仓库根目录使用 `npm --prefix frontend exec` 调用失败，原因是 `react-scripts` 错把仓库根目录当作 app root 并找不到根 `package.json`；这不是源码编译失败。
- 改从 `frontend/` 正确目录运行 `react-scripts build` 后：`Compiled successfully`。`BUILD_PATH=/tmp/mp-rb-00c-a-build`，产物写入仓库外临时目录；仅出现 `caniuse-lite is outdated` 非阻塞提示，未安装或更新依赖。
- 验证前后包 A SHA-256 保持不变：`TeacherClassDetails 1173cfa1...`、`TrainingRecord d5a2c93c...`、`danceClassHandle 98747b36...`、`danceClassSlice 9014fe1e...`。
- branch 始终为 `codex/phase-2-parent-safe-api`，HEAD 始终为 `a7daf4a7ebdbe004397baaadcea0acdb0a6a86c5`；未暂存、commit、tag、建分支或 push。

### 剩余风险与证据边界

- `getProgressByStudent` 使用共享 `loading/progressList`，响应本身没有绑定 requested student id；快速连续切换不同学生时，理论上仍可能出现乱序响应覆盖。当前改动阻止“请求尚未发出”竞态，但没有完整解决跨学生请求乱序。
- 包 A 没有修复已知的 H5 回看日期/报告日期语义错误，也没有修复退出后 Session 未清除；最新 H5 E2E 仍保持 `FAILED`。
- 本轮未运行微信开发者工具、staging API/UI 回归或真实手机测试；自动 build 和 43/43 静态守卫不能替代这些证据。
- 包 A 结论：`PASS AS CANDIDATE ASSET`。适合进入后续候选 checkpoint 范围，但不得命名为 accepted、runnable baseline 或 product-passed。

# 已验收任务档案：MP-RB-00B

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00B 基线保护计划通过；允许创建并执行 MP-RB-00C-A，只读验证包 A，不修改文件、不 commit/tag/建分支。`
- 验收边界：仅接受分包、排除清单和后续确认门；不代表 A/B/E 候选文件已经验证或获准提交。

## 原任务身份

- 任务编号：`MP-RB-00B`
- 任务名称：重构前候选资产基线保护计划
- 原交付时状态：`ACCEPTED`
- 任务类型：docs-only checkpoint planning
- 前序任务：`MP-RB-00A ACCEPTED`

## 唯一目标

仅制定可审查、可回滚、分组明确的基线保护计划：A（H5 主链修复）、B（静态/权限守卫）、E（两个 untracked 候选资产）保留为候选；C（H5 web-view 入口切换）和 D（原生视觉实验）不纳入正式基线但不得删除或覆盖。停止在计划确认门，不执行暂存、commit、tag、建分支或业务代码修改。

## 本轮允许修改

- `CURRENT-TASK.md`

## 禁止修改

- A/B/C/D/E 中任何候选或排除文件的内容
- frontend、backend、原生小程序业务代码、route、API、schema、model、package、依赖
- `.env*`、密钥、Feishu/Mongo/staging/production 数据或运行链
- `git add`、commit、tag、push、branch、checkout、worktree、stash、reset、revert、restore
- 删除、移动、重命名、覆盖 C/D 文件，或以格式化方式改变工作区
- `MP-RB-01` 系统审计和任何 UI/产品实现

## 用户已确认的资产决定

- `A 保留为候选`：H5 主链修复，仍需独立验证，不能因保留而标记 accepted。
- `B 保留为候选`：静态/权限守卫，必须明确每个脚本能证明和不能证明什么。
- `E 保留为候选`：未跟踪 Open Design 差距文档与原生页面校验脚本，后续必须显式纳入保护范围才会进入 Git。
- `C 暂不纳入正式基线`：H5 web-view 入口切换保持当前 working tree 原样，不提交、不删除。
- `D 暂不纳入正式基线`：原生 token/班级页视觉实验保持当前 working tree 原样，不提交、不删除。

## 候选保护包

### 包 A：H5 主链修复候选（4 文件）

- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `frontend/src/pages/teacher/TrainingRecord.js`
- `frontend/src/redux/danceClassRelated/danceClassHandle.js`
- `frontend/src/redux/danceClassRelated/danceClassSlice.js`

保护前验证门：

1. 只读逐文件 diff review，确认仅包含课程上下文、成长回看等待、Bearer token 和旧错误清理。
2. `node backend/scripts/smokeClassroomMainlineGuard.js` 通过；它只能证明静态契约，不能替代运行证据。
3. `npm --prefix frontend run build:staging` 通过。
4. 限定文件 `git diff --check` 通过。
5. 明确记录最新 H5 E2E 仍为 `FAILED`，包 A 只能命名为 candidate checkpoint，不得命名为 accepted/product-passed。

### 包 B/E：质量守卫与未跟踪资产候选（3 文件）

- `backend/scripts/smokeClassroomMainlineGuard.js`
- `miniprogram-webview-shell/scripts/validate-native-pages.js`
- `PHASE2_P1_MP_OD_GAP_01_NATIVE_H5_OPEN_DESIGN_FULL_CHAIN_MAP.md`

保护前验证门：

1. 只读审查两个脚本，不执行写入、数据请求或环境变更。
2. `node --check` 覆盖两个脚本；如执行校验脚本，只能把结果解释为静态完整性证据。
3. OD GAP 文档执行 Markdown/`git diff --check` 检查，并确认其 14 张候选实施卡只是历史差距映射，不替代新的 MP-RB 产品定义。
4. 当前 H5-only `app.json` 与 native validator 的目标契约可能冲突；出现预期失败时必须记录为模式冲突，不得为“跑绿”而修改 C/D。

### 元数据包 M：另行决策，不在 A/B/E 自动授权内

- `AGENTS.md`
- `CURRENT-TASK.md`
- `PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md`

- 三份文件包含固定流程、当前任务和冻结后事故事实，最终 checkpoint 需要它们形成可追溯说明。
- 用户本轮没有授权提交这些文件；后续必须单独 review 并明确是否作为 docs checkpoint 纳入。
- `CURRENT-TASK.md` 的持续更新不等于已授权 commit。

## 明确排除包

### 包 C：H5 web-view 入口切换（5 文件）

- `miniprogram-webview-shell/app.json`
- `miniprogram-webview-shell/project.config.json`
- `miniprogram-webview-shell/pages/webview/index.js`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/webview/index.wxss`

### 包 D：原生视觉实验（4 文件）

- `miniprogram-webview-shell/app.wxss`
- `miniprogram-webview-shell/pages/classes/index.js`
- `miniprogram-webview-shell/pages/classes/index.wxml`
- `miniprogram-webview-shell/pages/classes/index.wxss`

- C/D 不进入正式 baseline commit/tag；同时不得 reset、restore、stash、删除或覆盖。
- 后续保护 A/B/E 时，只能显式 path staging；禁止 `git add .`、`git add -A` 或目录级 broad add。
- 若以后需要干净重构分支，优先从最终候选 checkpoint commit/tag 新建独立 worktree；原 working tree 继续保留 C/D dirty 现场，除非用户另行授权处置。

## 建议执行顺序（均需单独确认）

1. `MP-RB-00C-A`：只读验证包 A，停在结果审查门，不 commit。
2. `MP-RB-00C-BE`：只读验证包 B/E，停在结果审查门，不 commit。
3. `MP-RB-00C-M`：只读审查元数据包 M，决定是否纳入 docs checkpoint。
4. `MP-RB-00D-CHECKPOINT`：仅在前三项通过且用户明确授权后，使用显式路径分组暂存/commit；C/D 始终排除。
5. checkpoint commit 存在并复核后，再单独请求 `v0.2-pre-native-rebuild-baseline` annotated tag 授权。
6. tag 复核通过后，再单独请求从该 tag 创建 `codex/native-miniprogram-rebuild` 独立 worktree/branch；不得让原 working tree 的 C/D dirty 改动自动随分支带入。
7. 以上完成后才允许创建 `MP-RB-01` 当前系统审计任务卡。

## 风险与回滚原则

- 最大风险不是“代码丢失”，而是把 mixed dirty 状态整体提交后错误命名为 accepted baseline。
- 包 A 即使 build 通过，也仍带最新 H5 E2E FAILED 的产品事实；checkpoint 只能表示“候选资产已保护”。
- 包 B/E 中 validator 可能与当前 H5-only 入口冲突；不允许通过修改排除包 C 来制造通过结果。
- 在任何 Git 写动作前再次核对 `git status --short`、branch、HEAD、目标路径和 C/D 排除清单。
- 未经授权不做 restore/stash/reset；原工作区本身就是 C/D 的临时保留现场。
- 如果任何 staged set 意外包含 C/D 或其他文件，必须停止，不 commit；仅报告并等待新的安全授权，不擅自清理。

## 验收清单

- [x] A/B/E 候选文件已按 2–5 文件包拆分。
- [x] C/D 排除文件已逐项列明，并声明不提交、不删除、不覆盖。
- [x] 元数据包 M 已识别为需要另行确认的未决范围。
- [x] 验证、checkpoint、tag、branch、`MP-RB-01` 已拆成独立确认门。
- [x] 禁止 broad staging，要求显式 path staging。
- [x] 本轮仅修改 `CURRENT-TASK.md`，未执行 Git 写动作或业务代码修改。

## 下一动作

等待用户/GPT 审查本计划。建议下一条确认语：`确认 MP-RB-00B 基线保护计划通过；允许创建并执行 MP-RB-00C-A，只读验证包 A，不修改文件、不 commit/tag/建分支。`

# 已验收任务档案：MP-RB-00A

## 验收决定

- 最终状态：`ACCEPTED`
- 验收时间：`2026-07-13`
- 用户明确回复：`确认 MP-RB-00A 盘点通过。按 A/B/E 保留为候选资产，C/D 暂不纳入正式基线；允许建立 MP-RB-00B 基线保护计划，仍不 commit、tag、建分支或修改业务代码。`
- 验收边界：接受只读盘点事实与 A/B/E、C/D 分类决定；不代表任何候选代码、脚本、H5、原生 UI 或运行结果已通过。

## 原任务身份

- 任务编号：`MP-RB-00A`
- 任务名称：原生小程序重构前只读冻结盘点
- 原交付时状态：`ACCEPTED`
- 任务类型：docs-only / read-only baseline audit
- 前序任务：`P1-MP-MASTER-H5-E2E-WRITE-QA-01 FAILED`

## 唯一目标

在不改变任何代码、数据、运行环境或 Git 状态的前提下，盘点重构前的真实基线，明确当前分支、HEAD、accepted tags、工作区未提交改动、旧 Web、教师 H5 与原生小程序壳的实际状态，并形成进入 `MP-RB-01` 前可供用户审查的冻结盘点结论。

## 本轮允许修改

- `CURRENT-TASK.md`

## 禁止修改

- frontend、backend、原生小程序业务代码、route、API、schema、model、package、依赖
- 任何 `.env*`、密钥、飞书应用/Base/表/记录、Mongo/staging/production 业务数据
- staging/production 进程、端口、隧道和微信开发者工具运行状态
- 删除、移动、重命名或格式化现有文件
- commit、tag、push、建分支、切换分支、移动 HEAD、reset、revert、stash
- UI 设计、交互原型、产品功能扩展和 `MP-RB-01` 后续任务实施

## 盘点范围

1. 只读记录当前仓库路径、分支、HEAD、HEAD 上 tags、最近提交和完整 `git status --short`。
2. 只读列出 accepted tags，并区分“Git 冻结记录”与“已验证可运行产品基线”。
3. 只读识别当前未提交改动和未跟踪文件；只做归类，不恢复、不暂存、不提交、不删除。
4. 只读梳理旧 Web、教师 H5、`miniprogram-webview-shell` 的入口、已验证能力、已知失败和复用边界。
5. 只读记录现有数据库/API/业务逻辑等建议保留资产，以及重构期间必须冻结的范围。
6. 在本文件记录盘点证据、风险、缺失证据和下一确认门；不得把静态检查、模拟器或历史 tag 冒充真机/产品验收。

## 验收清单

- [x] Git 基线与全部 accepted tags 已记录。
- [x] 未提交改动与未跟踪文件已逐项归类，未改变工作区。
- [x] 旧 Web、教师 H5、原生小程序壳三条运行/实现状态已分开说明。
- [x] 可复用业务、数据和工程资产已列明。
- [x] 已知 P0/P1 风险、缺失证据与重构边界已列明。
- [x] 已形成是否可以进入 checkpoint/tag/重构分支确认门的明确结论。
- [x] 仅修改 `CURRENT-TASK.md`；未执行 commit、tag、建分支、push 或业务代码修改。

## 当前已知基线

- 仓库：`/Users/wanghao/Documents/舞蹈老师教务系统`
- 分支：`codex/phase-2-parent-safe-api`
- HEAD：`a7daf4a7ebdbe004397baaadcea0acdb0a6a86c5`
- HEAD tag：`v0.2-p1-mp-master-accepted`
- accepted tags：共 `122` 个，全部已合并到当前 HEAD；最新 annotated tag `v0.2-p1-mp-master-accepted` peel 后指向当前 HEAD。标签族为 P1-A 1 个、V1 4 个、P1-C-B 94 个、OPS/环境/Project OS 16 个、小程序/H5 7 个。
- 工作区：`17` 个 tracked 修改、`2` 个 untracked 文件；相对 HEAD 的 tracked diff 为 `1104 insertions / 284 deletions`。当前 dirty 工作区没有被任何 Git tag 保护。

## 下一动作

等待用户/GPT 审查本盘点结论。当前判定为 **NOT READY FOR CHECKPOINT/TAG/BRANCH**：必须先决定 17 个 tracked 修改与 2 个 untracked 文件中哪些属于应保留的修复、哪些属于失败 H5 验收或原生/H5 切换实验，再单独授权保护方案。不得直接在 `a7daf4a` 上重复打“重构前基线”tag，也不得把 mixed dirty 工作区整体标为 accepted。

## 2026-07-13 MP-RB-00A 只读冻结盘点结果

### 1. Git 冻结事实

- 当前分支为 `codex/phase-2-parent-safe-api`，HEAD 为 `a7daf4a feat: complete native teacher migration closeout`；本轮开始与结束均未移动 HEAD。
- 仓库共有 `124` 个 tags，其中名称包含 `accepted` 的 tags 共 `122` 个，且 `122/122` 都位于当前 HEAD 的祖先链上，没有 unmerged accepted tag。
- `v0.2-p1-mp-master-accepted` 是 annotated tag；tag object 为 `0404ce4bb526511a78f66b694523b678a35ecc57`，peel 后 commit 为 `a7daf4a7ebdbe004397baaadcea0acdb0a6a86c5`。
- accepted tag 证明各历史阶段曾按当时证据冻结，不自动等于当前工作区可运行、可发布或已完成真实产品验收。`PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md` 已记录冻结后 P0 事故，并明确旧 tag 仅保留为历史冻结记录。
- 本轮未创建 backup、commit、tag、branch 或 push；未 stage 任何文件。

### 2. Dirty 工作区逐项归类

| 类别 | 文件 | 只读归类 |
|---|---|---|
| 流程/任务文档 | `AGENTS.md`、`CURRENT-TASK.md`、`PHASE2_P1_MP_MASTER_H5_NATIVE_CLOSEOUT.md` | 固定流程、连续任务证据与冻结后事故记录；不能与业务实现混成“产品通过”结论 |
| 未跟踪设计差距文档 | `PHASE2_P1_MP_OD_GAP_01_NATIVE_H5_OPEN_DESIGN_FULL_CHAIN_MAP.md` | docs-only 差距映射，记录 P0/P1/P2 与 14 张候选实施卡；尚未进入 Git 历史 |
| H5/React 修复 | `TeacherClassDetails.js`、`TrainingRecord.js`、`danceClassHandle.js`、`danceClassSlice.js` | 课程上下文传递、成长回看等待、Bearer token 与错误清理；属于已有主链修复候选，但最新 H5 E2E 仍以 FAILED 收口，不能直接标 accepted |
| 静态守卫 | `backend/scripts/smokeClassroomMainlineGuard.js` | 扩充鉴权、回看与路由上下文字符串守卫；不是 backend 业务实现，也不能替代运行/真机证据 |
| 小程序入口模式切换 | `miniprogram-webview-shell/app.json`、`project.config.json`、`pages/webview/index.js/.wxml/.wxss` | 当前工作区把 HEAD 的 8 页原生注册和四 Tab 改成仅 `pages/webview/index` 的 H5 web-view 壳；这是模式切换，不是原生重构完成 |
| 小程序视觉/页面实验 | `app.wxss`、`pages/classes/index.js/.wxml/.wxss` | 大量 token、样式与班级页调整；需结合 Open Design 规范重新判断，不能以 diff 规模视为完成度 |
| 未跟踪校验脚本 | `miniprogram-webview-shell/scripts/validate-native-pages.js` | 原生页面完整性守卫候选；当前未被 Git 保护 |

- tracked diff 合计：17 个文件，`1104 insertions / 284 deletions`；另有 2 个 untracked 文件。
- 本轮没有恢复、删除、暂存、格式化或改写上述既有内容；唯一写入仍是 `CURRENT-TASK.md` 的盘点记录。

### 3. 旧 Web 现状

- 技术栈为 React 18、React Router 6、Redux Toolkit、Axios、MUI/Emotion、Recharts、`html-to-image`，由 `react-scripts` 构建。
- 仍是 Admin、Teacher、Student、Parent 多角色 Web 应用；主入口由 `frontend/src/App.js` 按 `currentRole` 分派。Admin 主线继续以 `/Admin/danceclasses` 和 `/Admin/danceclasses/class/:id` 为准。
- 旧 Web 不是本轮要整体删除的废弃物：Admin 班级/固定课表、教师/学员实体维护、成长记录与运营支撑仍具有复用价值。
- 重构边界：保留其已验证业务和管理支撑能力；不在原生小程序重构期间同步重做整个 Web/Admin/Student/Parent 产品。

### 4. 教师 H5 现状

- 教师端在现有 React 应用内运行，当前有 10 个 teacher 页面文件；明确路由包含 `/Teacher/dashboard`、`/Teacher/classes`、`/Teacher/class`、`/Teacher/training-record`、`/Teacher/growth`、`/Teacher/profile` 与私教报告入口。
- 已积累并可复用的主链为：老师首页/课表 -> 班级详情 -> 学员 -> TrainingRecord -> 家长文案/成长报告/五维趋势；staging 构建与 H5 proxy 已有 production/staging 分离脚本。
- 当前 dirty 修复覆盖班级学生 Bearer token、Redux 旧错误清理、回看记录初始化竞态与课程上下文传递，说明 H5 仍是重要的业务契约参考实现。
- 最新 `P1-MP-MASTER-H5-E2E-WRITE-QA-01` 已按用户指令终止为 `FAILED`：真机成长图片长按保存未完成；回看日期上下文错误和退出后 Session 未清除已被模拟器证据确认。
- 结论：H5 可作为业务逻辑/API/payload/状态文案的事实参考，但不能作为当前已通过的最终移动产品，也不应与原生前端同步重构。

### 5. 原生小程序壳现状

- HEAD `a7daf4a` 的 `app.json` 注册 8 个页面：课表 webview、班级、成长、我的、班级详情、课后记录、私教、反馈，并配置四项 tabBar。
- 当前 dirty 工作区的 `app.json` 只注册 `pages/webview/index`，导航标题为 `Teacher H5`，四 Tab 与其余原生页面均不在当前入口注册表中；但相关页面源码仍存在于目录。
- `miniprogram-webview-shell` 名称与 `project.config.json` 描述仍带 disposable web-view shell/spike 语义，说明它尚未形成新的正式原生技术基线。
- HEAD accepted tag 后曾出现 `pages/webview/index.js` 被错误覆盖为单一数字且 `node --check` 仍通过的事故；因此语法通过、tag 存在或页面文件存在均不足以证明可运行。
- 未跟踪 `validate-native-pages.js` 与既有权限/契约脚本是值得保留的质量资产，但必须在后续明确 checkpoint 中纳入 Git 后才算受保护。
- 结论：当前既不是纯原生 accepted 基线，也不是已完成的正式 H5 小程序产品，而是“历史原生实现 + 当前 H5 web-view 入口切换 + 未提交修复/视觉实验”的 mixed state。

### 6. 后端、数据与 API 资产

- 后端为 Express 4 + Mongoose 7 + JWT，现有 15 个 model、19 个 controller，API 集中在 1 个 route 文件中，共识别到 127 条 router 声明。
- 建议保留的事实层：Teacher、Student、DanceClass、固定课表、StudentProgress/五维成长、ClassSessionReport、PrivateLessonSchedule/Report、动作与技能分类、认证/角色归属、staging 测试夹具及真实历史数据。
- 可复用接口面：老师 Profile/Preferences、本人班级与学生、LessonSnapshots、ClassSessionReports、StudentProgress、ParentFeedbackDraft、私教排课/报告，以及 Admin 舞蹈班级支撑接口。
- 风险：大量历史通用教务接口与新舞蹈主链接口共存，路由集中且鉴权方式不完全统一；移动端聚合接口、统一 API Client、错误映射和类型契约尚未形成正式重构基线。
- Feishu LessonSnapshot 外部事实源仍缺完整可验收运行证据；本地 fallback 可用不等于外部事实源通过。该依赖不应阻塞只读产品重定义，但必须作为后续架构风险保留。

### 7. 可复用工程与产品资产

- Git 历史和 122 个 accepted tags，可作为阶段事实与回溯锚点。
- React H5 中已验证的业务字段、payload、权限边界、错误文案、家长文案草稿与成长输出逻辑。
- Mongo 数据模型及现有真实/测试数据，不做清零迁移。
- production/staging 端口与构建隔离脚本、固定测试账号治理、权限/ownership 脚本、课堂主链 smoke guard。
- Open Design 交接、全链差距映射、Project OS、Obsidian 与 `CURRENT-TASK.md` 单任务门禁。
- 这些资产应被“复用或迁移”，不应因前端重构被等同于全部推翻。

### 8. 已知 P0/P1 风险与缺失证据

- `P0` 当前 Git tag 不能保护 dirty 工作区；直接打新 tag 只会再次指向 `a7daf4a`，不会包含 17+2 项未提交资产。
- `P0` 当前 `app.json` 只暴露 H5 web-view，和 HEAD 的 8 页原生四 Tab 基线冲突；必须先明确重构从哪个入口形态起步。
- `P0` 最新 H5 E2E 已 FAILED，存在日期语义与退出 Session 两项真实故障；不得把旧 accepted tag 的历史结论覆盖为当前通过。
- `P1` dirty 工作区混合流程文档、H5 修复、静态守卫、原生/H5 入口切换和视觉实验，不适合一次性作为 accepted commit。
- `P1` 后端缺统一移动 API Client/聚合响应/错误层/类型层；部分权限与状态仍依赖分散约定。
- `P1` 设计 token、信息架构、页面职责与家长文案确认状态机尚未由新的产品事实源冻结。
- 缺失证据：当前工作区整体 build、全部脚本、微信开发者工具编译、真实手机、弱网/无网、登录过期、保存回显和跨端一致性均未在本只读盘点中执行；本任务不把历史证据冒充当前验证。
- `graphify` 不可用作现成查询：仓库没有 `graphify-out/graph.json`；新建图会生成多份文件，违反本任务单文件写入边界，因此本轮使用 `rg`/Git/项目文档完成只读关系盘点。

### 9. 冻结结论与进入下一阶段的门

- 当前结论：**可以重构，但不能直接 tag 或建重构分支。** 需要先保护并拆分 mixed dirty 工作区。
- 不建议删除或清零：后端、数据库、Admin 支撑、H5 业务契约、测试脚本、Git tags 与项目记忆均应保留。
- 建议重做范围：产品定义、教师移动端信息架构、Page Spec、设计系统、正式原生前端壳、API Client/错误层和新的验收体系。
- checkpoint 前必须由用户/GPT 逐类确认：`A` 保留 H5 主链修复；`B` 保留静态/权限守卫；`C` 是否保留当前 web-view 入口切换；`D` 原生视觉实验是否进入重构基线；`E` 两个 untracked 文件是否纳入保护。
- 只有上述范围确认后，才能另开 checkpoint 任务，显式列出 2–5 个文件一组进行保护；commit、tag、建分支仍需分别授权。`MP-RB-01` 系统审计不得在该确认门之前自动启动。

# 已终止任务档案：P1-MP-MASTER-H5-E2E-WRITE-QA-01

## 终止决定

- 最终状态：`FAILED`
- 终止时间：`2026-07-13`
- 用户明确指令：`终止当前真机验收任务，状态记为 FAILED；允许仅修改 CURRENT-TASK.md，建立 MP-RB-00A 只读冻结盘点任务卡。暂不 commit、tag、建分支或修改业务代码。`
- 失败原因：真机回看与成长图片长按保存未完成；模拟器已确认回看日期上下文错误与真实退出 Session 未清除，不能标记为验收通过。
- 保留边界：未删除测试记录，未调用 AI 家长文案，未用模拟器证据冒充真机通过；既有测试记录与历史证据原样保留。

## 原任务身份

- 任务编号：`P1-MP-MASTER-H5-E2E-WRITE-QA-01`
- 任务名称：小程序 H5 web-view 全流程写入与真机验收
- 原交付时状态：`FAILED`
- 任务类型：微信开发者工具 staging 写入验收与真机验收准备
- 前序任务：`P1-MP-MASTER-H5-QA-RESUME-01 ACCEPTED`

## 唯一目标

仅使用 staging 测试学员 `Test071` 和班级 `测试1`，完成一次可识别、可回读的课后记录写入闭环，检查家长文案、成长报告、成长图片入口、反馈、退出落点及真机验收准备，逐项记录 PASS / FAIL / BLOCKED / NOT TESTED。

## 本轮允许修改

- `CURRENT-TASK.md`

## 禁止修改

- 任何 `.env*`、密钥、飞书应用/Base/表/记录
- backend/frontend/原生小程序业务代码、route、API、schema、model
- 除 `Test071 / 测试1` 本任务测试记录外的 Mongo/staging 业务数据
- staging/production 进程、端口、隧道
- 删除文件、安装依赖、移动 HEAD、reset、revert、commit、tag、push、体验版上传

## 实施约束

- 允许通过老师主链为 `Test071 / 测试1` 新增一条唯一标识为 `QA-H5-E2E-20260713-01` 的 staging 课后测试记录，并回读验证。
- 不允许修改或删除既有记录；测试记录删除属于删除数据，必须在 UI 最终动作前再次取得用户确认。
- 问题反馈只检查本地生成/复制能力，不向第三方发送；AI 文案若会传输学生信息，必须在动作前说明数据与目的地并取得确认。
- 真机验收必须由用户真实手机操作或明确确认，模拟器证据不得冒充真机通过。
- 课堂快照配置缺失保留为 `P1-01 BLOCKED`，不再在本任务中修复或扩建飞书。

## 本轮验收项

- [x] 普通编译后从老师首页进入周二 `测试1`，确认课程上下文完整并选择 `Test071`。
- [x] 填写可识别短标识 `QA071301`、课堂内容、五维表现和下节课目标，保存一次课后记录；原计划标识超过界面 12 字符上限，未伪装为成功写入。
- [x] 在成长中心回读同一记录，核对学生、班级、内容、家长文案、成长报告和五维趋势；发现回看页/报告日期上下文错误，详见执行结果。
- [ ] 检查成长图片显示入口；模拟器显示入口和完整图片预览通过，手机长按保存等待用户真实手机结果。
- [x] 检查问题反馈的本地生成/复制路径，不提交第三方通信。
- [ ] 执行真实退出并核对最终落点；确认框为中文，但点击“确定”后 Session 未清除，仍可进入老师课表，判定 FAIL。
- [ ] 对删除测试记录、AI 文案敏感数据传输和手机真机操作分别遵守动作时确认门；本轮未删除、未调用 AI、未冒充真机通过。
- [x] 仅修改 `CURRENT-TASK.md`，不改代码、配置、运行链、飞书或其他业务数据。

## 下一动作

微信开发者工具已生成当前 `pages/webview/index` 开发版预览二维码（代码包 12 KB，界面标示有效至 `2026-07-13 14:57`）。等待用户用真实手机扫码，完成 `Test071 / 测试1 / 2026-07-14 / QA071301` 的回看与成长图片长按保存，并回复真机结果；删除该测试记录、调用 AI 家长文案仍须分别在最终动作前确认。退出失效与回看日期错误须另建修复任务卡，不在本任务中改代码。

## 2026-07-13 全流程写入与模拟器验收结果

- `READY` 真机入口：微信开发者工具“预览”成功生成 `pages/webview/index` 开发版二维码；代码包显示 `12 KB`，自动过滤无依赖文件 30 个，有效期界面显示至 `2026-07-13 14:57`。本动作不是体验版上传，未点击“上传”。
- `PASS` 单次写入：周二 `测试1 / 10:00-11:00 / 学生 1 人` -> `Test071` -> `恰恰 · 基本步 · 时间步` -> 五维均为 `80` -> 完成情况“很好” -> 表达“敢发声” -> 加强/下次目标“节奏更清楚” -> 家长建议“简单复习即可”；保存后显示“本节课已提交 / 已保存”。
- `PASS` 唯一回读：界面对自定义评价强制 `2-12` 字符，任务卡原标识 `QA-H5-E2E-20260713-01` 超限，因此实际写入短标识 `QA071301`；成长中心最新卡显示 `Test071 / 测试1 / 7月14日 / QA071301`，进入 URL 带 `studentId=6a51fd1599babf1e226780cc + reviewRecordId=6a548552e0b16a3954eff158 + mode=view`。
- `PASS` 输出链：回看恢复课堂内容、五维 `80/80/80/80/80`、家长微信预览、家长可读报告、五维轨道；“显示成长图片”打开完整成长报告预览。手机长按保存仍为 `NOT TESTED`，必须由用户真实手机确认。
- `PASS` 问题反馈本地路径：问题反馈页可输入并显示“反馈已复制 / 反馈内容已复制，可以发送给管理员”；未向第三方提交。模拟器中文输入只保留 `QA：`，不把剪贴板内容完整性扩大为通过。
- `FAIL P1` 回看日期上下文：成长列表和历史记录正确显示 `2026/07/14`，但回看 URL 不再携带 `lessonDate/startTime/endTime`，第 1 步显示“本次课程日期未带入”与模拟器当前时间 `2026-07-13 14:27`；家长可读版标题也错误显示 `2026/07/13`。同一记录内部日期语义不一致。
- `FAIL P1` 真实退出：确认框为中文“确认退出当前老师账号吗？ / 取消 / 确定”；点击“确定”后弹窗关闭，但仍停留老师个人中心，随后点击“课表”可进入 `/Teacher/dashboard` 并显示汪浩老师课程，证明 Session 未清除、退出没有生效。
- `BLOCKED` AI 家长文案：未点击“AI生成家长文案”；该动作会发送 `Test071` 与课堂评价到已配置 AI 服务，按动作时确认门等待用户单独确认。
- `BLOCKED` 测试记录清理：未点击 `2026/07/14` 最新记录的“删除”；永久删除 `reviewRecordId=6a548552e0b16a3954eff158` 必须在最终动作前取得用户单独确认。
- `NOT TESTED` 真机：微信开发者工具模拟器不能替代真实手机；当前等待用户真机扫描/打开、回看同一记录并长按保存成长图片。
- 安全边界：未改 frontend/backend/原生小程序代码、配置、运行链或飞书；未重启端口；未调用 AI；未删除任何记录；未 commit/tag/push。

## 2026-07-13 只读续验用户验收

- 用户明确回复：`确认小程序 H5 只读续验通过，允许创建并执行全流程写入与真机验收任务卡。`
- 据此将 `P1-MP-MASTER-H5-QA-RESUME-01` 记为 `ACCEPTED`，并创建本任务卡。

## 2026-07-13 小程序只读续验结果

- `PASS` 成长记录回看：从成长中心 `Test071 / 测试1 / 7月12日` 点击进入 URL，完整包含 `studentId + reviewRecordId + mode=view`；页面恢复学生 `Test071`、班级 `测试1`，未出现“未找到对应课后评价记录”。
- `PASS` 回看三步内容：第 2 步恢复五维分值 `81/82/83/84/85`；第 3 步可展开家长微信文案、家长可读版报告、微信直发预览、可视化成长报告、五维轨道和成长图片入口。
- `PASS` 安全状态：回看模式中的学员、出勤、内容和评分控件均禁用；“保存记录”保持 disabled；本轮未点击 AI 生成、复制、显示成长图片、回看历史、删除或保存。
- `PASS` 个人中心：账号 `wanghao / 汪浩老师 / 音之舞`，负责班级 1、班级学生 1、本周课程 3；问题反馈页可打开，空表单未提交。
- `PASS` 退出确认文案：当前实测为中文“确认退出当前老师账号吗？ / 取消 / 确定”，并已点击取消保留会话。此前 `P2-01` 的“英文确认框”现象本轮未复现，需从问题记录中降为历史现象；真实退出后的最终落点本轮未复测。
- `PASS` 普通编译：点击微信开发者工具“编译”后，staging H5 会话仍停留 `/Teacher/profile` 且可见；没有修改代码或运行链。
- `FAIL` 调试器运行质量：本轮编译前仍可见 `Errors: 1, Warnings: 3`，当前可直接确认的错误为 WeChatLib `Error: timeout`；未把未在本轮界面直接出现的 `missing_feishu_config` 伪装为当前可见证据。
- `BLOCKED` P1-01 课堂快照：外部事实源配置仍未形成可验收运行证据，本轮只读主链继续使用既有本地 fallback；未继续飞书操作。
- `NOT TESTED` 写入与真机项：新建/保存课后记录、删除记录、反馈提交、AI 文案请求、复制到系统剪贴板、成长图片手机长按保存、真实退出后的落点；这些动作超出本轮只读授权或需要真机证据。
- 同日既有证据继续有效：普通编译后老师首页、周二课表 `测试1 / 10:00-11:00 / 学生 1 人`、班级详情 `学生 1 位`、P1-02 完整课程上下文、私教报告入口均已通过；本轮没有用 build 或健康检查替代这些 UI 证据。

## 2026-07-13 飞书初始化任务中止记录

- 用户明确要求暂停飞书并恢复小程序验收；`P1-MP-MASTER-H5-P1-01-FEISHU-INIT-01` 因目标偏离而中止，未标记通过。
- 已发生的外部变更：创建 `舞蹈教务课堂快照` 应用、开通 `bitable:app:readonly`、创建 `舞蹈教务课堂事实源` Base 与四张表，并尝试写入授权范围内的最小夹具。
- 未确认应用版本发布完成；未读取 App Secret；未创建 `backend/.env.staging.local`；未重启 5002。
- 不自动删除、回滚或继续配置上述飞书资产，后续如需处理必须另建明确任务卡。

## 2026-07-13 用户初始化授权

- 允许在当前飞书企业创建 `舞蹈教务课堂快照` 企业自建应用。
- 允许创建 `舞蹈教务课堂事实源` Base 与四张事实表。
- 允许仅写入 staging 夹具：学生 `Test071`、班级 `测试1`、一条有效关系、周二/周四/周六 `10:00-11:00` 三条固定课表。
- 允许安全读取新 App Secret 并写入 `backend/.env.staging.local`。
- 明确禁止本轮重启 5002。

## 2026-07-13 安全来源代查结果

- 用户明确表示不知道配置位置，并授权 Codex 代为定位。
- 本机项目文件、`.env*`、shell 配置、项目日志与 Keychain 元数据均未发现包含全部 7 个键的舞蹈教务系统配置来源；检查只输出路径、键存在性或服务名，不输出值。
- shell history 中的 App 凭据对应 `Codex 博主追踪`，与“医馆 GEO”项目使用的 App 相同；不属于舞蹈教务专用事实源，未复用。
- 已登录飞书开发者后台仅显示 `Codex 博主追踪`、两个通用 `汪浩的飞书 CLI` 和待上线的通用 `汪浩的数据库`；没有舞蹈教务专用应用。
- 已登录飞书云文档只发现 GEO Sandbox、测试表格及外部模板；按“舞蹈”和 `Students` 搜索均未发现本项目四表 Base。
- 结论：阻塞原因不是“用户不知道文件路径”，而是舞蹈教务系统的专用 App/Base 尚无可验证的既有资产。若要继续，需要新增外部资产并产生新的安全配置，已经超出当前“仅从本机安全来源恢复”的任务权限。
- 本轮未创建、修改或删除任何飞书应用、Base、表或记录；未读取/生成 App Secret；未创建 `backend/.env.staging.local`；未重启任何进程。

## 2026-07-13 配置恢复实施记录

- 用户已确认只读盘点通过，并授权从本机安全来源创建 `backend/.env.staging.local`；明确要求暂不重启 5002。
- Codex 仅按文件路径和键存在性扫描本机 `.env*` 候选，未输出任何配置值。
- 未找到属于舞蹈教务系统且同时包含全部 7 个必需键的安全来源。
- 唯一命中候选属于另一个项目，且缺少 Students、Classes、Enrollments、ClassSchedule 四张表 ID；为防止跨项目凭据混用，未复制该候选。
- `backend/.env.staging.local` 未创建；5002/8081/5001/8080 均未重启或修改；未访问 Feishu Base。
- 本轮实施结果：因权威配置来源缺失而停止，不把不完整配置伪装为恢复成功。

## P1-01 只读配置盘点结果

### 配置契约

- `backend/config/feishuConfig.js` 将以下 7 个键全部列为必需：`FEISHU_APP_ID`、`FEISHU_APP_SECRET`、`FEISHU_BITABLE_APP_TOKEN`、`FEISHU_STUDENTS_TABLE_ID`、`FEISHU_CLASSES_TABLE_ID`、`FEISHU_ENROLLMENTS_TABLE_ID`、`FEISHU_CLASS_SCHEDULE_TABLE_ID`。
- `backend/controllers/lessonSnapshotController.js` 的读取链为：配置校验 -> 获取 tenant access token -> 只读四张 Bitable 表 -> 规范化 -> 生成今日/本周 LessonSnapshot。
- 四张事实表为：Students、Classes、Enrollments、ClassSchedule；读取 helper 对 Bitable 记录使用 GET，token 申请使用 Feishu 鉴权所需 POST，不包含业务记录写入。

### 当前存在性与启动链

- `backend/.env` 存在，但上述 7 个键均为 missing；未输出任何值。
- 运行手册和 `backend/package.json` 约定 staging 文件为 `backend/.env.staging.local`，并由 `DOTENV_CONFIG_PATH=.env.staging.local` 注入；该文件当前 absent，且已被 `.gitignore` 覆盖。
- 当前 `5002` 监听进程为 `node index.js`，活动环境中 `NODE_ENV`、`PORT` 为 present，`DOTENV_CONFIG_PATH` 与上述 7 个 Feishu 键均为 missing；因此当前进程不是通过约定的 staging env 文件启动。
- `8081` 为 `node scripts/localH5Proxy.js`；公开 `/api/health` 返回 `status=ok / environment=staging`。健康检查只能证明 Node/Mongo/CORS 运行链可达，不能证明 Feishu 或 LessonSnapshot 可用。

### 只读验证边界

- `node scripts/smokeFeishuFactSource.js` 与 `node scripts/smokeLessonSnapshot.js` 均安全退出并逐项报告上述 7 个键缺失；两者退出码为 0，不代表真实 Feishu 读取成功。
- 前端“课程快照暂不可用，已显示本地班级入口”是设计允许的 fallback，只证明本地主链未阻塞，不能作为课堂快照通过证据。
- 真正恢复必须同时满足：配置完整；四表只读成功；规范化计数合理；今日/本周快照返回 `success=true`、`summary.fallback=false`；老师首页出现来源为 `lesson_snapshot` 的真实课程卡；本地 fallback 仍可在故障时工作。

### 拟实施范围与安全门

1. 用户从安全事实源提供或确认 7 个配置值的来源；不得粘贴到聊天、Git 或 Obsidian。
2. 仅创建/更新 gitignored 的 `backend/.env.staging.local`，同时保留既有 staging 隔离项；不修改 `backend/.env`、production env 或代码。
3. 先用 `DOTENV_CONFIG_PATH=.env.staging.local` 做仅输出键存在性和安全错误码的预检；不得打印 token、表内容、家长信息或学生明细。
4. 获得独立运行变更确认后，只重启 `5002` staging backend；不得触碰 `5001/8080` production 与 `8081` 代理、cpolar 配置。
5. 用四表计数、LessonSnapshot summary、同一老师首页真实 snapshot 卡做只读验收；不创建、更新或删除 Feishu/Mongo 记录。
6. 回滚方式：停止新的 `5002` 进程，恢复既有 staging 启动方式；删除或移走本地 `.env.staging.local` 前必须另行确认，不做自动删除。

### 实施前阻塞项

- 7 个 Feishu 配置值的安全来源尚未确认。
- App 对目标 Base/四表的最小只读权限尚未验证。
- 当前 staging backend 的启动所有权为现有 Codex 运行会话；重启会造成短暂中断，需明确授权。

## 当前证据

- `app.json` 仅注册 `pages/webview/index`，无原生 tabBar 入口。
- H5 web-view URL 为 `https://dance-2026-staging.vip.cpolar.cn/Teacherlogin`，未使用生产子域。
- `node --check miniprogram-webview-shell/pages/webview/index.js` 通过。
- `app.json` 与 `pages/webview/index.json` JSON 解析通过；H5 web-view 合约检查通过。
- `git diff --check` 通过。
- `http://127.0.0.1:5002/health`、`http://127.0.0.1:8081/api/health`、`https://dance-2026-staging.vip.cpolar.cn/api/health` 均返回 `environment=staging`。
- `https://dance-2026-staging.vip.cpolar.cn/Teacherlogin` 返回 HTTP 200。
- 本轮未启动生产 `5001/8080`，未移动 HEAD，未删除原生页面。
- 2026-07-13 Codex 在微信开发者工具执行“普通编译”：入口为 `pages/webview/index`，加载 staging `/Teacherlogin`，编译面板显示 `Errors: 0, Warnings: 0`。
- 使用 staging 测试老师账号完成登录；老师首页、班级列表、成长列表、个人中心、私教报告页、问题反馈页和退出登录入口均可打开。
- 课表切换到周二后显示 `测试1 / 10:00-11:00 / 学生 1 人`；个人中心统计显示负责班级 1、班级学生 1、本周课程 3。
- 班级列表显示 `测试1`，固定课表为周二/周四/周六 `10:00-11:00`。
- 成长列表能回读 `Test071 / 测试1 / 7月12日 / 10B linked observation`。
- 私教报告与问题反馈页面可打开；本轮为验收，不新增排课、不提交报告、不写入业务数据。
- 退出登录二次确认可执行，最终 Session 被清除。
- 2026-07-13 P0 修复后：`node backend/scripts/smokeClassroomMainlineGuard.js` 全部通过（40/40）；`npm --prefix frontend run build:staging` 编译成功；限定文件 `git diff --check` 通过。
- 微信开发者工具重新普通编译后显示 `Errors: 0, Warnings: 1`；唯一 warning 为 WeChatLib 3.15.2 系统信息，无新增业务编译错误。
- staging 同账号只读回归：周二课表显示 `测试1 / 10:00-11:00 / 学生 1 人`；班级详情显示 `学生：1 位`，原“班级学生暂时加载失败”不再出现。
- 成长中心显示 `Test071 / 测试1 / 7月12日`；点击“查看成长记录”进入带 `studentId + reviewRecordId + mode=view` 的回看页，显示 `Test071`，不再出现“未找到对应课后评价记录”。
- Codex 未新增、修改或删除 staging 业务记录；未发送 POST、PUT、PATCH、DELETE。
- 2026-07-13 微信开发者工具模拟器同链复验：周二 `测试1 / 学生 1 人` -> 班级详情 `学生：1 位` -> “进入学生课后点评” -> 选择器显示 `测试1（每周六、周四、周二 10:00-11:00）- Test071`，点击后页面学生字段变为 `Test071`。
- 选择学生后“保存记录”仍保持 disabled，且本轮未点击任何写入按钮；重新普通编译后调试器显示 `Errors: 0, Warnings: 2`。
- 2026-07-13 P1-02 修复：顶部班级级入口已复用 `openTrainingRecord()`；未选学生时不再生成 `studentId=undefined`。
- `node backend/scripts/smokeClassroomMainlineGuard.js` 全部通过（43/43）；`npm --prefix frontend run build:staging` 编译成功；限定文件 `git diff --check` 通过。
- staging 同账号只读回归 URL 已完整包含 `classId / className / lessonDate=2026-07-14 / startTime=10:00 / endTime=11:00 / scheduleText=周二 10:00-11:00 / schoolName=音之舞 / source=local_fallback`，且不含 `studentId=undefined`。
- TrainingRecord 页面显示班级 `测试1`、课程日期 `2026-07-14`、课程时间 `10:00-11:00`、来源 `固定课表`、课表 `周二 10:00-11:00`、校区 `音之舞`；未出现课程上下文缺失提示。
- 本轮只执行页面导航和只读检查，未点击保存、未发送 POST、PUT、PATCH、DELETE，未新增、修改或删除 staging 业务记录。
- 2026-07-13 微信开发者工具重新“普通编译”后，调试器先显示 `Errors: 0, Warnings: 0`；staging 页面加载后恢复为 `Errors: 1, Warnings: 3`，与既有 `timeout / missing_feishu_config` 运行问题一致。
- 重新编译前模拟器仍命中旧缓存，TrainingRecord 显示课程上下文缺失；重新编译后同链 URL 已完整包含 `lessonDate / startTime / endTime / scheduleText / schoolName / source`，页面准确显示 `2026-07-14` 与 `10:00-11:00`。这证明 P1-02 修复需通过普通编译刷新 web-view 缓存后生效。
- 2026-07-13 用户明确发送“确认 P1-02 课程上下文传递修复验收通过。”，任务状态据此更新为 `ACCEPTED`。

## 验收问题记录

### P0-01 班级学生读取失败，课后评价主链中断

- 从周二课表进入 `测试1` 后，页面明确显示“班级学生暂时加载失败，请返回后重试”，学生数变为 0。
- 同一账号的课表卡与个人中心均显示学生 1，成长中心也能看到 `Test071`，形成同源数据矛盾。
- 点击“进入学生课后点评”后无法选择学员，保存记录保持禁用，因此无法完成 `TeacherClassDetails -> TrainingRecord -> 家长文案/成长输出` 写入闭环。
- 只读源码定位：`frontend/src/redux/danceClassRelated/danceClassHandle.js` 的 `getDanceClassStudents` 调用受保护的 `GET /DanceClass/Students/:id` 时没有携带 Bearer token；而 backend `route.js` 已要求 `authenticateToken + Teacher/Admin`。同仓库 `TeacherClassesPage.js` 对相同接口会显式携带 token，证实班级详情调用契约不一致。
- `danceClassSlice.js` 的 `getDanceClassStudentsSuccess` 没有清除共享 `error`，即使后续请求成功也可能继续显示旧的“班级学生暂时加载失败”，应一并纳入回归检查。

### P0-02 成长卡片无法打开对应课后评价记录

- 成长列表可见 `Test071` 的 7 月 12 日记录，但点击“查看成长记录”后提示“未找到对应课后评价记录，请返回列表选择”。
- 回看页没有带入学生和课程日期，班级显示为兜底值“少儿拉丁课堂”，无法证明该记录可回看、修改或保存成长图片。
- 只读源码定位：`TeacherGrowthPage.openRecord` 已传入 `studentId + reviewRecordId + mode=view`；但 `TrainingRecord` 首次渲染时本地 `studentId` 尚未从 query 同步，回看 effect 可在学生记录请求启动前把 `isReviewRecordReady` 置为 true 并报“未找到”，后续真实记录到达也不会重试，存在明确的初始化竞态。

### P1-01 课堂快照依赖未配置

- 首页所有测试请求均回退到本地班级入口；无法验收外部事实源驱动的今日/本周课堂快照完整性。
- 这是 staging 运行配置缺失，不是本轮 H5 web-view 入口代码的编译错误。
- backend 运行日志持续记录 `MissingFeishuConfigError / missing_feishu_config`，缺少 Feishu App、Bitable 和四张业务表配置；该问题与 P0-01 的 Bearer token 缺失是两个独立故障，不能用恢复 Feishu 配置替代前端鉴权修复。

### P2-01 退出后的落点与语言不一致

- 老师端退出确认页使用英文 `Are you sure you want to log out? / Log Out / Cancel`。
- 完成退出后进入通用英文 School Management System 首页，而不是老师端 `/Teacherlogin`。

### P1-02 从课表进入 TrainingRecord 时课程日期和时间上下文丢失

- 修复状态：Codex 自动检查、staging H5 与微信开发者工具同链回归均已通过；用户已明确确认验收，任务状态为 `ACCEPTED`。

- 周二课表进入 `测试1` 时，班级详情 URL 已含 `lessonDate=2026-07-14`、`startTime=10:00`、`endTime=11:00`。
- 点击“进入学生课后点评”后，TrainingRecord URL 只保留 `classId + className`，页面明确显示“未带入本次课程上下文”“本次课程日期未带入”。
- 课程时间显示模拟器当前时间 `2026-07-13 13:14`，而不是已选课程的 `2026-07-14 10:00-11:00`。
- 学生选择器可以选择 `Test071`，因此 P0-01 已修复；但日期/时间语义不准确会影响后续反馈记录归属，不能把当前只读选择器通过扩大为完整写入闭环通过。
- 只读源码定位：`TeacherClassDetails.js` 已有 `openTrainingRecord(row, mode)`，会完整传递 `studentId / classId / studentName / className / lessonDate / startTime / endTime / scheduleText / schoolName / source`；但顶部“进入学生课后点评”按钮没有复用该函数，而是直接 `navigate`，只拼接了 `classId + className`。
- `TrainingRecord.js` 会从 query 正确读取上述完整上下文；因此故障点已收敛为 `TeacherClassDetails.js` 顶部入口的参数构造不完整，不需要修改 backend、API、schema 或数据。
- 建议后续最小修复范围：`CURRENT-TASK.md`、`TeacherClassDetails.js`、`smokeClassroomMainlineGuard.js`（增加入口必须传递 `lessonDate/startTime/endTime` 的静态契约）；如需测试文件，总文件数仍应控制在 2-4 个。

## 修复任务文件范围（已按用户确认实施）

- `CURRENT-TASK.md`
- `frontend/src/redux/danceClassRelated/danceClassHandle.js`
- `frontend/src/redux/danceClassRelated/danceClassSlice.js`
- `frontend/src/pages/teacher/TrainingRecord.js`
- 现有最小相关测试/守卫文件 1 个（需在实施前确认具体文件；当前 `smokeClassroomMainlineGuard.js` 仍匹配未鉴权旧路由文本，覆盖不足）
- 2026-07-13 只读运行 `node backend/scripts/smokeClassroomMainlineGuard.js`：共 7 项失败，其中学生接口、老师班级接口和课堂快照接口均因守卫仍匹配旧的未鉴权路由文本而失败；该脚本只能做字符串存在性检查，尚不能证明 Bearer token 或成长回看竞态已被覆盖。

## 已执行修复任务卡

- 任务编号：`P1-MP-MASTER-H5-P0-REPAIR-01`
- 任务卡状态：已完成 Codex 自动验证与 staging 只读回归，当前为 `WAITING_MANUAL_TEST`。
- 唯一目标：恢复老师本人班级学生读取与成长记录回看，使 `课表 -> 测试1 -> Test071 -> TrainingRecord -> 家长文案/成长记录` 可以在 staging 完成同一条数据链回归。

### 拟允许修改（最多 5 个文件）

- `CURRENT-TASK.md`
- `frontend/src/redux/danceClassRelated/danceClassHandle.js`
- `frontend/src/redux/danceClassRelated/danceClassSlice.js`
- `frontend/src/pages/teacher/TrainingRecord.js`
- `backend/scripts/smokeClassroomMainlineGuard.js`（只更新已鉴权路由契约与最小静态回归；不改 backend 业务实现）

### 拟禁止修改

- backend controller、route、API、schema、model、数据库数据
- 原生小程序页面、H5 视觉样式、导航、班级 CRUD、私教 CRUD
- `.env`、Feishu/API 密钥、生产 `5001/8080`
- commit、tag、push、体验版上传

### 拟实施内容

1. 让 `getDanceClassStudents` 从 Redux 当前老师 Session 获取 token，并只向现有受保护接口发送 Bearer header。
2. 学生读取成功时清除该 slice 的旧错误，避免成功数据与失败提示并存。
3. 成长回看 effect 必须等待 query 学生 ID 已同步且对应学生记录请求完成后再判定 `reviewRecordId`；真实记录到达后允许重新匹配，不得提前锁死失败状态。
4. 更新最小静态守卫，使其识别当前鉴权路由，并增加前端 Bearer 契约与成长回看等待条件检查。

### 拟验证与人工验收

- `node backend/scripts/smokeClassroomMainlineGuard.js` 全部通过。
- `npm --prefix frontend run build:staging` 通过；`git diff --check` 通过。
- 微信开发者工具普通编译无新增错误。
- staging 同一账号回归：周二 `测试1` 显示学生 1 -> 班级详情显示 `Test071` -> 进入课后点评可选择同一学生。
- 成长中心 `Test071 / 7月12日` 点击后准确恢复同一记录，不再出现“未找到对应课后评价记录”。
- 不新增、不修改、不删除 staging 业务记录；写入闭环另需单独的测试数据写授权。

### 所需用户确认语

`确认创建并执行 H5 P0 修复任务卡，按 CURRENT-TASK.md 的 P1-MP-MASTER-H5-P0-REPAIR-01 范围修复并重新验收。`

## 操作边界

- 分支：`codex/phase-2-parent-safe-api`
- 起始提交：`a7daf4a`
- 不 commit、不 tag、不 push。
