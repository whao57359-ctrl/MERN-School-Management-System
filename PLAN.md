## 舞蹈老师教务系统 · 搭建计划

-**制定日期**：2026-06-26
-**审阅**：GPT-5.5 已审阅，已根据反馈更新为六阶段方案

**基准项目**：MERN-School-Management-System（位于 `_ref/mern-school-system/`）
**技术栈**：MongoDB + Express + React 18 + Material UI 5 + Redux Toolkit + Recharts
**核心原则**：先新增、后替换、最后清理；新模型与旧模型并存过渡；家长端权限硬隔离
**总文件变动**：约 38 个文件，分 6 阶段、23 个步骤执行

---

## 字段迁移映射表

| 旧概念 | 新概念 | 策略 |
|---|---|---|
| `sclass` | `danceClass` | 新增，保留旧模型，后期清理 |
| `subject` | `skillCategory` | 新增，保留旧模型，后期清理 |
| `student.examResult` | `studentProgress.scores` | 新增独立模型，不删旧字段 |
| `student.attendance` | `studentProgress.attendance` | 移入 progress 模型 |
| 新增 | `parent` | 关联子女 student，权限硬隔离 |
| 新增 | `danceAction` | 动作库目录 |
| 新增 | `studentProgress` | 每堂课的训练记录（出勤/评分/动作达成/评语） |

---

## 阶段零：现状审计与迁移边界

**目标**：不改代码，只扫描引用关系，输出系统地图。

| # | 步骤 | 操作 | 输出 |
|---|---|---|---|
| 0.1 | 扫描 sclass/subject/student/teacher/admin 的所有引用位置 | `rg` 全局搜索 | 引用清单 |
| 0.2 | 输出 routes / controllers / Redux slices 结构 | 读文件 | 架构文档 |
| 0.3 | 输出数据流链路（model → controller → route → redux → page） | 手工整理 | 依赖拓扑 |

---

## 阶段一：新增舞蹈业务数据模型

**目标**：新增 5 个模型，不修改旧模型。

| # | 步骤 | 涉及文件 |
|---|---|---|
| 1.1 | 新增 `danceClassSchema` | `backend/models/danceClassSchema.js` |
| 1.2 | 新增 `skillCategorySchema` | `backend/models/skillCategorySchema.js` |
| 1.3 | 新增 `danceActionSchema` | `backend/models/danceActionSchema.js` |
| 1.4 | 新增 `parentSchema` | `backend/models/parentSchema.js` |
| 1.5 | 新增 `studentProgressSchema` | `backend/models/studentProgressSchema.js` |

---

## 阶段二：后端 API 与权限体系

**目标**：为新模型建 API，加权限中间件。

| # | 步骤 | 涉及文件 |
|---|---|---|
| 2.1 | danceClass + skillCategory 的 CRUD API | `backend/controllers/`、`backend/routes/route.js` |
| 2.2 | danceAction 的 CRUD API | `backend/controllers/`、`backend/routes/route.js` |
| 2.3 | parent 注册/登录/绑定子女 API | `backend/controllers/`、`backend/routes/route.js` |
| 2.4 | studentProgress 记录 + 聚合报告 API | `backend/controllers/`、`backend/routes/route.js` |
| 2.5 | 权限中间件（parent 只能看自己子女；teacher 只能管自己班） | `backend/middleware/auth.js` |

---

## 阶段三：管理端/教师端录入能力

**目标**：Admin 管理配置，Teacher 录入训练记录。

| # | 步骤 | 涉及文件 |
|---|---|---|
| 3.1 | 舞蹈班级管理页 | `frontend/src/pages/admin/classRelated/` |
| 3.2 | 技能类别管理页 | `frontend/src/pages/admin/subjectRelated/` |
| 3.3 | 动作目录管理页 | `frontend/src/pages/admin/actionRelated/` |
| 3.4 | 学员管理页（关联班级、绑定家长） | `frontend/src/pages/admin/studentRelated/` |
| 3.5 | 教师录入训练记录页 | `frontend/src/pages/teacher/TrainingRecord.js` |
| 3.6 | Redux slices 同步 | `frontend/src/redux/` 下 5 个新 slice |

---

## 阶段四：家长端报告与可视化

**目标**：家长登录 → 仪表盘 → 出勤圆环图 → 五维雷达图 → 成长折线图 → 动作达成清单。

| # | 步骤 | 涉及文件 |
|---|---|---|
| 4.1 | 家长登录/注册页 | `frontend/src/pages/parent/` |
| 4.2 | 家长仪表盘（子女概览卡、最近出勤摘要） | `frontend/src/pages/parent/ParentDashboard.js` |
| 4.3 | 出勤率圆环图（PieChart） | `frontend/src/pages/parent/AttendanceChart.js` |
| 4.4 | 五维雷达图（RadarChart）+ 成长折线图（LineChart） | `frontend/src/pages/parent/SkillReport.js` |
| 4.5 | 动作达成清单（文字 + 图标 + 星级） | `frontend/src/pages/parent/ActionProgress.js` |
| 4.6 | 路由与导航栏加入家长入口 | `frontend/src/App.js`、`ChooseUser.js` |

---

## 阶段五：种子数据、联调、验收

**目标**：造一波种子数据，跑通全链路。

| # | 步骤 | 涉及文件 |
|---|---|---|
| 5.1 | 种子数据脚本 | `scripts/seed.js` |
| 5.2 | 验收清单自检 | 不涉及代码 |

### 验收清单

```
管理员可以创建技能类别
管理员可以创建舞蹈班级
管理员可以创建动作目录
管理员可以创建学员
管理员可以绑定家长和学员
老师可以查看自己班级
老师可以给学员录入训练记录（出勤 + 五维评分 + 动作达成）
家长可以登录
家长只能看到自己的孩子
家长可以看到出勤圆环图
家长可以看到五维雷达图
家长可以看到成长折线图
家长可以看到动作达成清单
无权限访问会被拒绝
旧页面不会白屏
刷新页面 token 不丢失
```
