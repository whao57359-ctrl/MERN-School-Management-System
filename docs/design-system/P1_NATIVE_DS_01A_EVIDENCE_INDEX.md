# P1-NATIVE-DS-01A 证据索引

## 1. 证据优先级

1. 当前工作树 `miniprogram-webview-shell/`：当前 UI 事实。
2. `HEAD cd4c2ae` 与用户明确通过的历史任务：已确认基线事实。
3. 用户确认的设计交接/冻结品牌材料：设计约束。
4. 真实手机截图与明确结论：对应候选和页面的真实表现。
5. 微信开发者工具截图、synthetic 视觉夹具、自动守卫：辅助证据，不能替代手机验收。

当前 guided-data 功能任务的 dirty 源码晚于部分 R6/R7 截图，因此冲突时以“当前代码说明当前结构、手机截图只说明其对应候选”处理。

## 2. 当前代码证据

根目录：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild/miniprogram-webview-shell`

| 证据 | 路径 | 用途 |
|---|---|---|
| 页面与 Tab 注册 | `app.json:2-51` | 9 页、4 Tab、Tab 图标与颜色 |
| 全局 token 与 button reset | `app.wxss:1-50` | 颜色、间距、圆角、阴影、88rpx、全局按钮边界 |
| JS 语义 token / 7 色对象色 / type scale | `utils/orpheus-ui.js:1-48` | 正式命名数据 |
| 登录与课表 | `pages/webview/index.wxml`、`index.wxss`、`index.js` | 登录、周/月历、课程卡、状态 |
| 班级 | `pages/classes/index.*` | 列表、创建、排课、删除、配色 |
| 班级详情 | `pages/class-detail/index.*` | 课前记忆、班级记录、学生管理、课堂内容 |
| 学员选择 | `pages/student-review-list/index.*` | 真实完成状态与进度环 |
| 学生反馈 | `pages/training-record/index.*` | guided data、五维、文案、保存与回读 |
| 私教 | `pages/private-lessons/index.*` | 私教排课、动作、五维与报告 |
| 成长 | `pages/growth/index.*` | 列表、详情、canvas 与图片 |
| 我的 | `pages/profile/index.*` | 资料、统计、偏好、品牌与反馈入口 |
| 问题反馈 | `pages/feedback/index.*` | 文本、计数、复制、清空 |
| 唯一公共 UI 组件 | `components/progress-ring/index.*` | 真实 value/total 进度环 |
| 品牌资产 | `assets/orpheus/A2_brand-teal.svg`、`_64.png`、`_180.png` | 冻结品牌图 |
| Tab 资产 | `assets/tabbar/*.png` | 4 项 selected/unselected 图标 |

## 3. 当前任务与验收边界

| 文件 | 关键事实 |
|---|---|
| `CURRENT-TASK.md` | 当前 guided-data 功能代码已实现但仍等待人工验收；不得由本审计升级状态 |
| `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md:3-29` | R7-R1 候选状态、二维码、synthetic 证据与手机优先复检边界 |
| `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md:67-110` | R6 ORPHEUS 视觉系统检查与自动证据边界 |
| `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md:176-202` | 完整原生手机验收链；编译/preview 不替代人工结论 |

## 4. 已确认设计与历史事实

仓库根目录：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`

| 文件 | 用途 | 本审计采用范围 |
|---|---|---|
| `PHASE2_P1_MP_02E0C_TEACHER_MOBILE_UI_DESIGN_HANDOFF_SPEC.md` | 已确认设计语言、四 Tab、对象色/状态色、页面规则 | A 级产品与导航约束；不照搬旧数值冲突 |
| `PHASE2_P1_MP_02E0A_TEACHER_MOBILE_UI_STYLE_TEMPLATE_LOCK.md` | C+B 风格、页面与组件模板 | 历史方向证据 |
| `PHASE2_P1_MP_02E0B_CODEX_UI_DESIGN_MEMORY_HANDOFF.md` | 用户对首页、日历、固定工具栏的反馈 | 历史确认与设计权边界 |
| `PHASE2_P1_MP_02E_TEACHER_MOBILE_UI_BLUEPRINT.md` | 页面地图与 loading/empty/error 等状态 | 状态覆盖候选 |
| `PHASE2_P1_MP_02E0D_TEACHER_H5_ROUTE_UI_MAPPING.md` | 页面职责、颜色语义与路由映射 | 历史职责证据，不代表当前原生实现 |
| `PHASE2_P1_MP_OD_GAP_01_NATIVE_H5_OPEN_DESIGN_FULL_CHAIN_MAP.md` | 原生/H5/Open Design 差距、token 冲突 | C/E 问题来源 |
| `PHASE2_P1_MP_02E0A_OPEN_DESIGN_STYLE_TEMPLATE_HANDOFF.md` | Open Design 负责设计、Codex 负责事实映射 | 设计权边界 |
| `design-qa.md` | Open Design 首页与原生首页比例对照 | 只覆盖当时首页 |

主仓库战略资料：

- `/Users/wanghao/Documents/舞蹈老师教务系统/docs/strategy/ORPHEUS_Class_Codex_战略指令包_v1.0/`
- 用途：ORPHEUS Class 长期产品与协作边界；不替代当前页面代码。

## 5. 自动守卫证据

| 文件 | 检查重点 | 边界 |
|---|---|---|
| `scripts/test-native-orpheus-ui.js` | 正式 token、7 色对象色、进度环、Logo 使用、9 页规则 | 静态规则，不是视觉验收 |
| `scripts/test-native-r7-ui.js` | R7 页眉、配色标签、布局与按钮规则 | 静态规则，不是当前 guided-data 手机验收 |
| `scripts/validate-native-core-chain.js` | 原生主链和页面保护 | 功能/结构证据 |
| `NATIVE_REAL_DEVICE_TEST_CHECKLIST.md:108-110` | 27/27、9/9、71/71、编译 Problems 0 等 | 明确不能替代手机 |

本盘点没有重新运行会写业务数据或改变运行态的测试；只读取既有结果与源码。

## 6. 设计与截图证据

### 6.1 Open Design 方向图

- `/Users/wanghao/Downloads/低饱和 Open Design 色系预览.png`
- 覆盖：课表、班级、课堂、我的、反馈、家长文案、成长、空班级 8 屏。
- 证据类型：历史设计方向；不是当前 9 页一一实现证明。

### 6.2 R6 三档 synthetic 视觉包

目录：

`/Users/wanghao/.codex/visualizations/2026/07/15/019f64a2-6182-7112-aa1a-f6ce1eb03f1e/native-preview-r6-20260715-1548-c4fe414-dirty/screens/`

| 文件 | 对应页面/组件 |
|---|---|
| `01-home-320.png` | 课表首页 |
| `02-week-calendar-375.png` | 周历 |
| `03-month-calendar-430.png` | 月历 |
| `04-classes-430.png` | 班级列表 |
| `05-class-card-375.png` | 班级卡 |
| `06-private-card-375.png` | 私教卡 |
| `07-class-actions-375.png` | 班课动作 |
| `08-private-actions-375.png` | 私教动作 |
| `09-student-select-320.png` | 学员选择与进度 |
| `10-review-sliders-375.png` | 学生反馈五维 |
| `11-growth-list-320.png` | 成长列表 |
| `12-growth-detail-375.png` | 成长详情 |
| `13-profile-430.png` | 我的 |
| `14-color-panel-375.png` | 对象配色 |
| `15-about-375.png` | 品牌说明 |
| `16-empty-state-320.png` | 空态 |

边界：明确 synthetic；只证明相应宽度的视觉夹具。

### 6.3 R7/R7-R1 视觉包

R7 目录：

`/Users/wanghao/.codex/visualizations/2026/07/15/019f64a2-6182-7112-aa1a-f6ce1eb03f1e/native-preview-r7-20260715-c4fe414-dirty/screens/`

关键文件：`home-320.png`、`classes-375.png`、`review-320.png`、`saved-375.png`、`complete-430.png`、`profile-430.png`、`actions-320.png`、`classbottom-375.png`。

R7-R1 目录：

`/Users/wanghao/.codex/visualizations/2026/07/15/019f64a2-6182-7112-aa1a-f6ce1eb03f1e/native-preview-r7r1-20260715-c4fe414-dirty/`

关键文件：`visual-home-320.jpeg`、`visual-classdetail-375.jpeg`、`visual-create-430.jpeg`。

边界：仍为 synthetic/浏览器视觉证据；`visual-classdetail-375.jpeg` 还包含桌面浏览器外壳，不能当真机截图。

### 6.4 当前 guided-data 候选

- `/Users/wanghao/.codex/visualizations/2026/07/16/019f6933-7dc5-7b70-974f-b2f243bed61e/native-r1-preview-20260716/preview.png`
- 类型：preview 二维码，不是页面截图。
- 结论：登录后当前 guided-data 页面缺少完整真实截图时，标记“缺少真实截图，仅有代码证据”；不暂停本盘点，也不伪造页面图。

## 7. 页面—截图覆盖矩阵

| 页面 | Open Design | R6/R7 synthetic | 当前真实截图 | 结论 |
|---|---|---|---|---|
| 课表/登录 | 有课表方向 | 有 | 未完整覆盖当前 dirty | 代码为当前事实 |
| 班级 | 有 | 有 | 历史真机问题/验收记录存在 | 不外推到当前 dirty |
| 班级详情 | 有课堂方向 | 有 | 历史真机问题记录存在 | 当前结构以代码为准 |
| 学员选择 | 无独立完整稿 | 有 | 无当前截图 | 仅代码 + synthetic |
| 学生反馈 | 有反馈方向 | 有 | 当前 guided-data 无完整截图 | 缺少真实截图，仅有代码证据 |
| 私教 | 无完整独立 Open Design | 有 | 历史真机问题记录存在 | 不外推到当前 dirty |
| 成长 | 有 | 有 | 无当前截图 | 代码 + synthetic |
| 我的 | 有 | 有 | 无当前截图 | 代码 + synthetic |
| 问题反馈 | 无完整实现对照 | 无明确独立截图 | 无 | 缺少真实截图，仅有代码证据 |

## 8. 本次扫描方法

- 读取 9 个页面、1 个自定义组件、`app.json/app.wxss` 与 `utils/orpheus-ui.js`。
- 统计 WXSS rule/declaration、颜色、字号、字重、行高、间距、圆角、阴影、border 与单位值。
- 统计 WXML 控件、button、表单、canvas、image、inline style。
- 对照历史设计交接、当前任务卡、真机清单、synthetic 与 Open Design 图片。
- Graphify 既有 `graphify-out/graph.json` 不存在；为避免产生范围外 `graphify-out/`，本轮未构建新图，只做只读路由/引用追踪。
- 临时扫描文件位于 `/tmp`，不属于项目交付；完成后删除。

## 9. 证据缺口

1. 当前 guided-data 登录后页面的真机截图。
2. 反馈页的真实截图与复制失败状态。
3. 暗色、高对比、动态字体与键盘弹起的统一实测。
4. 每个按钮变体在不同微信版本下的几何/光学居中证明。
5. 当前所有对象色与状态色组合的对比度计算。

这些缺口不会阻止本次 UI 盘点完成，但必须在 Open Design 方案和后续实现验收中明确补证。
