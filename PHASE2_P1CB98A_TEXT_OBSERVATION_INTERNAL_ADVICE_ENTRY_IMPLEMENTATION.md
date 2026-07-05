# P1-C-B-98A 实现说明

## 1. 实现目标

本轮在 `Teacher TrainingRecord` 页面落地“老师课后观察 + 教师内部建议卡草稿”最小可用闭环：

- 新增教师课后观察文本输入：`teacherObservationText`
- 保存时与课后反馈一并提交
- 页面刷新后可回显
- 根据输入与现有反馈字段生成教师内部建议卡草稿（前端展示）

## 2. 本轮改动文件

1. `frontend/src/pages/teacher/TrainingRecord.js`
2. `backend/models/studentProgressSchema.js`
3. `backend/controllers/studentProgress-controller.js`

## 3. 改动细节

### 3.1 前端（TrainingRecord）

- 新增状态：`teacherObservationText`
- 新增输入区（文本域）：
  - 标签：`老师课后观察（用于教师内部建议卡）`
  - 允许多行输入，长度上限建议 800 字符
- 提交逻辑更新：
  - 在 `createProgress` 请求体中携带 `teacherObservationText`
- 回放逻辑更新：
  - 查看历史记录恢复时读取 `record.teacherObservationText`
  - 切换学生时清空该字段
- 列表摘要回显：
  - 优先显示 `teacherObservationText`（如存在）
- 新增草稿计算逻辑：
  - `buildInternalAdviceDraft()` 按“老师观察 + 当前选择项/反馈”生成四块草稿字段：
    - 本节观察
    - 当前卡点
    - 下节课重点
    - 老师备注
- 新增“教师内部建议卡（草稿）”展示卡片（`OutputRow`）
  - 与现有家长文案预览共存
  - 不调用 AI

### 3.2 后端

#### 3.2.1 模型

- `backend/models/studentProgressSchema.js`
  - 新增字段 `teacherObservationText: { type: String, default: '' }`

#### 3.2.2 创建与列表

- `backend/controllers/studentProgress-controller.js`
  - `progressCreate`：接收并保存 `teacherObservationText`
  - `normalizeProgressRecord`：返回 `teacherObservationText`，保证前端刷新后可回显

## 4. 未做内容（本轮范围外）

- 未接入 AI 提取/结构化模型
- 未持久化 `internalAdviceDraft`（仅前端草稿展示）
- 未改动 `scores / growthFeedback / AI 家长文案` 现有链路语义

## 5. staging 验收建议

- 使用 staging 账号登录 `https://dance-2026-staging.vip.cpolar.cn/`
- 进入老师课后评价页面
- 选择学员后填写以下内容并提交：
  - 老师课后观察文本
  - 评分与课堂反馈（若未缺课）
- 提交成功后刷新页面，确认以下项：
  - 观察文本自动回显
  - “教师内部建议卡（草稿）”可见并包含“四栏”字段
  - 现有家长文案区域依旧可见、可编辑

## 6. 验证与风险说明

- 验证范围：本轮仅做前后端最小闭环实现，未触碰 production 发布与数据库切换流程。
- 风险点：
  - 现有建议卡草稿为算法化展示，不是人工确认后的最终结构化内容；如需“确认落库”流程需下一步任务定义。
