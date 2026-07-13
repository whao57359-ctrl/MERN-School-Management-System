# P1-MP-MASTER H5／原生逐项对照收口

## 1. 历史验收结论与当前状态

2026-07-12，原生老师主链与当轮 H5 对照功能曾按当时的代码、权限、staging 写入、开发者工具和用户真机证据验收为 `ACCEPTED`。该结论属于历史验收事实，不再代表当前工作区或当前可运行产品基线。

后续独立复查发现冻结后 P0 首页完整性事故；旧 tag `v0.2-p1-mp-master-accepted` 因此仅保留为历史冻结记录。2026-07-13 最新 H5 web-view E2E 已终止为 `FAILED`。当前 `MP-RB` candidate checkpoint 已分别保护 A 于 `614adbf`、B/E 于 `ff8288a`，但仍不得据本文顶部的历史结论或 candidate commits 标记 native-complete、H5-passed、runnable baseline 或 product-passed。

## 2. 历史验收时已完成并有证据

| H5 能力 | 原生状态 | 权限/验证证据 |
|---|---|---|
| 登录、Session、401/403/Network | 已完成 | 统一 `teacher-request`；Bearer JWT；失效清 Session |
| 四个主入口 | 已完成 | 课表、班级、成长、我的 tabBar |
| 今日/选日课表 | 已完成 | Open Design 比例；本人班级；固定排课 |
| 班级列表/详情/学生 | 已完成 | 本人班级集合匹配；班内学生 JWT 接口 |
| 建班、排课、空班删除 | 已完成 | Teacher 安全接口；专项 staging 验收 |
| 添加/编辑学生 | 已完成 | 本人班级归属；专项 staging 验收 |
| 班级共性课后记录 | 已完成 | `ClassSessionReport` 新契约；06I staging PUT/GET |
| 学生基础记录 | 已完成 | 06B/06J 门禁；06E staging POST/成长回读 |
| 班级继承 + 学生个性页 | 已完成 | 10B 真实关联 POST；继承快照、个性字段、五维与家长文案成长回读 |
| 成长最新记录 | 已完成 | Teacher 聚合接口；搜索；展开；`attendanceStatus` 修复 |
| 个人资料/偏好 | 已完成 | Profile GET；Preferences PATCH 仅白名单字段 |
| 问题反馈 | 已完成 | 本地文本 + 剪贴板；无后端写入 |
| 退出登录 | 已完成 | 二次确认；取消不清 Session |
| 私教列表/报告完整 CRUD | 已完成 | 本人排课/报告 GET/POST/PUT/DELETE；08A 归属门禁；08C/08D staging 清理 |
| 个人中心统计 | 已完成 | 本人班级、去重学生、固定课表与本周私教聚合；09C staging 回读 |

## 3. 历史收口能力与当时人工证据

### A. TrainingRecord 输出闭环

- 10B 已完成一次真实 `classLessonRecordId` 关联 POST；保存后按钮禁用，防止重复提交。
- 家长文案显示实际 `AI` 或 `fallback` 来源；本次 staging 证据为 AI 草稿，并要求老师确认修改。
- 成长中心已回读 06I 继承内容、10B 个性字段、81/82/83/84/85 五维评分和独立趋势。
- 06L 已补齐本地 Canvas 成长图片生成、预览和相册保存入口，拒绝权限／失败有中文提示；真机相册保存待最终人工验收。
- 06L 已补齐同一学生最近五次记录的五个独立维度展示与图片内五维折线，不以均值替代趋势。

### B. 私教完整 CRUD

- 08C 已补齐本人班级学生的私教排课创建、编辑和安全删除；staging 虚构对象完成 POST／PUT／DELETE 后已清理。
- 08D 已补齐本人私教报告编辑与安全删除；staging 虚构报告完成 POST／PUT／DELETE 并回读空态。
- 08D 关联测试排课已安全删除，当前 staging 私教排课与报告均为空。
- 报告和排课删除均只作用于本轮新建虚构对象，未修改既有业务数据。

### C. 个人中心统计

- 09C 已补齐负责班级、班级学生、本周课程统计卡；只聚合本人班级、班内学生与本人私教排课。
- 班级学生按 id 去重；本周课程由固定周课表时段与本周私教排课组成，不新增接口。

### D. 统一 Network 与真机证据

- 全原生 JS 请求面扫描未发现 `/Admin/` 调用；所有老师业务读写均经 `teacherRequest` 携带 Session。
- 读取面限定为 Profile、本人 DanceClasses、本人 ClassSessionReports、班内 Students、本人 StudentProgress、本人 PrivateLessonSchedules/Reports。
- 写入面限定为 Teacher 班级/排课/班级记录/私教路由、受老师归属门禁的 ProgressCreate 与 ParentFeedbackDraft；payload 不发送 teacher、teacherId、school 或 schoolId。
- 开发者工具 Network 已见关联班级记录 GET、ProgressCreate POST 与 StudentProgress GET 均成功；静态权限测试覆盖本人成功和越权拒绝。
- 开发者工具证据仍不能替代以下最终用户真机验收。

## 4. 2026-07-12 真机验收清单

1. 登录后依次打开课表、班级、成长、我的，确认四个原生入口和返回路径正常。
2. 课表确认今天默认显示、点日期切换、班级色卡与 Open Design 比例正确。
3. 班级确认本人班级、固定排课、学生列表、班级共性记录和学生“课后评价”入口正常。
4. 成长确认 Test071 最新 10B 记录可展开，继承内容、个性观察、五维趋势和家长文案完整。
5. 成长图片确认可生成、预览；真机允许相册权限时可保存，拒绝权限时显示中文提示。
6. 我的确认教学统计显示负责班级 1、班级学生 1、本周课程 3；进入私教页后排课和报告均为空态。
7. 退出登录弹窗点取消后 Session 保留；本轮无需实际确认退出。
8. 如任一步失败，记录同一账号、页面路径、操作步骤与截图，不以编译通过代替真机验收。

## 5. 已完成小任务

1. `P1-MP-MASTER-06L`：成长图片与五维趋势原生只读输出。
2. `P1-MP-MASTER-08C`：私教排课 CRUD。
3. `P1-MP-MASTER-08D`：私教报告编辑/删除与虚构对象闭环。
4. `P1-MP-MASTER-09C`：个人中心统计聚合。
5. `P1-MP-MASTER-10B`：06K 关联 POST、全链 Network、真机验收清单与最终归档。

## 6. 2026-07-12 历史验证汇总

- 2026-07-12 用户明确回复 `P1-MP-MASTER H5／原生逐项对照收口验收通过`，最终真机证据已补齐。
- 相关 JS `node --check` 通过。
- 06B、06H、06J、08A 权限隔离测试通过。
- 微信开发者工具最终普通编译 0 errors，“问题”总计 0；成长 Canvas 有开发者工具性能建议，不影响现有 API 可用性。
- 08C/08D staging 虚构私教排课与报告均已删除，最终回读空态。
- 09C staging 统计回读为 1 个负责班级、1 位班级学生、3 节本周课程。
- 10B staging 唯一关联记录 POST 成功并由成长中心完整回读。
- 截至用户验收通过时尚未 commit、tag、push、上传体验版或上线；随后仅按明确授权创建本地 checkpoint commit 与 accepted tag。

## 7. Accepted checkpoint

- 版本：`P1-MP-MASTER H5／原生逐项对照收口`
- 日期：`2026-07-12`
- 分支：`codex/phase-2-parent-safe-api`
- 起始提交：`d1e1ff7`
- 计划标签：`v0.2-p1-mp-master-accepted`
- 备份：本 checkpoint 未创建额外 zip；以本地 Git commit 与 annotated tag 冻结。
- 验证：相关原生 JS 语法检查、四项权限／契约脚本、微信开发者工具编译、staging CRUD／关联回读和用户最终真机验收均通过。
- 已知限制：成长 Canvas 使用旧接口，开发者工具提示性能建议；不影响本轮已验收功能。测试用 `Test071` 10B 关联成长记录保留在 staging 作为验收证据。
- 下一步：如需远端备份，另行授权后先 push 分支，再 push accepted tag；不得自动上线。

## 8. Post-freeze P0 incident（P1-MP-P0-01）

### 8.1 发现

- 2026-07-12 对冻结提交 `a7daf4a` 进行独立复查时发现，`pages/webview/index.js` 被误覆盖为单独的数字 `60`，登录、Session、周日历、选日课表与页面事件全部丢失。
- 单独执行 `node --check` 仍然返回成功，因为数字表达式属于合法 JavaScript；原冻结验证只证明语法可解析，没有证明页面执行了 `Page(...)` 注册，也没有核对 WXML 事件处理器。
- 同次复查时 staging 公网请求返回 404。该地址仍是既有 staging 固定入口，P0 修复不得切换到生产地址绕过；必须恢复 `5002 -> 8081 -> dance-2026-staging` 运行链后重新验证。

### 8.2 修复边界

- `P1-MP-P0-01` 只恢复原生首页和 staging 只读主链，不修改 backend、API、schema、model、生产环境或业务数据。
- 首页逻辑以 Git 对象库中可恢复的周日历版本为基线，补齐与当前 WXML 匹配的稳定班级色、日期课程色点和课程卡颜色。
- 新增原生页面完整性检查：页面 JS 必须非空、必须注册 `Page(...)`，且 WXML 绑定的事件处理器必须存在；临时 `60` fixture 必须被拒绝。

### 8.3 冻结状态说明

- 旧 tag `v0.2-p1-mp-master-accepted` 保留为历史冻结记录，不移动、不删除，但不再作为可运行发布基线。
- 本节不覆盖此前真实 staging 写入、权限隔离和人工验收的历史事实；它记录的是冻结提交形成后出现的首页文件完整性事故。
- P0 修复必须重新取得微信开发者工具、Network 和用户人工验收证据；用户明确回复 `P1-MP-P0-01 验收通过` 前，不得创建新的 accepted commit/tag。

### 8.4 P0 修复任务当时证据

- 首页 `Page(...)`、登录、Session、周日历、选日课程、稳定班级色点和课程卡颜色已恢复；旧 Session 的 401 已验证会回到完整登录页并隐藏业务 Tab。
- 原生页面完整性检查通过 8 个页面，并能拒绝仅含 `60` 的临时损坏 fixture；全部原生 JS 语法检查、四项权限/契约脚本及 `git diff --check` 通过。
- staging 本地 backend `5002`、H5/API proxy `8081` 与公网固定子域健康检查均返回 `environment=staging`；未切换或启动生产运行链。
- 该 P0 修复任务在本段记录时状态为 `WAITING_MANUAL_TEST`：统一测试老师密码不写入仓库，仍需用户在微信开发者工具人工登录并补齐课表选日、班级、学生列表、课后评价只读入口以及成长/我的 GET 200 证据。

## 9. 2026-07-13 当前工作区事实覆盖层

- 当前分支仍为 `codex/phase-2-parent-safe-api`；HEAD 为 B/E candidate commit `ff8288a`。A 已保护于 `614adbf`，历史冻结 commit/tag 为 `a7daf4a` / `v0.2-p1-mp-master-accepted`，旧 tag 没有移动或删除。
- 当前 dirty `miniprogram-webview-shell/app.json` 只注册一个 H5 web-view 页面，不再等同于本文件历史验收时的 8 个原生页面和四项 tabBar。
- 第 8.4 节“validator 通过 8 个页面”仅是 P0 修复任务当时的历史证据。最新只读验证中，validator 对当前注册表报告通过 1 个页面；因它没有预期页面清单或 tabBar 契约，该结果不能证明原生主链完整。
- 最新 `P1-MP-MASTER-H5-E2E-WRITE-QA-01` 已按用户指令终止为 `FAILED`：真机回看与成长图片长按保存未完成，模拟器确认回看日期上下文错误与退出后 Session 未清除。
- 当前 A（`614adbf`）与 B/E（`ff8288a`）仅作为 candidate checkpoint commits 保留；M 为待独立提交审查的元数据，C/D 九文件继续排除且保持 unstaged。本文作为历史 closeout 与事故记录保留，不单独构成当前产品验收或发布依据。
- 三段 candidate 提交全部完成并复核前不得申请 tag；tag、重构 branch/worktree 与 push 仍需各自独立授权，不得自动开始 `MP-RB-01`。
