# Phase 2 P1-C-B-12 TrainingRecord External Fact Source Boundary Plan

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `8a260e0 docs: plan phase 2 p1cb11 csv sheets sample`

Current accepted tag: `v0.2-phase2-p1cb11-accepted`

Scope: docs-only planning. This round does not implement code, does not create a CSV parser, does not connect Google Sheets API, does not change frontend, backend, API, schema, packages, database migrations, seed scripts, tags, push state, or accepted status.

## 1. 本轮目标

P1-C-B-12 承接 P1-C-B-8 / P1-C-B-9 / P1-C-B-10 / P1-C-B-11 的策略：通用教务主数据由成熟系统、CSV 或 Google Sheets 外部事实源承接，本地系统只保留少儿拉丁成长反馈差异化闭环。

本轮只规划未来 `TrainingRecord` 如何读取外部事实源的边界：

- 明确未来可读哪些字段。
- 明确字段进入 `TrainingRecord` 后只服务哪些界面上下文。
- 明确缺失、异常、冲突时的人工 fallback。
- 明确哪些外部字段不得进入本地成长反馈系统。
- 明确本轮不做任何实现。

本轮不写 parser，不接 Google Sheets API，不改 `TrainingRecord`，不改前端，不改后端，不改 schema。

## 2. 上游基线

P1-C-B-12 必须承接以下上游决策，不重新打开旧教务链路：

| 上游阶段 | 已确认基线 | 对 P1-C-B-12 的约束 |
|---|---|---|
| P1-C-B-8 | 停止继续 hotfix 自研班级 / 学员 / Attendance / Take Attendance 链路 | 不恢复旧链路，不把 P1-C-B-12 写成考勤或班级修复任务 |
| P1-C-B-9 | 通用教务能力转向成熟系统 / 外部事实源 | `TrainingRecord` 只消费必要上下文，不承接完整教务主数据 |
| P1-C-B-10 | CSV / Google Sheets 只作为轻量外部事实源方向，不写 parser、不接 API | 本轮只定义读取边界，不做导入器、同步器或接口 |
| P1-C-B-11 | 推荐 `ClassStudentScheduleSnapshot` 单表样例作为人工维护快照 | 本轮以该单表作为未来读取边界参考，不创建真实 CSV 文件 |

这些基线意味着：P1-C-B-12 的核心不是“让 `TrainingRecord` 接入一个新系统”，而是先讲清楚如果未来读取外部事实源，哪些字段能进、哪些字段不能进、哪些页面路径允许、哪些旧链路必须切断。

## 3. 外部事实源定位

未来外部事实源的定位是：

```text
班级-学员-固定课表快照事实源
```

外部事实源可以来自：

- Google Sheets。
- Excel 导出的 CSV。
- 成熟教务 SaaS 导出的 CSV。
- 未来经过单独规划后的 API / Webhook / Zapier / Make 同步。

它只回答以下问题：

- 当前有哪些学生可以进入成长反馈记录。
- 学生属于哪个班级。
- 学生所在班级的舞种、级别、老师和固定上课时间是什么。
- 老师是否需要看到少量备注来辅助录入。

它不回答以下问题：

- 课包如何扣课。
- 收费是否完成。
- 请假补课是否审批。
- 家长账号是否有权限。
- 考勤是否自动同步。
- 通用通知是否发送。

## 4. 字段归属规则

未来字段必须按责任归属分层，避免外部事实源越界控制成长报告内容。

### 4.1 外部事实源字段

以下字段可来自 `ClassStudentScheduleSnapshot` 或未来等价的外部事实源：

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

字段责任：

- `className` / `classType`：提供班级名称和班级类型上下文。
- `studentName` / `studentAge`：提供学生识别和年龄参考。
- `teacherName`：提供任课老师上下文。
- `weekday` / `startTime` / `endTime`：提供固定上课时间展示。
- `campus`：只作为外部地点参考，不做本地教室冲突管理。
- `classStatus` / `studentStatus` / `scheduleStatus`：只用于候选过滤和人工确认。
- `guardianName` / `guardianContact`：只作为外部事实源存在，不进入 `TrainingRecord` 主录入界面，不进入家长报告默认内容，不进入权限或家长端。

### 4.2 TrainingRecord 老师手填字段

以下字段仍由老师根据当堂课堂情况手填或选择：

```text
课堂内容
完成状况
表现观察
表达行为
五维评分
老师专业观察
下节课目标
家长建议
```

这些字段属于少儿拉丁成长反馈差异化内容，不应由 CSV / Google Sheets 自动决定。

### 4.3 可自动预填但允许老师改的字段

以下字段未来可以由外部事实源预填，但老师应能人工修正：

```text
studentName
className
teacherName
weekday
startTime
endTime
```

预填只用于减少重复录入，不能替代老师确认。若外部事实源与真实课堂不一致，老师现场判断优先。

### 4.4 不应由外部事实源控制的字段

以下字段不得由 CSV / Google Sheets 决定：

```text
成长报告文案
五维评分
课堂表现判断
老师观察
家长沟通内容
图片化成长报告内容
```

这些内容必须来自老师当堂观察、`TrainingRecord` 当前成长反馈逻辑和老师最终确认。外部事实源不能直接生成或覆盖家长报告内容。

## 5. 只读字段与老师可编辑字段

未来外部事实源字段进入 `TrainingRecord` 时，默认应作为只读上下文或预填辅助，而不是直接变成不可质疑的业务状态。

| 字段类型 | 处理规则 |
|---|---|
| 外部事实源字段 | 默认作为只读上下文或预填辅助 |
| 学生 / 班级 / 老师 / 时间字段 | 可预填，但老师必须能人工修正 |
| 老师课堂判断类字段 | 必须可编辑，由老师最终确认 |
| 家长报告内容 | 不应被外部事实源自动决定 |
| `guardianContact`、收费、课包、权限类信息 | 不应出现在 `TrainingRecord` 主录入界面 |

边界原则：

1. 外部事实源帮助老师少找、少填、少确认。
2. 老师课堂判断类字段必须可编辑。
3. 家长报告文案和图片化成长报告内容不由外部事实源生成。
4. 家长联系方式、收费、课包、权限信息不进入成长报告主录入界面。

## 6. TrainingRecord 读取目标

未来 `TrainingRecord` 读取外部事实源的目标不是替代成熟教务系统，而是减少老师真实课堂录入负担。

预期读取目标：

| 目标 | 说明 |
|---|---|
| 学生选择更快 | 老师打开成长报告时能更快找到当前班级和学生 |
| 班级上下文更清楚 | 报告中能显示学生所在班级 |
| 固定上课时间更稳定 | 不再依赖临时手工判断或记录时间混用 |
| 动作模板更贴近课堂 | 可根据舞种和级别提供未来默认模板参考 |
| 停课 / 退班学生不干扰 | 默认过滤不应出现在课堂记录里的学生 |
| 事实源异常不阻断 | 外部数据缺失时仍能手动完成成长反馈 |

`TrainingRecord` 仍然是成长反馈入口，不是教务后台、考勤系统、收费系统或家长端。

## 7. 可读取字段边界

未来可从 `ClassStudentScheduleSnapshot` 读取以下字段。

| 字段 | 读取目的 | 进入位置 | 是否必需 |
|---|---|---|---|
| `className` | 显示所在班级 | 班级上下文、报告上下文 | 是 |
| `classType` | 提供班级类型和未来模板参考 | 未来动作 / 表达 / 节奏模板参考 | 是 |
| `studentName` | 显示成长报告对象 | 学生选择器、报告上下文 | 是 |
| `studentAge` | 提供年龄参考 | 老师侧辅助上下文 | 否 |
| `teacherName` | 显示或校验任课老师 | 老师上下文 | 是 |
| `weekday` | 显示固定上课星期 | 固定上课时间展示 | 是 |
| `startTime` | 显示上课开始时间 | 固定上课时间展示 | 是 |
| `endTime` | 显示上课结束时间 | 固定上课时间展示 | 是 |
| `campus` | 显示外部地点参考 | 老师侧辅助上下文 | 否 |
| `classStatus` | 过滤停用或异常班级 | 班级候选过滤 | 是 |
| `studentStatus` | 过滤在读、试课、停课、退班学生 | 学生列表过滤 | 是 |
| `scheduleStatus` | 过滤无效或暂停课表 | 固定课表候选过滤 | 是 |
| `guardianName` | 只作为外部事实源存在 | 不进入 `TrainingRecord` 主录入界面 | 否 |
| `guardianContact` | 只作为外部事实源存在 | 不进入 `TrainingRecord` 主录入界面 | 否 |

读取边界：

1. 只读取成长反馈上下文所需字段。
2. 不把外部事实源字段写回 `danceClass` 或 `sclass`。
3. 不把外部事实源变成本地正式教务主数据。
4. `guardianName` / `guardianContact` 只允许停留在外部事实源层，不进入默认家长微信文案或图片报告。
5. P1-C-B-11 当前推荐最小字段不包含稳定外部 ID。未来如需稳定外部 ID，应单独规划 `externalStudentId` 字段，不在本轮默认读取边界内。

## 8. 不读取字段边界

未来 `TrainingRecord` 不读取或暂不处理以下字段。

| 字段或内容 | 不读取原因 |
|---|---|
| `guardianContact` | 只作为外部事实源存在，不进入 `TrainingRecord` 主录入界面、权限或家长端 |
| `guardianName` | 可留在外部事实源中，不作为 `TrainingRecord` 必需上下文 |
| 课包类型 | 属于课包和收费，不进入成长反馈系统 |
| 课包 / 剩余课时 | 属于课消和财务，不在本地扣课 |
| 旧 Attendance 数据 | 属于旧考勤参考，不恢复 Attendance 链路 |
| 收费状态 | 不进入成长反馈系统 |
| 请假补课审批 | 不进入成长反馈系统 |
| 转班流程 | 不进入当前读取边界 |
| 家长账号权限 | 不进入当前读取边界 |
| 通用通知记录 | 不进入当前读取边界 |

这些字段可以继续留在成熟教务系统、Google Sheets 或 CSV 中，但不得因为 `TrainingRecord` 读取外部事实源而进入本地自研系统。

## 9. 未来读取流程草案

以下只是未来流程边界，不是当前实现。

```text
外部事实源快照
→ 读取班级-学员-固定课表字段
→ 生成 TrainingRecord 可用的学生候选上下文
→ 老师选择学生
→ TrainingRecord 使用班级 / 时间 / 舞种 / 级别作为上下文
→ 老师继续完成成长反馈
```

流程约束：

- 外部事实源只提供候选上下文。
- 老师仍是最终确认者。
- 成长反馈内容仍由 `TrainingRecord` 当前主链路生成。
- 外部事实源不回写成长反馈结果。
- 外部事实源不触发收费、课包、考勤、通知或权限逻辑。

## 10. 页面进入方式边界

未来如果进入实现，`TrainingRecord` 可以支持以下进入方式。P1-C-B-12 只规划边界，不实现页面路径。

| 方式 | 说明 | 边界 |
|---|---|---|
| 方式 A：老师从班级 / 固定课表上下文进入 `TrainingRecord` | 老师先看到某个班级或当天固定课表，再进入成长报告 | 外部事实源只提供班级、学生和时间上下文 |
| 方式 B：老师直接进入 `TrainingRecord` 后选择班级和学生 | 老师从成长报告入口进入，再选择班级、学生和固定上课时间 | 选择器可被外部事实源辅助，但老师可人工修正 |
| 方式 C：外部事实源不可用时，老师手动输入学生和班级 | 当 CSV / Google Sheets 缺失或异常时继续录入 | 成长反馈主链路不能被外部事实源阻断 |

明确边界：

- `TrainingRecord` 不从旧 Attendance / Take Attendance 页面继承状态。
- `TrainingRecord` 不要求先点名才能生成成长反馈。
- `TrainingRecord` 不把考勤结果作为成长报告生成前置条件。
- `TrainingRecord` 不把固定课表绑定回旧 `sclass` / `danceClass` / Attendance 体系。

## 11. 不再使用旧 Attendance / Take Attendance 链路的说明

P1-C-B-12 不恢复旧 Attendance / Take Attendance 链路。

必须明确：

- 不修旧考勤页面。
- 不让 `TrainingRecord` 依赖 Attendance 数据。
- 不让 `TrainingRecord` 依赖 Take Attendance 状态。
- 不把固定上课时间绑定到旧 `sclass` / `danceClass` / Attendance 体系。
- 不通过旧考勤结果判断是否可以生成成长报告。
- 不把 Attendance 作为外部事实源读取的前置步骤。

旧 Attendance / Take Attendance 可以继续作为旧系统遗留页面存在，但不作为少儿拉丁成长反馈闭环的上游事实源。未来若需要考勤、请假、补课或课消，应由成熟教务体系或单独规划承接，而不是在 P1-C-B-12 中恢复旧链路。

## 12. 数据缺失与异常 fallback

未来外部事实源异常时，必须保证成长反馈主链路可用。

| 异常情况 | 建议 fallback |
|---|---|
| 外部文件不存在 | 显示人工选择 / 输入路径，不阻断成长报告 |
| 外部数据为空 | 允许老师手动输入学生姓名和班级 |
| `studentName` 缺失 | 该行不能作为自动候选，提示人工核对 |
| `className` 缺失 | 学生仍可选，但班级显示为“未维护班级” |
| `weekday` / `startTime` / `endTime` 缺失 | 固定时间显示为“未维护固定课表” |
| `studentStatus` 缺失 | 不自动隐藏，进入人工确认 |
| `studentStatus` 为 `停课` / `退班` | 默认不出现在当前课堂候选中，但允许人工查找 |
| `scheduleStatus` 为无效或暂停 | 默认不出现在当前固定课表候选中，但允许人工查找 |
| 同名学生存在 | 优先通过 `className`、`teacherName`、`weekday`、`startTime`、`endTime` 辅助区分 |
| 同一学生多班级 | 按每行一个班级显示多个候选 |
| 字段格式不统一 | 不自动修复，提示未来人工清理规则 |

核心原则：

```text
外部事实源增强效率，但不能成为课堂记录阻断点。
```

## 13. 老师侧展示边界

未来如果进入实现，老师侧最多应看到成长反馈需要的轻量上下文：

- 学生姓名。
- 昵称。
- 班级名称。
- 舞种。
- 班级级别。
- 任课老师。
- 固定上课时间。
- 学员状态。
- 老师侧备注。

不应在 `TrainingRecord` 主录入界面展示或处理：

- 家长手机号。
- 家长微信。
- 剩余课时。
- 课包价格。
- 收费状态。
- 财务备注。
- 请假补课审批。
- 权限状态。

原因是 `TrainingRecord` 的第一目标是老师课后快速完成成长反馈，而不是承接完整教务运营。

## 14. 数据刷新与时效边界

本轮不实现刷新机制，但未来规划时应遵守以下原则：

- 外部事实源可以是手动上传、手动复制、CSV 导入或 Google Sheets 同步。
- 数据刷新不应发生在老师提交成长报告的关键路径中。
- 如果刷新失败，应继续使用上一次可用快照或人工 fallback。
- 任何自动刷新都必须有明确失败提示和人工恢复路径。
- 不应因为外部事实源短期不可用而阻断课堂记录。

当前不决定具体刷新方式，不选择 API，不选择缓存策略，不设计数据库表。

## 15. 验收标准草案

未来如果进入实现前，应先单独建立验收标准。P1-C-B-12 只记录草案：

| 验收点 | 标准 |
|---|---|
| 字段边界 | 只读取成长反馈上下文字段 |
| 主链路可用性 | 外部事实源异常时仍能完成成长报告 |
| 老师效率 | 外部事实源存在时减少找学生和确认课表的时间 |
| 家长隐私 | 不把手机号、微信、家长账号信息带入 `TrainingRecord` 主界面 |
| 通用教务边界 | 不触发收费、课包、考勤、请假补课、权限逻辑 |
| 数据一致性 | 同名学生可用 `className`、`teacherName`、`weekday`、`startTime`、`endTime` 辅助区分 |

这些验收标准必须在未来实现任务前细化，不得边写代码边补标准。

## 16. 禁止实现范围

本轮明确不做：

- 不写 CSV parser。
- 不接 Google Sheets API。
- 不写 API / Webhook / Zapier / Make 同步。
- 不创建导入页面。
- 不改 `TrainingRecord`。
- 不改前端。
- 不改 `danceClass` schema。
- 不改 `sclass`。
- 不改 Attendance。
- 不改 Take Attendance。
- 不改后端 API。
- 不改 schema。
- 不改 package。
- 不做数据库迁移。
- 不创建真实 CSV 文件。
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
PHASE2_P1CB12_TRAINING_RECORD_EXTERNAL_FACT_SOURCE_BOUNDARY_PLAN.md
```

## 17. P1-C-B-13 建议方向

P1-C-B-13 仍应优先停留在规划或人工验收标准层，建议方向：

1. `P1-C-B-13 CSV / Google Sheets 样例数据人工验收标准`
   - 检查非程序员老师是否能独立理解和维护样例表。
   - 检查字段命名、必填项、状态枚举和时间格式是否足够清楚。
   - 不写导入器，不改代码。

2. `P1-C-B-13 外部事实源读取实现前验收清单`
   - 在任何实现前列出必须满足的字段、fallback、隐私和主链路可用性标准。
   - 不进入前端、后端、API、schema 或 parser 实现。

P1-C-B-13 不得直接进入代码实现。任何真正读取 CSV、Google Sheets、API 或外部 SaaS 的任务，都必须先单独确认实现范围和验收标准。
