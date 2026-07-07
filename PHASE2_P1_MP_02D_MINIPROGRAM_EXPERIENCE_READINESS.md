# P1-MP-02D-MINIPROGRAM-EXPERIENCE-READINESS

人话：体验版 / 正式小程序可用前的 HTTPS、业务域名、登录态、复制能力风险清单

Date: 2026-07-07

Task ID: `P1-MP-02D-MINIPROGRAM-EXPERIENCE-READINESS`

Scope: docs-only readiness checklist. This document does not modify frontend code, backend code, mini program code, database schema/model, or frozen `miniprogram-webview-shell/` files. It does not perform official release, filing, WeChat Pay setup, Admin migration, parent-side work, teacher-side rewrite, tag, or push.

## 1. 当前已经证明的事情

- `P1-MP-02A-RESTART-MINIPROGRAM-VALIDATION` 已证明：本轮路线选择是“先验证，不正式开发”，不是直接进入完整小程序开发。
  - Commit: `2683d7c docs: plan miniprogram validation restart`
  - Tag: `v0.2-phase2-p1mp02a-validation-plan-accepted`
  - Status: accepted / tagged / frozen
- `P1-MP-02B-H5-MOBILE-SMOKE` 已证明：老师端 H5 在真实手机浏览器主链可用，用户已确认手机验收通过。
  - 注意：`PHASE2_P1_MP_02B_H5_MOBILE_SMOKE_CHECKLIST.md` 当前仍是未跟踪文件，本次不纳入提交。
- `P1-MP-02C-WEBVIEW-SHELL-SPIKE` 已证明：现有 H5 可以被最小 `web-view` 壳承载，技术路线有继续验证价值。
  - Final HEAD: `5289d5f feat: add miniprogram webview shell spike`
  - Full commit: `5289d5fd56dd94904c36a013f6c978221e092810`
  - Tag: `v0.2-phase2-p1mp02c-webview-shell-spike-accepted`
  - 最终 commit 只包含 `miniprogram-webview-shell/` 10 个文件。
  - `project.private.config.json` 没有进入最终 commit。
  - 未发现真实 AppID、AppSecret、token、password、secret。
  - 未 push。
- 当前方向仍然不是原生小程序重写。02A、02B、02C 共同证明的是“先用 H5 / web-view 继续验证老师端主链”，不是“已经可以启动正式原生小程序开发”。

## 2. 02C 不能证明的事情

- 开发者工具里关闭域名校验能跑，不等于微信体验版 / 正式版可用。
- 局域网 HTTP 地址不能代表正式体验版地址。
- `web-view` 能加载页面，不等于登录态、复制、输入、AI loading 在真实微信环境都稳定。
- `web-view` 壳通过，只能证明“技术路线有继续验证价值”，不能证明“已经可交付给真实老师使用”。

## 3. 体验版 / 正式可用前置条件清单

| 风险项 | 为什么重要 | 当前状态 | 下一步验证方式 | 阻断级别 |
|---|---|---|---|---|
| HTTPS H5 地址 | 微信体验版 / 正式版不能依赖局域网 HTTP 地址；H5 入口需要稳定 HTTPS。 | 02C 使用开发验证路径，尚不能代表体验版 HTTPS 可用。 | 准备可访问的 HTTPS H5 地址，确认老师端入口、刷新和深链访问表现。 | P0 阻断：不解决无法体验版真实使用 |
| 微信小程序业务域名配置 | `web-view` 加载 H5 页面需要配置业务域名，否则体验版 / 正式版可能无法打开页面。 | 02C 不能证明真实业务域名已经配置完成。 | 在小程序后台核对业务域名配置要求，并用体验版实测加载。 | P0 阻断：不解决无法体验版真实使用 |
| 域名校验文件 | 微信业务域名通常需要上传校验文件；没有校验文件就无法完成域名绑定。 | 未在 02C 中证明校验文件已放置并通过。 | 先列出目标域名、部署目录和校验文件放置方式，再做后台校验。 | P0 阻断：不解决无法体验版真实使用 |
| H5 页面加载限制 | 微信 `web-view` 对跳转、混合内容、弹窗、文件下载等行为可能有限制。 | 02C 只证明最小壳能加载，不证明所有课堂主链页面行为稳定。 | 在体验版中逐步走老师登录、课程、班级、`TrainingRecord`、报告生成和返回流程。 | P1 高风险：能打开但课堂主链可能不稳定 |
| request 合法域名 | 小程序内发起网络请求需要合法域名；即使 H5 能打开，API 请求也可能被拦截。 | 02C 未证明体验版 request 合法域名已经满足。 | 核对 API 域名、小程序后台 request 合法域名、浏览器网络请求和失败提示。 | P0 阻断：不解决无法体验版真实使用 |
| API 同源 `/api` 策略 | 当前 H5 依赖 `/api` 同源代理策略；体验版 HTTPS 域名必须继续保证 API 路由可用。 | 手机 H5 主链已通过，但体验版 HTTPS / web-view 环境下仍需复核。 | 用体验版地址检查 `/api/health`、登录、提交训练记录和 AI 文案接口。 | P0 阻断：不解决无法体验版真实使用 |
| 登录态保存 / 刷新 / 重新登录 | 老师课堂使用要求登录后刷新、返回、重新打开仍可继续，不可频繁丢登录态。 | 02C 不能证明真实微信环境中的登录态保存稳定。 | 在微信体验版中测试登录后刷新、退出重进、后台切回、登录过期和重新登录。 | P1 高风险：能打开但课堂主链可能不稳定 |
| 复制微信文案能力 | 复制家长微信文案是老师端主链关键能力，微信 `web-view` 内剪贴板能力可能受限。 | 手机 H5 已确认主链通过，但真实微信体验版复制能力仍需单独验证。 | 在 iPhone / Android 微信体验版中测试复制按钮、长按选择、失败提示和手动兜底。 | P1 高风险：能打开但课堂主链可能不稳定 |
| iPhone 微信内输入体验 | `TrainingRecord` 是课堂长表单，iPhone 微信内键盘、滚动、输入聚焦可能影响使用。 | 02C 不能证明 iPhone 微信内输入体验稳定。 | 用 iPhone 微信体验版走完整表单输入、切换字段、提交、返回和再次编辑流程。 | P1 高风险：能打开但课堂主链可能不稳定 |
| AI 文案接口超时 / loading 反馈 | AI 家长文案生成可能耗时；老师课堂现场需要明确 loading、失败和 fallback，不可误以为卡死。 | 02B 手机 H5 已确认主链，但微信体验版中的超时和 loading 仍需验证。 | 在体验版中触发 AI 文案生成，记录耗时、超时提示、失败兜底和可重复点击风险。 | P2 体验风险：不阻断但影响老师使用感 |
| 不提交 AppSecret / token / password / secret | 小程序和 AI 能力涉及密钥，任何真实 AppSecret、token、password、secret 都不能进入仓库。 | 02C 最终 commit 未发现真实 AppID、AppSecret、token、password、secret。 | 后续提交前继续用 diff 和关键字检查，真实密钥只放在本地或服务端安全配置中。 | P0 阻断：不解决无法体验版真实使用 |

## 4. 决策规则

- 如果主要问题只是 HTTPS / 域名 / 校验文件：
  在老师端完整移动 UI 蓝图完成后，再进入 `P1-MP-02F`（人话：体验版域名与 HTTPS 准备清单），仍然优先 docs-only 或配置前检查，不改业务主链。
- 如果登录态、复制微信文案、输入体验、AI loading 阻断老师课堂主链：
  下一步先回到 H5 专项修复，不进入原生小程序重写。
- 如果 `web-view` 在真实微信体验版中长期被平台能力卡死：
  才考虑进入“原生小程序老师端 MVP 评估”，并且必须先做 plan，不直接重写。
- 不允许因为 02C 通过就直接启动完整原生小程序开发。

## 5. 明确不做事项

- 不做正式发布。
- 不做备案实操。
- 不做微信支付。
- 不迁移 Admin。
- 不做家长端。
- 不重写老师端。
- 不改数据库 schema/model。
- 不改后端业务逻辑。
- 不提交真实密钥。
- 不 push。

## 6. 推荐下一步

用户新决策：正式上线小程序前，先把完整老师端移动 UI 蓝图建立好。完整 UI 蓝图不等于原生小程序重写；当前仍然保持 `web-view` 验证路线。

推荐下一步不是原生小程序开发，而是先后进入：

```text
1. P1-MP-02E-TEACHER-MOBILE-UI-BLUEPRINT
2. P1-MP-02F-MINIPROGRAM-EXPERIENCE-DOMAIN-PRECHECK
```

`P1-MP-02E-TEACHER-MOBILE-UI-BLUEPRINT`

人话：正式上线小程序前，先建立老师端完整移动 UI 蓝图。

02E 的范围只允许是 docs-only / UI 蓝图，不允许直接进入原生小程序重写。02E 后续应覆盖：

- 老师首页。
- 今日 / 本周课程。
- 班级详情。
- 学生列表。
- 单个学生课后评价。
- 班级微信群文案。
- AI 家长微信文案。
- 历史记录。
- 学生成长轨迹 / 单节图表入口。
- 登录过期 / 重新登录。
- `loading` / `empty` / `error` / `copy success` / `copy fail` / `AI timeout` / iPhone 输入体验等状态。

`P1-MP-02F-MINIPROGRAM-EXPERIENCE-DOMAIN-PRECHECK`

人话：体验版前的 HTTPS、业务域名、域名校验文件、request 合法域名准备检查。

02E / 02F 只作为推荐下一步。本任务不实现 02E，不实现 02F，不创建体验版，不改业务代码，不触碰 `miniprogram-webview-shell/` 已冻结内容。
