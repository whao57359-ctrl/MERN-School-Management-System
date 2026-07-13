# 当前唯一任务

## 任务身份

- 任务编号：`MP-RB-02-P0-HOME-RECOVERY`
- 任务名称：损坏原生首页技术完整性恢复
- 当前状态：`WAITING_MANUAL_TEST`
- 任务类型：native technical integrity repair
- 前序任务：`MP-RB-02-P0-HOME-RECOVERY-PLAN ACCEPTED / commit 1589276`

## 执行位置

- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`
- Branch：`codex/native-miniprogram-rebuild`
- 起始 HEAD：`158927654c8d54388b3c83df8e087d9060cbce60`

## 唯一目标

仅恢复原生首页 `pages/webview/index.js` 的技术完整性，使当前 WXML 所需登录、周历、选日、课程读取、重试与 Session 逻辑重新可执行；完成自动质检和提交后停在微信开发者工具人工视觉/交互验证门。不进行视觉重构，不改变页面结构、backend、API、数据或原工作区 C/D。

## 本轮允许修改与提交（2 文件）

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/webview/index.js`

## 禁止修改与禁止动作

- `app.json`、WXML、WXSS、project config、其他原生页面和 utils
- frontend、backend、API、schema、model、数据、配置、依赖和运行环境
- 原工作区 `/Users/wanghao/Documents/舞蹈老师教务系统` 的任何文件或 C/D dirty 现场
- Open Design token、视觉、页面职责和结构实现
- tag、push、其他 branch/worktree、stash、restore、reset、revert、amend

## 用户授权

- 用户明确回复：`确认 MP-RB-02-P0-HOME-RECOVERY-PLAN 通过；允许按计划修改并提交新 worktree 的 CURRENT-TASK.md 与 miniprogram-webview-shell/pages/webview/index.js，完成自动质检后推进到微信开发者工具人工视觉/交互验证门；不修改原工作区，不 tag/push。`

## 实施结果

- 已将 `pages/webview/index.js` 从 2 字节文本 `60` 恢复为 8669 字节的完整页面逻辑。
- 恢复后工作区文件的 Git blob hash 精确为 `6d1dfcb65c7f4cf3780058cd69257dba7fddc784`，与已审计恢复来源一致。
- 页面重新具备 `Page({...})`、登录、Session、老师头像、周历、选日、本人固定课表读取、重试与退出逻辑。
- 直接登录请求仅为现有 `POST /TeacherLogin`；登录后课程读取仅通过统一 Bearer helper 请求本人 `/Teacher/DanceClasses/:teacherId`；未新增 `/Admin/` 请求。
- 未修改 WXML/WXSS/manifest/utils/backend/frontend 或数据。

## 自动验证证据

- 目标首页及全部原生页面/app/utils JS：`node --check PASS`。
- `app.json`、project config 和全部页面 JSON：解析 `PASS`。
- 当前原生页面完整性 validator：`PASS 8 pages`。
- 从实施前 HEAD archive 构造的损坏 `60` fixture：validator 正确拒绝，报告异常短、缺少 `Page(...)` 和事件处理器。
- `node backend/scripts/smokeClassroomMainlineGuard.js`：`PASS 43/43`；仅为静态契约证据。
- 两文件限定 `git diff --check`：`PASS`。
- 使用当前 HEAD archive、原工作区既有依赖和仓库外临时目录执行 H5 staging build：`Compiled successfully`；未安装或更新依赖。
- H5 build 与静态守卫不能覆盖最新 H5 E2E `FAILED`，也不能替代原生开发者工具或真机验收。
- 原工作区 branch/HEAD、index 与 `CURRENT-TASK.md` + C/D 九项 dirty 现场保持不变。

## 独立质检结论

- 自动质检：`PASS AS TECHNICAL RECOVERY CANDIDATE`。
- 当前不能称为视觉通过、native-complete、runnable baseline 或 product-passed。
- OD GAP 14 卡与 Open Design 设计权继续有效；本轮没有选择最终 token、颜色、圆角或页面结构。

## 人工验证清单

1. 在微信开发者工具打开新 worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild/miniprogram-webview-shell`。
2. 执行“普通编译”，确认编译器没有新增 error。
3. 未登录态确认出现完整老师登录页，而不是空白、数字 `60` 或事件报错。
4. 使用既有 staging 测试老师账号登录，确认显示课表页和四个 Tab。
5. 切换一周日期，确认选中态、课程数和课程卡随日期变化；点课程卡可进入班级详情。
6. 依次打开班级、成长、我的，确认 tabBar 和返回路径可用；本轮不做写入操作。
7. 记录同一账号、普通编译结果和关键页面截图；任何失败都保持本任务为 `WAITING_MANUAL_TEST`。

## 下一动作

等待用户完成微信开发者工具人工视觉/交互验证并明确回复是否通过。通过前不进入 Open Design 视觉实施、不创建新 tag、不 push。
