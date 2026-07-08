# P1-MP-02E0A-OPEN-DESIGN-STYLE-TEMPLATE-HANDOFF

人话：把老师端移动 UI 的设计权从 Codex 前移到 Open Design，Codex 只负责后续按模板实现

Date: 2026-07-08

Task ID: `P1-MP-02E0A-OPEN-DESIGN-STYLE-TEMPLATE-HANDOFF`

Scope: docs-only design handoff rule. This document does not implement UI, does not modify `frontend/`, `backend/`, `miniprogram-webview-shell/`, database, API, schema, model, package files, and does not start native mini program rewrite, tag, or push.

## 1. 用户新决策

用户明确要求：

```text
不要让 Codex 直接设计，用 Open Design。
```

解释：

- Open Design 负责产出老师端移动 UI 风格、模板、页面预览。
- Codex 后续只负责按用户确认后的 Open Design 输出改现有 H5。
- Codex 不得自由设计 UI。

执行含义：

- Codex 不再从零生成老师端移动 UI。
- Codex 不再自行决定视觉风格、页面模板、组件样式。
- Codex 后续只能把用户确认过的 Open Design 输出映射到现有老师端 H5 页面。
- 在没有用户确认的 Open Design 设计输出前，不进入 `P1-MP-02E1` 实现。

## 2. 已确认风格

用户已选择：

```text
C+B
```

解释为：

- C：Apple / Notion 简洁风。
- B：微信小程序工具风。

最终方向：

```text
Apple / Notion 简洁风为主，微信小程序工具风为辅。
```

人话：

干净、克制、有留白，像老师每天在微信里打开就能用的课堂工具。

设计边界：

- 可以有 Apple / Notion 式克制留白和清晰层级。
- 必须保留微信小程序工具的快速入口、短路径、可复制、可重试、可返回。
- 不能变成纯展示页。
- 不能变成后台管理系统。
- 不能变成儿童化装饰页面。

## 3. Open Design 应产出的内容

Open Design 后续至少要产出：

- 全局 `DESIGN.md` 或等价设计系统说明。
- 老师首页模板。
- 今日课程卡片。
- 班级详情页模板。
- 学生列表卡片。
- 单个学生课后评价页模板。
- AI 家长微信文案页模板。
- 班级微信群文案页模板。
- `loading` / `empty` / `error` / `copy success` / `copy fail` / `login expired` / `AI timeout` 状态模板。
- 颜色、字号、间距、卡片、按钮规则。

推荐交付形态：

- 移动端页面预览截图。
- 可阅读的 HTML / CSS 预览或静态页面。
- `DESIGN.md` 设计系统说明。
- 页面级说明：页面目标、主按钮、次级入口、状态表现。
- 组件级说明：卡片、按钮、输入区、状态提示、复制反馈。

## 4. Codex 后续只能消费这些输入

Codex 后续实现前必须具备：

- 用户确认的 Open Design 输出。
- 明确的页面截图 / HTML / 设计说明 / `DESIGN.md`。
- 页面到现有 H5 路由的映射清单。

Codex 不得在缺少这些输入时自行设计。

Codex 后续职责：

- 读取 Open Design 输出。
- 读取现有老师端 H5 页面和路由。
- 做设计到现有页面的映射。
- 保留现有业务逻辑、接口、数据结构和权限边界。
- 在用户确认后按模板改现有 H5。

Codex 禁止行为：

- 缺少 Open Design 输出时直接写 UI。
- 自行发明新的视觉风格。
- 自行新建一套与现有 H5 脱节的页面。
- 将 Open Design 输出当作可直接复制的生产代码。
- 未经确认引入新依赖、新设计系统、新路由或原生小程序结构。

## 5. 后续任务顺序

推荐顺序：

1. `P1-MP-02E0A-OPEN-DESIGN-STYLE-TEMPLATE-HANDOFF`
   - 人话：确认设计权交给 Open Design，Codex 不自由设计。
2. `P1-MP-02E0B-OPEN-DESIGN-TEACHER-MOBILE-PREVIEW`
   - 人话：用 Open Design 生成老师端移动 UI 页面预览。
3. `P1-MP-02E0C-USER-UI-PREVIEW-ACCEPTANCE`
   - 人话：用户看过 UI 样子后确认模板。
4. `P1-MP-02E1-TEACHER-H5-MOBILE-UI-SHELL`
   - 人话：Codex 按确认模板改现有 H5。

顺序约束：

- `P1-MP-02E0B` 之前，Codex 不做 UI 实现。
- `P1-MP-02E0C` 用户确认之前，Codex 不把预览当成生产模板。
- `P1-MP-02E1` 只能在用户确认 Open Design 输出后启动。
- 即使进入 `P1-MP-02E1`，也只改现有 H5，不进入原生小程序重写。

## 6. 明确不做事项

- 不实现 UI。
- 不改 `frontend/`。
- 不改 `backend/`。
- 不改 `miniprogram-webview-shell/`。
- 不改数据库。
- 不改 API。
- 不做原生小程序。
- 不迁移 Admin。
- 不做家长端。
- 不 push。
- 不提交真实密钥。

## 7. 本轮结论

本轮只确认设计权交给 Open Design。

Codex 后续不是 UI 设计者，而是用户确认后的 Open Design 输出的工程实现者。

当前路线变为：

```text
用户确认 C+B 风格
-> Open Design 产出老师端移动 UI 风格、模板、页面预览
-> 用户确认 UI 预览
-> Codex 按确认模板改现有老师端 H5
-> 微信体验版真实验证
```

当前不进入：

```text
Codex 自由设计 UI
-> Codex 直接实现 02E1
-> 原生小程序重写
-> 正式上线
```
