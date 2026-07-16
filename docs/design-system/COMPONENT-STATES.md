# ORPHEUS Class 原生小程序 Design System 1.0 — 组件与状态矩阵

> **Design System 1.0 · Status: LOCKED**
>
> 描述 8 个组件族的变体和状态。Codex 据此创建或收敛基础 UI 组件（统一按钮、状态卡、页面标题、固定操作区、表单控件、反馈组件）。
> 不创建 Design System 1.0 未定义的视觉变体。基础组件不得改变业务逻辑、数据流或 API。

---

## 触控全局规则

所有可触控元素 **最小高度 88rpx**。按钮文字居中对齐。

---

## 1. Button — 7 种语义变体

| 变体 | 背景 | 文字色 | 圆角 | 用途 |
|------|------|--------|------|------|
| `btn-primary` | `var(--button-primary-bg)` `#258DA8` | `var(--button-primary-text)` `#fff` | `var(--radius-sm)` `14rpx` | 主要操作 |
| `btn-secondary` | `var(--button-secondary-bg)` `#F0F1F5` | `var(--button-secondary-text)` `#1A1A2E` | `var(--radius-sm)` `14rpx` | 次要操作 |
| `btn-danger` | `var(--button-danger-bg)` `#E54545` | `var(--button-danger-text)` `#fff` | `var(--radius-sm)` `14rpx` | 危险操作、删除 |
| `btn-text` | 透明 | `var(--button-text-only-text)` `#258DA8` | — | 文字链接 |
| `btn-success-state` | `var(--success)` `#34B77B` | `#fff` | `var(--radius-sm)` `14rpx` | 复制成功 "已复制 ✓" |
| `btn-failure` | `var(--button-primary-bg)` `#258DA8` | `#fff` | `var(--radius-sm)` `14rpx` | 复制失败——不进入成功态，保持 primary |
| `btn-icon` | 透明 | `var(--text-secondary)` | — | 纯图标按钮 |

### Open Design 术语映射

- `tertiary` 对应既有 `btn-text`，不新增第 8 个按钮变体。
- `utility` 不是独立视觉变体：有容器的低强调工具操作使用 `btn-secondary`，行内文字工具操作使用 `btn-text`，纯图标工具操作使用 `btn-icon`。
- `choice` 属于 Field 选择控件状态，不作为新的提交型 Button 变体；必须同时提供文字与选中标记。

### 状态覆盖

| 状态 | 表现 |
|------|------|
| 默认 | 如上表 |
| 按下 (`:active`) | opacity 0.85，轻微下沉 |
| 禁用 | opacity 0.4，`pointer-events: none` |
| 加载 | 显示 loading spinner，禁用交互 |
| 长中文 | 允许换行并随内容增高；不得用固定 `line-height: 88rpx` 伪居中 |
| 带图标 | 图标与文字共同 flex 居中；纯图标必须提供 aria-label |
| 320 窄屏 | `min-width: 0`，不得横向溢出；双操作必要时纵向重排 |

### 复制反馈协议（btn-success-state 特定）

- 成功：文案从"复制文案"变为"已复制 ✓"，背景从 primary 变为 success（`#34B77B`），同时显示轻量 Toast，约 2 秒后恢复
- 失败：按钮不变（保持 primary 背景 + 原文案），显示 Toast + 行内失败提示，不用阻断式弹窗

> 对比度边界：当前 primary / failure、danger、success-state 的白字组合不能整体宣称常规文字 AA；调色进入 Design System 1.1，1.0 使用时必须按实际字号与背景逐项验收。

---

## 2. Card — 6 个层级

| 层级 | 类名 | 背景 | 圆角 | 阴影 | 用途 |
|------|------|------|------|------|------|
| 1 — 默认卡片 | `card-default` | `var(--surface)` `#fff` | `var(--radius-md)` `22rpx` | `var(--shadow-card)` | 内容卡片 |
| 2 — 课程卡片 | `card-course` | `var(--surface)` `#fff` | `var(--radius-md)` `22rpx` | `var(--shadow-card)` | 课程/班级项 |
| 3 — 次要卡片 | `card-secondary` | `var(--surface-secondary)` `#F0F1F5` | `var(--radius-sm)` `14rpx` | 无 | 分组/列表 |
| 4 — 选中卡片 | `card-selected` | `var(--selected-bg)` `rgba(37,141,168,0.08)` | `var(--radius-md)` `22rpx` | `var(--shadow-card)` | 学员选择项 |
| 5 — 统计卡片 | `card-stat` | `var(--surface)` `#fff` | `var(--radius-sm)` `14rpx` | `var(--shadow-card)` | 数字统计 |
| 6 — 反馈步骤卡 | `card-feedback-step` | `var(--surface)` `#fff` | `var(--radius-md)` `22rpx` | `var(--shadow-card)` | 学员评价步骤分段 |

### 状态覆盖

| 状态 | 表现 |
|------|------|
| 默认 | 如上表 |
| 选中 (`card-selected`) | 品牌色半透明背景 + 品牌色边框 |
| 禁用 | opacity 0.5 |
| 按下 | opacity 0.9 |

---

## 3. Page Header — 3 种类型

| 类型 | 类名 | 结构 | 用途 |
|------|------|------|------|
| 标准返回 | `page-header-standard` | 返回按钮 + 标题 | 标准子页面 |
| 品牌大标题 | `page-header-brand` | 品牌色区 + 标题 + 副标题 | 首页、登录页 |
| 无返回 | `page-header-simple` | 标题（无返回按钮） | 弹窗、引导 |

### 状态覆盖

| 状态 | 表现 |
|------|------|
| 默认 | 如上 |
| 返回悬停 | `opacity: 0.7` |

---

## 4. Field — 表单控件

### 4.1 Input

| 变体 | 类名 | 圆角 | 边框 | 用途 |
|------|------|------|------|------|
| 默认 | `field-input` | `var(--radius-md)` `22rpx` | 1px solid `var(--border)` | 文本输入 |
| 搜索 | `field-search` | `var(--radius-pill)` `999rpx` | 1px solid `var(--border)` | 搜索框 |
| 多行 | `field-textarea` | `var(--radius-md)` `22rpx` | 1px solid `var(--border)` | 长文本 |

### 4.2 Select

| 变体 | 类名 | 用途 |
|------|------|------|
| 默认选择 | `field-select` | 下拉选择 |
| 学员选择 | `field-student-select` | 学员多选卡片 |
| 单选/多选按钮 | `field-choice-single` / `field-choice-multi` | 文字 + 状态标记的选择控件，不只靠颜色 |

### 4.3 Slider

| 变体 | 类名 | 用途 |
|------|------|------|
| 五维评分 | `slider-container` | 承载原生 slider、当前值、未评分/已评分证据与 helper；不改变业务评分逻辑 |

状态覆盖：default / focused / selected / disabled / error；颜色不得单独表达数值或错误，缺失值不得补 0。

### 4.4 Helper

| 状态 | 类名 | 表现 |
|------|------|------|
| 默认提示 | `helper-default` | `var(--text-tertiary)` `#999AAB` |
| 错误提示 | `helper-error` | `var(--error)` `#E54545` |
| 成功提示 | `helper-success` | `var(--success)` `#34B77B` |
| 字数统计 | `helper-count` | `var(--text-tertiary)` `#999AAB` |

### 状态覆盖

| 状态 | 表现 |
|------|------|
| 默认 | 背景 `var(--surface)`，边框 `var(--border)` |
| 聚焦 | 边框 `var(--focus-ring)`，`focus-ring` 类 |
| 聚焦（错误） | 边框 `var(--focus-ring-error)`，`focus-ring-error` 类 |
| 禁用 | 背景 `var(--surface-secondary)`，文字 `var(--text-tertiary)` |
| 错误 | 边框 `var(--error)`，显示 helper-error |
| 成功 | 边框 `var(--success)`，显示 helper-success |

> 对比度边界：`text-tertiary`、`success`、`error` 的现有浅色组合不能整体宣称常规文字 AA。`helper-default`、`helper-count`、`helper-success`、`helper-error` 在用于可读业务信息前必须逐组合验收；真正不可操作的 disabled 控件与普通 helper 不得混为一类。

---

## 5. Feedback — 反馈与提示

### 5.1 State Card（状态卡）

| 类型 | 类名 | 图表区 | 文本区 | 用法 |
|------|------|--------|--------|------|
| 空状态 | `state-empty` | 占位图 | "暂无 xxx" | 列表为空 |
| 错误状态 | `state-error` | 错误图标 | 错误描述 + 重试按钮 | 网络/加载失败 |
| 成功状态 | `state-success` | 成功图标 | 完成描述 | 操作成功 |
| 信息状态 | `state-info` | 信息图标 | 提示文字 | 引导/通知 |

> 关闭 6 种历史状态卡命名 → 统一为以上 4 类。

### 5.2 Toast

| 类型 | 类名 | 表现 | 位置 |
|------|------|------|------|
| 成功 | `toast-success` | 绿底白字 + 成功图标 | 顶部 |
| 错误 | `toast-error` | 红底白字 + 错误图标 | 顶部 |
| 信息 | `toast-info` | 品牌色底白字 | 顶部 |
| 复制成功 | `toast-copy-ok` | 绿底白字 "已复制" | 顶部 |

### 5.3 其他反馈

| 类型 | 说明 |
|------|------|
| Loading | 页面级 loading spinner / 按钮内 spinner |
| Modal | 阻断式对话框（仅用于确认删除等高风险操作，不得用于复制反馈） |
| 行内错误 | 表单字段下方 helper-error，复制失败时行内提示 |
| 登录过期 | 使用既有 `state-info` 模板承载 expired 语义，说明会话已过期并提供重新登录操作；不得新增第 5 类状态或伪装成空数据 |
| 复制失败 | `toast-error` + 行内失败提示；按钮保持原状态 |
| 保存失败 | `state-error` 或行内错误 + 重试；不得清空老师已填事实 |

> 对比度边界：当前 `toast-success`、`toast-error`、`toast-info` 与品牌/状态色白字组合存在已记录缺口，不能因为组件已锁定就写成全量 WCAG AA；调色进入 Design System 1.1。

---

## 6. Navigation — 导航

| 场景 | 类名 | 结构 |
|------|------|------|
| TabBar 底部导航 | `nav-tabbar` | 4 项（课表/班级/成长/我的），固定底部 |
| 页面返回 | `nav-back` | 左上角返回箭头 |
| 分段切换 | `nav-segment` | 班级详情内课堂记录/学生管理分段 |
| 进度步骤 | `nav-stepper` | 反馈页固定步骤指示器 |
| 二级入口 | `nav-secondary` | 班级详情、私教等上下文入口 |
| 固定操作区 | `orpheus-action-bar` | 主 CTA + 可选次操作；统一处理 TabBar、底部安全区、键盘与内容遮挡 |

### 状态覆盖

| 状态 | 表现 |
|------|------|
| 默认（TabBar） | 图标 `var(--tabbar-inactive)` |
| 选中（TabBar） | 图标 `var(--tabbar-active)` `#258DA8` |
| 禁用 | `opacity: 0.4` |

---

## 7. Data — 数据组件

| 组件 | 类名 | 用途 |
|------|------|------|
| 数据卡片 | `data-stat-card` | 今日上课/待点评等数据 |
| 图标列表 | `data-icon-list` | 学员列表、课程列表 |
| 时间线 | `data-timeline` | 课程记录时间线 |
| 真实进度环 | `data-progress-ring` | 只消费真实 `value / total`；总数 0 隐藏 |
| 日历标记 | `data-calendar-marker` | 班课/私教使用颜色之外的形状、文字或数量辅助 |
| 成长图例 | `data-growth-legend` | 解释真实有效评分；缺失值不补 0 |

### 状态覆盖

| 状态 | 表现 |
|------|------|
| 加载 | skeleton placeholder |
| 空 | `state-empty` |
| 错误 | `state-error`（重试按钮） |

---

## 8. Object Color Picker — 对象色选择器

| 名称 | Accent | Surface | 使用边界 |
|------|--------|---------|---------|
| ORPHEUS 青蓝 | `var(--object-brand-accent)` | `var(--object-brand-surface)` | 默认对象色 |
| 靛青 | `var(--object-indigo-accent)` | `var(--object-indigo-surface)` | 对象识别 |
| 鼠尾草 | `var(--object-sage-accent)` | `var(--object-sage-surface)` | 对象识别，不自动代表完成 |
| 琥珀 | `var(--object-amber-accent)` | `var(--object-amber-surface)` | 对象识别，不自动代表待处理 |
| 紫灰 | `var(--object-violet-accent)` | `var(--object-violet-surface)` | 对象识别 |
| 砖棕 | `var(--object-brick-accent)` | `var(--object-brick-surface)` | 对象识别 |
| 石板蓝 | `var(--object-slate-accent)` | `var(--object-slate-surface)` | 对象识别 |

- 选择器固定展示名称、色点、勾选和“恢复默认”，不开放自由色盘或十六进制输入。
- `success / warning / error / info` 是状态色，不得作为对象色选项。
- Growth Coral 属于真实完成/图表语义，不得作为对象色选项。
- 7 组 Accent 均不得默认充当常规正文色；文字对比度必须与实际背景单独验收。

---

## 组件边界重申

> 不创建新的业务功能组件，不创建 Design System 1.0 未定义的视觉变体。
> 允许 Codex 根据本文件创建或收敛基础 UI 组件（统一按钮、状态卡、页面标题、固定操作区、表单控件、反馈组件）。
> 基础组件不得改变业务逻辑、数据流或 API。
