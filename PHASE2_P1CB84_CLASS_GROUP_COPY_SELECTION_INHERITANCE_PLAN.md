# P1-C-B-84 班级群文案点选内容继承 Plan（docs-only）

## 1. 本轮边界

- 本轮为 `P1-C-B-84` 计划，不改功能。
- 不改 frontend/backend/API/schema/model/package。
- 不实现按钮。
- 不实现内容继承。
- 不修改 AI prompt。
- 不进入 `P1-C-B-85`。

## 2. 用户需求原文

在班级群文案里加入按钮，点选内容继承到班级每个小朋友的课后评价里。

## 3. 人话目标

- 老师先在班级群文案区域选择“本节课全班共同学习的内容”。
- 这些内容不用每个孩子重复填写。
- 老师进入每个小朋友的课后评价时，系统自动带入这些班级共性内容。
- 老师再补充每个孩子的个人表现。

## 4. 推荐产品流程（必须按此核对）

老师进入 TeacherClassDetails
↓
打开班级群文案区域
↓
点选本节课公共课堂内容
↓
系统临时保存为“本节课班级公共内容”
↓
老师进入某个学生 TrainingRecord
↓
TrainingRecord 自动带入这些公共内容
↓
老师根据该学生表现增删/补充
↓
提交该学生课后评价

### 人话解释

班级共性内容只选一次，每个孩子不用重复填。

## 5. 关键问题设计与本轮结论

1. 班级公共内容保存在哪里？
   - 本轮结论：`P1-C-B-84A` 使用前端态临时存储（优先 `route state`；必要时 `sessionStorage`/`localStorage` 做回退）。
   - 不写后端、不过度改 schema。

2. 从 TeacherClassDetails 到 TrainingRecord 如何传递？
   - 本轮结论：通过导航参数传递。
   - TeacherClassDetails 在跳转到 TrainingRecord 时将“公共内容”附带到 `navigate(..., { state: { ... } })`。
   - TrainingRecord 在组件初始化时优先读取 `location.state`。
   - 如需覆盖页面刷新场景，可使用统一 key（如 `${classId}-${lessonDate}`）读写 `sessionStorage/localStorage`。

3. 老师进入不同学生评价时，是否默认继承同一份公共内容？
   - 本轮结论：默认继承同一份（同一班级 + 同一节课上下文）。
   - 需要在学生切换时复用当前上下文而非按学生维度重置。

4. 学生个人评价里是否允许删除/调整继承内容？
   - 本轮结论：允许。
   - 共性内容只做“初始默认值”，个人评价界面可在原有交互上允许勾选去掉或补充，保持个人化。

5. 如果老师返回班级群文案重新修改公共内容，已填写学生是否受影响？
   - 本轮结论：
     - 未提交/未保存草稿的学生：打开时应按最新公共内容默认带入。
     - 已提交已保存的学生：不自动回写（避免历史点评被改写）。
     - 已打开但未提交窗口中的学生：在本会话内可根据最新上下文提示“已更新公共内容，是否同步到本页”。

6. 页面刷新后是否需要保留？
   - 本轮结论：需要“尽量保留”但不做长期保证。
   - `P1-C-B-84A` 目标是先解决重复点选，允许刷新丢失作为已知限制；通过 `sessionStorage` 可保留短时会话体验。

7. 是否需要后端持久化？
   - 本轮结论：目前不需要。
   - 持久化会进入 `P1-C-B-84B/84C` 的实现范围，先保留为后续阶段决策。

## 6. 推荐分阶段方案（仅计划，不实现）

### P1-C-B-84A：最小前端态方案

目标：仅用前端状态解决“班级共性内容重复填写”。

流程：
- TeacherClassDetails 选择公共内容
- 通过 route state / localStorage / sessionStorage 传给 TrainingRecord
- TrainingRecord 默认选中这些内容

优点：
- 不改后端
- 不改 schema
- 风险低
- 适合先手机验收

限制：
- 刷新/换设备可能丢失
- 不是长期稳定方案

### P1-C-B-84B：课次草稿方案

目标：把班级本节课公共内容保存成课次草稿。

流程：
- TrainingRecord 按 classId + lessonDate 读取公共内容

优点：
- 更稳定
- 同一节课多个学生都能复用
- 后续可给 Admin 查看

限制：
- 可能需要新增 API 或扩展现有保存结构
- 实现前必须再做 Plan

### P1-C-B-84C：正式 LessonSnapshot / LessonSession 方案

目标：把一节课建模成 LessonSession。

流程：
- 班级群文案、学生课后评价、Admin 审阅都挂到同一节课下面

优点：
- 长期结构最清晰
- 支持 Admin 审阅
- 支持单节课图表

限制：
- 范围较大
- 不适合当前直接做

## 7. 推荐第一阶段实现方向

第一阶段建议采用 `P1-C-B-84A：最小前端态方案`。

原因：
- 当前目标是先解决老师重复点选的问题，不应马上改后端/schema。
- 与既有主线 `TeacherClassDetails -> TrainingRecord` 一致，可快速验收交互是否成立。

注意：
- 如果后续要支持 Admin 查看某节课全部评价、单节课图表、跨设备保留，则必须升级到 LessonSession / 后端持久化方案（`P1-C-B-84B` 或 `P1-C-B-84C`）。

## 8. 与后续任务关系

- `P1-C-B-85`：基于本 Plan 做最小实现。
- `P1-C-B-86`：AI 文案再利用这些点选内容生成自然微信文案。
- `P1-C-B-87`：再处理“还需要加强的地方”到“下节课小目标”的选项联动。
- `P1-C-B-88`：再处理 `+` 号自定义选项。
- `P1-C-B-89/90`：Admin 审阅闭环可能需要 `LessonSession` 方案支持。

## 9. 禁止事项（本轮不做）

- 禁止本轮修改 TeacherClassDetails.js
- 禁止本轮修改 TrainingRecord.js
- 禁止本轮新增按钮
- 禁止本轮实现内容继承
- 禁止本轮新增 API
- 禁止本轮修改 schema/model
- 禁止本轮修改 AI prompt
- 禁止本轮修改本地拉丁舞动作知识库
- 禁止本轮做 `+` 号自定义选项
- 禁止本轮做 Admin 审阅入口

## 10. 附：当前文件读取说明（便于验收）

本轮为计划文档，已只读查看：
- `frontend/src/pages/teacher/TeacherClassDetails.js`
- `frontend/src/pages/teacher/TrainingRecord.js`

基于当前实现现状（仅阅读）可观察到：
- `TeacherClassDetails` 已存在“班级群文案”及课后文案草稿能力与文案复制链路。
- `TrainingRecord` 已有课程内容预设项（`COURSE_CONTENT_PRESETS`）与家长文案/评价展示结构，后续最小方案可接续到“默认预选”策略。
