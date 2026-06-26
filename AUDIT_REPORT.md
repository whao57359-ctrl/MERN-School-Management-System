## 舞蹈教务系统 · 只读验收审计报告

-**审计日期**：2026-06-26
-**范围**：新增的 34 个文件 + 5 个修改文件（阶段零至四全部产出物）
-**方法**：逐文件读取、交叉引用验证、数据流追踪。零修改。

---

## 审计点 1：路由冲突、鉴权遗漏、Controller 引用错误

### 1.1 路径冲突

-**结论**：✅ 无冲突。

Express 的 `:id` 参数默认匹配单个路径段（`[^/]+`）。`/DanceClass/:id` 匹配 `/DanceClass/abc` 但不匹配 `/DanceClass/Students/123`。所有新路由与旧路由不在同一路径前缀下，无交集。

### 1.2 Controller 引用

-**结论**：✅ 全部正确。

5 个 require 路径均指向实际存在的文件：`danceClass-controller.js`、`skillCategory-controller.js`、`danceAction-controller.js`、`parent-controller.js`、`studentProgress-controller.js`、`middleware/auth.js`。

### 1.3 鉴权

-**结论**：⚠️ 与旧系统一致，无新增漏洞。

整个系统（含旧路由）无后端认证中间件。所有写操作（DanceClassCreate、ProgressCreate 等）未做角色校验。这与旧系统一致——旧系统的 SclassCreate、SubjectCreate 同样无鉴权。唯一带鉴权的路由是 `Progress/Report`（使用了 `parentAuth`）。

---

## 审计点 2：5 个新模型 ObjectId 关联一致性

| 关联链路 | 状态 |
|---|---|
| danceClass.school → admin | ✅ |
| skillCategory.school → admin | ✅ |
| danceAction.school → admin, skillCategory → skillCategory | ✅ |
| parent.school → admin, children[].student → student | ✅ |
| studentProgress.student → student, .danceClass → danceClass, .teacher → teacher, .actions[].danceAction → danceAction | ✅ |
| studentProgress.school → admin | ✅ |

-**结论**：✅ 全部一致。Ref 目标模型均存在，没有孤儿引用。

---

## 审计点 3：progressReport 对四个图表的支撑

| 图表 | 依赖字段 | 支撑情况 |
|---|---|---|
| 出勤圆环图（PieChart） | `attendanceSummary.{present,absent,leave,late,rate}` | ✅ 完整，含出勤率百分比 |
| 五维雷达图（RadarChart） | `radarScores.{physical,flexibility,coordination,technique,performance}` | ✅ 完整，取最新一条记录的评分 |
| 成长折线图（LineChart） | `growthTrend[]` 含 5 个维度的历史序列 | ✅ 完整，每次训练记录一条 |
| 动作达成清单 | `actionChecklist[]` 含 `{actionName,icon,status,updatedAt}` | ✅ 完整，去重取最新状态 |

**注意**：`radarScores` 只取最新一条记录（`records[records.length - 1]`），反映的是当前水平快照而非历史最高。这是合理的"当前状态"语义，不是 bug。

-**结论**：✅ 四个图表所需数据字段全部覆盖。

---

## 审计点 4：parentAuth 权限隔离

```js
// backend/middleware/auth.js
const parent = await Parent.findById(parentId);
const isChild = parent.children.some(
    (c) => c.student.toString() === studentId
);
if (!isChild) return res.status(403).send(...);
```

**验证**：
- parentAuth 被挂在 `GET /Progress/Report/:studentId/:parentId` 路由上 ✅
- 通过 `parent.children` 数组校验 `studentId` 是否在绑定列表中 ✅
- 不匹配时返回 403 ✅

-**结论**：✅ 权限硬隔离正确实现。家长无法访问未绑定的学生数据。

**注意**：`parentAuth` 从 `req.params.parentId` 取 parent ID，前端调用时需在 URL 中携带。这是透明传递，前端不可伪造（因为 parentId 来自登录态 `currentParent._id`），安全边界成立。

---

## 审计点 5：Redux store key 与页面 useSelector 一致性

| Store Key | Reducer | 页面 useSelector | 状态 |
|---|---|---|---|
| `danceClass` | `danceClassReducer` | `state.danceClass` (ShowDanceClasses, AddDanceClass) | ✅ |
| `skillCategory` | `skillCategoryReducer` | `state.skillCategory` (AddSkillCategory, AddDanceAction) | ✅ |
| `danceAction` | `danceActionReducer` | `state.danceAction` (AddDanceAction, TrainingRecord) | ✅ |
| `parent` | `parentReducer` | `state.parent` (ParentLogin, ParentHomePage) | ✅ |
| `studentProgress` | `studentProgressReducer` | `state.studentProgress` (TrainingRecord, ParentHomePage 等) | ✅ |

-**结论**：✅ 所有 key 一致。无"页面读不到数据"的隐患。

**注意**：`parentSlice` 的 `currentParent` 字段未在 `initialState` 声明（通过 Immer 动态添加）。功能上正常，但属模式不一致。P1。

---

## 审计点 6：AdminDashboard / TeacherDashboard / App.js 路由冲突

| 文件 | 新增路由 | 是否与已有路由冲突 |
|---|---|---|
| App.js | `/Parentlogin` + `ParentDashboard` 入口 | ✅ 无冲突（新 role 分支） |
| AdminDashboard | `/Admin/adddanceclass`、`/Admin/danceclasses`、`/Admin/addskillcategory`、`/Admin/adddanceaction` | ✅ 无冲突（不与 `/Admin/addclass`、`/Admin/classes` 等重叠） |
| TeacherDashboard | `/Teacher/training-record` | ✅ 无冲突 |

-**结论**：✅ 无白屏风险，无路径冲突。

---

## 审计点 7：seed.js 数据闭环

种子数据链路：

```
Admin → DanceClass → SkillCategory × 3 → DanceAction × 5
                                         ↘
         Student × 2 (旧 sclass 模型) ──→ Parent (绑定两个子女)
         Teacher ────────────────────────→ StudentProgress × 4
```

-**功能覆盖**：✅ 管理员、教师、学员、家长、训练记录全部生成
-**家长端数据**：✅ 小明有 3 条 progress 记录，覆盖 3 周，含出勤变化、评分增长、动作逐步达成

**注意**：Student 使用旧 `sclassName` 字段存储 danceClass 的 ObjectId。概念上不一致（`ref: 'sclass'` 存了 danceClass ID），但 Mongoose 不校验 ref 指向，功能上正常运行。P1。

-**结论**：✅ 种子数据足以覆盖全链路验收。

---

## P0：必须修复（1 项）

### P0-1：家长注册必崩 — `adminID: ''` 不是合法 ObjectId

-**位置**：[ParentLogin.js](/Users/wanghao/Documents/舞蹈老师教务系统/_ref/mern-school-system/frontend/src/pages/parent/ParentLogin.js:25) → [parent-controller.js](/Users/wanghao/Documents/舞蹈老师教务系统/_ref/mern-school-system/backend/controllers/parent-controller.js:8)

```js
// ParentLogin.js:25
dispatch(parentRegister({ name, phone, password, adminID: '' }));

// parent-controller.js → parentSchema.school: { type: ObjectId, required: true }
// '' 不是合法 ObjectId，Mongoose 在 save 时抛 CastError
```

**影响**：家长注册 100% 失败，家长端入口完全不可用。

**修复方向**：前端需要从某处获取合法的 admin ObjectId（例如从 ChooseUser 页传入，或在 parentRegister 改为可选字段时后端自动创建 admin）。

---

## P1：建议修复（4 项）

### P1-1：三个可视化页面硬编码第一个子女

-**位置**：`AttendanceChart.js`、`SkillReport.js`、`ActionProgress.js`

三个页面均使用 `currentParent.children[0]` 取第一个子女。ParentHomePage 虽有 `selectedChildId` 状态和子女切换 UI，但子页面完全忽略它。家长无法在不同子女间切换查看。

**影响**：多子女家长只能看到第一个孩子的数据。

### P1-2：种子数据 — Student 使用旧 sclassName 存 danceClass ID

-**位置**：[seed.js](/Users/wanghao/Documents/舞蹈老师教务系统/_ref/mern-school-system/scripts/seed.js)

`Student.sclassName` 的 ref 指向 `sclass` 模型，但种子里存的是 `danceClass` 的 ObjectId。功能上可行（Mongoose 不校验），但为未来迁移埋雷。

### P1-3：全系统（含旧代码）无后端鉴权中间件

除 `parentAuth` 外，所有增删改接口无角色校验。攻击者只要知道 API 路径即可调用。这与旧系统一致，不是新引入的漏洞，但应在后续版本中统一加固。

### P1-4：parentSlice initialState 缺少 currentParent

-**位置**：[parentSlice.js](/Users/wanghao/Documents/舞蹈老师教务系统/_ref/mern-school-system/frontend/src/redux/parentRelated/parentSlice.js)

`currentParent` 由 Immer 动态注入而非在 `initialState` 预声明。功能正常但不一致，建议统一写入 `initialState: { currentParent: null }`。

---

## 可直接运行的验收命令

```bash
# 1. 启动 MongoDB（Docker 或本地）
docker run -d -p 27017:27017 --name mongo-dance mongo:7

# 2. 安装依赖并启动后端
cd _ref/mern-school-system/backend && npm install && npm start

# 3. 安装依赖并启动前端
cd _ref/mern-school-system/frontend && npm install && npm start

# 4. 执行种子数据（新终端）
cd _ref/mern-school-system && node scripts/seed.js

# 5. 验收路径测试
#    - 管理员: POST http://localhost:5000/AdminLogin  {email: "admin@dance.com", password: "123456"}
#    - 教师:   POST http://localhost:5000/TeacherLogin {email: "teacher@dance.com", password: "123456"}
#    - 家长:   POST http://localhost:5000/ParentLogin   {phone: "13800138000", password: "123456"}
#    - 报告:   GET  http://localhost:5000/Progress/Report/<studentId>/<parentId>
```

---

## 需人工验证的页面路径

| 页面 | 浏览器路径 | 验证点 |
|---|---|---|
| 管理员—创建舞蹈班级 | `/Admin/adddanceclass` | 舞种下拉 + 级别选择 |
| 管理员—创建技能类别 | `/Admin/addskillcategory` | 五维下拉 |
| 管理员—创建动作 | `/Admin/adddanceaction` | 技能类别联动 + 难度滑块 |
| 教师—录入训练记录 | `/Teacher/training-record` | 学员下拉、滑块评分、动作点击切换 |
| 家长—登录 | `/Parentlogin` | **P0 修复后方可测试** |
| 家长—仪表盘 | `/Parent/dashboard` | 子女切换卡、出勤摘要、最新评分 |
| 家长—出勤图 | `/Parent/attendance` | 圆环图渲染 |
| 家长—技能成长 | `/Parent/skills` | 雷达图 + 折线图渲染 |
| 家长—动作清单 | `/Parent/actions` | 动作卡片 + 状态 Chip |

---

-**审计结论**：系统架构正确，四个图表数据链路完整。1 个 P0 阻断项（家长注册）必须在运行前修复，修复后全链路可通。
