# P1-NATIVE-DS-01A → Open Design 正式交接

## 1. 交接目标

请基于当前原生小程序真实代码、已确认品牌与历史真机结论，产出可由用户确认的设计系统输入，不直接改代码、不复制现有页面局部值、不替产品决定业务路线。

一句话目标：把“已经有共同方向但仍靠页面局部修补的 9 页原生 UI”，整理成一套可命名、可比较、可验收的 token、组件和页面模板方案。

## 2. 你将收到的事实包

1. `P1_NATIVE_DS_01A_CURRENT_UI_INVENTORY.md`：9 页信息架构、职责与状态。
2. `P1_NATIVE_DS_01A_COMPONENT_STYLE_INVENTORY.md`：组件、颜色、字号、间距、圆角、阴影、图标与表单统计。
3. `P1_NATIVE_DS_01A_UI_VARIANCE_AND_RISK_REPORT.md`：不一致和按钮居中风险。
4. `P1_NATIVE_DS_01A_CONFIRMED_VS_UNCONFIRMED_RULES.md`：A/B/C/D/E 证据边界。
5. `P1_NATIVE_DS_01A_EVIDENCE_INDEX.md`：代码、历史设计、截图和守卫索引。
6. `P1_NATIVE_DS_01A_CURRENT_STYLE_DATA.json`：机器可读统计。

## 3. 必须保留的 A 级约束

### 品牌

- 名称：`ORPHEUS Class`。
- 正式品牌青蓝：`#258DA8`；品牌图为 V3.1 无光晕冻结版。
- 品牌图只出现在登录和品牌说明，不铺到业务卡、统计卡、按钮或进度环。
- 语气：克制、专业、低焦虑、课程工具感；不儿童化、不后台化、不做 AI 功能展厅。

### 导航和主线

- 一级 Tab 固定为 `课表 / 班级 / 成长 / 我的`。
- 课堂助手不是一级 Tab；私教为二级入口。
- 课堂主线以真实课程和课后反馈为中心。
- 班课顺序保留“教学提醒 → 班级记录/课堂内容 → 保存 → 点评学员”。

### 颜色与数据

- 班级/学生/私教对象色只作对象识别；状态色只表达状态，两者不能混用。
- 对象色来自预设色，不开放自由色盘或十六进制输入。
- 进度环只显示真实 `value / total`；0 隐藏；完成才显示 Coral 完成点。
- 成长图表缺失值不补 0。

### 平台与验收

- 原生微信 TabBar、导航栏与 button 行为必须纳入组件方案，不能只画网页卡片。
- 88rpx 为关键触控目标下限。
- synthetic 截图只证明布局，不代表真机验收；当前 guided-data 功能仍为 `WAITING_MANUAL_TEST`。

## 4. 不得照抄的当前代码值

以下是 C/D，不是设计答案：

- `#237F9E`、`#2992B5` 等近似青蓝不能因为出现次数多就取代 `#258DA8`。
- 23 个字号、18 个圆角、16 个阴影、53 个 border 不能全部保留为 token。
- `state-card / notice / error-card / save-notice` 等重复类名不能原样变成组件目录。
- 56 个按钮 class 变体不能逐个画成 56 个组件。
- `webview` 路由名、重复 `button::after`、synthetic 夹具标注不是视觉规则。
- 旧 Open Design 预览里出现的 sage/blue、14/20/22/24 圆角冲突必须重新收敛，不能由 Codex或 Open Design 隐式选择。

## 5. 本次希望 Open Design 产出的内容

### 5.1 Token 决策表

请输出一张单一最终表，并为每项注明：名称、值、语义、允许使用、禁止使用、迁移自哪些旧值、A/B/C/E 来源。

至少覆盖：

- Brand / accent / info / success / warning / danger。
- Background / surface 1-3 / border / divider。
- Text primary / secondary / tertiary / placeholder / disabled / inverse。
- Object color 7 组与状态色的严格边界。
- Type scale、line-height、weight、数字样式、最小字号。
- Spacing、radius、shadow、stroke、focus/selected ring。
- Touch target、safe area、TabBar/content bottom inset。
- Motion duration/easing 与 reduce-motion 处理。

### 5.2 组件状态表

请至少产出以下组件族；每个组件需有 default / pressed / selected / disabled / loading / error（适用时）、长中文、带图标、窄屏状态：

1. Button：primary、secondary、tertiary/text、danger、utility、choice、icon。
2. Card：surface、entity、state、form、modal/dialog、summary。
3. Page header：Tab 首页、二级详情、表单页。
4. Field：input、textarea、picker、slider、helper、validation。
5. Feedback：loading、empty、error、success、expired、copy fail、save fail。
6. Navigation：native TabBar、页内返回、二级入口、固定 CTA。
7. Data: progress ring、calendar marker、growth chart legend。
8. Object color picker：文字、色点、勾选、恢复默认。

### 5.3 页面模板

请先做模板，不先做 9 张孤立效果图：

- Tab 列表页：课表、班级、成长、我的。
- 上下文详情页：班级详情、学员选择。
- 长反馈页：学生反馈、私教反馈。
- 管理表单页：添加班级、固定排课、私教排课、学生管理。
- 简单工具页：问题反馈。

每个模板明确：顶部上下文、主体任务、唯一高强调动作、次级动作、滚动边界、TabBar/安全区、键盘、loading/empty/error/success。

### 5.4 图标与可访问性

- 明确 Tab 图标是否继续使用当前 PNG；若重画，保持四项语义不变。
- 建立 action icon 的统一尺寸、描边、圆角、光学对齐和 selected/disabled 规则。
- 不用 emoji 代替正式图标。
- 颜色状态必须配文字或形状；关键图标给出无障碍名称。
- 给出文字对比度、最小可读字号、44pt/88rpx 触控区、大字号/长中文重排说明。

## 6. 必须单独作出的决策

请不要把这些问题埋在效果图里：

1. 正式主色只保留 `#258DA8`，还是允许一个“交互青蓝”别名？若允许，语义是什么？
2. 页面文字色采用 ORPHEUS token，还是采用当前高频 `#344054/#475467/#667085` 系列？必须只给一个正式体系。
3. Card radius 最终是 14/18/22/28 中哪几档，各自对应什么层级？
4. 阴影是所有卡片都有，还是只用于浮层/主卡？
5. 班级创建、排课、学生管理从班级一级页拆到何种层级？
6. 学生反馈与私教反馈采用分段滚动、步骤式，还是单页折叠？
7. 主 CTA 是否固定；键盘弹起与 TabBar 共存时如何避让？
8. 反馈页的复制成功/失败使用 toast、行内状态还是卡片？
9. 当前版本是否明确只支持浅色；若是，也要定义高对比与系统字号边界。

## 7. 需要展示的关键状态

至少在组件或模板中覆盖：

```text
首次使用
没有班级
有班级但没有学生
有班级但没有固定课表
今天没有课
课程 loading / error / 401
班级记录待填写 / 保存中 / 保存失败 / 已保存
学员未点评 / 已点评 / 请假
动作未选 / 已选 / 有卡点 / 下节复习
五维未评分 / 已评分 / 历史证据不足
家长文案生成中 / 失败 / 草稿 / 已编辑 / 已保存 / 复制失败
成长无有效评分
网络断开后重试
键盘弹起与固定 CTA
```

## 8. 交付验收格式

Open Design 回传时请同时提供：

- `DESIGN-SYSTEM-DECISIONS.md`：逐项回答第 6 节。
- `TOKENS.json`：可机读 token，带 semantic name 和 migration aliases。
- `COMPONENT-STATES.md`：组件状态矩阵。
- 关键页面模板图：至少 320/375/430 三档，标明设计目标而非当前实现。
- `CURRENT-TO-TARGET-MAP.md`：每个当前页面映射到哪个模板；哪些只改样式、哪些需要产品/结构确认。
- 明确的未决项，不得自行补成“已确认”。

## 9. 不在本交接授权内

- 不修改 UI、功能、业务代码、API、schema 或依赖。
- 不引入 UI 库或公共组件重构。
- 不清理 dirty 工作树。
- 不 staging、commit、tag、push。
- 不宣布当前 guided-data 功能验收通过。
- 不在未获用户确认前启动下一阶段实现。

下一接收方：GPT 与 Open Design。下一动作：检阅事实与设计决策清单，回传设计系统方案；不是直接写代码。
