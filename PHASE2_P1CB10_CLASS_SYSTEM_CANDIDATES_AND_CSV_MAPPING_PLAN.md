# Phase 2 P1-C-B-10 Class System Candidates and CSV Mapping Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `62ed5e6 docs: plan phase 2 p1cb9 mature class system integration`

Current accepted tag: `v0.2-phase2-p1cb8-accepted`

Scope: docs-only planning. This round does not implement code, does not change frontend, backend, API, schema, packages, database migrations, seed scripts, tags, push state, or accepted status.

## 1. 本轮目标

P1-C-B-10 继续执行 P1-C-B-8 / P1-C-B-9 的战略转向：停止继续 hotfix 旧班级 / 学员 / Attendance 链路，把通用教务主数据交给成熟体系或外部事实源承接，本地系统继续聚焦少儿拉丁成长反馈闭环。

本轮只做规划：

- 不再继续修旧 `sclass` / 学员分班 / Attendance / Take Attendance 链路。
- 规划外部成熟教务系统候选类型。
- 规划 CSV / Google Sheets 作为班级、学员、课表事实源时的字段边界。
- 规划哪些字段未来可进入 `TrainingRecord` 成长反馈上下文。
- 明确哪些通用教务字段不进入当前自研系统。
- 不接入外部系统，不写导入逻辑，不改当前代码。

## 2. 候选成熟教务系统类型

以下是候选事实源类型，不是已选定供应商或实施方案。

| 类型 | 可承接内容 | 适合阶段 | 当前判断 |
|---|---|---|---|
| 舞蹈 / 艺术培训 SaaS | 班级、学员、课表、考勤、家长沟通、收费、汇演等舞蹈机构运营能力 | 外部系统评估阶段 | 优先作为成熟结构参考，也可作为未来事实源 |
| 通用培训机构 SaaS | 学员档案、课程、排课、老师、考勤、课包、收费、通知 | 外部系统评估阶段 | 可参考排课、课消和家校沟通结构 |
| Google Sheets / Airtable / Notion 表格 | 轻量维护班级、学员、老师、固定课表快照 | 当前最小可行阶段 | 适合作为非程序员可维护的临时事实源 |
| CSV 手动导入 | 从成熟 SaaS 或表格导出班级-学员-课表快照 | 早期数据接入阶段 | 适合先验证字段需求，不引入 API 复杂度 |
| API / Webhook / Zapier / Make 自动同步 | 外部系统确定后自动同步班级、学员、课表快照 | 后续自动化阶段 | 需要先确认外部系统、权限、字段、失败处理和维护成本 |

当前不选定具体产品，不做账号注册，不做供应商接入，不做 API 调研实现。P1-C-B-10 只定义候选类型和映射边界。

## 3. 候选评估维度

后续评估外部成熟教务系统或表格事实源时，应至少使用以下维度。

| 评估维度 | 需要确认的问题 | 对本项目的意义 |
|---|---|---|
| 是否支持固定课表 | 能否维护每周几、开始时间、结束时间、老师、教室 | 决定能否替代当前临时固定上课时间字段 |
| 是否支持班级 / 学员 / 老师 / 家长绑定 | 能否稳定表达学生属于哪个班、由谁教、家长是谁 | 决定能否承接当前失败的班级-学员主链路 |
| 是否支持请假补课 | 能否记录请假、补课、调课和相关状态 | 避免本地系统过早自研复杂教务流程 |
| 是否支持课包 / 收费 | 能否维护购课、续费、剩余课时、扣课和收费记录 | 财务和课消应留在成熟系统，不进入当前成长反馈系统 |
| 是否支持考勤 | 能否记录出勤、缺勤、迟到、请假、补课 | 判断 Attendance 是否应由外部体系承接 |
| 是否支持导出 CSV | 能否导出班级、学员、课表快照 | 决定是否可先走 A/CSV 路线 |
| 是否支持 API / Webhook | 能否通过接口或事件同步数据 | 决定未来是否能进入自动同步 D 路线 |
| 是否适合小型舞蹈机构 | 是否轻量、价格可控、功能不过度复杂 | 避免引入大而重的学校 ERP |
| 是否适合中文家长沟通 | 是否支持中文姓名、微信、手机号、家长沟通习惯 | 决定是否贴近真实家校沟通 |
| 是否便于非程序员老师长期维护 | 老师能否独立维护班级、学生、课表，不依赖开发者 | 决定事实源是否可持续使用 |
| 是否能避免当前自研系统重复造轮子 | 是否已经成熟覆盖通用教务模块 | 保证本地系统继续专注少儿拉丁成长反馈差异化 |

评估结论应优先回答“是否能成为班级-学员-课表事实源”，而不是追求功能列表最完整。

## 4. CSV / Google Sheets 事实源字段建议

CSV / Google Sheets 的定位是班级-学员-课表快照事实源，不是本地数据库 schema，也不是导入接口定义。

| 字段 | 字段含义 | 当前分类 | 备注 |
|---|---|---|---|
| `external_student_id` | 外部系统或表格里的学生唯一标识 | growth-feedback input | 用于未来稳定匹配学生，避免只靠姓名 |
| `student_name` | 学生正式姓名 | growth-feedback input | 用于 `TrainingRecord` 学生选择和报告对象展示 |
| `nickname` | 学生昵称 | growth-feedback input | 可用于老师识别和家长文案称呼，非必填 |
| `parent_name` | 家长姓名 | external-only reference | 短期只作老师参考，不创建家长账号 |
| `parent_wechat` | 家长微信号或微信备注 | external-only reference | 只作外部沟通参考，不进入权限体系 |
| `parent_phone` | 家长手机号 | external-only reference | 只作外部事实源字段，不做短信或登录 |
| `class_name` | 班级名称 | growth-feedback input | 用于课堂上下文和报告展示 |
| `class_level` | 班级级别或阶段 | growth-feedback input | 可辅助未来动作模板默认值 |
| `dance_type` | 舞种，如少儿拉丁 | growth-feedback input | 可辅助未来动作 / 表达 / 节奏模板选择 |
| `teacher_name` | 任课老师姓名 | growth-feedback input | 用于老师上下文和报告署名参考 |
| `weekday` | 固定上课星期 | growth-feedback input | 用于固定课表展示 |
| `start_time` | 上课开始时间 | growth-feedback input | 用于固定课表展示 |
| `end_time` | 上课结束时间 | growth-feedback input | 用于固定课表展示 |
| `classroom` | 教室或上课地点 | external-only reference | 当前成长反馈可不展示，后续可作为老师参考 |
| `enrollment_status` | 在读、停课、退班、试课等状态 | growth-feedback input | 用于过滤当前可记录成长反馈的学生 |
| `package_type` | 课包类型或购买方案 | future-only reference | 不进入当前自研系统，保留给外部系统 |
| `remaining_lessons` | 剩余课时 | future-only reference | 不做课包扣课或收费逻辑 |
| `last_attendance_date` | 最近一次考勤日期 | external-only reference | 可作为老师参考，不恢复 Attendance 实现 |
| `notes` | 备注 | growth-feedback input | 只作为老师侧可选参考，不进入家长报告默认文案 |

字段分类说明：

- `growth-feedback input`：未来可作为 `TrainingRecord` 成长反馈上下文输入。
- `external-only reference`：可留在外部表格或成熟系统中，仅供老师人工参考。
- `future-only reference`：只为未来规划保留，不进入当前自研系统。

## 5. 映射到当前 TrainingRecord 的字段

以下映射是未来数据接入边界规划，不是当前 schema、API、导入器或前端实现。

| 外部事实源字段 | 未来进入位置 | 映射意图 |
|---|---|---|
| `student_name` | `TrainingRecord` student selector | 作为老师选择成长报告对象的主要显示名 |
| `nickname` | `TrainingRecord` student selector | 可辅助老师识别学生，是否显示需另行设计 |
| `class_name` | `TrainingRecord` class context | 显示当前学生所在班级 |
| `weekday` / `start_time` / `end_time` | fixed class time display | 显示固定上课时间，替代临时手工判断 |
| `dance_type` | action template defaults | 未来可用于默认少儿拉丁动作模板 |
| `class_level` | action template defaults | 未来可用于按级别筛选动作、表达和节奏模板 |
| `teacher_name` | teacher context | 显示或校验任课老师上下文 |
| `enrollment_status` | student selector filtering | 过滤停课、退班、非当前在读学生 |
| `notes` | optional teacher-side reference only | 只作为老师侧参考，不默认写入家长微信文案或图片报告 |

映射原则：

1. 只把成长反馈必需上下文字段带入 `TrainingRecord`。
2. 不把外部系统的收费、课消、请假审批、权限和通知逻辑带入本地系统。
3. 不改 `danceClass` schema 来承接这些字段。
4. 不恢复旧 `sclass` 作为正式舞蹈教务主线。

## 6. 不映射 / 暂不进入自研系统的字段

以下内容不进入当前少儿拉丁成长反馈自研系统，应继续留在成熟教务系统、外部表格或未来单独规划中：

| 不映射内容 | 原因 |
|---|---|
| 收费 | 涉及财务、凭证、对账和支付合规，不属于成长反馈闭环 |
| 课包扣课 | 依赖考勤、请假、补课、退款等复杂规则，不在当前阶段实现 |
| 财务 | 应由成熟 SaaS 或专门财务系统承接 |
| 请假补课审批 | 涉及家长申请、老师确认、补课安排和课消调整，需单独规划 |
| 转班 | 涉及历史班级、当前班级、课表变化和数据迁移，不进入当前导入边界 |
| 家长账号权限 | 涉及认证、授权、隐私和家长端安全，不在本轮处理 |
| 通用通知系统 | 当前继续用微信文案复制，不做系统内 IM、短信或推送 |

这些内容不是永久不做，而是不得在 P1-C-B-10 或后续未规划任务中以“顺手补一下”的方式进入实现。

## 7. 短期推荐路线

P1-C-B-10 继续沿用 P1-C-B-9 推荐路线：

```text
C -> A/CSV -> D
```

含义：

1. C：先参考成熟系统结构，明确班级、学员、课表、家长、考勤、收费等模块边界。
2. A/CSV：再使用成熟 SaaS、CSV 或 Google Sheets 作为班级-学员-课表事实源。
3. D：未来在外部系统稳定后，再评估 API、Webhook、Zapier 或 Make 自动同步。

当前不推荐直接做开源 ERP / SIS 二次开发。除非未来有明确的部署、维护、权限、备份、数据迁移和长期二开预算，否则 Frappe Education / ERPNext Education 等系统只能作为成熟模型参考，不应直接引入为本项目基础设施。

当前也不推荐直接 API 集成，因为外部系统尚未选定，API 能力、认证方式、字段覆盖、调用限制和维护成本都没有确认。

## 8. 当前系统边界

本地自研系统继续只负责少儿拉丁成长反馈差异化闭环：

- 课后成长反馈。
- 家长微信文案。
- 可视化成长图片。
- 五维成长趋势。
- 表达行为观察。
- 老师专业观察。
- 下一节课目标。
- 家长配合建议。
- 课堂内容快捷复用。
- 少儿拉丁动作 / 表达 / 节奏观察模板。

成熟教务系统或外部事实源负责“谁在什么班、什么时间上课、由谁教、家长是谁、是否在读、课包和考勤如何处理”。本地系统负责“这节课之后，老师如何快速形成家长看得懂的成长反馈”。

## 9. 禁止实现范围

本轮明确不做：

- 不接入外部 SaaS。
- 不写 CSV parser。
- 不写导入页面。
- 不改 `TrainingRecord`。
- 不改 `danceClass` schema。
- 不改 `sclass`。
- 不改 Attendance。
- 不改 Take Attendance。
- 不改后端 API。
- 不做数据库迁移。
- 不安装依赖。
- 不做权限系统。
- 不做收费系统。
- 不做家长端。
- 不做小程序。
- 不 accepted。
- 不 tag。
- 不 push。

本轮只允许新增：

```text
PHASE2_P1CB10_CLASS_SYSTEM_CANDIDATES_AND_CSV_MAPPING_PLAN.md
```

## 10. P1-C-B-11 建议方向

P1-C-B-11 可以继续停留在规划层，建议从以下方向二选一或先后推进：

1. `P1-C-B-11 CSV / Google Sheets 最小字段样例表规划`
   - 输出一份可被非程序员老师维护的样例表结构。
   - 明确必填字段、可选字段、示例数据和人工维护规则。
   - 不写导入器，不改代码。

2. `P1-C-B-11 TrainingRecord 外部事实源读取边界设计`
   - 只规划未来 `TrainingRecord` 如何读取外部事实源快照。
   - 明确读取边界、失败提示、数据刷新和人工 fallback。
   - 不进入 API、schema、前端页面或导入实现。

P1-C-B-11 不得直接跳到代码实现。任何 CSV 导入、Google Sheets 同步、API 接入、前端选择器改造或后端接口变更，都必须先有单独字段映射文档和验收标准。
