# P1-MP-02 固定 H5 / HTTPS / API 体验版前置检查

Date: 2026-07-03

Branch: `codex/phase-2-parent-safe-api`

Start HEAD:

```text
1bf4498 feat: add ai parent feedback draft generation
```

Scope: docs-only precheck. This document does not create a mini program project, does not deploy, does not perform ICP filing, does not modify business code, frontend, backend, API, schema, model, package files, or secrets.

## 1. 结论

当前不建议直接进入微信小程序体验版实现。

更安全的下一步是先完成固定 H5 / HTTPS / API 的真实手机验收。原因是小程序体验版会把当前手机 H5 已经暴露的问题进一步放大：固定域名、HTTPS、API 可达性、CORS、登录态、AI 文案接口稳定性，都必须先在 H5 链路里稳定下来。

建议顺序：

```text
固定 H5 HTTPS 地址
-> 固定 API 访问方式
-> 老师真实手机 H5 主链验收
-> 再进入 P1-MP-03 小程序体验版技术方案/脚手架边界
```

## 2. 当前老师手机端 H5 主链入口

当前 React Web 老师端主链仍是 H5 优先：

```text
/Teacherlogin
-> /Teacher/dashboard 或 /
-> 老师首页 TeacherHomePage
-> /Teacher/class
-> TeacherClassDetails
-> /Teacher/training-record
-> TrainingRecord
-> AI/基础家长微信文案生成、编辑、复制
-> 提交 TrainingRecord
```

当前已知入口和用途：

| 路径 | 页面 | 手机端用途 | 小程序体验版相关性 |
|---|---|---|---|
| `/Teacherlogin` | `LoginPage role="Teacher"` | 老师登录 | 必须保留为 H5 验收入口 |
| `/Teacher/dashboard` | `TeacherHomePage` | 查看今日/本周课程、进入班级或课后评价 | 小程序 MVP 候选 |
| `/Teacher/class` | `TeacherClassDetails` | 查看班级、学生列表、进入课后评价 | 小程序 MVP 候选 |
| `/Teacher/training-record` | `TrainingRecord` | 填写课后评价、生成/编辑/复制家长微信文案、提交训练记录 | 小程序 MVP 核心 |
| `/Teacher/private-lesson-reports` | `PrivateLessonReportManager` | 私教记录管理 | 本阶段不迁移 |
| `/Teacher/profile` | `TeacherProfile` | 老师信息 | 本阶段可不迁移 |
| `/Teacher/complain` | `TeacherComplain` | 投诉/反馈旧入口 | 本阶段不迁移 |
| `/Teacher/class/student/:id` | `TeacherViewStudent` | 学生详情旧入口 | 可留 H5，不进第一版小程序 |
| `/Teacher/class/student/attendance/:studentID/:subjectID` | `StudentAttendance` | 旧考勤入口 | 不进第一版小程序 |
| `/Teacher/class/student/marks/:studentID/:subjectID` | `StudentExamMarks` | 旧成绩入口 | 不进第一版小程序 |

第一版小程序未来只应围绕老师端 MVP，不迁移 Admin Web、家长端、支付、课包、旧成绩/考勤模块。

## 3. 当前 backend API base URL 使用方式

当前前端 API 地址统一来自：

```text
frontend/src/config/api.js
```

当前逻辑：

```text
REACT_APP_BASE_URL 有值 -> 使用该值并去掉末尾 /
development 且未配置 -> http://localhost:5001
非 development 且未配置 -> 抛出 Missing REACT_APP_BASE_URL
```

这说明：

- 本地开发默认依赖 `http://localhost:5001`。
- staging/production 构建必须显式提供 `REACT_APP_BASE_URL`。
- 已支持同源代理形态，例如构建时设为 `/api`。
- 若使用固定 H5 地址，推荐优先走同源 `/api`，减少浏览器 CORS 和手机网络问题。

当前 TrainingRecord 的 AI 家长文案接口调用路径是：

```text
POST ${API}/Teacher/ParentFeedbackDraft
```

如果 `REACT_APP_BASE_URL=/api`，浏览器实际请求应为：

```text
https://<fixed-h5-domain>/api/Teacher/ParentFeedbackDraft
```

## 4. 当前是否依赖 localhost / cpolar 临时地址 / 手动改 URL

当前代码层面不应在 staging/production 自动使用 localhost，因为 `frontend/src/config/api.js` 会在非 development 且缺少 `REACT_APP_BASE_URL` 时直接报错。

但当前体验版链路仍存在这些操作层依赖：

- 本地开发默认 API 是 `http://localhost:5001`，手机无法直接使用。
- 过去的手机 H5 smoke 使用过 cpolar 单隧道，把本地 `8080` 暴露为临时 HTTPS 地址。
- cpolar 免费/临时地址会变化，后端 `CORS_ORIGIN` 也必须跟着手动更新并重启。
- 如果前端构建时没有固定 `REACT_APP_BASE_URL=/api` 或固定 API 域名，手机访问会失败或打到错误地址。
- 如果直接让手机访问前端和后端两个不同公网地址，会引入额外 CORS、HTTPS、证书和域名配置风险。

因此，小程序体验版前不应继续依赖随机 cpolar 地址或手动临时改 URL。

## 5. 前端 API 地址相关位置

必须检查的位置：

| 文件/位置 | 当前作用 | 风险 |
|---|---|---|
| `frontend/src/config/api.js` | 统一解析 API base URL | staging/production 必须设置 `REACT_APP_BASE_URL` |
| `frontend/.env` 或构建环境 | 提供 `REACT_APP_BASE_URL` | 不得提交真实公网地址、密钥或临时 token |
| `frontend` build 命令 | 生成 H5 静态文件 | 构建时环境变量会固化进前端产物 |
| 浏览器 Network 面板 | 验证真实请求地址 | 必须确认无 `localhost:5001`、`127.0.0.1:5001`、局域网 IP |

推荐 H5 验收构建方式：

```bash
REACT_APP_BASE_URL=/api CI=false npm --prefix frontend run build
```

前提是固定 H5 服务必须把 `/api/*` 反向代理到 backend。

## 6. 后端 CORS / origin / cookie / token 风险点

当前后端入口：

```text
backend/index.js
```

当前 CORS 逻辑：

- `CORS_ORIGIN` 支持逗号分隔多个 origin。
- development 默认允许：
  - `http://localhost:3000`
  - `http://127.0.0.1:3000`
- `NODE_ENV=staging` 或 `production` 时，如果没有配置 `CORS_ORIGIN`，后端会直接抛错。
- CORS 设置了 `credentials: true`。
- 无 origin 的请求会被允许，方便 curl/server-side 调用。

当前登录态/权限风险：

- 登录后 token 存在返回的用户对象中，前端用户状态来自 `localStorage`。
- 部分受保护接口支持 `Authorization: Bearer <token>`，也存在兼容旧参数级鉴权的逻辑。
- 老师端主链仍有不少接口使用当前用户对象里的 `_id/adminID/teacherId` 作为参数。
- 手机 H5 需要确认刷新页面后 `localStorage` 登录态仍能恢复。
- 小程序不会天然复用 H5 的浏览器 localStorage 模型，未来小程序登录态需要单独设计，不能直接假设 H5 token 持久化方式可迁移。

风险结论：

- 固定 H5 阶段可以继续使用当前登录态模型。
- 小程序体验版前必须单独规划小程序端 token 存储、请求 header、过期处理和老师权限边界。
- 不建议在 P1-MP-02 改动鉴权实现。

## 7. 固定地址方案配置影响

### 7.1 固定 cpolar

适合：短期低成本真实手机 H5 复验。

需要满足：

- 购买/配置固定 cpolar HTTPS 域名，不能使用每次变化的免费随机地址。
- 本地 backend 使用 staging/test 数据库，不能接真实生产数据。
- 后端 `.env`：

```text
NODE_ENV=staging
PORT=5001
CORS_ORIGIN=https://<fixed-cpolar-h5-origin>
MONGO_URL=<staging-or-smoke-db-only>
JWT_SECRET=<staging-only-secret>
```

- 前端构建：

```text
REACT_APP_BASE_URL=/api
```

- 本地 proxy：

```text
https://<fixed-cpolar-h5-origin>/api/*
-> http://127.0.0.1:5001/*
```

主要风险：

- 本机必须在线。
- tunnel、proxy、backend、MongoDB 任一环节断开都会影响老师。
- 不适合作为长期体验版或小程序合法域名基础。

### 7.2 NATAPP

适合：与固定 cpolar 类似的短期固定隧道方案。

需要满足：

- 使用固定 HTTPS 隧道或固定二级域名。
- 前端仍建议 `REACT_APP_BASE_URL=/api`。
- 后端 `CORS_ORIGIN` 必须精确匹配 NATAPP H5 origin。
- 本地 proxy 仍负责 `/api` 转发和 SPA fallback。

主要风险：

- 仍依赖本机在线和 tunnel 稳定性。
- 是否能作为微信小程序 request 合法域名，需要以微信公众平台后台配置结果为准。
- 不建议把 NATAPP 临时域名当成正式小程序体验版依赖。

### 7.3 FRP

适合：已有自有服务器、希望低成本固定入口。

需要满足：

- 服务端有固定公网 IP 和域名。
- HTTPS 证书配置在公网入口或 Nginx。
- FRP 只暴露 H5/proxy 入口，不直接暴露 MongoDB。
- 后端 `CORS_ORIGIN` 使用最终 H5 origin。
- 前端构建优先使用 `/api`。

主要风险：

- 需要运维 FRP server/client、证书、Nginx。
- 如果后端和前端拆成不同域名，会增加 CORS 和微信合法域名配置成本。

### 7.4 云服务器

适合：进入稳定体验版前的推荐方向。

推荐形态：

```text
https://<staging-h5-domain>
-> Nginx serves React build
-> /api reverse proxy to Node backend 127.0.0.1:5001
-> staging-only MongoDB
```

需要配置：

- DNS 指向云服务器。
- 80/443 端口开放。
- Nginx SPA fallback。
- Nginx `/api/` proxy，且转发时去掉 `/api` 前缀。
- HTTPS 证书。
- backend 只监听本机或内网端口，不公开 `5001`。
- backend `.env`：

```text
NODE_ENV=staging
PORT=5001
MONGO_URL=<staging-only-db>
JWT_SECRET=<staging-only-secret>
CORS_ORIGIN=https://<staging-h5-domain>
AI_PROVIDER=<provider>
AI_MODEL=<model>
AI_API_KEY=<server-only-key>
AI_BASE_URL=<provider-base-url>
```

- frontend build：

```text
REACT_APP_BASE_URL=/api
```

主要风险：

- 需要域名、证书、服务器维护。
- 若未来长期对外服务，备案/合规要另开任务处理。
- 不应复用真实生产数据做体验版。

## 8. 小程序体验版前必须满足的条件

### 8.1 H5 固定入口条件

- 老师有一个固定 H5 HTTPS 地址。
- 地址至少在一轮真实手机验收期间不变化。
- 手机浏览器或微信内置浏览器可以打开。
- 刷新、返回、深链进入 `/Teacher/class`、`/Teacher/training-record` 不白屏。

### 8.2 API 稳定条件

- 所有浏览器请求使用固定 HTTPS 地址或同源 `/api`。
- Network 面板没有 `localhost`、`127.0.0.1`、局域网 IP、随机旧 tunnel。
- `/api/health` 可用。
- 老师登录、课程列表、班级详情、TrainingRecord 保存、AI 文案 draft 接口可用。
- AI key 只在 backend 环境变量中，不能进 frontend、git、Obsidian 或截图。
- AI 不可用时接口返回 fallback，不影响老师保存 TrainingRecord。

### 8.3 微信小程序平台条件

小程序体验版若调用真实后端，通常需要在微信公众平台后台配置 request 合法域名，且接口必须是 HTTPS 域名。开发者工具里的“不校验合法域名、web-view、TLS 版本以及 HTTPS 证书”只适合开发调试，不应作为体验版验收依据。

如果未来选择小程序 `web-view` 承载 H5，还需要额外关注业务域名配置、域名校验文件、HTTPS、主体/备案等平台要求。最终可用性必须以微信公众平台后台当时的配置规则和审核提示为准。

参考资料：

- Tencent Cloud: [微信小程序开发中的域名配置](https://cloud.tencent.com/developer/article/2600855)
- Alibaba Cloud: [微信小程序域名配置详解](https://developer.aliyun.com/article/1613402)
- Tencent Cloud: [微信小程序 web-view 业务域名配置](https://cloud.tencent.com/developer/article/1456357)

## 9. 老师端真实手机验收 checklist

验收设备：老师真实手机，优先微信内置浏览器 + 系统浏览器各跑一次。

验收地址：

```text
https://<fixed-h5-domain>
```

Checklist:

| 项目 | 结果 | 备注 |
|---|---|---|
| 打开固定 H5 地址 | PENDING | 无证书错误、无白屏 |
| 老师登录 | PENDING | 使用 staging/test teacher account |
| 刷新后登录态仍可恢复 | PENDING | 不要求长期免登录，但不能马上丢失 |
| 查看今日/本周课程 | PENDING | 老师首页课程清楚 |
| 进入班级详情 | PENDING | 学生列表可读、主操作可点 |
| 从班级详情进入 TrainingRecord | PENDING | 学生/班级/课程上下文清楚 |
| 生成 AI 家长微信文案 | PENDING | 成功或 fallback 都不阻塞 |
| 编辑家长微信文案 | PENDING | 文本框可编辑 |
| 复制家长微信文案 | PENDING | 能粘贴到微信 |
| 提交训练记录 | PENDING | 保存成功，无 payload 变更要求 |
| Network 无 localhost/127.0.0.1/局域网 IP | PENDING | 必须检查 |
| 无 CORS 报错 | PENDING | 必须检查 |
| AI key 不出现在前端请求/源码/Network | PENDING | 必须检查 |

Codex 不能自行标记真实手机验收通过。手机验收必须由用户或老师确认。

## 10. 是否可以进入 P1-MP-03

当前建议：暂不进入 P1-MP-03 小程序实现。

可以进入 P1-MP-03 的门槛：

- 已确定固定 H5 方案：固定 cpolar / NATAPP / FRP / 云服务器四选一。
- H5 地址是 HTTPS 且稳定。
- API base URL 已稳定，手机 Network 无 localhost 或临时旧地址。
- backend `CORS_ORIGIN` 与 H5 origin 精确匹配。
- 老师真实手机 H5 主链 checklist 至少完成一次。
- AI 家长文案接口在无 key / 失败时 fallback 正常。
- 用户明确授权进入小程序体验版下一步。

建议下一步最小任务：

```text
P1-MP-02A 固定 H5 / HTTPS / API 手机验收执行
```

P1-MP-02A 只做固定 H5 地址选择、环境变量确认、手机 H5 主链验收记录；仍不创建小程序项目。

只有 P1-MP-02A 通过后，才建议进入：

```text
P1-MP-03 微信小程序体验版 MVP 技术边界与脚手架 Plan
```

## 11. 本轮边界确认

- 本轮只生成 docs-only 检查文档。
- 本轮不改业务代码。
- 本轮不改 frontend/backend/API/schema/model/package。
- 本轮不创建小程序项目。
- 本轮不做备案、发布、审核。
- 本轮不处理支付、课包、家长端、Admin 小程序化。
- 本轮不处理 `PROJECT-BRAIN.md`。
