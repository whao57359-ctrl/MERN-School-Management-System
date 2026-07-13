# 当前唯一任务

## 任务身份

- 任务编号：`MP-RB-02-P0-HOME-RECOVERY-PLAN`
- 任务名称：损坏原生首页技术恢复计划
- 当前状态：`WAITING_MANUAL_TEST`
- 任务类型：docs-only implementation planning
- 前序任务：`MP-RB-01-AUDIT ACCEPTED / commit 3e20a24`

## 执行位置

- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`
- Branch：`codex/native-miniprogram-rebuild`
- 起始 HEAD：`3e20a24b8e9882c2f13d62f2bd45c04e04b1f82a`

## 唯一目标

仅制定原生首页 `pages/webview/index.js` 的技术完整性恢复方案，使当前 WXML 所需登录、周历、选日、课程读取与重试事件重新具备可执行页面逻辑，并停在代码实施确认门。不进行视觉重构，不修改页面结构、backend、API、数据或原工作区 C/D。

## 拟允许修改（2 文件）

- `CURRENT-TASK.md`
- `miniprogram-webview-shell/pages/webview/index.js`

## 禁止修改与禁止动作

- `app.json`、WXML、WXSS、project config、其他原生页面和 utils
- frontend、backend、API、schema、model、数据、配置、依赖和运行环境
- 原工作区 `/Users/wanghao/Documents/舞蹈老师教务系统` 的任何文件或 C/D dirty 现场
- Open Design token、视觉、页面职责和结构实现
- tag、push、其他 branch/worktree、stash、restore、reset、revert、amend

## 已确认故障

- 当前 `pages/webview/index.js` 为 2 字节文本 `60`。
- 当前 WXML 需要 `handleLogin`、`onFieldInput`、`togglePasswordVisibility`、`retryPlannedTodayLessons`、`selectScheduleDate`。
- 8 页 validator 当前失败：页面逻辑异常短、缺少 `Page(...)` 以及上述事件处理器。
- `node --check` 对数字表达式会返回成功，因此不能单独作为恢复证据。

## 恢复来源与边界

- `d1e1ff7` 的 tracked 首页 JS 已落后于当前 WXML，不能直接整文件恢复。
- Git 对象 `6d1dfcb65c7f4cf3780058cd69257dba7fddc784` 为 8669 字节，包含当前 WXML 所需事件、`teacherInitial`、周历、选日、计划课程、登录/Session 与退出逻辑。
- 已在仓库外临时副本中用该对象替换损坏 JS；当前 8 页 manifest/WXML 与现有 validator 组合结果为 `PASS 8 pages`。
- 该对象仅作为可恢复源码证据。实施时必须形成普通工作区 diff，逐段审查请求面、Session、日期和导航，不以 blob 本身代替验收。

## 实施步骤

1. 再次核对 branch/HEAD、clean index、唯一目标文件和原工作区 dirty 隔离状态。
2. 仅把 Git 对象 `6d1df...` 的文本内容恢复到 `pages/webview/index.js`；不修改 WXML/WXSS/manifest/utils。
3. 逐段检查：登录只走现有 teacher request/session；课程只读本人 DanceClasses；周历/选日按固定课表；课程卡导航到现有 class-detail；退出清理现有 Session。
4. 运行目标 JS `node --check`、全部原生 JS `node --check`、JSON parse、8 页 validator、课堂静态守卫 `43/43`、限定 `git diff --check`。
5. 使用当前 HEAD 的 archive 和既有依赖在仓库外临时目录运行 H5 staging build；build 结果不替代原生验证。
6. staged 前逐文件 review，只显式暂存上述 2 文件并停在 commit 前独立质检门。
7. 技术提交与微信开发者工具人工验证分开；代码提交后仍必须普通编译并人工检查登录、周历选日、课程卡进入班级详情和四 Tab。

## 成功标准

- `pages/webview/index.js` 不再是 `60`，存在 `Page({...})` 与 WXML 全部 handler。
- 8 页 validator PASS，且能继续拒绝临时 `60` fixture。
- 无新增 `/Admin/` 请求；不改变 backend/API/schema/data。
- 原工作区 C/D dirty 清单不变。
- 只可称“首页技术完整性恢复候选”，不得称视觉通过、native-complete、runnable baseline 或 product-passed。

## 下一动作

等待代码实施确认。确认后只执行上述 2 文件范围，完成自动验证和 staged-set 独立质检；到微信开发者工具视觉/交互验证门时停下等待用户。

## 已验收前序：MP-RB-01-AUDIT

- 审计 commit：`3e20a24b8e9882c2f13d62f2bd45c04e04b1f82a`。
- Admin 与教师 H5 路由、H5 candidate build、静态守卫均有证据，但不能覆盖 H5 E2E `FAILED`。
- 当前移动产品基线判定为 `FAILED / NOT RUNNABLE`，直接原因是原生首页 2 字节损坏且 validator 失败。
- OD GAP 14 卡仍有效；技术恢复完成后才进入人工原生检查，视觉重构仍需 Open Design 确认。
