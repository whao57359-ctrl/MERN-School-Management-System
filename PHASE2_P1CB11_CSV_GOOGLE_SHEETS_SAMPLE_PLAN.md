# Phase 2 P1-C-B-11 CSV / Google Sheets Sample Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `5d590a3 docs: plan phase 2 p1cb10 class system csv mapping`

Current accepted tag: `v0.2-phase2-p1cb8-accepted`

Scope: docs-only planning. This round does not implement code, does not create a real CSV file, does not change frontend, backend, API, schema, packages, database migrations, seed scripts, tags, push state, or accepted status.

## 1. 本轮目标

P1-C-B-11 继续承接 P1-C-B-8 / P1-C-B-9 / P1-C-B-10 的战略转向：通用教务主数据由成熟教务体系或外部事实源承接，本地系统继续专注少儿拉丁成长反馈闭环。

本轮只规划 CSV / Google Sheets 最小样例表：

- 不继续修旧班级 / 学员 / Attendance / Take Attendance 链路。
- 不继续扩 `sclass` 或 `danceClass`。
- 规划一份非程序员老师也能维护的班级-学员-固定课表事实源表。
- 只定义字段、示例、维护规则和未来读取边界。
- 不创建真实导入器。
- 不创建真实 CSV 文件。
- 不改系统代码。

目标是让老师可以先用 Google Sheets、Excel 或从成熟 SaaS 导出的 CSV 维护最小事实源，而不是让本地系统继续自研完整教务后台。

## 2. 样例表定位

CSV / Google Sheets 在当前阶段的定位是：

```text
班级-学员-固定课表快照事实源
```

它用于回答：

- 哪个学生当前在读。
- 学生属于哪个班级。
- 班级是什么舞种和级别。
- 谁是任课老师。
- 固定上课时间是什么。
- 老师录成长报告时需要看到哪些上下文。

它不是：

```text
数据库 schema
导入接口定义
收费系统
课包系统
考勤系统
家长端账号系统
权限系统
```

该表只作为未来数据接入和人工维护的规划基线。当前不会被系统读取。

## 3. 推荐表结构

推荐第一阶段只规划一个最小可维护单表：

```text
ClassStudentScheduleSnapshot
```

当前先采用单表，而不是拆成 Students / Classes / Schedules 多表，原因是：

- 非程序员老师更容易理解和维护。
- 小型舞蹈机构早期数据量有限，单表足够表达班级-学员-固定课表快照。
- 减少导入、同步、去重和关联复杂度。
- 便于从成熟 SaaS 或 Google Sheets 直接导出 CSV。
- 避免为了“数据结构正确”过早滑入通用教务系统开发。

如果未来学生、班级、老师和课表规模明显扩大，再单独规划多表拆分：

- `Students`
- `Classes`
- `ClassSchedules`
- `StudentClassEnrollments`
- `Teachers`

多表拆分不得在 P1-C-B-11 中实现。

## 4. 字段分组

建议将 `ClassStudentScheduleSnapshot` 的字段分为八组。

| 字段组 | 作用 | 当前处理 |
|---|---|---|
| 学员识别字段 | 识别学生，避免同名学生混淆 | 未来可进入 `TrainingRecord` 选择上下文 |
| 家长联系方式字段 | 供老师人工联系或核对 | 暂不进入家长账号和权限系统 |
| 班级字段 | 表达学生当前所在班级、级别和舞种 | 未来可进入成长反馈上下文 |
| 固定课表字段 | 表达固定上课星期和时间 | 未来可进入固定课表展示 |
| 老师字段 | 表达任课老师上下文 | 未来可作为老师侧参考 |
| 成长反馈辅助字段 | 辅助老师写报告或过滤学生 | 只服务成长反馈，不回写课堂反馈内容 |
| 外部参考字段 | 外部系统保留的运营字段 | 本地系统暂不读取或只作人工参考 |
| 暂不进入系统字段 | 收费、课包、考勤等复杂通用教务字段 | 不进入当前自研系统 |

## 5. 最小字段表

| 字段名 | 中文名 | 是否必填 | 示例值 | 字段类型 | 当前用途 | 是否进入 TrainingRecord | 维护建议 |
|---|---|---|---|---|---|---|---|
| `external_student_id` | 外部学生 ID | 是 | `STU001` | 文本 | 稳定识别学生 | 是 | 不要重复；同一学生跨班保持一致 |
| `student_name` | 学生姓名 | 是 | `小明` | 文本 | 展示成长报告对象 | 是 | 使用老师和家长都能识别的正式姓名 |
| `nickname` | 昵称 | 否 | `明明` | 文本 | 辅助老师识别 | 是 | 可空；不要替代正式姓名 |
| `parent_name` | 家长姓名 | 否 | `小明妈妈` | 文本 | 外部联系参考 | 否 | 不创建家长账号；仅作人工参考 |
| `parent_wechat` | 家长微信 | 否 | `parent_wechat_001` | 文本 | 外部联系参考 | 暂不进入 | 使用占位或备注名，避免写敏感凭据 |
| `parent_phone` | 家长手机号 | 否 | `13800000000` | 文本 | 外部联系参考 | 暂不进入 | 不用于登录、短信或权限 |
| `class_name` | 班级名称 | 是 | `少儿拉丁启蒙1班` | 文本 | 班级上下文 | 是 | 保持命名稳定，避免频繁改名 |
| `class_level` | 班级级别 | 否 | `启蒙` | 文本 | 动作模板参考 | 是 | 建议使用固定词，如启蒙、基础、提高 |
| `dance_type` | 舞种 | 是 | `少儿拉丁` | 文本 | 动作和观察模板参考 | 是 | 第一阶段统一写 `少儿拉丁` |
| `teacher_name` | 任课老师 | 是 | `王老师` | 文本 | 老师上下文 | 是 | 使用系统和实际沟通一致的老师姓名 |
| `weekday` | 上课星期 | 是 | `周三` | 枚举文本 | 固定课表展示 | 是 | 统一写 `周一` 到 `周日` |
| `start_time` | 开始时间 | 是 | `17:00` | 时间文本 | 固定课表展示 | 是 | 统一 `HH:mm`，不要写秒 |
| `end_time` | 结束时间 | 是 | `18:00` | 时间文本 | 固定课表展示 | 是 | 统一 `HH:mm`，不要写秒 |
| `classroom` | 教室 | 否 | `教室A` | 文本 | 老师侧参考 | 否 | 可空；不做冲突检测 |
| `enrollment_status` | 学员状态 | 是 | `在读` | 枚举文本 | 过滤可记录学生 | 是 | 限定为 `在读`、`试课`、`停课`、`退班` |
| `package_type` | 课包类型 | 否 | `20课时包` | 文本 | 外部课包参考 | 否 | 不进入本地课包系统 |
| `remaining_lessons` | 剩余课时 | 否 | `12` | 数字文本 | 外部课包参考 | 否 | 不在本地扣课，不作为财务依据 |
| `last_attendance_date` | 最近考勤日期 | 否 | `2026-06-28` | 日期文本 | 外部考勤参考 | 暂不进入 | 不恢复 Attendance 链路 |
| `notes` | 备注 | 否 | `上课较害羞，需鼓励表达` | 文本 | 老师侧参考 | 是 | 只写老师参考信息，不写完整成长反馈 |

## 6. 建议必填字段

第一阶段建议必填字段：

```text
external_student_id
student_name
class_name
dance_type
teacher_name
weekday
start_time
end_time
enrollment_status
```

这些字段足够支撑未来 `TrainingRecord` 的最小上下文：

- 老师能选择学生。
- 老师能看到学生所在班级。
- 老师能看到固定上课时间。
- 系统能过滤 `停课`、`退班` 等不应默认出现在课堂记录中的学生。
- 动作和观察模板可根据 `dance_type`、`class_level` 做未来默认值规划。

第一阶段不要求老师维护收费、课包、补课、复杂家长账号或权限字段。这些属于成熟教务系统的通用复杂域，不应成为成长反馈主链路的前置条件。

## 7. 示例数据

以下示例只写在 Markdown 文档中，不创建 `.csv` 文件，不使用真实手机号。

| external_student_id | student_name | nickname | parent_name | parent_wechat | parent_phone | class_name | class_level | dance_type | teacher_name | weekday | start_time | end_time | classroom | enrollment_status | package_type | remaining_lessons | last_attendance_date | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| STU001 | 小明 | 明明 | 小明妈妈 | parent_wechat_001 | 13800000000 | 少儿拉丁启蒙1班 | 启蒙 | 少儿拉丁 | 王老师 | 周三 | 17:00 | 18:00 | 教室A | 在读 | 20课时包 | 12 | 2026-06-26 | 节奏感较好，表达需要鼓励 |
| STU002 | 乐乐 | 乐乐 | 乐乐爸爸 | parent_wechat_002 | 13800000001 | 少儿拉丁基础2班 | 基础 | 少儿拉丁 | 李老师 | 周六 | 10:00 | 11:00 | 教室B | 在读 | 30课时包 | 20 | 2026-06-27 | 动作完成度稳定 |
| STU003 | 安安 | 安安 | 安安妈妈 | parent_wechat_003 | 13800000002 | 少儿拉丁启蒙1班 | 启蒙 | 少儿拉丁 | 王老师 | 周三 | 17:00 | 18:00 | 教室A | 试课 | 试课 | 0 |  | 第一次试课，先观察参与度 |
| STU004 | 可可 | 可可 | 可可妈妈 | parent_wechat_004 | 13800000003 | 少儿拉丁提高1班 | 提高 | 少儿拉丁 | 陈老师 | 周日 | 15:30 | 16:30 | 教室C | 停课 | 20课时包 | 5 | 2026-06-21 | 暂停上课，不默认进入课堂记录 |

## 8. 字段维护规则

建议人工维护规则：

1. 每个学生每个当前班级一行。
2. 同一个学生多个班级时，可以多行，但必须保持 `external_student_id` 一致。
3. `external_student_id` 一旦确定，不要因为改名、转班或换老师而修改。
4. `weekday` 建议统一写 `周一` 到 `周日`。
5. `start_time` / `end_time` 建议统一写 `HH:mm`，不要精确到秒。
6. `enrollment_status` 建议限定为：`在读`、`试课`、`停课`、`退班`。
7. `dance_type` 当前建议统一写 `少儿拉丁`，未来再扩展到其他舞种。
8. `class_name` 改名应谨慎，避免历史记录难以对应。
9. 不要把课堂成长反馈内容写回这个事实源表。
10. 不要在这个表中维护复杂财务规则。
11. 不要把 API Key、Token、密码或家长敏感隐私写入表格。
12. 如果手机号、微信等联系方式需要维护，应只作为外部人工沟通参考，不作为登录或权限依据。

## 9. 未来映射到 TrainingRecord 的边界

未来 `TrainingRecord` 可能读取：

```text
student_name
nickname
class_name
class_level
dance_type
teacher_name
weekday
start_time
end_time
enrollment_status
notes
```

这些字段用于：

- 学生选择。
- 班级上下文展示。
- 固定上课时间展示。
- 在读状态过滤。
- 动作 / 表达 / 节奏模板默认值参考。
- 老师侧备注参考。

未来不读取或暂不处理：

```text
package_type
remaining_lessons
parent_phone
parent_wechat
last_attendance_date
```

这些字段原因如下：

- `package_type` / `remaining_lessons` 属于课包和收费，不进入成长反馈系统。
- `parent_phone` / `parent_wechat` 涉及家长联系方式和隐私，不进入权限或家长端。
- `last_attendance_date` 属于考勤参考，不恢复 Attendance 链路。

这是未来读取边界规划，不是当前实现。

## 10. 人工 fallback 规则

未来如果外部表格缺失、字段不完整或同步失败，应遵守以下 fallback 规则：

- 老师仍应能手动选择或输入学生姓名。
- 老师仍应能完成课后成长反馈。
- 成长报告主链路不能因为外部事实源异常而完全不可用。
- 外部事实源只增强录入效率和上下文准确性，不应成为课堂记录阻断点。
- 缺失 `weekday` / `start_time` / `end_time` 时，可退回显示“未维护固定课表”。
- 缺失 `class_level` / `notes` 时，不影响生成家长微信文案和成长图片。
- 如果 `enrollment_status` 缺失，应默认进入人工确认，而不是自动隐藏学生。

人工 fallback 的核心原则：

```text
成长反馈闭环优先，外部事实源辅助。
```

## 11. 禁止实现范围

本轮明确不做：

- 不创建真实 CSV 文件。
- 不写 CSV parser。
- 不写 Google Sheets API。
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
PHASE2_P1CB11_CSV_GOOGLE_SHEETS_SAMPLE_PLAN.md
```

## 12. P1-C-B-12 建议方向

P1-C-B-12 可以继续停留在规划层，建议从以下方向二选一或先后推进：

1. `P1-C-B-12 TrainingRecord 外部事实源读取边界设计`
   - 规划未来 `TrainingRecord` 如何读取外部事实源快照。
   - 明确读取来源、刷新方式、异常提示和人工 fallback。
   - 不改前端、不改后端、不改 API、不改 schema。

2. `P1-C-B-12 CSV / Google Sheets 样例数据人工验收标准`
   - 规划老师如何人工检查样例表是否可维护。
   - 明确字段是否清楚、示例是否可懂、非程序员是否能独立填写。
   - 不创建真实 CSV，不写导入器。

P1-C-B-12 仍必须先规划，不得直接跳到代码实现。任何 CSV 导入、Google Sheets 同步、API 接入、前端选择器改造或后端接口变更，都必须单独创建实现计划和验收标准。
