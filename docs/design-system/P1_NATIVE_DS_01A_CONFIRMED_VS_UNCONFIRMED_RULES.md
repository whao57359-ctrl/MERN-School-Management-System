# P1-NATIVE-DS-01A 已确认规则与未确认规则

## 1. 使用说明

本文件防止 Open Design 把“代码里出现过”误当成“用户已经确认”。A 可以作为正式输入；B 只能作为候选；C 需要收敛；D 只作历史/技术证据；E 必须由 Open Design 提案并经用户确认。

## 2. A：已确认，可作为正式约束

### 品牌

1. 产品名为 `ORPHEUS Class`。
2. 正式品牌图为 V3.1 无光晕版；SVG path、比例、开口和颜色不得自由改造。
3. 正式品牌青蓝为 `#258DA8`，柔和底为 `#EAF4F6`。
4. 品牌图只用于登录和品牌说明，不复制到业务卡、统计卡或按钮。
5. 品牌表达克制、专业、课程工具感，不儿童化、不做 Logo 动画。

证据：`CURRENT-TASK.md:307-341`、`utils/orpheus-ui.js:1-26`、`scripts/test-native-orpheus-ui.js:42-148`。

### 导航与产品主线

1. 底部一级导航固定为 `课表 / 班级 / 成长 / 我的`。
2. `课堂助手` 不是一级 Tab；相关能力放在课堂上下文。
3. `我的` 承接账号、偏好、帮助与退出。
4. 私教是老师端二级入口，不新增第五个 Tab。
5. 当前产品是老师端课堂与成长反馈工具，不扩成通用校务后台。

证据：`app.json:18-51`、`PHASE2_P1_MP_02E0C_TEACHER_MOBILE_UI_DESIGN_HANDOFF_SPEC.md:80-113`。

### 视觉与交互边界

1. 系统字体优先；当前字体栈为 Apple/微信常见中文系统字体。
2. 页面背景浅灰，卡片白色/浅色，整体低焦虑、克制、非后台感。
3. 页面公共标记是文字加短青蓝下划线，不是胶囊，不使用左侧色条。
4. 主要触控目标下限为 `88rpx`；核心按钮采用稳定的 flex 居中。
5. 班级、学生、私教对象色只作对象识别；状态色只表达记录/失败/完成等状态，两者不得混用。
6. 对象色只能从预设色选择，不提供自由色盘或色值输入；选项同时有文字、色点和勾选。
7. 班课与私教 marker 不能只靠颜色区分，需要形状/文字/数量辅助。
8. emoji 不作为正式图标语言。

证据：`app.wxss:1-50`、`CURRENT-TASK.md:333-341`、`NATIVE_REAL_DEVICE_TEST_CHECKLIST.md:89-102`。

### 数据可视化真实性

1. 进度环只消费真实 `value / total`；总数 0 隐藏。
2. 只有真实完成状态才显示 Coral 完成点。
3. 每页最多一个主进度环；不做装饰性百分比、伪完成率或 Logo 进度动画。
4. 成长图表只使用真实有效评分；缺失值不补成 0。

证据：`components/progress-ring/index.*`、`NATIVE_REAL_DEVICE_TEST_CHECKLIST.md:98-100`。

### 课堂链与状态边界

1. 班课顺序为“教学提醒 → 班级记录/课堂内容 → 保存 → 点评学员”。
2. 班级共性记录与学生个人反馈分离。
3. 生成文案失败不应清空老师已填事实；手动编辑、保存和复制路径必须保留。
4. 保存中、失败、成功和回读状态不能互相冒充；自动守卫、编译、preview 不等于真机验收。

## 3. B：重复出现，可作为设计候选但未正式锁定

| 候选规则 | 当前证据 | 仍需确认 |
|---|---|---|
| `8/16/24/32/40rpx` 间距阶梯 | 已命名全局 token，多页引用 | 是否作为唯一 spacing scale；4/6/10/12/18/20/28 等如何映射 |
| `24/28/31/36/42rpx` 字级骨架 | JS type scale 与高频页面值 | 最小字号、行高、粗细、长中文规则 |
| 白卡 + 轻边框 + 轻阴影 | 9 页反复出现 | 卡片层级和是否所有层级都带阴影 |
| `18/22/28rpx` 圆角组 | 页面高频 | 与 token 14/22/30 的最终关系 |
| page eyebrow + title + subtitle | 多 Tab 共用 | 二级页、模态、详情页是否同一模板 |
| state-card + retry | 数据页广泛存在 | loading/empty/error/success 的最终结构和位置 |
| 两列/三列 choice button | 班课与私教真机修复后反复使用 | 适用断点、长文字与动态字体规则 |
| card action row | 班级/私教/学生对象卡 | 主次动作数量上限和 overflow 方案 |
| 320/375/430 三档检查 | 既有 synthetic 视觉 QA | 是否作为正式设计断点；真机矩阵仍需定义 |
| 180/320ms 动效 | 已命名 token | 使用场景、禁用动效与 loading 反馈 |

## 4. C：当前不一致，不能直接当规范

1. 主色别名：`#258DA8`、`#237F9E`、`#2992B5`。
2. 主/次文字：正式 token 与 `#1D2939/#344054/#475467/#667085` 等并存。
3. 字级：23 种；权重没有 400 但 helper token 写 400。
4. 圆角：18 种；阴影 16 种；border 53 种。
5. 按钮：107 个实例、56 个字面 class 变体；主按钮、次按钮、重试、返回的几何契约不同。
6. 状态：`state-card / notice / error-card / save-notice / create-notice / stats-state` 并存。
7. 页面职责：班级、班级详情、成长、私教均把列表/详情/编辑/状态混在单一路由。
8. 图标：PNG、文本 glyph、CSS 图形、canvas 图形混用。
9. 反馈：有的页面用卡片、有的用行内 notice、有的用微信 modal/toast，选择规则未定义。
10. 安全区：页面底部 padding 有多种写法，固定 CTA 与键盘避让没有统一实现。

## 5. D：临时或技术残留，只能作证据

1. R6/R7 320/375/430 页面截图是 synthetic 夹具，不是 staging 数据或真机验收。
2. 旧 Open Design 8 屏预览是设计方向，不代表所有当前代码已经实现。
3. 重复 `button::after { border: 0; }` 是微信原生 button 兼容残留，不是视觉规则。
4. `webview` 路由名是历史名称；当前页面为原生课表/登录，不应因名字推断还在使用 H5 web-view。
5. `-10000px` 等数值是技术隐藏/无障碍实现，不属于 spacing scale。
6. 690/900/1200px 等是样式断点，不属于移动端组件尺寸 token。
7. 当前 guided-data dirty 改动的自动通过结果只能证明代码守卫，不代表视觉已通过用户手机验收。

## 6. E：未定义，必须交由 Open Design 与用户决策

### Token

- 最终语义文字色、分割线、surface 层级与背景层级。
- 主色近义值的迁移映射；是否保留页面旧青蓝。
- 正式 type scale、line-height、font-weight 和最小字号。
- 正式 radius、shadow、border、focus ring 阶梯。
- dark mode / high contrast 是否在当前版本范围内。

### 组件

- Button 家族、尺寸、loading/disabled/pressed、图标位置、长文案换行。
- Card 层级及主/次动作数量上限。
- Field / textarea / picker / slider 的统一标题、帮助、错误和禁用态。
- Modal / sheet / inline notice / toast 的使用边界。
- Empty / loading / error / success / expired / copy fail 的统一模板。
- Tab 之外的二级导航、返回、面包屑或上下文标题。
- 图标库、描边粗细、尺寸、光学对齐、selected/disabled 与无障碍文本。

### 页面与响应式

- 班级创建/排课/学生管理是否从一级页拆出，以及具体层级。
- 班级详情、学生反馈、私教长页面的分段、步骤或固定 CTA 方案。
- 320/375/430 之外的正式最小/最大宽度与横屏策略。
- 键盘弹起、safe area、TabBar 与固定按钮的共同布局契约。
- 动态字体、长中文、极端数据量、无数据和部分数据时的重排规则。

## 7. 不能被本盘点改变的状态

- `P1-MP-NATIVE-TEACHER-GUIDED-DATA-01-R1 = WAITING_MANUAL_TEST`。
- 本盘点不宣布其通过、不改其代码、不改其测试结果、不清 dirty 工作树。
- 任何 C/E 项即使方向明显，也必须先经 Open Design 提案、GPT/用户检阅，再另开实现卡。
