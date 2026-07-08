# P1-MP-02E0B-CODEX-UI-DESIGN-MEMORY-HANDOFF

人话：Codex 接手老师端移动 UI 设计记忆，但不设计、不实现

Date: 2026-07-08

Task ID: `P1-MP-02E0B-CODEX-READ-UI-DESIGN-MEMORY-HANDOFF`

Scope: docs-only / read-only memory handoff. This document records the current UI design context and engineering boundary. It does not implement UI, does not modify `frontend/`, `backend/`, `miniprogram-webview-shell/`, API, schema, model, package files, and does not start native mini program rewrite, tag, or push.

## 1. 当前小程序验证路线位置

- `P1-MP-02A-RESTART-MINIPROGRAM-VALIDATION`
  - 人话：验证路线已冻结。
  - 结论：本轮路线是先验证，不正式开发。
- `P1-MP-02B-H5-MOBILE-SMOKE`
  - 人话：手机 H5 已通过。
  - 结论：用户已确认真实手机浏览器老师端主链通过。
- `P1-MP-02C-WEBVIEW-SHELL-SPIKE`
  - 人话：最小微信小程序 `web-view` 壳已通过。
  - 结论：现有 H5 可以被最小壳承载，但这不是正式小程序完成。
- `P1-MP-02D-MINIPROGRAM-EXPERIENCE-READINESS`
  - 人话：体验版风险清单已通过。
  - 结论：体验版 / 正式小程序仍受 HTTPS、业务域名、登录态、复制能力、iPhone 输入、AI timeout 等风险约束。
- `P1-MP-02E-TEACHER-MOBILE-UI-BLUEPRINT`
  - 人话：老师端移动 UI 蓝图通过。
  - 结论：02E 是页面范围和课堂主链梳理，不是视觉定稿。
- `P1-MP-02E0A-TEACHER-MOBILE-UI-STYLE-TEMPLATE-LOCK`
  - 人话：C+B 风格锁定。
  - 结论：Apple / Notion 简洁风为主，微信小程序工具风为辅。
- `P1-MP-02E0A-OPEN-DESIGN-STYLE-TEMPLATE-HANDOFF`
  - 人话：Open Design 接管视觉设计。
  - 结论：Codex 不再直接设计 UI，只消费用户确认后的 Open Design 输出。

当前路线仍是：

```text
现有老师端 H5
-> Open Design 产出老师端移动 UI 视觉稿和模板
-> 用户确认 UI 预览
-> Codex 做页面到现有 H5 的工程映射
-> 用户确认后 Codex 按模板改现有 H5
-> 微信体验版真实验证
```

当前路线不是：

```text
Codex 自由设计 UI
-> 直接实现
-> 原生小程序重写
-> 正式上线
```

## 2. 用户已确认的 UI 原则

用户已确认：

- 使用 C+B 风格。
- C = Apple / Notion 简洁风。
- B = 微信小程序工具风。
- 最终方向是 Apple / Notion 简洁风为主，微信小程序工具风为辅。
- Codex 不直接设计 UI。
- Open Design 先产出视觉稿、模板、页面预览和设计说明。
- 用户确认 Open Design 输出后，Codex 才能进入工程实现。

视觉关键词：

- 白底 / 极浅灰背景。
- 白底圆角卡片。
- 黑灰 / 深蓝灰文字。
- 蓝色主按钮。
- 暖橙提醒。
- 低饱和绿色完成态。
- 克制红色错误态。
- 少量图标。
- 无 emoji。
- 不儿童化。
- 不花哨。
- 不满屏功能宫格。
- 不做桌面后台表格感。

工程含义：

- Codex 后续只负责把用户确认后的 Open Design 输出映射到现有老师端 H5。
- Codex 不自行决定风格、配色、页面布局、组件样式或新设计系统。
- Codex 不把 Open Design 静态输出直接当生产代码复制。
- Codex 不在缺少用户确认的 Open Design 输出时进入 `P1-MP-02E1` 实现。

## 3. Open Design 首页反馈记录

已继承的反馈：

- Open Design 第一次输出成页面流、看板、设计说明和流程卡片，这是错误方向。
- 正确方向应先做真实手机 UI 视觉稿，不是文档、流程图或看板。
- 后来生成的老师首页视觉稿方向基本成立。
- 老师首页应包含老师问候、日期、待点评 / 待复制标签、下一节课大卡片、今日课程列表、待处理事项卡片和底部工具入口。
- 用户继续指出两个关键问题：底部工具栏必须固定，首页必须保留日历设计。

底部工具栏规则：

- 底部工具栏是高频全局导航，不是普通内容区。
- 必须固定在屏幕底部。
- 中间内容区滚动。
- 底部工具栏始终可见。
- 内容区底部要预留安全间距，不能被工具栏遮住。
- 固定入口为：本周课程、历史记录、学生成长、班级文案。

日历规则：

- 老师首页不是简单今日课程列表。
- 老师首页应是日历驱动的课堂工作台。
- 首页必须包含当前月份 / 第几周，例如 `4月 · 第3周`。
- 首页必须包含一周日期横排。
- 当前选中日期需要高亮。
- 每天下面用小点或小标签显示有课、待办、完成状态。
- 点击日期切换当天课程和待办。
- 点击月份 / 日历图标可展开月历。
- 月历以底部弹层或浮层出现。
- 月历中整月日期可见。
- 当前选中日期高亮。
- 有课 / 有待办日期用小点或轻标签标记。

禁止做成：

- 只有今天课程列表。
- 复杂后台排课日历。
- 页面流看板。
- 产品说明文档。

## 4. 首页结构锁定

首页名称：老师首页。

首页定位：日历驱动的课堂工作台。

首页目标：老师打开手机微信 / H5 后，快速知道当前选中日期、当天课程、下一节课、待点评学生、待复制文案、进入上课入口，以及历史记录、学生成长、班级文案等固定工具入口。

锁定结构：

1. 顶部问候区
   - 汪老师，下午好 / 汪老师，今天有 3 节课。
   - 简短副标题。
   - 通知按钮。
   - 老师头像 / 用户按钮。
2. 周日历区
   - `4月 · 第3周`。
   - 一 二 三 四 五 六 日。
   - 日期横排。
   - 当前日期高亮。
   - 有课小点。
   - 待办小标签。
   - 点击日期切换内容。
   - 点击月份 / 日历图标展开月历。
3. 月历弹层
   - 通过月份 / 日历图标打开。
   - 以底部弹层或浮层出现。
   - 展示整月日期。
   - 当前选中日期高亮。
   - 有课 / 有待办日期用小点或轻标签标记。
4. 今日待办区
   - 今日待办 · 下课后跟进。
   - 班级群文案。
   - 点评学生。
   - 显示完成进度，例如 `1/4`、`4/8`。
   - 与选中日期联动。
5. 下一节课
   - 下一节课大卡片。
   - 班级名。
   - 时间。
   - 学生人数。
   - 距上课还有多少分钟。
   - 课后需点评几人。
   - 主按钮：进入上课。
6. 今日课程列表
   - `16:30 拉丁启蒙A班 | 待上课`。
   - `18:00 恰恰基础班 | 待点评`。
   - `19:30 伦巴提高班 | 已完成`。
7. 固定底部工具栏
   - 本周课程。
   - 历史记录。
   - 学生成长。
   - 班级文案。

页面布局应为：

```text
顶部区域 / 安全区
中上周日历
中间内容滚动区
底部固定工具栏
```

## 5. Codex 后续可做与不可做

Codex 后续可做：

- 读取用户确认后的 Open Design 输出。
- 读取 Open Design 的页面截图、HTML 预览、`DESIGN.md`、`brand.json` 和相关 UI 文件。
- 做页面到现有 H5 路由映射。
- 做现有 H5 套模板方案。
- 保留现有业务逻辑、接口、数据结构和权限边界。
- 在用户确认后实现 H5 移动 UI。

Codex 后续不可做：

- 自己设计 UI。
- 自己决定风格。
- 自己决定配色。
- 自己决定首页布局。
- 缺少用户确认的 Open Design 输出时直接实现。
- 进入原生小程序重写。
- 修改后端、数据库、API、schema、model。
- 迁移 Admin。
- 做家长端。
- 把老师端做成桌面后台表格缩小版。

## 6. 下一步建议

下一步不是 Codex 实现。

下一步应继续让 Open Design 生成：

```text
P1-MP-02E0C-OPEN-DESIGN-TEACHER-HOME-CALENDAR-FIX
```

人话：基于用户反馈，修正老师首页，补回周日历、月历弹层和固定底部工具栏。

Open Design 修正稿必须覆盖：

- 日历驱动首页。
- 周日历。
- 月历弹层。
- 固定底部工具栏。
- 中间内容滚动区。
- C+B 风格。
- 老师课堂工具感。

Codex 等用户确认 Open Design 首页稿后，再进入：

```text
P1-MP-02E0D-CODEX-H5-ROUTE-UI-MAPPING
```

人话：把已确认的首页模板映射到现有 H5 页面结构，不实现，只做映射方案。

`P1-MP-02E0D` 仍应是 docs-only 映射方案，不直接改 `frontend/`。只有用户确认映射方案后，才进入后续 H5 移动 UI 实现任务。

## 7. 本轮不做事项确认

- 不直接设计 UI。
- 不进入 UI 实现。
- 不改 `frontend/`。
- 不改 `backend/`。
- 不改 `miniprogram-webview-shell/`。
- 不改 API / schema / model。
- 不进入原生小程序重写。
- 不迁移 Admin。
- 不做家长端。
- 不 tag。
- 不 push。
- 不触碰 `PROJECT-BRAIN.md`。
- 不混入 `PHASE2_P1_MP_02B_H5_MOBILE_SMOKE_CHECKLIST.md`。
