# P1-MP-02E0D-TEACHER-H5-ROUTE-UI-MAPPING

人话：把已确认的老师端移动 UI 设计规范映射到现有 H5 路由和组件，但仍不直接实现

Date: 2026-07-08

Task ID: `P1-MP-02E0D-CODEX-H5-ROUTE-UI-MAPPING`

Scope: docs-only H5 route and component mapping. This document does not implement UI, does not modify `frontend/`, `backend/`, `miniprogram-webview-shell/`, API, schema, model, package files, and does not start native mini program rewrite, tag, or push.

## 1. 输入依据

本映射只消费以下已确认输入：

- `PHASE2_P1_MP_02E0C_TEACHER_MOBILE_UI_DESIGN_HANDOFF_SPEC.md`
- 当前 H5 老师端路由和组件结构
- 用户确认的设计语言：`iOS 糖果色课表工具风`
- 用户确认的底部导航：`课表 / 班级 / 成长 / 我的`
- 用户确认的边界：不做 Admin 小程序，不进入原生小程序重写，不让 Codex 自由设计 UI

本映射不是视觉稿，不是代码实现，不是路由创建任务。

## 2. 当前 H5 路由事实

当前老师端由 `frontend/src/App.js` 根据 `currentRole === "Teacher"` 进入：

```text
TeacherDashboard
```

当前 `TeacherDashboard` 内部路由：

| 当前路由 | 当前组件 | 当前职责 |
|---|---|---|
| `/` | `TeacherHomePage` | 老师首页 |
| `/Teacher/dashboard` | `TeacherHomePage` | 老师首页 |
| `/Teacher/profile` | `TeacherProfile` | 老师个人资料 |
| `/Teacher/complain` | `TeacherComplain` | 问题反馈 |
| `/Teacher/class` | `TeacherClassDetails` | 老师班级详情 / 学生列表 / 班级文案相关入口 |
| `/Teacher/class/student/:id` | `TeacherViewStudent` | 学生详情旧入口 |
| `/Teacher/training-record` | `TrainingRecord` | 学生课后评价 / 家长文案 / 成长报告主链 |
| `/Teacher/private-lesson-reports` | `PrivateLessonReportManager mode="teacher"` | 私教课成长报告 |
| `/Teacher/class/student/attendance/:studentID/:subjectID` | `StudentAttendance` | 旧考勤入口 |
| `/Teacher/class/student/marks/:studentID/:subjectID` | `StudentExamMarks` | 旧成绩入口 |
| `/logout` | `Logout` | 退出登录 |

当前移动端布局事实：

- `TeacherDashboard` 使用顶部 AppBar。
- 移动端使用抽屉式 `TeacherSideBar`。
- 桌面端使用永久侧栏。
- 当前还没有 02E0C 确认的固定底部导航。
- 当前 `TeacherSideBar` 文案包括：今日课程、班级、课后成长报告、私教课成长报告、问题反馈、个人资料、退出登录。

## 3. 目标移动导航映射

目标底部导航：

```text
课表 / 班级 / 成长 / 我的
```

建议 H5 映射：

| 目标底部导航 | 第一版建议路由 | 第一版建议承接组件 | 实现判断 |
|---|---|---|---|
| 课表 | `/Teacher/dashboard` | `TeacherHomePage.js` | 复用现有组件，后续移动 UI 改造 |
| 班级 | `/Teacher/classes` 或继续 `/Teacher/class` | `TeacherClassDetails.js` 先承接；后续拆 `TeacherClassesPage.js` | 需要先明确列表页与详情页分工 |
| 成长 | `/Teacher/growth` | 后续新增 `TeacherGrowthPage.js` | 当前没有独立成长一级列表 |
| 我的 | `/Teacher/profile` | `TeacherProfile.js` 先承接；后续扩展为个人中心 | 现有页面过窄，需要重做信息结构 |

第一版建议：

- `课表` 继续落在 `/Teacher/dashboard`。
- `我的` 继续落在 `/Teacher/profile`，但后续重构为个人中心。
- `成长` 新增 H5 页面前先做 docs / 映射确认，不直接改。
- `班级` 是否保留 `/Teacher/class` 作为列表页，需要先拆清楚：当前它更像班级详情页，不是完整班级列表。

## 4. 页面到现有组件映射

### 4.1 课表 / 首页

目标页面：

```text
课表 / 首页
```

建议承接：

```text
frontend/src/pages/teacher/TeacherHomePage.js
```

当前已具备：

- 老师身份识别。
- 今日课程 / 本周课程数据读取。
- lesson snapshot 和本地 fallback 双路径。
- `buildClassNavigationPath()` 进入 `/Teacher/class`。
- `buildTrainingRecordPath()` 进入 `/Teacher/training-record`。
- 今日课程、下一节课、班级文案处理状态。

后续 UI 改造重点：

- 从“今日任务”改为“安静移动课表”。
- 补周日历。
- 补迷你课程色条。
- 补月历弹层或后续二级日历。
- 删除任务催办式压力表达。
- 头像进入 `/Teacher/profile`。
- 删除无明确职责的三个点。
- 接入固定底部导航。

不建议在首页第一批做：

- 新增后端排课接口。
- 改 lesson snapshot 数据结构。
- 做复杂月历排课编辑。
- 做 Admin 课表能力迁移。

### 4.2 班级

目标页面：

```text
班级
```

当前承接候选：

```text
frontend/src/pages/teacher/TeacherClassDetails.js
```

当前事实：

- `TeacherClassDetails.js` 已读取老师舞蹈班级和班级学生。
- 已存在班级上下文、学生列表、班级群文案、复制、课程内容共享、进入学生反馈的能力。
- 当前路由 `/Teacher/class` 由首页带 query 进入，职责更接近“某节课 / 某班级详情”。

设计目标中的 `班级` 一级页需要：

```text
标题：班级
右上角：添加班级
搜索：搜索班级或学生
筛选：全部 / 今天有课 / 最近上课
班级卡片：班级名、固定上课时间、学生人数、最近一节课、状态
```

映射判断：

- 当前 `TeacherClassDetails.js` 可以继续承接“班级详情 / 本节课学生列表”。
- 当前不适合作为完整“班级一级列表”的长期结构。
- 后续建议新增 `TeacherClassesPage.js` 承接底部导航 `班级`。
- `/Teacher/class` 可保留为班级详情或课堂上下文页。

建议后续路由拆分：

| 目标 | 建议路由 | 建议组件 |
|---|---|---|
| 班级一级列表 | `/Teacher/classes` | `TeacherClassesPage.js` |
| 班级详情 / 本节课 | `/Teacher/class` 或 `/Teacher/classes/:classId` | `TeacherClassDetails.js` |
| 添加班级 | `/Teacher/classes/new` | `TeacherClassFormPage.js` |
| 管理班级 | `/Teacher/classes/:classId/manage` | `TeacherClassManagePage.js` |

### 4.3 管理班级

目标页面：

```text
管理班级
-> 编辑班级信息
-> 设置上课时间
-> 管理学生
```

当前承接：

```text
无现成老师端页面
```

映射判断：

- 不能直接复用 Admin `DanceClassDetails.js`，因为它是校长端运营页面，不是老师移动工具页。
- 后续可以复用后端能力前，必须先确认老师权限边界。
- 第一版 H5 UI 可以先做页面壳和入口设计，但真实保存能力需要单独任务确认 API 和权限。

建议后续页面：

| 页面 | 建议路由 | 建议说明 |
|---|---|---|
| 管理班级中间页 | `/Teacher/classes/:classId/manage` | 三个入口，不直接跳管理学生 |
| 编辑班级信息 | `/Teacher/classes/:classId/edit` | 班级名、班级色、校区等 |
| 设置上课时间 | `/Teacher/classes/:classId/schedule` | 固定上课时间维护 |
| 管理学生 | `/Teacher/classes/:classId/students` | 学生列表、添加学生、学生状态 |

第一批实现不建议碰 API。先做路由映射和静态结构，后续再拆保存能力。

### 4.4 本节课

目标页面：

```text
本节课
```

当前承接：

```text
TeacherClassDetails.js
```

当前事实：

- 首页进入 `/Teacher/class` 时会带 `classId`、`className`、`lessonDate`、`startTime`、`endTime`、`lessonSnapshotId`、`scheduleId` 等 query。
- `TeacherClassDetails.js` 适合承接本节课的班级主卡、学生列表、课堂助手卡片入口。

设计规则：

```text
课前：开始上课
上课中：课堂观察
课后：写本节反馈
```

映射判断：

- 第一版可以继续由 `TeacherClassDetails.js` 承接。
- 后续若课堂状态变复杂，再考虑新增独立 `TeacherLessonPage.js`。
- 当前不建议立刻新增本节课路由，避免打断已有首页 -> 班级 -> 反馈主链。

### 4.5 写本节反馈 / 学生反馈

目标页面：

```text
写本节反馈 / 学生反馈
```

当前承接：

```text
frontend/src/pages/teacher/TrainingRecord.js
```

当前已具备：

- query context：`studentId`、`classId`、`studentName`、`className`、`lessonDate`、`startTime`、`endTime`、`scheduleText`、`lessonSnapshotId`、`scheduleId`。
- 出勤状态：`present` / `absent` / `leave`。
- 课程内容选择。
- 五维评分。
- 老师观察文字。
- 家长文案草稿。
- 保存记录。
- 当前课程记录回填和 review mode。

后续 UI 改造重点：

- 今天表现标签区分选中 / 未选中。
- 五维观察圆点更靠近维度名。
- 给家长提醒结构明确。
- 成长入口保留但降低层级。
- 家长文案生成中 / 失败 / 复制失败状态更明确。
- 草稿保存状态更明确。

不建议第一批改：

- progress 数据模型。
- AI 文案接口。
- 记录保存 API。
- 历史记录归档规则。

### 4.6 家长文案

目标页面：

```text
家长文案
```

当前承接：

```text
TrainingRecord.js 内的家长文案区
```

设计规则：

```text
未生成：底部主按钮 = 生成文案
已生成：卡内有复制到微信/重新生成，底部主按钮 = 保存文案
不出现顶部“未生成/已生成”调试切换器
```

映射判断：

- 第一版继续在 `TrainingRecord.js` 内承接。
- 不建议马上拆独立路由，避免保存状态、学生上下文和文案草稿同步变复杂。
- 后续若 Open Design 已确认独立页，再做 `TrainingRecord.js` 内状态到子页面的映射方案。

### 4.7 成长 / 成长详情

目标页面：

```text
成长
成长详情
```

当前承接：

```text
TrainingRecord.js 内已有近期记录、成长趋势、报告卡相关内容
TeacherViewStudent.js 是旧学生详情入口
```

映射判断：

- 底部导航 `成长` 需要独立一级列表页。
- 当前没有适合直接作为一级成长列表的移动页面。
- `TrainingRecord.js` 可以继续承接“当前学生反馈页里的成长入口 / 近期记录”。
- `TeacherViewStudent.js` 属于旧学生详情入口，不建议作为新 `成长` 首页直接复用。

建议后续路由：

| 页面 | 建议路由 | 建议组件 |
|---|---|---|
| 成长一级列表 | `/Teacher/growth` | `TeacherGrowthPage.js` |
| 学生成长详情 | `/Teacher/growth/student/:studentId` | `TeacherGrowthDetailPage.js` |
| 单节记录查看 | `/Teacher/training-record?mode=view&recordId=...` | `TrainingRecord.js` 继续承接 |

### 4.8 我的 / 个人中心

目标页面：

```text
我的
```

当前承接：

```text
frontend/src/pages/teacher/TeacherProfile.js
```

当前事实：

- `TeacherProfile.js` 只显示 Name、Email、Class、Subject、School。
- 页面结构偏旧，不是移动个人中心。
- 退出登录当前在 `TeacherSideBar` 和 `/logout`。

后续 UI 改造重点：

- 老师资料卡。
- 数据概览：负责班级、学生人数、本周课程。
- 设置列表：账号与安全、文案偏好、班级颜色、学生头像颜色、联系管理员。
- 帮助列表：使用说明、问题反馈、关于内测。
- 底部操作：退出登录。

建议后续路由：

| 页面 | 建议路由 | 建议组件 |
|---|---|---|
| 我的 | `/Teacher/profile` | `TeacherProfile.js` 重构 |
| 文案偏好 | `/Teacher/profile/copy-preferences` | `TeacherCopyPreferencePage.js` |
| 班级颜色 | `/Teacher/profile/class-colors` | `TeacherClassColorPage.js` |
| 学生头像颜色 | `/Teacher/profile/student-colors` | `TeacherStudentColorPage.js` |

第一版可以只重构 `TeacherProfile.js` 为个人中心，不立即实现所有二级设置保存。

### 4.9 文案偏好

目标页面：

```text
我的 -> 文案偏好
```

当前承接：

```text
无独立页面
```

规则：

```text
温和鼓励：默认
简洁直接：更短、更直接
详细说明：更完整，适合详细课堂反馈
```

映射判断：

- 第一版建议先做前端本地偏好壳或 docs-only API 评估。
- 不建议在 `家长文案页` 前置复杂切换。
- 不建议第一批修改 AI prompt 或后端生成逻辑。

## 5. 底部导航与现有侧栏关系

目标移动端：

```text
固定底部导航：课表 / 班级 / 成长 / 我的
```

当前实现：

```text
TeacherDashboard AppBar + mobile drawer + TeacherSideBar
```

映射判断：

- 移动端应从抽屉主导航转为底部导航。
- 桌面端可暂时保留侧栏，不应为了移动 UI 一次性重构桌面布局。
- 第一批实现建议只在移动断点启用底部导航，桌面端保持当前结构。
- `TeacherSideBar` 里的 `私教课成长报告`、`问题反馈` 不进入底部四项，可下沉到 `我的` 或二级入口。

后续实现建议：

- 在 `TeacherDashboard.js` 增加移动底部导航承载。
- 移动端隐藏或弱化抽屉主导航。
- 内容区增加底部安全间距。
- 顶部 AppBar 是否保留，需要结合 Open Design 首页稿确认；不能和底部导航造成双重压迫。

## 6. 颜色与状态映射

班级色：

- 落在课程卡片、周日历色条、本节课主卡点缀、班级详情主卡点缀。
- 后续可能需要数据字段或本地映射，但第一批不应改 schema。

学生色：

- 落在姓氏头像圆、学生列表左侧小点、学生反馈页头像、成长页学生头像。
- 不覆盖整张学生卡。

状态色：

- 只表达状态：出勤、请假、未到、待反馈、已保存、已生成、失败。
- 不和班级色、学生色混用。

第一批实现建议：

- 如没有真实色值字段，先用前端预设色表按 classId / studentId 稳定映射。
- 不做自由调色盘。
- 不做色值输入。
- 不改后端字段。

## 7. 必须补齐状态的落点

| 状态 | 建议落点 | 备注 |
|---|---|---|
| 首次使用 onboarding | `TeacherHomePage.js` 或后续独立 onboarding | 只解释老师端最短路径 |
| 没有班级 | `TeacherClassesPage.js` / `TeacherHomePage.js` | 引导添加第一个班级 |
| 有班级但没有学生 | 班级详情 / 管理学生 | 引导添加学生 |
| 有班级但没有上课时间 | 班级详情 / 设置上课时间 | 引导设置固定课表 |
| 今天没有课 | `TeacherHomePage.js` | 不制造任务压力 |
| AI 生成中 | `TrainingRecord.js` | 保留已填写内容 |
| AI 生成失败 | `TrainingRecord.js` | 可重试，可手动编辑 |
| 复制失败 | `TrainingRecord.js` | 提供长按选择文本 / 手动复制 |
| 保存失败 | `TrainingRecord.js` / 班级管理页 | 保留草稿 |
| 登录过期 | `LoginPage` / 全局鉴权 | 回到老师登录并说明原因 |
| 写反馈草稿保存 | `TrainingRecord.js` | 第一批可先做本地草稿策略评估 |

## 8. 第一批实现建议文件范围

02E0D 不实现。若后续用户确认进入 H5 实现，第一批建议控制在 2-5 个文件。

建议第一批：

```text
P1-MP-02E1A-TEACHER-H5-MOBILE-SHELL
```

建议文件范围：

1. `frontend/src/pages/teacher/TeacherDashboard.js`
   - 移动端底部导航承载。
   - 内容区底部安全间距。
2. `frontend/src/pages/teacher/TeacherSideBar.js`
   - 保持桌面侧栏，移动端角色调整。
   - 导航文案与 `课表 / 班级 / 成长 / 我的` 对齐。
3. `frontend/src/pages/teacher/TeacherHomePage.js`
   - 首页从任务感向课表感收敛。
   - 不改数据合同。
4. `frontend/src/pages/teacher/TeacherProfile.js`
   - 从资料页改为 `我的` 页面基础结构。

暂不放入第一批：

- `TrainingRecord.js` 大改。
- 新增成长页。
- 新增班级管理全套页面。
- 后端 API。
- schema / model。
- 原生小程序。

## 9. 第二批实现建议

```text
P1-MP-02E1B-TEACHER-H5-CLASSROOM-FLOW-POLISH
```

建议文件范围：

- `TeacherClassDetails.js`
- `TrainingRecord.js`
- 可选一个小型共享 UI helper / constants 文件

目标：

- 班级详情主卡。
- 本节课状态按钮。
- 学生列表反馈状态。
- 家长文案生成 / 复制 / 保存状态。
- 失败兜底和草稿保存提示。

## 10. 第三批实现建议

```text
P1-MP-02E1C-TEACHER-H5-SELF-MAINTENANCE-PAGES
```

候选新增页面：

- `TeacherClassesPage.js`
- `TeacherClassManagePage.js`
- `TeacherClassFormPage.js`
- `TeacherClassSchedulePage.js`
- `TeacherClassStudentsPage.js`

前置条件：

- 明确老师能否创建 / 修改班级的 API 权限。
- 明确添加学生、设置上课时间是否允许老师端直接保存。
- 明确数据保留和归档边界。

没有这些前置条件，不应直接做保存能力。

## 11. 明确不可做

- 不在 02E0D 改代码。
- 不把 Open Design 静态代码直接复制进生产。
- 不用 Codex 自由补视觉细节替代 Open Design。
- 不改 `backend/`。
- 不改 API。
- 不改 schema / model。
- 不迁移 Admin。
- 不做 Admin 小程序。
- 不做家长端。
- 不进入原生小程序重写。
- 不安装依赖。
- 不 tag。
- 不 push。
- 不触碰 `PROJECT-BRAIN.md`。
- 不混入 `PHASE2_P1_MP_02B_H5_MOBILE_SMOKE_CHECKLIST.md`。

## 12. 验收口径

02E0D 通过标准：

- 能说明 02E0C 每个一级页面由现有组件承接还是后续新增。
- 能说明第一批 H5 实现最多改哪 2-5 个文件。
- 能说明 `TeacherHomePage.js`、`TeacherClassDetails.js`、`TrainingRecord.js` 的职责边界。
- 能说明为什么 `课堂助手` 不进底部导航。
- 能说明为什么当前不做原生小程序。
- 工作区只新增本 docs-only 文件。

## 13. 下一步建议

建议下一步不是直接全量实现，而是让 GPT Review 先确认本映射。

如果通过，再进入：

```text
P1-MP-02E1A-TEACHER-H5-MOBILE-SHELL
```

人话：

```text
只改老师端 H5 的移动外壳：底部导航、课表首页基础壳、我的基础壳，不碰后端，不碰 TrainingRecord 大改。
```

`P1-MP-02E1A` 必须先明确文件范围，并在改代码前由用户确认。
