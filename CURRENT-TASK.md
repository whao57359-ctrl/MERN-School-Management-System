# 当前唯一任务

## P0-PROD-PUBLIC-BETA-01

- 人话任务名：阿里云正式上线目标模式 R2
- 当前状态：`IMPLEMENTING`
- 目标状态：`WAITING_MANUAL_TEST`
- Branch：`codex/p0-production-public-beta-r1`
- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-production-public-beta-r1`
- Native accepted parent：`da0556d14f5e0ef322ea77675bc66d4ef4e7156c` / `v0.2-p1-native-teaching-memory-r1-accepted`
- Backend accepted parent：`105eb1b72933bcb35b21a774c9dce1edb26612f3` / `v0.2-p1-backend-authz-r1-accepted`
- 当前日期：`2026-07-17`
- 授权来源：用户确认实施 `P0-PROD-PUBLIC-BETA-01｜阿里云正式上线目标模式 R2`；随后明确确认 Backend candidate `PASS`，授权创建 Backend accepted tag、生产隔离分支，并要求后续无需逐次授权，由 Codex 按最小风险持续推进。

### 唯一目标

建立可审计、可回滚的 `PRODUCTION_PUBLIC_BETA` release candidate：Native 老师端只访问正式 HTTPS API；Backend 在 production 强制独立 JWT、过渡门禁、精确 CORS、管理员/教师登录白名单、公开注册与游客拒绝、数据库就绪 health；部署与迁移只允许中国内地阿里云最小拓扑、字段白名单和显式生产守卫。正式发布后仍只向预先批准的测试教师开放。

### 数据边界

- 学生只允许姓名、内部标识、学校/班级关系、课次、评价、教学记忆和成长记录。
- 禁止新增或迁移电话、家庭住址、家长联系方式、测试 Token、日志、临时 marker 和未知遗留集合。
- 因包含或可能包含未满 14 周岁学生，姓名与教学记录继续按敏感个人信息保护；默认中国内地阿里云，不自动改为香港或公网 MongoDB。
- 迁移清单只能记录集合、字段、数量、索引、备份时间和 SHA-256，不得输出具体姓名。

### 当前允许修改

1. 本 `CURRENT-TASK.md`。
2. `/Users/wanghao/Documents/knowledge/10-projects/舞蹈老师教务系统-当前状态.md`。
3. 在完成只读审计后，必须先把每批 2–5 个精确文件、风险、验证和提交边界追加到本任务卡，才允许修改生产代码或部署脚本。
4. 合并基线只允许包含上述两个 accepted parent 的完整 Git 历史，不从原 Native、主工作树或其他 dirty worktree 复制文件。

### 已确认实施批次

- 批次 0：本任务卡与 Obsidian 状态，解决两端 accepted 任务卡合并冲突；业务代码零冲突。
- 后续批次：待只读审计后按 Native production endpoint、Backend production runtime、health/release、迁移字段守卫、部署与回滚五类拆分；每批必须保持 2–5 文件并在实施前回写精确文件清单。

### 生产安全硬门

- `NODE_ENV=production` 必须强制有效独立 JWT、`TRANSITION_PUBLIC_API_GATE=true`、精确 CORS、非空管理员/教师登录白名单、公开注册和游客登录关闭。
- Node 只监听 `127.0.0.1:5001`；公网仅允许 Nginx `80/443`，SSH 仅可信来源；MongoDB 不开放公网。
- `/health` 必须保留既有字段并增加数据库就绪状态与 release commit；数据库不可用返回 `503`。
- AI Key 不是阻断项；未配置时继续使用规则化 fallback。
- Native production 构建禁止出现 cpolar、localhost、staging endpoint 和“staging 服务失败”文案。
- Secret、数据库连接、白名单和真实凭据不得写入 Git、聊天、日志、任务卡或 Obsidian。

### 迁移与发布硬门

- 禁止未经审计的整库裸恢复；先从正式运行代码生成集合/字段白名单和只含统计信息的 manifest。
- 生产迁移必须精确匹配 production 环境、数据库名、manifest SHA-256，并要求显式确认参数；数据异常只停止写入，不自动覆盖或恢复生产数据库。
- 正式数据切换前必须完成加密备份、rehearsal 恢复、数量/关系/索引核对和零禁用字段证明。
- 微信审核只使用完全合成的审核教师/学校，不提供真实教师密码或儿童姓名。
- 不声称已完成阿里云购买、ICP备案、小程序备案、隐私指引、域名所有权、微信审核或正式发布，除非取得对应平台的真实证据。
- 不执行 GitHub push；不创建 production accepted/deployed tag，直到正式版本验证后用户明确 PASS。

### 验收矩阵

1. Native 全套测试、Backend ownership/幂等/门禁、生产配置、迁移守卫、Admin build 和 `git diff --check` 通过。
2. 游客、公开注册、非白名单、跨教师、跨学校均拒绝；`401/403/410/503` 与登录限流成立。
3. 迁移前后集合计数、字段白名单、索引和关系一致；云端不存在电话、地址、家长联系方式字段。
4. 真机覆盖登录重进、课表、班级、TrainingRecord 保存回读、私教、成长、Brief、重点继承、学生隔离、空态/错误态、Guidance Orb 和文案复制。
5. 正式发布后仍保持 `WAITING_MANUAL_TEST`；用户完成正式版本验证并明确 PASS 后，才允许 production accepted/deployed tag。

### 当前自动证据与缺失证据

- Native 和 Backend accepted parent 均由用户明确 PASS；两端工作树在冻结时 clean。
- Backend accepted 最小回归通过：四组 ownership/evidence 专项、Authz sandbox fail-closed smoke、课堂主链 `47/47`、语法与 `git diff --check`。
- 当前只完成本地 accepted 基线合并；生产配置、云端资源、迁移、体验版、微信审核和正式发布均尚未运行。

### 下一动作

完成两端 accepted 基线 merge commit，确认只有本任务卡冲突且业务代码无冲突；随后只读审计生产入口、配置、health、登录路由、Native endpoint、Admin build 和现有部署脚本，把第一批 2–5 个精确文件写入本任务卡后实施。
