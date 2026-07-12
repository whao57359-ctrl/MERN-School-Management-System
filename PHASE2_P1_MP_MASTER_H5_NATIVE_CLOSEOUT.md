# P1-MP-MASTER H5／原生逐项对照收口

## 1. 当前结论

原生老师主链与本轮 H5 对照功能已经逐项收口，代码、权限、staging 写入和开发者工具证据齐备。2026-07-12 用户已明确完成最终真机整包验收，本轮状态为 `ACCEPTED`。

## 2. 已完成并有证据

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

## 3. 已收口能力与最终人工证据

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

## 4. 最终真机验收清单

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

## 6. 当前验证汇总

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
