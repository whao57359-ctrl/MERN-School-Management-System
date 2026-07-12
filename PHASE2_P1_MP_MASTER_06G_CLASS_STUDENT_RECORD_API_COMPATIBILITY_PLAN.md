# P1-MP-MASTER-06G 班级课后记录 + 学生个人反馈数据模型与 API 兼容 Plan

## 1. 任务结论

后续实现不得在现有逐学生 `StudentProgress` 表单上继续叠加班级共性输入。目标模型固定为：

```text
班级共性录一次
→ 学生记录关联班级记录并保存内容快照
→ 老师只补学生个人观察
→ 系统生成建议草稿
→ 老师确认和修改
```

兼容策略采用“扩展现有模型、保留旧字段、服务端统一输出”的渐进方式，不新建平行数据库集合，不批量迁移历史数据，不让原生端直接解释旧字段差异。

## 2. 事实基线

当前已有两类持久化对象：

- `ClassSessionReport`：按班级、老师、日期保存班级文案草稿和生成文本。
- `StudentProgress`：按学生保存出勤、五维评分、动作、个人观察、建议卡和成长反馈。

当前缺口：

- 班级记录没有结构化舞种、动作、音乐速度、体能项目和准确的班级观察字段。
- 学生记录没有班级记录关联和继承快照。
- 五维评分没有区分系统建议值与老师确认值。
- 整条学生反馈没有独立的 draft / confirmed / saved 状态。
- 家长文案接口不读取班级记录、学生记录或拉丁舞知识库，只是白名单文本草稿器。

## 3. 班级记录兼容契约

继续使用 `ClassSessionReport` 集合，API 层将其规范化为 `classLessonRecord`。

| 目标字段 | 持久化方案 | 旧数据读取回退 | 写入规则 |
|---|---|---|---|
| `id` | 现有 `_id` | 无 | 服务端生成 |
| `classId` | 现有 `danceClass` | 无 | 必须属于 JWT 老师 |
| `lessonDate` | 现有 `reportDate` | 无 | `YYYY-MM-DD` |
| `teacherId` | 现有 `teacher` | 无 | 仅由 `req.user` 派生 |
| `schoolId` | 现有 `school` | 无 | 仅由班级派生 |
| `danceTypes` | 新增字符串数组 | 从 `draft.trainingContent` 不做自动结构化猜测，返回空数组 | 过滤空值、去重、限制数量与长度 |
| `actions` | 新增结构化快照数组 | 返回空数组 | 保存稳定 ID（存在时）及显示名称快照 |
| `trainingFocus` | 新增字符串 | 回退 `draft.nextFocus`，再回退 `draft.trainingContent` | 新写入只写新字段 |
| `musicSpeed` | 新增字符串 | 空字符串 | 规范化文本，不推测 BPM |
| `fitnessItems` | 新增字符串数组 | 空数组 | 过滤空值、去重 |
| `classObservationText` | 新增字符串 | 回退 `draft.progressPoint`，再回退 `draft.teacherNote` | 新写入只写新字段 |
| `classGroupCopy` | 新增字符串或规范输出别名 | 回退 `generatedText` | 第一阶段可双写 `classGroupCopy` 与 `generatedText` 保持 H5 兼容 |
| `status` | 复用现有 `status` | `completed` | 06H 暂不扩展状态枚举 |
| `completedAt` | 复用现有字段 | 无 | 服务端生成 |

### 3.1 `actions` 快照

建议结构：

```js
{
  actionId: ObjectId | null,
  name: String,
  danceType: String,
  category: String
}
```

规则：

- `name` 必须保存，避免动作库后续改名导致历史课堂内容消失。
- `actionId` 可空，兼容老师自定义项目。
- 不把前端 localStorage 中的临时 ID 当作可信数据库 ID。

### 3.2 一节具体课程的唯一性

现有唯一索引：

```text
danceClass + teacher + reportDate
```

它只能表达“同一班级同一天一条记录”，无法表达同一天同班多节课。兼容方案：

1. 06H 暂时保留旧索引，避免未经迁移改变线上行为。
2. 新增可选 `lessonKey` 字段，规范格式优先使用可靠课表/快照 ID；没有可靠 ID 时为空。
3. 06H 不立即把唯一索引切换为包含 `lessonKey`，因为旧数据大量为空会产生兼容歧义。
4. 在后续独立迁移任务中统计同班同日多课事实，再决定新索引与历史回填。

因此 06H 的验收范围只承诺“现有同班同日单记录语义不回归”，不宣称已解决同日多课。

### 3.3 旧 `draft.*` 策略

- 保留 Schema 和读取回退，保证 H5 与历史数据可用。
- 原生新写入不再把新结构压回 `draft.trainingContent/progressPoint/nextFocus/teacherNote`。
- `classGroupCopy` 第一阶段允许双写 `generatedText`，其余新字段不双写旧 `draft.*`。
- 删除旧字段必须另开迁移任务，06H 不删除。

## 4. 学生记录兼容契约

继续使用 `StudentProgress` 集合，API 层将其规范化为 `studentLessonRecord`。

| 目标字段 | 持久化方案 | 旧数据读取回退 | 写入规则 |
|---|---|---|---|
| `id` | 现有 `_id` | 无 | 服务端生成 |
| `studentId` | 现有 `student` | 无 | 必须属于目标班级 |
| `classId` | 现有 `danceClass` | 无 | 必须属于 JWT 老师 |
| `classLessonRecordId` | 新增可选 ObjectId | 历史记录为空 | 服务端验证关联记录的班级、老师、学校一致 |
| `inheritedLessonContent` | 新增快照对象 | 从 `growthFeedback.trainingContent` 和 `actions` 形成“legacy”只读兼容视图 | 创建时由服务端从关联班级记录生成，页面不得提交任意快照覆盖 |
| `teacherObservationText` | 复用同名字段 | 无 | 老师可编辑文本 |
| `currentBlocker` | 复用 `internalAdviceCard.currentBlocker` | 无 | 老师确认后保存 |
| `nextLessonFocus` | 复用 `internalAdviceCard.nextLessonFocus` | 回退 `growthFeedback.nextGoal` | 老师确认后保存 |
| `parentWechatCopy` | 新增规范字段或输出别名 | 回退 `growthFeedback.parentMessage` | 第一阶段双写旧字段保持 H5 兼容 |
| `ratingSuggestions` | 新增五维建议对象 | 历史记录为空 | 仅表示建议，不覆盖最终 `scores` |
| `scores` | 复用现有五维字段 | 无 | 继续表示老师确认后的最终值 |
| `growthImageData` | 06J 不持久化 | 空 | 留给独立成长图片任务 |
| `saveStatus` | 新增枚举 | 有持久化记录默认规范化为 `saved` | 第一阶段 `draft / confirmed / saved` |

### 4.1 继承快照

建议结构：

```js
{
  source: "classLessonRecord" | "legacy",
  classLessonRecordId: ObjectId | null,
  lessonDate: String,
  danceTypes: [String],
  actions: [{ actionId, name, danceType, category }],
  trainingFocus: String,
  musicSpeed: String,
  fitnessItems: [String],
  classObservationText: String
}
```

规则：

- 创建学生记录时由服务端读取已验证的班级记录并生成快照。
- 后续班级记录修改不自动覆盖已保存学生记录。
- 页面只提交 `classLessonRecordId`，不得提交可信 `teacherId/schoolId`，也不得覆盖服务端快照。
- 没有关联记录的历史数据返回 `source=legacy`，但不得伪造班级共性来源。

### 4.2 五维建议与确认值

- `ratingSuggestions` 是系统草稿，可包含五维值、依据摘要和生成来源。
- `scores` 仍是老师确认后的最终记录。
- 系统建议不能自动写入 `scores`；必须由老师确认或修改。
- 缺课/请假继续遵循不评价五维的既有规则，建议层不得生成虚假分数。

### 4.3 保存状态

- `draft`：草稿已形成，尚未由老师确认。
- `confirmed`：老师确认建议、文案和个人观察，但尚未完成最终保存动作。
- `saved`：完整记录已持久化。

`internalAdviceCard.status` 只表示内部建议卡状态，不能替代整条记录的 `saveStatus`。

## 5. API 复用与扩展

### 5.1 可扩展

| 路由 | 计划 |
|---|---|
| `GET /Teacher/ClassSessionReports/:teacherId` | 保留路由兼容；响应增加规范化 `classLessonRecord` 字段，继续忽略 URL 伪造身份 |
| `PUT /Teacher/ClassSessionReport` | 06H 扩展接收班级新字段；JWT 老师和班级归属校验保持 |
| `POST /ProgressCreate` | 06J 扩展可选 `classLessonRecordId`；服务端验证关联并生成快照 |
| `GET /Teacher/DanceClass/:classId/StudentProgress` | 规范化返回关联、快照、建议、文案和状态 |
| `GET /Teacher/StudentProgress` | 同步规范化输出，保持只查本人班级 |
| `PATCH /Progress/:id/InternalAdviceCard` | 保留兼容；原生第一版只展示并提交两项核心字段 |
| `POST /Teacher/ParentFeedbackDraft` | 保留为兼容草稿器；未来生成层可在服务端准备可信上下文后调用其 service，不让页面拼接可信关联 |

### 5.2 原生禁止使用

- `GET /Progress/Student/:studentId`：没有老师到学生归属验证。
- 无鉴权班级详情接口。
- 页面传入 teacher、school、adminID 并要求服务端信任的任何调用方式。
- 用 H5 localStorage/state 作为班级记录正式来源。

### 5.3 暂不新增独立 REST 资源名

06H/06J 优先扩展现有路由，减少 H5 回归面。是否新增 `/Teacher/ClassLessonRecords` 与 `/Teacher/StudentLessonRecords`，应在现有兼容实现稳定后单独决策，不能在 06G 中假定完成。

## 6. 权限与可信字段

每次老师端写入必须执行：

1. 从 JWT 取得老师 ID。
2. 查询目标班级并验证 `danceClass.teacher === JWT teacher`。
3. 从班级派生 school。
4. 学生写入时验证学生属于目标班级，且学校一致。
5. 存在 `classLessonRecordId` 时，验证记录存在，并且班级、老师、学校与目标学生记录一致。
6. 忽略或拒绝 body 中的 teacher、school、adminID 和继承快照覆盖。

建议错误语义：

| 状态 | 场景 |
|---|---|
| 400 | ID/日期/字段格式非法，关联字段不完整 |
| 401 | JWT 缺失、失效或无法解析老师身份 |
| 403 | 非本人班级、跨班学生、跨校或伪造关联记录 |
| 404 | 班级、学生、班级课后记录或学生记录不存在 |
| 409 | 唯一约束冲突、重复创建或并发保存冲突 |
| 500 | 未预期服务端错误；不得泄露内部配置或密钥 |

## 7. 历史兼容与读取降级

- 不批量迁移现有 MongoDB 数据。
- 新增字段全部允许旧记录缺失。
- 控制器统一规范化输出，页面不直接判断旧 Schema 版本。
- 历史班级记录通过 `draft.*` 和 `generatedText` 回退。
- 历史学生记录通过现有 `actions/growthFeedback/internalAdviceCard/scores` 回退。
- 无 `classLessonRecordId` 时明确返回空关联与 `legacy` 来源，不虚构继承关系。
- H5 继续读取旧字段；需要双写的只有 `classGroupCopy/generatedText` 与 `parentWechatCopy/growthFeedback.parentMessage`。
- 任何删除旧字段、改唯一索引或历史回填都必须另开迁移任务并单独备份、验证和授权。

## 8. 06H 实施边界

任务：班级课后记录后端最小契约。

限定 4 个文件：

- `CURRENT-TASK.md`
- `backend/models/classSessionReportSchema.js`
- `backend/controllers/classSessionReport-controller.js`
- 新增 `backend/scripts/testClassLessonRecordOwnership.js`

最小测试：

- JWT 老师只能读写本人班级。
- teacher/school 由服务端派生，body 伪造无效。
- 新字段规范化、空值、去重和长度边界。
- 旧 `draft.*` / `generatedText` 记录规范化读取。
- `classGroupCopy` 双写兼容。
- 同班同日 upsert 不重复创建；并明确同日多课仍未解决。

06H 不修改 route.js：沿用既有路由。若实现时证明必须新增路由，必须停止并重新确认文件范围。

## 9. 06J 实施边界

任务：学生记录关联、继承快照与确认状态后端契约。

限定 4 个文件：

- `CURRENT-TASK.md`
- `backend/models/studentProgressSchema.js`
- `backend/controllers/studentProgress-controller.js`
- 新增 `backend/scripts/testStudentLessonRecordContract.js`

最小测试：

- 只能关联本人班级的班级课后记录。
- 跨班、跨校、其他老师记录和伪造 ID 返回准确 403/404。
- 快照由服务端生成，body 覆盖无效。
- 历史记录规范化为 legacy，不丢失旧家长文案和建议卡。
- `ratingSuggestions` 不自动覆盖最终 `scores`。
- `parentWechatCopy` 与旧 `growthFeedback.parentMessage` 双写兼容。
- `saveStatus` 与 `internalAdviceCard.status` 独立。

06J 不修改 route.js：沿用既有 Progress 路由。需要新路由时同样停止并重新确认。

## 10. 授权闸门

以下动作彼此独立，不因计划验收自动授权：

- 06H 后端实现。
- 06H 测试脚本执行（只允许本地 mock/隔离测试；真实数据库另行确认）。
- staging backend 重启。
- staging 班级记录写入。
- 06I 原生页面实现。
- 06J 后端实现。
- staging 学生反馈写入。
- commit、tag、push、体验版上传和上线。

## 11. 06G 验收结论边界

本计划验收后，只能确认字段、权限、兼容和后续文件范围已经定义。不能宣称：

- 后端已经支持新契约；
- 历史数据已经迁移；
- 原生页面已经接入；
- 拉丁舞知识库已经参与生成；
- 家长文案或成长图片闭环已经完成。
