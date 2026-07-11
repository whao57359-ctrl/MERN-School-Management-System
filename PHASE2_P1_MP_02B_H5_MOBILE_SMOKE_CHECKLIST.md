# P1-MP-02B H5 Mobile Smoke Checklist

Date: 2026-07-07

Task ID: `P1-MP-02B-H5-MOBILE-SMOKE`

Start HEAD:

```text
2683d7c docs: plan miniprogram validation restart
```

Accepted baseline tag:

```text
v0.2-phase2-p1mp02a-validation-plan-accepted
```

Scope: docs-only mobile H5 validation checklist and record template. This document is for guiding a real-phone browser smoke test of the current teacher-side H5 flow. It does not create a mini program project, does not enter web-view shell validation, does not modify business code, does not install dependencies, and does not commit, tag, or push.

本清单只是验收工具，不是验收结论。所有 `Pass` / `Fail` / `Blocked` / `Not tested` 必须由用户或实际测试者在真实手机测试后填写。

## 1. 验证目标

本任务只验证：

```text
现有老师端 H5 在真实手机浏览器里是否可用
```

本任务不是：

- 不是正式小程序开发。
- 不是小程序 web-view 壳验证。
- 不是小程序上架准备。
- 不是备案、支付、Admin 端、家长端或数据库重构任务。

本轮判断的问题是：

```text
老师端 H5 主链是否已经具备进入 P1-MP-02C web-view 壳验证的前提
```

如果真实手机浏览器里的 H5 主链不能跑通，不进入 web-view 壳验证。

## 2. 手机验证前置条件

执行真实手机 H5 smoke 前，先确认以下条件。

| 序号 | 前置条件 | 检查说明 | 状态 | 备注 |
|---|---|---|---|---|
| 1 | 本地或公网可访问的前端地址 | 手机浏览器可以打开老师端 H5 登录页；记录完整 URL。 | Not tested |  |
| 2 | 后端 API 地址可访问 | 手机路径下登录、课程、班级、TrainingRecord、AI 文案接口能访问后端。 | Not tested |  |
| 3 | 手机与服务端访问路径说明 | 记录是同一局域网、固定 H5、隧道、代理还是公网部署；不得混用未知旧地址。 | Not tested |  |
| 4 | 测试老师账号准备 | 使用测试老师账号；不在本文档记录真实密码、token、密钥。 | Not tested |  |
| 5 | 测试班级准备 | 测试老师账号至少能看到 1 个可进入的测试班级。 | Not tested |  |
| 6 | 至少 1 个测试学生 | 测试班级下至少有 1 个测试学生可进入课后评价。 | Not tested |  |
| 7 | AI 文案接口是否可用 | 记录 AI 文案接口是 `ai`、fallback、超时、失败，还是未配置。 | Not tested |  |
| 8 | 不使用真实敏感数据 | 不使用真实学生隐私、真实家长联系方式、真实密钥或生产敏感数据。 | Not tested |  |

记录字段：

- 前端地址：
- API 访问方式：
- 手机设备：
- 浏览器：
- 测试老师账号标识：
- 测试班级：
- 测试学生：
- AI 文案接口状态：

## 3. 老师端 H5 主链验收清单

按真实课堂使用顺序检查，不跳步代签。

| 序号 | 验证项 | 预期结果 | 实际结果 | 状态 | 备注 | 截图编号 |
|---|---|---|---|---|---|---|
| 1 | 手机浏览器打开老师端登录页 | 页面正常打开，无白屏、证书错误或明显加载失败。 |  | Not tested |  |  |
| 2 | 老师账号登录成功 | 输入测试老师账号后成功进入老师端首页或工作台。 |  | Not tested |  |  |
| 3 | 今日 / 本周课程区可见 | 老师端能看到今日或本周课程区域，课程卡片/列表可读。 |  | Not tested |  |  |
| 4 | 能进入班级详情 | 从课程或班级入口进入班级详情页。 |  | Not tested |  |  |
| 5 | 班级基础信息正常 | 班级名称、时间、老师/课程上下文等基础信息显示清楚。 |  | Not tested |  |  |
| 6 | 学生列表正常 | 学生列表可见，至少 1 个测试学生可操作。 |  | Not tested |  |  |
| 7 | 能进入某个学生的 TrainingRecord 课后评价页 | 点击学生评价入口后进入对应学生的 `TrainingRecord` 页面。 |  | Not tested |  |  |
| 8 | 本节课内容可填写或选择 | 本节课内容区域可选择或填写，手机上操作不困难。 |  | Not tested |  |  |
| 9 | 五维评分可操作 | 五维评分控件可点击或调整，结果可见。 |  | Not tested |  |  |
| 10 | 成长反馈可填写 | 成长反馈输入框可正常输入、编辑和滚动。 |  | Not tested |  |  |
| 11 | 训练记录可提交 | 点击提交后请求发出，不出现前端阻断或明显接口错误。 |  | Not tested |  |  |
| 12 | 提交后能看到成功反馈 | 提交成功后有明确成功提示、状态更新或可识别反馈。 |  | Not tested |  |  |
| 13 | AI 家长微信文案能生成 | 生成按钮可用；成功返回 AI 文案或明确 fallback。 |  | Not tested |  |  |
| 14 | 文案质量可接受 | 文案面向家长可读，无明显错误、空洞、错学生或错班级。 |  | Not tested |  |  |
| 15 | 复制微信文案可用，或记录具体失败表现 | 复制按钮可用；若失败，记录浏览器、报错、是否无响应。 |  | Not tested |  |  |
| 16 | 返回上一页流程正常 | 从 TrainingRecord 返回班级/学生列表，不白屏、不丢失关键上下文。 |  | Not tested |  |  |
| 17 | 成长记录 / 图表入口可打开或明确记录限制 | 成长记录或图表入口可访问；若不可用，记录限制原因。 |  | Not tested |  |  |
| 18 | 教师内部建议卡默认隐藏逻辑正常 | 面向老师主链默认不暴露不应出现的内部建议卡内容。 |  | Not tested |  |  |

## 4. 手机体验问题检查

逐项记录移动端可用性问题。若某设备未测，状态填 `Not tested`，不要默认为通过。

| 序号 | 检查项 | 预期结果 | 实际结果 | 状态 | 备注 | 截图编号 |
|---|---|---|---|---|---|---|
| 1 | 是否横向溢出 | 页面不需要横向拖动才能完成主流程。 |  | Not tested |  |  |
| 2 | 是否按钮被遮挡 | 底部按钮、提交按钮、复制按钮不被浏览器栏或浮层遮挡。 |  | Not tested |  |  |
| 3 | 是否输入框被键盘挡住 | 输入时能看见当前输入框和关键操作按钮。 |  | Not tested |  |  |
| 4 | 是否滚动困难 | 长页面可自然滚动，不出现卡住、误触或无法到达底部。 |  | Not tested |  |  |
| 5 | 是否点击区域太小 | 课程、学生、评分、提交、复制等关键点击区域可稳定点中。 |  | Not tested |  |  |
| 6 | 是否加载时间过长 | 页面和关键接口加载时间可接受；若过长，记录等待时长。 |  | Not tested |  |  |
| 7 | 是否 AI 生成等待无反馈 | AI 生成期间有 loading、按钮状态或明确提示。 |  | Not tested |  |  |
| 8 | 是否复制按钮不可用 | 复制可用；若不可用，记录浏览器和失败表现。 |  | Not tested |  |  |
| 9 | 是否页面返回后状态丢失 | 返回后班级、学生、课程上下文不异常丢失。 |  | Not tested |  |  |
| 10 | iPhone Safari 差异记录 | iPhone Safari 下主流程与体验问题记录完整。 |  | Not tested |  |  |
| 11 | 微信内置浏览器差异记录 | 微信内置浏览器下主流程与体验问题记录完整。 |  | Not tested |  |  |
| 12 | 安卓浏览器差异记录 | 安卓浏览器如未测试，必须标记 `Not tested`。 |  | Not tested |  |  |

## 5. 阻断分级

### P0 阻断

影响主链成立，出现任一项即不能进入 P1-MP-02C：

- 无法登录。
- 无法进入班级。
- 无法进入学生课后评价。
- 无法提交课后评价。
- 核心 API 不通。

### P1 阻断

主流程可部分进入，但无法满足真实课堂使用：

- AI 家长微信文案不可用，且没有可接受 fallback。
- 复制微信文案不可用，且老师无法完成家长沟通闭环。
- 页面严重遮挡，导致关键输入或提交不可用。
- 移动端主流程明显不可用，需要频繁重试或绕路。

### P2 问题

影响体验，但不阻断本轮主流程判断：

- 样式瑕疵。
- 提示文案不清。
- 局部体验不顺。
- 加载略慢但可完成。
- 局部区域需要优化但不影响提交和复制闭环。

### P3 记录

后续优化项：

- 文案 polish。
- 信息层级优化。
- 次要按钮位置调整。
- 后续小程序或 H5 体验增强建议。

## 6. 是否进入下一阶段的决策规则

结论必须基于真实手机测试记录，不允许只凭桌面浏览器或代码阅读判断。

| 条件 | 决策 |
|---|---|
| H5 主链 Pass | 才允许考虑 `P1-MP-02C web-view 壳验证`。 |
| H5 在手机浏览器失败 | 不进入 web-view 壳，先修 H5。 |
| 失败集中在样式/输入体验 | 优先修 H5 移动端，不进入小程序壳。 |
| 失败集中在微信容器、登录态、复制或域名 | 再进入 web-view 壳专项判断。 |
| web-view 被长期卡死 | 才考虑原生小程序重写。 |

02B 结束时默认不进入 02C。只有用户完成真实手机记录并明确确认 H5 主链通过后，才另开 02C。

## 7. 最终输出要求

本任务完成后只回传：

- 文件路径。
- branch。
- start HEAD。
- final HEAD。
- changed files。
- `git status --short`。
- diff stat。
- diff 摘要。
- commit/tag/push 状态：均未执行。
- 是否进入 `P1-MP-02C`：否。

允许的验证命令只有：

```bash
git status --short
git diff --stat -- PHASE2_P1_MP_02B_H5_MOBILE_SMOKE_CHECKLIST.md
git diff -- PHASE2_P1_MP_02B_H5_MOBILE_SMOKE_CHECKLIST.md
```

不得运行 build、lint、test 或启动服务。

## 8. 本轮边界确认

本任务不修改：

- `frontend/`
- `backend/`
- `package.json`
- `package-lock.json`
- API / route
- schema / model
- env 文件
- 小程序项目目录
- `PROJECT-BRAIN.md`

本任务不执行：

- 不新增小程序项目。
- 不进入 web-view 壳。
- 不安装依赖。
- 不 commit。
- 不 tag。
- 不 push。
- 不使用 `git add .`。
