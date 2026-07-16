# P1-NATIVE-DS-01A UI 差异与风险报告

## 1. 风险口径

本报告不等于缺陷修复单，也不宣布当前功能验收结果。`P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1` 继续保持 `WAITING_MANUAL_TEST`；这里的“高/中/低”仅表示 Open Design 建模前的漂移与误操作风险。

## 2. 最明显的三类混乱

### 2.1 颜色看似统一，实际存在多套近义别名

正式 ORPHEUS 主色是 `#258DA8`，但页面里 `#237F9E` 出现 60 次，`#2992B5` 出现 15 次；主文字也同时使用 `#17262D / #1D2939 / #1F2937 / #27313D / #344054` 等。619 次硬编码颜色形成 190 种原始写法，格式归一后为 188 个值。

影响：Open Design 如果按截图抄色，会把历史局部修复误当成正式 token；同一状态在不同页会继续漂移。分类 C，高风险。

### 2.2 组件外观靠页面局部复制，修复不能自然传递

当前有 920 条 CSS 规则、490 个静态 class 名、56 个字面按钮 class 变体，但只有 1 个自定义公共组件。白卡、页眉、状态卡、表单、按钮在每个页面各自实现。

影响：一次真机按钮修复可能只修到一个页面；新增页面会继续复制近似值。分类 C，高风险。

### 2.3 按钮居中已有正确模式，但没有全局契约

正确模式已经在课堂内容、私教主操作、学生反馈保存等处反复出现：

```text
display: flex
align-items: center
justify-content: center
min-height: 88rpx
box-sizing: border-box
```

但全局 `button` 只设置 `box-sizing`、字体和 `::after` border；没有统一重置 margin、padding、display 和 line-height。`retry-button`、`back-button`、`logout-button`、部分表单按钮仍依赖原生 button 行盒或页面局部 line-height。

影响：不同微信版本、字体、长文案和子图标组合下可能再次出现文字贴顶、基线偏移、宽度退化。历史真实手机截图已经证明这类问题发生过；当前功能任务仍未真机验收。分类 C，高风险。

## 3. 按钮文字居中专项

### 3.1 已检查的原因

| 检查项 | 当前事实 | 风险 |
|---|---|---|
| `display` | 主要课堂按钮为 flex；重试/返回/退出等不完全一致 | 高 |
| `align-items` | 正确模式用 center；并非所有按钮都有 | 高 |
| `justify-content` | 正确模式用 center；带左右子项时另有 space-between | 中 |
| `height/min-height` | 88rpx token 广泛使用；仍有 56/64/72/80/92/106rpx 等 | 中 |
| `line-height` | 有相对值、64/72/80rpx、88rpx token 等多套 | 高 |
| padding | 按钮存在 30 余种组合，部分带不对称左右留白 | 中 |
| `box-sizing` | 全局已设 border-box；这是稳定基础 | 低 |
| 微信原生默认 | 未完整清 margin/padding/line-height；历史已发生宽度/基线退化 | 高 |
| `button::after` | 全局去边框；多页仍重复声明 | 低/残留 |
| 父容器 | Grid 曾在真机失效，当前核心布局已改受限 Flex；其他局部仍有 grid | 中 |
| 图标/文字组合 | `+ / ✓ / › / 日历 CSS 图标` 有不同布局方式 | 中 |
| absolute | 私教箭头、日历图形等局部使用，需光学居中 | 中 |

### 3.2 当前高风险样本

| 样本 | 代码证据 | 原因 |
|---|---|---|
| `.retry-button` | `webview/index.wxss:666-679`、`class-detail/index.wxss:644-657` | `inline-block`/普通 line-height 与 88rpx 高度组合，未使用统一 flex center |
| `.back-button` | `class-detail/index.wxss:644-657` | 有最小高度但缺统一居中声明 |
| `.logout-button` | `profile/index.wxss:296-326` | 与 retry/secondary 同组设置触控高度，居中逻辑不统一 |
| `.submit-student-button` | `class-detail/index.wxss:299-427` | 主要靠原生文本布局；长文案/加载态需复核 |
| `.selected-chip` | `class-detail/index.wxss:194-197` | 88rpx 最小高度配 64rpx line-height |
| `.month-nav-button` | `webview/index.wxss:325-352` | 依赖等高 line-height；动态字体/换行弹性有限 |

这些是风险证据，不是本轮修复授权。

## 4. 完整差异清单

| ID | 级别 | 分类 | 事实 | 对 Open Design 的要求 |
|---|---|---|---|---|
| V-01 | 高 | C | 正式主色与页面青蓝别名并存 | 输出单一语义色表与旧值映射，不按页面抄值 |
| V-02 | 高 | C | 107 个 button / 56 个字面变体 | 输出按钮家族、尺寸、状态、图标与长文案契约 |
| V-03 | 高 | C | 仅 1 个公共组件，490 个静态 class | 明确优先组件化清单，不直接要求一次性重构 |
| V-04 | 高 | C | 班级页内嵌创建/排课/删除/颜色 | 先决定一级列表与维护表单的页面职责 |
| V-05 | 高 | C | 班级详情、学生反馈、私教均为长流程页 | 输出页面模板与分段/固定操作区方案 |
| V-06 | 中 | C | 23 个字号，含 15/16/19/20rpx | 输出最小可读字号和精简 type scale |
| V-07 | 中 | C | 18 个圆角、16 个阴影 | 输出层级化 radius/shadow token，不按组件逐个猜 |
| V-08 | 中 | C | 53 种 border 表达 | 区分 surface、selected、focus、error、divider |
| V-09 | 中 | C | 状态卡命名与位置多套 | 输出 loading/empty/error/success/expired 模板 |
| V-10 | 中 | C | PNG、字符、CSS、canvas 图标混用 | 输出图标来源、大小、描边、对齐、状态、替代文本 |
| V-11 | 中 | E | 暗色与高对比模式未定义 | 决定当前是否明确只做浅色；仍需给出对比度门槛 |
| V-12 | 中 | E | 动态字体未定义 | 给出中文长文案与大字号时的折行/堆叠规则 |
| V-13 | 中 | E | 键盘与固定 CTA 缺统一契约 | 定义输入聚焦、滚动、底部安全区、保存反馈 |
| V-14 | 中 | D | synthetic 图与真实手机证据混合 | 每张设计稿标清“设计目标/代码当前/真机已验收” |
| V-15 | 中 | C | 反馈页缺完整错误与复制失败模板 | 纳入通用复制/错误组件，而非页面特例 |
| V-16 | 低 | D | 多页重复 `button::after {border:0}` | 作为历史兼容残留记录，不升级为设计规则 |
| V-17 | 低 | B | 页眉短线、白卡、轻阴影反复出现 | 可升级候选，但需先统一数值和响应式行为 |

## 5. 可访问性与平台风险

以下只用于风险判断，不把 Apple HIG 直接当作微信小程序视觉答案：

- 触控：88rpx 接近常见移动 44pt/px 触控目标，是已成立基础；但次级按钮、文字按钮和图标按钮仍需逐项确认可触面积。
- 可读性：当前 15/16rpx 等极小值可能低于舒适阅读范围；需要真机与中文字体复核。
- 对比度：页面存在大量浅灰和对象浅色，尚无统一对比度矩阵；颜色不能单独传达状态。
- 图标：自定义图形需提供可访问名称；当前部分按钮已用 `aria-label`，但覆盖不完整。
- 布局：周/月历、长表单和固定 TabBar 需要在小屏、长中文、键盘弹起与安全区下验证。
- 动效：已有 180/320ms token，但 reduce-motion、loading 与保存反馈没有统一规则。

## 6. 截图与证据风险

- Open Design 预览是设计方向，不代表当前每页实现。
- R6/R7 三档截图明确是 synthetic 夹具，只证明对应宽度下的布局规则。
- R7-R1 / R7-R2 有真实手机问题与验收记录，但当前 guided-data dirty 改动在其后，不能被旧截图覆盖。
- `training-record` 等登录后页面当前缺完整真实截图时，只能写“缺少真实截图，仅有代码证据”。
- 不得用开发者工具编译、自动守卫或二维码替代真实手机验收。

## 7. 建议的评审顺序

1. GPT 先核对 A/B/C/D/E 分类是否忠于历史决定。
2. Open Design 先解决 token、组件状态、页面模板三组 C/E 问题。
3. 用户确认 Open Design 输出后，再单独创建小范围实现任务。
4. 当前功能任务继续按原流程等待真机验收；不得被本盘点改成 accepted。
