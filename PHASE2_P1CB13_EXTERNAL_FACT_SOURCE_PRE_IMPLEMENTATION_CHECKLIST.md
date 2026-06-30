# Phase 2 P1-C-B-13 External Fact Source Pre-Implementation Checklist

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `2aaf51e docs: plan phase 2 p1cb12 training record fact source`

Current accepted tag: `v0.2-phase2-p1cb12-accepted`

Scope: docs-only planning. This round creates an implementation gate checklist for future external fact source reading. It does not create CSV files, does not write a parser, does not connect Google Sheets API, does not change `TrainingRecord`, frontend, backend, API, schema, packages, build state, commit state, tag state, push state, or accepted status.

## 1. 本轮目标

P1-C-B-13 的主目标是建立未来任何外部事实源读取实现前必须通过的门禁清单。

这里的“外部事实源读取实现”包括但不限于：

- 从 CSV 读取 `ClassStudentScheduleSnapshot`。
- 从 Google Sheets 读取 `ClassStudentScheduleSnapshot`。
- 从成熟教务 SaaS 导出结果读取班级-学员-固定课表快照。
- 未来通过 API / Webhook / Zapier / Make 同步外部事实源。

本轮不是实现计划，不进入代码，不决定具体技术方案。任何后续实现任务必须先逐项通过本文清单，再单独创建实现计划和验收标准。

## 2. 上游基线

P1-C-B-13 必须承接以下已冻结基线：

| 上游阶段 | 已确认基线 | 对 P1-C-B-13 的约束 |
|---|---|---|
| P1-C-B-8 | 停止继续 hotfix 自研班级 / 学员 / Attendance / Take Attendance 链路 | 不把外部事实源读取变成旧教务链路修复 |
| P1-C-B-9 | 通用教务能力转向成熟系统 / 外部事实源 | 本地系统只消费成长反馈必要上下文 |
| P1-C-B-10 | CSV / Google Sheets 只是轻量外部事实源方向 | 不直接写 parser、同步器或导入页面 |
| P1-C-B-11 | 推荐 `ClassStudentScheduleSnapshot` 单表样例 | 未来读取边界优先围绕该快照 |
| P1-C-B-12 | `TrainingRecord` 外部事实源读取边界已规划 | 读取只作为只读上下文或预填辅助，不能控制成长报告内容 |

## 3. 实现前总门禁

任何外部事实源读取实现开始前，必须先确认：

| 门禁项 | 通过标准 |
|---|---|
| 目标明确 | 任务只服务 `TrainingRecord` 成长反馈上下文，不承接完整教务系统 |
| 来源明确 | 已说明本轮读取 CSV、Google Sheets、SaaS 导出文件还是未来 API |
| 字段明确 | 已使用 `ClassStudentScheduleSnapshot` 字段命名，不混用另一套 schema |
| 读取范围明确 | 只读取成长反馈需要的班级、学员、老师、固定课表和状态字段 |
| 不读取范围明确 | 收费、课包、考勤、请假补课、权限、通知不进入本地成长反馈系统 |
| fallback 明确 | 外部事实源缺失、为空、字段不完整时，老师仍可手动完成成长反馈 |
| 隐私边界明确 | `guardianName` / `guardianContact` 不进入 `TrainingRecord` 主录入界面、权限或家长端 |
| 老师确认明确 | 预填字段必须允许老师人工修正 |
| 报告边界明确 | 成长报告文案、五维评分、老师观察、家长建议不由外部事实源自动决定 |
| 旧链路切断明确 | 不依赖旧 Attendance / Take Attendance 状态，不要求先点名 |

如果以上任一项不能明确回答，不得进入实现。

## 4. 字段命名门禁

未来实现前，字段命名必须先对齐 P1-C-B-12 的边界。

允许作为 `ClassStudentScheduleSnapshot` 读取边界的字段：

```text
className
classType
studentName
studentAge
guardianName
guardianContact
teacherName
weekday
startTime
endTime
campus
classStatus
studentStatus
scheduleStatus
```

命名规则：

1. 实现计划、接口草案、测试样例和验收文档必须优先使用以上 camelCase 字段。
2. 不得在同一任务中混用 `student_name`、`class_name`、`start_time`、`end_time`、`enrollment_status` 等另一套默认 schema。
3. 如未来必须兼容成熟 SaaS 导出的 snake_case 字段，必须先单独写映射表，并明确它们不是本地推荐字段名。
4. P1-C-B-11 历史样例中的 snake_case 字段只作为早期调研参考，不作为 P1-C-B-13 后续实现默认字段名。
5. 如果需要稳定外部 ID，应单独规划 `externalStudentId` 字段，不得直接恢复 `external_student_id` 作为默认读取字段。

## 5. 数据来源门禁

未来选择任何数据来源前，必须先回答：

| 问题 | 通过标准 |
|---|---|
| 来源是谁维护 | 明确由老师、前台、成熟教务系统还是自动同步维护 |
| 刷新频率 | 明确是手动更新、课前更新、每日更新还是未来自动同步 |
| 失败时怎么办 | 明确失败提示和人工恢复路径 |
| 是否在课堂关键路径刷新 | 不允许在老师提交成长报告的关键路径中强制刷新 |
| 是否会覆盖老师输入 | 不允许外部数据直接覆盖老师已确认的课堂判断 |
| 是否含隐私字段 | 隐私字段只能停留在外部事实源或人工参考层 |

未通过这些问题前，不得选择 API、缓存策略、数据库表或同步工具。

## 6. CSV / Google Sheets 样例数据人工验收标准

如果未来实现前需要先验收 CSV / Google Sheets 样例表，必须至少通过以下人工标准：

| 验收项 | 通过标准 |
|---|---|
| 非程序员可读 | 老师能看懂每个字段代表什么 |
| 必填项清楚 | `className`、`studentName`、`teacherName`、`weekday`、`startTime`、`endTime`、`studentStatus`、`scheduleStatus` 是否必填有明确说明 |
| 状态枚举清楚 | `classStatus`、`studentStatus`、`scheduleStatus` 的可选值有固定列表，并已通过人工样例验收 |
| 时间格式清楚 | `weekday`、`startTime` / `endTime` 使用统一格式，不混写自然语言 |
| 隐私边界清楚 | `guardianContact` 不被误认为要进入家长端或权限系统 |
| 异常行可处理 | 缺少学生名、班级名、固定时间或状态时，有人工核对规则 |
| 同名学生可区分 | 可通过 `className`、`teacherName`、`weekday`、`startTime`、`endTime` 辅助识别 |
| 不含完整报告文案 | 表格不直接维护成长报告、五维评分、老师观察或家长建议 |

默认状态枚举：

```text
classStatus:
- active
- paused
- closed

studentStatus:
- trial
- active
- paused
- dropped

scheduleStatus:
- active
- paused
- cancelled
```

未来如果需要新增或调整状态值，必须先更新本文档和人工样例验收标准，不得在 parser、API 或前端实现中临时新增隐性状态。

默认时间格式：

```text
startTime / endTime: 24 小时 HH:mm 格式，例如 17:30、18:45
weekday: Monday / Tuesday / Wednesday / Thursday / Friday / Saturday / Sunday
```

如果未来需要中文星期，必须另行建立中文星期映射表。不得混写“下午五点半”“周三晚上”“5:30pm”等自然语言。

样例数据人工验收通过，只代表表格可维护，不代表可以直接进入代码实现。代码实现仍必须另开任务。

## 7. TrainingRecord 实现前门禁

任何 `TrainingRecord` 读取外部事实源的实现任务开始前，必须确认：

- `TrainingRecord` 不从旧 Attendance / Take Attendance 页面继承状态。
- `TrainingRecord` 不要求先点名才能生成成长反馈。
- `TrainingRecord` 不把考勤结果作为成长报告生成前置条件。
- 外部事实源只提供学生候选、班级上下文、老师上下文和固定课表上下文。
- `studentName`、`className`、`teacherName`、`weekday`、`startTime`、`endTime` 可以预填，但老师必须可人工修正。
- 课堂内容、完成状况、表现观察、五维评分、老师专业观察、下节课目标、家长建议必须由老师确认。
- 外部事实源异常时，老师仍能手动输入或选择学生并完成成长反馈。

## 8. 禁止实现范围

本轮明确不做：

- 不创建真实 CSV 文件。
- 不写 CSV parser。
- 不接 Google Sheets API。
- 不写 API / Webhook / Zapier / Make 同步。
- 不创建导入页面。
- 不改 `TrainingRecord`。
- 不改前端。
- 不改后端。
- 不改 API。
- 不改 schema。
- 不改 package。
- 不改 `danceClass` schema。
- 不改 `sclass`。
- 不改 Attendance。
- 不改 Take Attendance。
- 不做数据库迁移。
- 不安装依赖。
- 不 build。
- 不做权限系统。
- 不做收费系统。
- 不做课包系统。
- 不做家长端。
- 不做小程序。
- 不 commit。
- 不 accepted。
- 不 tag。
- 不 push。

本轮只允许新增：

```text
PHASE2_P1CB13_EXTERNAL_FACT_SOURCE_PRE_IMPLEMENTATION_CHECKLIST.md
```

## 9. P1-C-B-14 建议方向

P1-C-B-14 仍建议停留在规划或人工验收层，除非用户明确要求进入实现。

可选方向：

1. `P1-C-B-14 CSV / Google Sheets 样例数据人工验收细则`
   - 把第 6 节拆成老师可逐项勾选的人工验收表。
   - 可以包含示例值规则，但不创建真实 CSV 文件。

2. `P1-C-B-14 外部事实源读取实现计划`
   - 只有在 P1-C-B-13 门禁被确认通过后，才允许规划实现。
   - 仍需先明确是否读取 CSV、Google Sheets、SaaS 导出文件或未来 API。

在 P1-C-B-13 未被确认通过前，不得直接进入 parser、Google Sheets API、前端选择器、后端接口或 schema 实现。
