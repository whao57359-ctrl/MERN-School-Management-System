# P1-MP-02A Restart Mini Program Validation Plan

Date: 2026-07-07

Task ID: `P1-MP-02A-RESTART-MINIPROGRAM-VALIDATION`

Start HEAD:

```text
52a3bae fix: route scope one minute training record staging fixes
```

Scope: docs-only validation planning. This document does not create a mini program project, does not perform release, filing, payment, backend migration, schema/model changes, dependency installation, commit, tag, or push.

## 1. 当前老师端已完成主链

本次验证只围绕当前老师端主流程，不扩展为完整小程序开发：

```text
老师登录
-> 今日 / 本周课程
-> 班级详情
-> 学生列表
-> TrainingRecord 课后评价
-> AI 家长微信文案
-> 复制微信文案
-> 成长记录 / 图表入口
-> 教师内部建议卡默认隐藏
```

验证重点不是“能否上架小程序”，而是判断这条老师端主链是否已经具备继续进入小程序验证路径的条件。

## 2. 本次小程序验证的三层路线

### 第一层：手机 H5 验证

先用真实手机打开老师端 H5，验证当前老师端主链是否能在移动端完成。只有手机 H5 主链可用，才进入下一层。

通过标准：

- 老师能登录。
- 能看到今日 / 本周课程。
- 能进入班级详情和学生列表。
- 能进入 `TrainingRecord` 并提交课后评价。
- 能生成并复制家长微信文案。
- 页面没有明显遮挡、横向溢出或返回流程中断。

### 第二层：小程序 web-view 壳验证

在不迁移业务代码、不新增正式小程序功能的前提下，用最小 web-view 壳加载老师端 H5，验证微信小程序容器内的关键限制。

通过标准：

- 微信开发者工具可打开小程序壳。
- web-view 能加载老师端 H5。
- 登录态可保持。
- API 请求未被域名策略阻断。
- 表单输入正常。
- 复制文案正常，或明确记录复制限制。
- 页面跳转正常。

重要边界：

微信开发者工具关闭域名校验后的通过，不等于正式小程序可用。正式环境仍需要 HTTPS、业务域名、request 合法域名和登录态策略通过。

### 第三层：是否进入原生小程序重写决策

只有当手机 H5 可用，但 web-view 被登录态、复制、域名、输入体验或微信容器策略卡住时，才进入原生小程序重写决策。

决策标准：

- 如果 H5 和 web-view 都能跑通老师端主链，优先继续 H5/web-view 验证，不立刻重写。
- 如果 web-view 的限制影响核心课堂使用，再评估原生小程序重写。
- 原生重写只应围绕老师端主链，不迁移 Admin 端、家长端、支付或泛教务模块。

## 3. 明确不做事项

本任务不做：

- 不做 Admin 小程序化。
- 不做家长端。
- 不做正式发布。
- 不做备案。
- 不做微信支付。
- 不做后端大改。
- 不改数据库结构。
- 不改 schema/model。
- 不新增大框架。
- 不新增小程序项目。
- 不安装依赖。
- 不修改业务代码。
- 不 commit。
- 不 tag。
- 不 push。

## 4. 前置风险清单

进入手机 H5 或小程序 web-view 验证前，需要显式检查这些风险：

- HTTPS 域名：手机 H5 和正式小程序环境都不能依赖不稳定的本地地址或非 HTTPS 地址。
- 小程序业务域名：web-view 加载的 H5 域名需要满足微信小程序业务域名要求。
- request 合法域名：小程序内 API 请求需要满足微信 request 合法域名要求。
- 登录态 / cookie / token：当前 H5 登录态与小程序环境的存储、刷新和过期策略不能直接假设等价。
- web-view 内复制能力：`navigator.clipboard` 或降级复制方式在微信 web-view 内可能受限。
- iPhone 微信内输入体验：长表单、输入框聚焦、键盘遮挡和滚动定位需要真实设备确认。
- 页面横向溢出：`TeacherClassDetails` 和 `TrainingRecord` 在手机宽度下需要检查表格、卡片、按钮和文案区域。
- AI 接口超时：AI 家长文案生成需要记录超时、失败和 fallback 行为，不能把页面加载成功当成 AI 可用。
- AppSecret 不得进入前端：任何微信 AppSecret、后端密钥、AI key、token 都不得写入前端代码、构建产物或文档。
- 微信开发者工具关闭域名校验后的通过，不等于正式小程序可用；正式环境仍需要 HTTPS、业务域名、request 合法域名和登录态策略通过。

## 5. H5 手机验收清单

手机 H5 验收必须使用真实手机路径，不能只用桌面浏览器缩放替代。

检查项：

- 手机打开老师端。
- 登录成功。
- 查看今日 / 本周课程。
- 进入班级详情。
- 进入学生课后评价。
- 提交训练记录。
- 生成家长微信文案。
- 复制微信文案。
- 返回流程正常。
- 页面无明显遮挡或溢出。

记录要求：

- 记录访问地址。
- 记录测试账号角色，不记录真实密码或密钥。
- 记录成功步骤和失败步骤。
- 如果 AI 文案失败，区分是接口超时、密钥未配置、域名/API 被拦截，还是前端 fallback。

## 6. 小程序 web-view 验收清单

web-view 验证只用于判断小程序容器可行性，不代表正式上线。

检查项：

- 微信开发者工具可打开小程序壳。
- web-view 能加载老师端 H5。
- 登录态可保持。
- API 请求不被域名策略阻断。
- 表单输入正常。
- 复制文案正常或记录限制。
- 页面跳转正常。
- 失败时给出阻断原因。

失败原因分类：

- 域名未配置或不符合微信要求。
- HTTPS / 证书不满足要求。
- request 合法域名阻断 API。
- web-view 业务域名阻断 H5。
- 登录态无法保持或刷新后丢失。
- 复制能力被限制。
- iPhone 微信输入体验影响课堂使用。
- 页面布局在微信容器内溢出或遮挡。

## 7. 最终输出

本任务最终只提交规划文档草案：

```text
PHASE2_P1_MP_02A_RESTART_MINIPROGRAM_VALIDATION_PLAN.md
```

不修改：

- `frontend/`
- `backend/`
- `package.json`
- `package-lock.json`
- schema/model
- API
- route
- env 文件
- 小程序项目目录

不执行：

- 不新增小程序项目。
- 不安装依赖。
- 不 commit。
- 不 tag。
- 不 push。
- 不使用 `git add .`。

回传内容：

- 文件路径。
- branch。
- start HEAD。
- final HEAD。
- changed files。
- `git status --short`。
- diff stat。
- diff 摘要。
- commit/tag/push 均未执行。

## 8. 下一步建议

下一步建议先做手机 H5 最小执行检查：

```text
手机 H5 跑通老师端主链
-> 若通过，再创建最小小程序 web-view 壳验证
-> 若 web-view 被关键限制阻断，再进入原生小程序重写决策
```

判断门槛：

- H5 不通过：先修 H5 手机体验，不进入小程序。
- H5 通过、web-view 通过：继续 web-view 验证，不急于原生重写。
- H5 通过、web-view 不通过：按阻断原因决定是否原生重写。
