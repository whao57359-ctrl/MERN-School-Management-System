# 原生老师端手机扫码实机验收清单

## 候选身份

- 任务：`MP-RB-04-NATIVE-PRODUCT-COMPLETION-PRIVATE-LESSON`
- 当前状态：`WAITING_MANUAL_TEST`
- 环境：`STAGING_REAL_DEVICE`
- 候选类型：微信开发者工具 preview；不是体验版、审核版或正式版
- 建议候选版本标识：`0.3.0-rc.2`（仅记录，未上传）
- 固定候选代码 commit：`4fe64c2fb7f9`
- 关键网络修复 commit：`473cccfb236af7310f12c62f024f85530a9916d3`
- preview 来源 HEAD：`4fe64c2fb7f9`
- staging 后端运行候选：`cdb9c95-private-routes`（回滚点：`dee03b8-private-lesson`）
- API Base URL：`https://dance-2026-staging.vip.cpolar.cn`
- request 合法域名：`https://dance-2026-staging.vip.cpolar.cn`
- preview 生成时间：`2026-07-15 13:10:28 +0800`
- 二维码：`/Users/wanghao/.codex/visualizations/2026/07/15/019f6402-be0b-7bd3-ac3e-80bcab58ff7d/native-preview-20260715-131028-4fe64c2fb7f9/preview-4fe64c2fb7f9.png`
- 二维码 SHA-256：`cb1fd0380cf6500b24616c79c8a179eb96e4b71e6f1e29da1a39bf7a3060051d`
- 测试账号安全文件：`/Users/wanghao/.codex/secrets/dance-school-staging/real-device-test.env`（本机权限 `600`；不要复制到聊天、截图或仓库）

preview 二维码的可用期由微信平台控制。如果手机提示二维码失效，应基于同一候选运行时代码重新执行 preview；不得改扫此前产物目录中的旧二维码。

## 自动验证已完成

- HTTPS `/api/health`：TLS 正常、HTTP `200`，返回 `{"status":"ok","environment":"staging"}`。
- 阿里云 cpolar：`active / enabled / Restart=on-failure`；`http -> 127.0.0.1:80`，再由 Nginx 转发至 `127.0.0.1:5103`。
- 最终公网边界：Nginx 只监听服务器 loopback，UFW 不再放行 `80/tcp`，公网 IP 临时 HTTP 已关闭；手机候选入口只使用 cpolar 保留域名 HTTPS。
- Mac 独立性：舞蹈项目旧隧道已停止，公网健康检查仍通过；其他项目 cpolar 和本机 `5001 / 8080 / 27017` 未触碰。
- 微信开发者工具：服务端口开启、CLI 已登录、正常域名校验开启、正确原生项目已重新打开、CLI preview 成功；代码包 `247964 bytes`。模拟器登录卡在 iPhone 12/13 视口内无横向溢出；该视觉检查不替代手机验收。
- 静态守卫：页面 `9/9`、核心链 `58/58`、五维滑杆与草稿 `PASS`、私教专项 `PASS`、草稿回归 `26/26`、JavaScript 语法和 JSON 解析通过；preview 打包配置明确排除开发测试脚本、README 和私有 DevTools 配置。
- 公网 API：登录、Bearer Profile、周课程、班级学生、成长记录、班级共性记录均为 `200`；`401 / 403 / 410 / 503` 安全分支已实际验证。
- 公网写入链：既有 synthetic 班级共性记录、学生评价保存、成长记录回读和班级课次回读继续可用；本候选另完成一次私教排课创建、私教报告动作/五维（含零分）保存、回读、幂等更新和删除，全部通过 HTTPS staging，临时数据已清理且复查无残留。
- synthetic 数据：主老师有 2 个课程班；主测试班有 3 名虚拟学生，2 名有不同历史提醒、1 名无历史；另有其他老师、其他学校和隔离班级。
- 客户端不包含 AppSecret；测试密码、Token、Mongo URI、JWT Secret、SSH 私钥和二维码均未进入 Git。

非敏感运行日志位置：Nginx 请求证据在服务器 `/var/log/nginx/access.log`；API 与隧道状态分别通过 `journalctl -u dance-school-staging-api.service` 和 `journalctl -u dance-school-staging-cpolar.service` 查看。查看时不得复制 Authorization、连接串或完整敏感请求体。

## 手机验收步骤

1. 在手机微信中扫描上述候选二维码；不要开启“开发者调试”或“不校验合法域名”。
2. 确认首次启动直接进入原生老师端，不出现 H5 页面或 `web-view`。
3. 从本机安全文件读取 `STAGING_REAL_DEVICE_EMAIL` 和 `STAGING_REAL_DEVICE_PASSWORD`，登录；不要把密码粘贴到聊天。
4. 确认登录后首页显示本周课程，不出现 `404`、`502`、网络错误或旧环境数据。
5. 完全关闭小程序后重新打开，确认会话恢复且仍是同一 synthetic 老师。
6. 把小程序切到后台再恢复前台，确认页面与登录态正常。
7. 依次切换“课表 / 班级 / 成长 / 我的”，确认各主 Tab 顶部层级一致，没有重复“课表”标题、旧 H5 文案、左侧色条或卡片偏移。
8. 在首页展开月历、切换前后月、选择日期再收起，确认周/月选择保持一致；课程卡浅色底、边框、文字与点击区域稳定，不挤压或截断。
9. 选择 `RC测试拉丁舞综合班` 的一节明确课程，核对课程日期、开始时间和结束时间，确认进入班级详情且持有当前课次 `lessonContext`。
10. 查看班级课前教学记忆和三名 synthetic 学员提醒：A 与 B 内容不同，C 显示明确无历史空态；不得串学生或把网络错误冒充无历史。
11. 确认班级课次顺序严格为“教学提醒 → 班级记录/课堂内容 → 保存 → 下一步点评学员”，保存前不能越过班级记录直接点评。
12. 在课堂内容中分别检查拉丁舞、舞蹈基础和“素质训练”动作按钮，填写班级共性记录并保存；键盘弹出时输入区与保存按钮仍可见、可滚动且不出界。
13. 进入独立学员选择页，确认显示班级、课次、已/未点评人数与每位学员状态；选择一名学员进入评价页。
14. 拖动身体控制、音乐节奏、动作规范、协调能力、课堂表现五个 0–100 滑杆，填写个人观察、当前卡点、下节课重点和家长支持建议；离开再返回，确认精确到班级/学生/日期/开始结束时间的草稿恢复且不串课次。
15. 保存评价并返回成长记录，确认动作、五维和文字从 staging 回读，班级、学生和课次一致；下节课提醒只更新对应学员。
16. 生成、重新生成、编辑并复制家长草稿；确认重新生成只改变表达，不改老师已保存事实，且文案不含 Token、接口信息或内部建议字段。
17. 从“我的”进入“我的私教”，创建一条 synthetic 学员私教排课；确认只能选择本人班级学生，并可编辑日期、开始/结束时间和备注。
18. 打开该私教课，确认显示上次私教提醒；选择课堂动作，拖动五个 0–100 滑杆，填写观察、下次目标和家长反馈。离开再返回，确认草稿按私教 schedule 精确恢复。
19. 保存私教报告后，在原页回读并再次编辑保存；确认同一 schedule 更新同一报告，不产生重复报告。
20. 到首页确认该私教课已合并进周/月日历和当天卡片；到成长页确认有明确“私教”标记，动作、五维、观察、下次目标和家长摘要均能回读，返回时仍是同一私教 schedule。
21. 回到“我的”，确认本周教学统计已计入私教排课；再删除刚创建的私教报告与排课，确认列表和日历刷新且不影响班级记录。
22. 返回班级页和私教页各重新进入一次，确认不串班、不串学生、不串课次，私教报告不写入班级 StudentProgress。
23. 在网络断开时触发一次读取，确认显示网络错误；恢复网络后重试成功，不把网络错误显示成无历史。
24. 完全关闭并重新打开小程序，确认会话恢复；随后退出登录，确认回到登录页且 Token、班级课次与私教课次上下文均已清理。
25. 记录最终结论：`验收通过`，或注明失败步骤、页面、可见错误和发生时间；不要附带密码、Token 或真实学生信息。

测试失败时请保留：失败步骤编号、手机型号与系统版本、微信版本、Wi-Fi 或移动网络类型、发生时间、可见错误原文，以及不包含密码、Token、测试账号文件或真实数据的页面截图。不要只回复“打不开”。

## 已知限制与边界

- DevTools Debugger 历史记录仍显示一条 `12:57` 的旧 `timeout` 和两条基础库非阻塞提示；本次正确项目重新打开后 Problems 为 `0`，CLI preview 退出成功。手机若出现 timeout，应记录具体步骤与时间，不得用历史记录替代实机结果。
- 当前是 cpolar staging 测试入口，不是备案生产域名，不得用于正式审核或发布。
- 当前只预置 synthetic 数据，不含真实学生、家长或生产学校信息。
- 班级课次报告当前按班级、老师和日期唯一；同班同日课次无法唯一关联时，客户端应显示安全的 ambiguous 状态而不是猜测。
- 家长草稿当前允许规则化基础文案降级；不得宣称已调用 AI，除非界面有实际成功证据。

## 回滚与停止计费

- 仅停止公网候选入口：服务器执行 `sudo systemctl disable --now dance-school-staging-cpolar.service`；API、Nginx、MongoDB 可继续留在服务器本机。
- 停止整套 staging：依次停止并禁用 `dance-school-staging-cpolar`、`dance-school-staging-api`、`nginx`、`mongod`。操作前先确认没有正在进行的手机验收。
- 真正停止服务器持续计费：在阿里云轻量应用服务器控制台对该 staging 服务器执行到期不续费或退订。仅关机或停止 systemd 服务通常不会停止套餐计费。
- 删除 synthetic 数据、服务器或 Secret 属于不可逆动作，本任务未执行；需要时必须另行授权并先备份/确认范围。

## 数据恢复、重置与清理

- 当前候选快照：服务器 `/var/backups/dance-school-staging/real-device-rc-20260715.archive.gz`，权限 `600 root:root`；已通过 `mongorestore --dryRun`，不得下载到聊天或仓库。
- 只读检查：`sudo dance-school-staging-data status`。当前结果为 backup、API、MongoDB、cpolar 全部正常。
- guarded reset/reseed：先确认没有正在进行的手机测试，再执行 `sudo env DANCE_STAGING_DATA_CONFIRM=restore-real-device-rc-20260715 dance-school-staging-data restore-rc`。该操作会把 staging 专库恢复为本候选 synthetic 场景，并受数据库名与确认值门禁保护。
- 验收数据恢复：与 guarded reset/reseed 使用同一 `restore-rc` 命令；恢复后必须重新验证 HTTPS `/api/health`、登录和主测试班数据。
- 测试后清理：仅在用户完成验收并另行授权后执行 `sudo env DANCE_STAGING_DATA_CONFIRM=drop-staging-synthetic-data dance-school-staging-data cleanup`。它只允许删除项目专用 `dance_school_staging`，当前未执行。
- restore 与 cleanup 都会短暂停止 staging API 并在操作后恢复；不得在用户手机测试期间执行，也不得用于生产或其他项目数据库。

## 人工门禁

- 手机实机验收：`PENDING`
- 微信正式审核：`NO`
- 正式发布：`NO`
- 体验版上传：`NO`
- accepted tag：`NO`
- push：`NO`
- 生产数据：`NO`

用户明确回复“验收通过”之前，任务不得改为 `ACCEPTED`，也不得进入审核、发布、生产切换、accepted tag 或 push。
