# P1-NATIVE-DS-01A 组件与样式清单

## 1. 扫描总量

本统计读取 `app.wxss`、9 个页面 WXSS、1 个组件 WXSS，以及对应 WXML。动态数据值未伪造，JS/WXML 内联颜色另列为运行时色源。

| 指标 | 当前数量 |
|---|---:|
| 页面 | 9 |
| 自定义公共组件 | 1 |
| WXSS 文件 | 11 |
| CSS 规则 | 920 |
| CSS 声明 | 3,753 |
| 静态 class 名 | 490 |
| `button` 实例 | 107 |
| 字面按钮 class 变体 | 56 |
| `input / textarea / picker / slider` | 14 / 13 / 14 / 2 |
| `canvas / image` | 4 / 3 |
| WXML 内联 style | 17 |

完整机器数据见 `P1_NATIVE_DS_01A_CURRENT_STYLE_DATA.json`。

## 2. 已命名的全局 token

来源：`miniprogram-webview-shell/app.wxss:1-33` 与 `utils/orpheus-ui.js:1-48`。

### 2.1 颜色

| 语义 | 值 | 当前判断 |
|---|---|---|
| Brand primary | `#258DA8` | A：正式 ORPHEUS 青蓝 |
| Brand primary dark | `#1F748B` | A |
| Brand primary soft | `#EAF4F6` | A |
| Growth coral | `#F18F7E` | A：只用于成长/真实完成点 |
| Growth coral soft | `#FFF0EC` | A |
| Text primary | `#17262D` | A token；C 页面采用不一致 |
| Text secondary | `#53656D` | A token；C 页面采用不一致 |
| Text muted | `#84939A` | A token；C 页面采用不一致 |
| Surface | `#FFFFFF` | A |
| Background | `#F5F7F8` | A |
| Border | `#DCE5E8` | A token；C 页面边框别名过多 |
| Complete | `#2F8F6B` | A 语义 |
| Pending | `#B8791A` | A 语义 |
| Danger | `#C35A5A` | A 语义；C 页面另有多种红色 |
| Info | `#258DA8` | A 语义 |

页面 WXSS 仍包含 619 次硬编码颜色：原始写法 190 种；将 `#fff` 与 `#ffffff`、rgba 空格差异归一后为 161 个不同 hex、27 个不同 rgb/rgba，共 188 个值。出现最多的硬编码值为：

| 值 | 次数 | 备注 |
|---|---:|---|
| `#FFFFFF`（含 `#fff` 归一） | 91 | 白色表面 |
| `#237F9E` | 60 | 与正式 `#258DA8` 接近但不相同，C |
| `#667085` | 45 | 页面常用次文字，但未命名为正式 token，B/C |
| `#475467` | 24 | 页面常用次文字，B/C |
| `#344054` | 23 | 页面常用主文字，B/C |
| `#27313D` | 19 | 深文字别名，B/C |
| `#2992B5` | 15 | 按钮/图表青蓝别名，C |
| `#EDF7FB` | 14 | 浅青背景候选，B |
| `#1D2939` | 13 | 深文字别名，B/C |

### 2.2 对象色预设

| 名称 | Accent | Surface | 使用边界 |
|---|---|---|---|
| ORPHEUS 青蓝 | `#258DA8` | `#EAF4F6` | 默认对象色 |
| 靛青 | `#6574B9` | `#EEF0FA` | 班级/学生/私教识别 |
| 鼠尾草 | `#5E8B72` | `#EDF4EF` | 同上，不自动代表完成 |
| 琥珀 | `#B57A27` | `#FFF4DF` | 同上，不自动代表待处理 |
| 紫灰 | `#846B95` | `#F4EFF6` | 同上 |
| 砖棕 | `#A36F5F` | `#F8EFEC` | 同上 |
| 石板蓝 | `#607A86` | `#EEF3F5` | 同上 |

对象色和状态色分离为 A。颜色名称、色点和勾选必须共同出现，不能只靠颜色传达选择。

### 2.3 间距、圆角、阴影、触控与动效

| Token | 值 | 当前判断 |
|---|---|---|
| `space-1..5` | `8 / 16 / 24 / 32 / 40rpx` | A token；B 作为正式阶梯候选 |
| `radius-small` | `14rpx` | A token；页面硬编码采用不一致 |
| `radius-medium` | `22rpx` | A token；页面常用 18rpx 更多，C |
| `radius-large` | `30rpx` | A token；页面常用 28rpx，C |
| `shadow-card` | `0 10rpx 28rpx rgba(23,38,45,.06)` | A token；页面另有 15 种写法，C |
| `touch-min` | `88rpx` | A：历史真机修复与守卫共同确认 |
| `motion-fast` | `180ms` | B：已命名但覆盖有限 |
| `motion-save` | `320ms` | B：已命名但覆盖有限 |

当前统计还包括：116 种 margin/padding/gap 组合、18 种圆角值、16 种阴影值、53 种 border 表达、80 种带单位数值。数值全集和次数在 JSON 中。

## 3. 字体系统现状

全局字体为：`-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", sans-serif`，属于 A。

`utils/orpheus-ui.js` 声明的目标字级：

| 角色 | size | weight |
|---|---:|---:|
| Metric | `42rpx` | 600 |
| Page title | `36rpx` | 600 |
| Section title | `31rpx` | 600 |
| Body | `28rpx` | 500 |
| Helper | `24rpx` | 400 |
| Primary button | `30rpx` | 600 |

但页面实际使用 23 个字号：`15, 16, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 34, 36, 38, 40, 42, 48, 52rpx`；权重为 `500/600/700/800/900`；line-height 有 21 种。24rpx 出现 51 次、23rpx 39 次、22rpx 34 次。

判断：目标字级是 A/B；实际页面为 C。15/16/19/20rpx 需要 Open Design 与可访问性复核，不能直接升级为正式辅助字号。

## 4. 组件族清单

### 4.1 导航与页框

| 组件候选 | 当前实现 | 页面 | 判断 |
|---|---|---|---|
| 原生 TabBar | `app.json` + 8 张 PNG | 4 个 Tab | A |
| 页面容器 | `.page-shell` / `.page` | 全部页面 | B/C：命名和内边距不同 |
| 页面标记 | `.eyebrow.page-eyebrow` | 9 个业务页 | A：文字 + 青蓝短下划线 |
| 页面标题区 | `.page-header` / `.schedule-header` / `.header` | 多页 | B/C |
| 返回入口 | 原生返回、`back-button`、`text-button`、`back-action` | 二级页 | C |

### 4.2 卡片

当前至少存在以下语义卡片：登录卡、课表卡、日历卡、课程卡、班级卡、私教卡、详情卡、状态卡、表单卡、删除确认卡、课前记忆卡、课堂记录卡、学生卡、评价卡、成长卡、资料卡、统计卡、品牌说明卡、反馈卡、图片面板。

- B：白底/浅底、轻边框、轻阴影、大圆角是高频共性。
- C：`card / section-card / state-card / detail-card / form-card / schedule-card` 等页面局部命名没有共享结构。
- C：圆角在 14/16/18/20/22/24/28/30/32/34rpx 与 999rpx 间并存。

### 4.3 按钮

语义上已出现：主按钮、次按钮、文本按钮、返回、重试、复制、保存、生成草稿、添加、删除、危险确认、日历切换、日期按钮、颜色选项、动作选项、状态选项、展开/收起、退出。

- A：关键触控目标目标值为 88rpx。
- B：`flex + align-items:center + justify-content:center + box-sizing:border-box` 已在主要课堂按钮反复使用。
- C：107 个实例、56 个字面 class 变体；全局只重置字体、box-sizing 和 `::after` border，没有统一 margin/padding/display/line-height。
- C：主色按钮同时使用 `#258DA8`、`#237F9E`、`#2992B5`。

### 4.4 表单与选择

| 控件 | 数量 | 当前模式 | 判断 |
|---|---:|---|---|
| input | 14 | 登录、搜索、班级/学生/排课、自定义动作 | B/C |
| textarea | 13 | 班级记录、学生反馈、私教报告、问题反馈 | B/C |
| picker | 14 | 舞种、级别、时间、出勤、文案偏好 | B/C |
| slider | 2 | 班课与私教五维 | A 功能边界；B 视觉模板 |
| label/form | 23 / 3 | 局部表单语义 | C：实现方式不统一 |

三段式内容选择、选中勾、动作状态、两列按钮、文字草稿是重复候选；但表单标题、帮助文案、错误位置、保存区和键盘安全区尚未形成统一组件契约。

### 4.5 状态与反馈

现有样式族：`.state-card`、`.notice`、`.error-card`、`.create-notice`、`.save-notice`、`.stats-state`、`.preclass-state`、`.student-state`、`.muted`、`.success`、`.error`、`.warning`、`.empty-state`。

- B：loading / empty / error / retry / success 已广泛存在。
- C：相同状态在不同页使用不同容器、颜色、位置和按钮。
- E：toast、inline、card、modal 何时使用没有正式决策；复制失败和登录过期没有统一模板。

### 4.6 数据可视化

| 组件 | 技术 | 边界 | 判断 |
|---|---|---|---|
| 完成进度环 | 共享 2D canvas 组件 | 真实 value/total；0 隐藏；完成才有 Coral 点 | A |
| 成长雷达/折线/图片 | 页面内 canvas | 只用真实有效分数；缺失不补 0 | A 数据边界；C 视觉实现 |
| 日历 marker | view/CSS + 对象色 | 班课/私教同时用形状与文字区分 | A |

## 5. 图标与资产

运行时引用 10 个图片资产：2 个品牌 PNG、4 个 Tab 的 selected/unselected 共 8 个 PNG。仓库另存 1 个冻结 SVG，但 WXML 当前不直接引用。

其他图形来源包括：`› / ⌄ / + / ＋ / ✓ / × / ↓ / 今 / 班 / 私` 文字符号、CSS 日历图标、canvas 进度环与成长图表。

判断：品牌与 Tab 资产为 A；其余为 C。当前没有正式的图标尺寸、描边、光学对齐、selected/disabled 状态和无障碍替代文本矩阵。

## 6. Open Design 应接收的组件输入

Open Design 可以把以下内容作为“现有事实”，但必须输出单一最终组件状态表后才能实施：

1. Page shell / header / page marker。
2. Native TabBar 四项结构。
3. Card 层级：surface、entity、state、form、modal。
4. Button 层级：primary、secondary、tertiary/text、danger、utility、choice、icon。
5. Form：field、textarea、picker、slider、validation、keyboard-safe footer。
6. Feedback：loading、empty、error、success、expired、copy fail、save fail。
7. Object color、status color、chart color 三套独立语义。
8. Progress ring、calendar marker、growth chart 的数据真实性边界。

本清单不决定这些组件最终长相。
