# 当前唯一任务

## 任务身份

- 任务编号：`P1-MP-NATIVE-TEACHER-CORE-CLOSED-LOOP-AUTONOMOUS-01`
- 人话任务名：原生老师端安全登录到 synthetic 评价回读最小闭环
- 当前状态：`IN_PROGRESS`
- 目标状态：`READY_FOR_USER_MANUAL_TEST`
- 任务类型：autonomous native implementation and verification
- 起始版本：`dc2f496d841d1bf498f813ed4ff01ca6050fac0c`

## 前序任务处置

- Previous task：`MP-RB-02-P0-HOME-RECOVERY`
- Previous task result：`SUPERSEDED_NOT_ACCEPTED`
- Reason：原任务的人工验收前提已被后端安全接口、Teacher Token 契约和课程日期上下文变化取代，不再具备独立验收意义。
- 边界：不得把前序任务记录为 `ACCEPTED`，也不得用其自动测试证据代替本任务闭环验证。

## 唯一目标

只在 native rebuild worktree 内完成并验证：老师安全登录与会话恢复 → 周日历明确选课 → 携带 `classId / lessonDate / startTime / endTime` 进入本人班级 → 读取班内学生 → 进入单学生原生点评 → 向 `dance-school-authz-sandbox` 保存 synthetic 评价 → 成长记录回读相同课程上下文 → 退出并清理本地会话。最终只推进到用户微信开发者工具人工验收准备，不宣称用户已验收。

## 执行位置与保护边界

- 唯一写入 worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`
- Branch：`codex/native-miniprogram-rebuild`
- 原生源码目录：`miniprogram-webview-shell/`（仅为历史目录名；不得使用 `<web-view>`、H5 跳转或旧网页嵌入）
- 只读安全 API 事实源：`/Users/wanghao/Documents/舞蹈老师教务系统-backend-authz` @ `c924c77b2422c9133a5b6a6849782c8014bd8966`
- synthetic 环境：Backend `127.0.0.1:5102`；MongoDB `127.0.0.1:27027`；database `dance-school-authz-sandbox`；`TRANSITION_PUBLIC_API_GATE=true`
- 必须保护：5001、8080、27017；安全后端 worktree；历史主工作区原有 10 项 dirty。

## 允许修改与分批门禁

每批只修改 2–5 个明确文件，验证后使用文件清单式 staging；允许根据源码审计在以下白名单内分批推进：

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/utils/teacher-request.js`
- `miniprogram-webview-shell/pages/webview/index.js`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/class-detail/index.js`
- `miniprogram-webview-shell/pages/class-detail/index.wxml`
- `miniprogram-webview-shell/pages/training-record/index.js`
- `miniprogram-webview-shell/pages/training-record/index.wxml`
- `miniprogram-webview-shell/pages/growth/index.js`
- `miniprogram-webview-shell/pages/growth/index.wxml`
- `miniprogram-webview-shell/pages/profile/index.js`
- `miniprogram-webview-shell/app.json`（仅移除本任务禁止的私教页面注册）
- `miniprogram-webview-shell/scripts/validate-native-pages.js`
- 本任务确有必要的同目录轻量测试脚本（新增前必须先证明现有 validator 无法覆盖）

允许删除已从 `app.json` 注销、仅调用 `BLOCKED_TRANSITION` 私教接口且不属于本任务目标的四个 `pages/private-lessons/index.*` 临时页面文件；不得删除其他页面。

## 禁止修改与禁止动作

- `backend/`、React frontend、Admin Web、schema、model、依赖、数据库结构、门禁允许清单
- `/Users/wanghao/Documents/舞蹈老师教务系统-backend-authz` 的任何写入
- `/Users/wanghao/Documents/舞蹈老师教务系统` 的任何写入、暂存、清理或提交
- `project.private.config.json`、真实 AppID、Token、密码、JWT secret、Mongo URI、真实账号与真实数据
- `GET /Teacher/LessonSnapshots`、`GET /Teacher/PrivateLessonSchedules/:teacherId`
- 使用老师姓名作为身份、无 Token 回退、公开旧学生接口、当前日期作为评价课次兜底
- 连接或停止 5001、8080、27017；公网部署；cpolar；tag；push；merge；reset；restore；stash；rebase；amend

## 实施阶段

1. 审计真实原生入口、页面关系、统一请求层与安全后端 API 契约。
2. 收敛 Teacher 登录、Bearer 客户端、会话恢复、状态码和退出清理。
3. 建立明确课程上下文，打通课程 → 班级 → 学生 → 点评入口；无上下文时阻止点评。
4. 在 synthetic 环境完成评价保存和成长回读，验证老师/学校/班级/学生/日期时间归属。
5. 扩展轻量静态守卫并执行语法、权限矩阵、secret、tracked 文件和原生工程检查。
6. reset/reseed synthetic 数据，停止本轮 5102/27027，确认保护现场未变且 native worktree clean。

## 当前证据

- 起始 branch、HEAD 与 clean 状态已核对符合正式任务卡。
- 5001、8080、27017 起始时正常监听；5102、27027、27028 未监听。
- 历史主工作区保持原有 10 项 unstaged dirty；index 为空。
- 安全后端 worktree 位于 `codex/p0-backend-authz-boundary / c924c77` 且 clean。
- 当前 `project.config.json` 位于历史命名目录 `miniprogram-webview-shell/`，未声明 `miniprogramRoot`；该目录内注册 8 个原生页面，无需恢复历史事故 tag。
- 第一批已把统一请求层切到 `127.0.0.1:5102`，补齐学校身份摘要、401/403/410/503/网络错误语义、退出清理课程上下文；首页登录改走统一客户端并在进入首页前读取 `/Teacher/Profile`。
- 首页课程卡已从固定课表生成 `classId / lessonDate / startTime / endTime`，仅在老师明确点击课程卡时保存课程上下文并进入班级。

## 已核对安全 API 契约

| 用途 | 方法与实际路径 | 门禁 | 身份与请求 | 响应关键字段 |
|---|---|---|---|---|
| 老师登录 | `POST /TeacherLogin` | `PUBLIC_AUTH` | 无 Token；`email / password` | `_id / role / school / token` |
| 老师本人信息 | `GET /Teacher/Profile` | `SECURED_CORE` | Teacher Bearer Token | `_id / name / email / school` |
| 本人班级与固定课表 | `GET /Teacher/DanceClasses/:teacherId` | `SECURED_CORE` | Teacher Bearer Token；路径 ID 只来自会话 | 班级 `_id`、名称、`weeklyScheduleSlots` 或 `scheduleDays/startTime/endTime` |
| 班内学生 | `GET /DanceClass/Students/:id` | `SECURED_CORE` | Teacher Bearer Token；后端验证授课归属 | 学生 `_id / name / danceClass / school` |
| 保存评价 | `POST /Teacher/StudentProgress` | `SECURED_CORE` | Teacher Bearer Token；`student / danceClass / courseTime / attendance / scores` | 已保存记录及可信 `teacher / school / date / courseTime` |
| 成长回读 | `GET /Teacher/StudentProgress?studentId=...` | `SECURED_CORE` | Teacher Bearer Token；后端限制本人班级学生 | `records[]`，含学生、班级、老师、日期、评价和成长字段 |
| 退出 | 客户端 | — | 清理 Token、课程上下文和页面状态 | `CLIENT_LOGOUT_ONLY` |

- `GET /Teacher/LessonSnapshots` 与 `GET /Teacher/PrivateLessonSchedules/:teacherId` 保持 `BLOCKED_TRANSITION / 503`。
- 历史 `GET /Progress/Student/:studentId` 为 `RETIRED_410`；`POST /ProgressCreate` 不在安全核心允许清单，本任务不得调用。

## 下一动作

继续只读确认安全 API 的实际路由/请求/响应字段，然后按第一批 2–5 文件收敛 synthetic API、Teacher 会话和明确课程上下文；不等待普通工程选择确认，仅在正式任务卡硬阻断条件触发时停止。
