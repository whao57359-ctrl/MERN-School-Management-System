# P1-MP-MASTER 完整老师端原生迁移审计

## 1. 审计结论

迁移范围锁定为完整老师端：登录与会话、课表、班级、学生、课堂反馈、成长中心、私教、个人中心、问题反馈和退出登录。Admin、Student、Parent 不进入本计划。

原生端必须使用老师 JWT，只展示当前老师拥有的数据。现有 H5 页面可以作为功能与文案基准，但 React Router、Redux、MUI、DOM/Canvas、`navigator.clipboard` 和 `localStorage` 不能直接复制，需要分别改写为原生页面、`wx.request`、小程序组件、Canvas/图片能力、`wx.setClipboardData` 和 `wx.setStorageSync`。

## 2. 页面与迁移矩阵

| H5 页面/入口 | 主要内容与操作 | 当前接口或本地能力 | 权限结论 | 原生目标 | 验收证据 |
|---|---|---|---|---|---|
| `/Teacherlogin` | 登录、错误提示、会话恢复 | `POST /TeacherLogin`、本地会话 | 已有 P1-MP-03A 基线 | 登录页、会话恢复、401 统一退出 | 正确/错误账号、重启恢复、失效跳转 |
| `/Teacher/dashboard` | 今日课程、日期选择、班课/私教、课程状态 | `GET /Teacher/DanceClasses/:teacherId`、LessonSnapshots、PrivateLessonSchedules、ClassSessionReports | 班级/私教/报告为 JWT 路由；LessonSnapshots 可降级 | 原生课表首页与日期选择 | 空态、失败态、班课/私教跳转、Network |
| `/Teacher/classes` | 班级列表、学生汇总、建班、固定排课、删班 | Teacher DanceClasses CRUD、`GET /DanceClass/Students/:id` | Teacher CRUD 与学生列表均有角色保护；写/删须 staging 专项授权 | 班级列表和管理页 | 只见本人班级；增改删分别验收 |
| `/Teacher/class` | 班级摘要、学生列表、课后状态、班级课堂小结 | Teacher 班级集合、学生列表、StudentProgress、ClassSessionReports、ParentFeedbackDraft | 摘要必须从老师集合匹配；其余需 JWT 与归属校验 | 班级详情、学生卡、课堂小结 | 非本人 classId 显示无权；无学生泄漏 |
| `/Teacher/class/student/:id` | 学生资料、出勤、成绩 | 旧 `GET /Student/:id` 与通用 Redux | **阻塞**：旧详情接口无显式老师 JWT/归属隔离 | 暂不实现真实数据页 | 后端专项审计通过后再开任务 |
| 出勤/成绩子页 | 新增学生出勤、成绩 | 旧 StudentAttendance/UpdateExamResult 接口 | **阻塞**：复用 Admin 页面，接口无明确老师权限边界 | 不直接迁移 | 需要单独后端/API 授权 |
| `/Teacher/training-record` | 出勤状态、五维评分、课堂内容、观察、家长文案、保存/回看/修改/删除、成长图 | Progress、ParentFeedbackDraft、InternalAdviceCard、学生列表、本地草稿、Canvas/剪贴板 | 核心路由可接受 JWT，但部分仅 `requireRole`，须逐控制器审计记录归属 | 多步原生课堂反馈 | 正常/缺课/请假、重复提交、草稿恢复、图片与复制 |
| `/Teacher/growth` | 全老师学生进度聚合、学生筛选、进入课堂记录 | `GET /Teacher/StudentProgress`、学生列表 | Teacher JWT 路由；学生列表需验证本人班级 | 原生成长中心 | 分页/空态/失败态/跨班级隔离 |
| `/Teacher/private-lesson-reports` | 私教排课与成长报告 CRUD | Teacher PrivateLessonSchedules/Reports | 路由带 `authenticateToken`；写/删需测试数据授权 | 私教列表、编辑、报告页 | CRUD、非本人记录拒绝、删除二次确认 |
| `/Teacher/profile` | 老师资料、统计、文案风格偏好、快捷入口 | Teacher Profile、Preferences、班级/学生/私教统计 | Profile 路由安全；统计依赖多个老师数据源 | 原生“我的”页 | 资料、统计降级、偏好保存、401 |
| `/Teacher/complain` | 输入问题并复制给管理员 | 本地文本、剪贴板 | 无后端写入 | 原生问题反馈页 | 空文本提示、复制成功/失败 |
| `/logout` | 清除会话并返回登录 | 本地会话 | 本地行为 | 统一退出 | Storage 清理、返回登录、后退不可恢复 |

## 3. API 权限分级

### A. 可优先复用

- `GET /Teacher/Profile`
- `PATCH /Teacher/Profile/Preferences`
- `GET /Teacher/DanceClasses/:teacherId`
- Teacher DanceClasses 创建、排课更新、删除
- `POST /Teacher/DanceClass/Students/:id`
- `PATCH /Teacher/DanceClasses/students/:id`
- `GET /DanceClass/Students/:id`（已要求 Teacher/Admin JWT）
- Teacher ClassSessionReports、PrivateLessonSchedules、PrivateLessonReports
- `GET /Teacher/StudentProgress`

迁移时仍需验证控制器是否强制使用 token 中的老师身份，而不是信任 URL/body 中的 `teacherId`。

### B. 可用但必须做控制器归属审计

- `POST /Teacher/ParentFeedbackDraft`
- `GET /Teacher/DanceClass/:classId/StudentProgress`
- `PATCH /Progress/:id/InternalAdviceCard`
- `DELETE /Progress/:id`

这些路由使用 `requireRole`，支持 JWT 但仍保留旧参数级回退。控制器核查确认：班级进度列表会校验班级老师；教师建议卡会校验记录老师或班级老师；删除会校验记录老师。`ParentFeedbackDraft` 只处理白名单文本输入，不读取学生或班级数据。原生端仍只发送 Bearer JWT。

### C. 原生端禁止直接使用

- `GET /DanceClass/:id`：无鉴权班级详情。
- `GET /Progress/Student/:studentId`：未显式限制老师与学生归属。
- `GET /Student/:id`：旧学生详情接口，无老师归属隔离证据。
- StudentAttendance、UpdateExamResult 等旧学生出勤/成绩写接口：无明确老师授权边界。
- TeacherList、DanceStudents、DanceClassListAll：老师私教页面的 Admin 分支才需要，原生老师端不得调用全量列表。
- `POST /ProgressCreate`：虽然路由要求 Teacher/Admin 角色，但控制器直接信任 body 中的 `student`、`danceClass`、`teacher` 和 `adminID`，未校验它们属于当前 JWT 老师；后端修复前不得接入原生提交。
- Teacher PrivateLessonReport 创建/更新：控制器固定报告 teacher 为 JWT 老师，但未验证传入的 `scheduleId` 属于本人，且会联动修改该排课状态；完成排课归属校验前不得接入原生私教报告写入。

### D. 控制器归属核查结果

- 老师班级列表忽略 URL 中可伪造的老师 ID，实际使用 `req.user` 解析老师身份：通过。
- 老师建班、改固定排课、删班均用 JWT 老师 ID 校验班级归属：通过。
- 老师读取班级学生、添加学生、编辑学生均先校验班级属于当前老师：通过。
- 班级课堂小结读取使用 JWT 老师 ID；写入同时校验班级 teacher：通过。
- 老师资料与家长文案风格偏好只按 JWT 老师查询：通过。
- 私教排课 CRUD 校验 JWT 老师、校区和学生所在班级：通过。
- 私教报告列表与删除按 JWT 老师和校区过滤：通过；创建/更新存在上节所述 schedule 归属缺口。
- 成长中心列表先查询当前老师班级，再按这些班级读取记录：通过。
- `ProgressCreate` 缺少 JWT 老师到班级、学生、school 和 payload teacher 的完整归属校验：阻塞 TrainingRecord 原生提交闭环。

## 4. 原生公共基座

后续第一个实现任务建立公共请求层，统一处理：

- staging API 基地址，不写入密钥；
- 从 `teacherNativeSession` 读取老师与 JWT；
- 自动添加 `Authorization: Bearer`；
- 401 清理会话并跳登录；
- 403 显示无权提示，不回退无鉴权接口；
- 网络失败、超时、服务端错误使用统一中文提示；
- 请求只接受当前老师身份，不允许页面自行传入其他 `teacherId` 覆盖会话身份。

## 5. 分阶段任务顺序

1. 公共请求层、登录态与统一错误处理。
2. 原生底部导航与四个主入口壳层：课表、班级、成长、我的。
3. 课表首页的日期选择、课程卡与正常业务跳转。
4. 班级列表、班级详情和学生只读列表；合并并验收 P1-MP-03F。
5. 班级/学生老师有权执行的新增与编辑；删除单独验收。
6. TrainingRecord 按小闭环拆分：基础记录 → 家长文案 → 回看/修改/删除 → 成长图。
7. 成长中心。
8. 私教排课与成长报告。
9. 个人中心、问题反馈与退出。
10. H5/原生逐项对照、Network 权限审计和真机收口。

学生旧资料、出勤和成绩不进入上述实现顺序，直到后端专项审计与用户授权完成。

## 6. 每阶段固定闸门

- 一张 `CURRENT-TASK.md` 只描述一个闭环。
- 每轮修改 2–5 个文件，不顺手扩展下一模块。
- 先静态检查，再开发者工具模拟器与 Network，最后用户真机。
- 写入 staging 数据、删除、后端修改、commit、tag、push、体验版和上线分别单独授权。
- 只有用户明确验收通过，任务才可标记 `ACCEPTED`。

## 7. 下一任务实现预检

建议下一任务编号：`P1-MP-MASTER-01`，唯一目标为“原生公共请求层与登录态错误处理基座”。

预定文件范围为 3 个文件：

- 新增 `miniprogram-webview-shell/utils/teacher-request.js`；
- 修改 `miniprogram-webview-shell/pages/webview/index.js`；
- 修改 `miniprogram-webview-shell/pages/class-detail/index.js`。

公共模块固定提供：

- `API_BASE_URL` 和 `SESSION_KEY` 单一事实源；
- `getTeacherSession()`、`clearTeacherSession()`；
- `teacherRequest({ path, method, data, timeout })`，自动从 session 注入 Bearer JWT；
- 2xx 正常返回；401 清理 session 并返回 `SESSION_EXPIRED`；403 返回 `FORBIDDEN`；网络失败返回 `NETWORK_ERROR`；其他服务端错误返回 `SERVER_ERROR`；
- 不允许调用方传入或覆盖 `Authorization`，也不允许用页面参数覆盖 session 中的老师身份。

首页保留登录请求为公开 `wx.request`，登录成功后写入统一 session；老师班级读取改走 `teacherRequest`。班级详情只从 session 取得老师身份，再从授权班级集合按 `classId` 查找，不调用 `GET /DanceClass/:id`。

下一任务最小验证：

- 三个 JS 文件通过 `node --check`；
- 固定检索确认页面不再重复定义 API 基地址和 Session Key；
- 固定检索确认详情页不包含 `/DanceClass/:id` 或学生接口；
- 开发者工具验证正常读取、401 清会话、403 中文无权提示和网络失败提示；
- 不修改 `app.json`、WXML、WXSS、H5、后端、API、Schema、Model 或依赖。
