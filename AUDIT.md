## 阶段零审计报告：MERN-School-Management-System 系统地图

-**审计日期**：2026-06-26
-**基准代码**：`_ref/mern-school-system/` (main branch, 8,127 total lines)

---

## 1. 数据模型概览（7 个 Schema）

| 模型 | 文件 | 关键字段 | 依赖关系 |
|---|---|---|---|
| `admin` | `adminSchema.js` | name, email, password, schoolName | 被 student/teacher/sclass/subject/notice/complain 引用 |
| `sclass` | `sclassSchema.js` | sclassName, school(→admin) | 被 student/teacher/subject 引用 |
| `student` | `studentSchema.js` | name, rollNum, sclassName(→sclass), school(→admin), examResult[], attendance[] | 核心依赖 sclass + admin |
| `teacher` | `teacherSchema.js` | name, email, teachSubject(→subject), teachSclass(→sclass), school(→admin) | 依赖 subject + sclass + admin |
| `subject` | `subjectSchema.js` | subName, subCode, sessions, sclassName(→sclass), school(→admin), teacher(→teacher) | 依赖 sclass + admin + teacher |
| `notice` | `noticeSchema.js` | title, details, date, school(→admin) | 依赖 admin |
| `complain` | `complainSchema.js` | user(→student), date, complaint, school(→admin) | 依赖 student + admin |

---

## 2. sclass 引用全景（最危险的迁移点）

**影响文件数**：33 个文件。如果全局重命名，所有文件同时崩。

| 层级 | 文件数 | 典型文件 |
|---|---|---|
| Models | 3 | `sclassSchema.js`, `studentSchema.js`, `subjectSchema.js`, `teacherSchema.js` |
| Controllers | 6 | `class-controller.js`, `student_controller.js`, `subject-controller.js`, `teacher-controller.js` |
| Routes | 1 | `route.js` |
| Redux（含 handle） | 3 | `sclassSlice.js`, `sclassHandle.js`, `store.js` |
| Pages | 14+ | `ShowClasses.js`, `ClassDetails.js`, `AddClass.js`, `ChooseClass.js`, `StudentHomePage.js`, `TeacherHomePage.js`, `TeacherClassDetails.js`, `ShowTeachers.js`, `ShowSubjects.js`, `SubjectForm.js`, `ViewSubject.js`, `ViewStudent.js`, `AddStudent.js`, `StudentProfile.js` |

**风险等级：🔴 高**。必须用"新增模型不删旧模型"策略。

---

## 3. subject 引用全景

**影响文件数**：40+ 个。更广的覆盖面。

- subject 的 Redux 状态混在 `sclassSlice` 中（`subjectsList`、`subjectDetails`）
- Controller 中 subject 被 student/class/teacher/admin 四个 controller 引用
- subject 删除时会级联清理 student 的 examResult 和 attendance

---

## 4. 路由结构

| 域 | 路径前缀 | 数量 |
|---|---|---|
| Admin | `/AdminReg`, `/AdminLogin`, `/Admin/:id` | 3 |
| Student | `/StudentReg`, `/StudentLogin`, `/Students/:id`, `/Student/:id`, `/UpdateExamResult/:id`, `/StudentAttendance/:id` + 清理路由 | 14 |
| Teacher | `/TeacherReg`, `/TeacherLogin`, `/Teachers/:id`, `/Teacher/:id`, `/TeacherSubject`, `/TeacherAttendance/:id` | 6 |
| Sclass | `/SclassCreate`, `/SclassList/:id`, `/Sclass/:id`, `/Sclass/Students/:id` + 删除路由 | 7 |
| Subject | `/SubjectCreate`, `/AllSubjects/:id`, `/ClassSubjects/:id`, `/FreeSubjectList/:id`, `/Subject/:id` + 删除路由 | 8 |
| Notice | `/NoticeCreate`, `/NoticeList/:id`, `/Notices/:id`, `/Notice/:id` | 5 |
| Complain | `/ComplainCreate`, `/ComplainList/:id` | 2 |

---

## 5. Redux Store 结构

```
store
├── user         （currentUser, currentRole, status）
├── student      （studentsList, response, status）
├── teacher      （teachersList, response, status）
├── sclass       （sclassesList, sclassStudents, sclassDetails, subjectsList, subjectDetails）
│                 ⚠️ 混合了班级和科目状态
├── notice       （noticesList, status）
└── complain     （complainsList, status）
```

---

## 6. App.js 路由结构

```
未登录：
  / → Homepage
  /choose → ChooseUser
  /Adminlogin /Studentlogin /Teacherlogin → LoginPage
  /Adminregister → AdminRegisterPage

已登录 Admin → AdminDashboard（内含嵌套路由）
已登录 Student → StudentDashboard（内含嵌套路由）
已登录 Teacher → TeacherDashboard（内含嵌套路由）
```

**没有 Parent 入口。** 需要新增。

---

## 7. 关键架构发现

### 7.1 无认证中间件

所有认证逻辑写在 controller 内部（bcrypt 对比 + 返回用户对象）。没有 JWT token、没有 `req.user` 模式、没有权限中间件。

**影响**：新增 Parent 角色时，后端可以直接复用同一套认证模式。但家长权限隔离必须自己做（后端验证 parent.children 包含目标 studentId）。

### 7.2 sclassSlice 混合了班级和科目状态

`subjectsList` 和 `subjectDetails` 存在 `sclass` slice 中。新增 `skillCategory` 时需要独立 slice。

### 7.3 前端组件复用度高

- `TableTemplate`、`CustomBarChart`、`CustomPieChart`、`SpeedDialTemplate` 是公共组件
- `StudentAttendance` 和 `StudentExamMarks` 被 Admin 和 Teacher 共享
- 家长端图表可以直接复用 `CustomPieChart` / `CustomBarChart` 组件

### 7.4 学生认证用 rollNum + name

学员登录用 `rollNum + name + password`。舞蹈培训场景可能改为 `name + class + password` 或 `phone + password`。

---

## 8. 迁移建议结论

| 操作 | 策略 |
|---|---|
| 新增 `danceClass` 模型 | ✅ 新建文件，不碰 `sclass` |
| 新增 `skillCategory` 模型 | ✅ 新建文件，不碰 `subject` |
| 新增 `parent` 模型 | ✅ 新建文件 |
| 新增 `danceAction` 模型 | ✅ 新建文件 |
| 新增 `studentProgress` 模型 | ✅ 新建文件 |
| 新增对应 API routes | ✅ 追加到 `route.js`，不删旧路由 |
| 新增 Redux slices | ✅ 新建独立 slice，不混入 sclassSlice |
| 新增家长 Dashboard 页面 | ✅ 新建 `pages/parent/` 目录 |
| 改 name / rollNum 认证方式 | ⚠️ 暂缓，舞蹈版用新模型的新字段 |
| 删除旧 sclass/subject | ❌ 不做，最后阶段再清理 |

**结论：先新增 5 个舞蹈业务模型 + 对应 5 组 API + 5 个 Redux slice，零破坏现有代码。**
