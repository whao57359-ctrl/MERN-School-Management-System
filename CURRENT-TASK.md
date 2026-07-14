# 当前唯一任务

## 任务身份

- 任务编号：`P1-MP-NATIVE-TEACHER-CORE-CLOSED-LOOP-AUTONOMOUS-01`
- 人话任务名：原生老师端安全登录到 synthetic 评价回读最小闭环
- 当前状态：`FAILED`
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
- 首页已显示选中日期所属年月和本月第几周；点评页会按 student/class/courseTime 回读并展示同一课程已有评价，避免重复创建。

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

交给 GPT Review 确认安全后端接口缺口，并另开后端任务决定如何持久化和回读课程 `endTime`。在后端契约补齐并重新完成 synthetic 闭环验证前，不进入用户微信开发者工具人工验收。不得跨 worktree 自行修改后端，也不得自动进入 AI 文案、成长图片、班级群文案、Admin、真实数据、部署、tag 或 push。

## 实施与自动验证结果

- 旧任务 `MP-RB-02-P0-HOME-RECOVERY` 保持 `SUPERSEDED_NOT_ACCEPTED`，未冒充已验收。
- Teacher 登录统一走本地 synthetic API；会话仅保存 Token、老师稳定 ID/摘要和学校稳定 ID/摘要，不保存密码或完整响应。
- 登录成功后读取 `GET /Teacher/Profile`；重启页面时用同一安全接口恢复会话；401 清理 Token 和课程上下文并返回登录页。
- 首页固定课表只在老师明确点击课程卡后建立 `classId / lessonDate / startTime / endTime`；班级、学生和点评页逐层校验同一课程上下文。
- 无课程上下文时仍可查看本人班级和班内学生，但点评按钮禁用，直接进入点评页也会被拦截。
- 点评保存改用安全核心 `POST /Teacher/StudentProgress`，`courseTime` 精确由 `lessonDate + startTime` 生成；不使用页面打开时刻、保存点击时刻或“今天”兜底。
- 保存后立即按 studentId 回读 `GET /Teacher/StudentProgress` 并核对 record/student/class/courseTime；成长页按后端记录与本人固定课表还原日期、开始/结束时间，可重新进入同一课程。
- 已移除 app 注册和源码中仅调用禁用私教接口的 4 个临时私教页面；“我的”页不再调用 `PrivateLessonSchedules`。
- 原生页面完整性：`PASS 7 pages`。
- 原生老师核心链守卫：`PASS 27/27`，包含运行时 mock 会话/课程上下文/Bearer/401/403 验证与跨文件静态边界。
- 全部原生 JavaScript：`node --check PASS`；全部原生 JSON：解析 `PASS`；`git diff --check PASS`。
- ESLint：`NOT_AVAILABLE`（原生目录没有 package.json 或 ESLint 配置；未安装依赖）。
- 微信开发者工具 CLI：已检测到，但 CLI 不提供独立 compile 命令；未自动操作 IDE，原生编译与交互仍需用户人工验证。
- `project.private.config.json` 未纳入任何提交；`project.config.json` 未修改。

## 最终独立质检阻塞

- 安全后端 `studentProgress` 记录只持久化 `courseTime`；它能精确表达 `lessonDate + startTime`，但 schema、创建控制器和标准化回读结果均没有课程 `endTime` 字段。
- 原生成长页当前只能把记录的 `courseTime` 与老师“当前固定课表”联查后反推出结束时间。若固定课表随后被修改，旧评价无法证明或恢复保存当时的原课程结束时间，因此不满足“保存并回读同一完整 `classId / lessonDate / startTime / endTime` 课程上下文”的硬要求。
- 该缺口不能在允许修改的原生源码范围内可靠修复；将 `endTime` 仅保存到本机缓存、塞入评价文本或向后端发送未定义字段都不构成可信持久化。
- 本任务明确禁止修改安全后端、schema 和数据库结构，所以最终结果必须收口为 `BLOCKED`；此前的 `200` 保存与回读证据只证明 teacher/student/class/courseTime 归属，不足以把任务标记为 `READY_FOR_USER_MANUAL_TEST`。

## Synthetic 闭环证据

- 环境：Backend `127.0.0.1:5102`、MongoDB `127.0.0.1:27027`、database `dance-school-authz-sandbox`、`TRANSITION_PUBLIC_API_GATE=true`。
- 明确课程上下文：`2026-07-13 / 10:00-11:00`；来自 synthetic 老师 A 本人固定周一课表。
- 合法老师登录、本人 Profile、本人课程、本人班级学生：`200`。
- 错误密码：未签发 Token；无 Token：`401`；非老师、跨老师、跨校：`403`。
- 历史学生成长读取：`410`；LessonSnapshots：`503`；PrivateLessonSchedules：`503`。
- synthetic 评价保存：`200`；成长回读：`200`；目标 student/class/teacher/courseTime 一致；该学生记录数精确 `2 -> 3`。
- 后端既有 `testTeacherWebAuthzCompat.js`：`PASS`，覆盖无 Token/伪造/过期、同校未授课、跨校、合法写入与回读。
- 后端既有 `testPublicSensitiveReadClosure.js`：`PASS 38 requests`，数据库在受保护读取/410 验证中不变。
- 后端既有 `testTransitionPublicApiGate.js`：`FAIL`，仅因脚本仍硬编码旧统计 `SECURED_CORE=14 / BLOCKED=89`，而当前已接受策略为 `15 / 88`；任务禁止修改安全后端，实际 401/403/410/503 已由上述集成测试验证。

## 清理与保护现场

- 测试写入前 synthetic evaluation 为 2 条，测试后为 4 条；已执行 guarded reset + reseed，恢复基准 2 条评价、1 条成长记录。
- 本轮启动的 5102、27027 已停止；27028 未启动且最终关闭。
- 5001 `/health`：`200`；8080：`200`；5001、8080、27017 持续监听，未停止、重启或修改。
- 安全后端 worktree：`codex/p0-backend-authz-boundary / c924c77`，Git clean。
- 历史主工作区：`codex/phase-2-parent-safe-api / ad23a39`，原有 10 项 unstaged dirty 与空 index 保持不变。
- accepted tag：未创建；push：未执行；公网部署：未执行；真实数据库：未访问。

## 后端缺口补齐后的用户人工验收清单（当前不得开始）

1. 微信开发者工具打开 `/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild/miniprogram-webview-shell`。
2. 普通编译，确认没有新增 error。
3. 使用 synthetic 老师账号登录，确认显示本人资料。
4. 周日历选择有课日期，确认课程卡日期和 `10:00-11:00`。
5. 点击明确课程进入本人班级，确认页面继续显示同一日期和时间。
6. 查看班内 synthetic 学生并进入其中一名学生点评。
7. 确认点评页显示学生、班级、课程日期和开始/结束时间。
8. 填写 synthetic 个人观察和至少一项五维评分并保存。
9. 确认页面提示已保存且安全回读成功，然后进入“成长”。
10. 展开刚保存记录，确认学生、班级、日期、时间和内容一致。
11. 点击“重新进入这节课”，确认课程上下文恢复且未变成今天或页面打开时刻。
12. 返回后再次进入，确认上下文不丢失。
13. 从底部“班级”Tab 直接进入班级，确认学生可查看但点评入口显示“请先选课”。
14. 退出登录，确认回到登录页；再次访问受保护页面时不能看到旧会话数据。

后端缺口补齐并重新完成 synthetic 自动验证前不得开始人工验证；人工验证前不得记录 `USER_ACCEPTED`，不得创建 accepted tag。
