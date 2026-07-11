# 当前唯一任务

## 任务身份

- 任务编号：`P1-MP-03D`
- 任务名称：原生今日计划课程
- 当前状态：`ACCEPTED`
- 前置已验收基线：`c5366b0`（P1-MP-03B 原生今日课表最小展示）
- 工作分支：`codex/phase-2-parent-safe-api`

## 唯一目标

在不依赖 Feishu LessonSnapshot 的前提下，原生老师首页从既有老师授权班级接口计算并展示“今日计划课程”。

本任务只展示固定排课推导出的计划课程，不宣称实际开课、请假或取消状态，不进入班级详情、学生或课后评价功能。

## 当前事实

- P1-MP-03A 原生老师登录闭环已提交 `50390e1`。
- P1-MP-03B 原生今日课表的失败兜底已提交 `c5366b0`，并有本地标签 `v0.2-p1-mp-03b-accepted`。
- `GET /Teacher/LessonSnapshots` 依赖 Feishu 多表同步，曾在原生端 timeout，不作为本任务数据来源。
- `GET /Teacher/DanceClasses/:teacherId` 受老师 JWT 保护，直接读取 Mongo `DanceClass`，返回 `weeklyScheduleSlots`、`scheduleDays`、开始/结束时间与班级名称。
- 此数据只能表达固定排课计划，不能表达请假、取消或实际开课状态。
- 原生页现已改为只请求 `Teacher/DanceClasses/:teacherId`；按当天星期筛选固定排课并以开始时间排序。
- 界面已明确标示“今日计划课程”，保留中文空态、失败提示和重试，不再请求 LessonSnapshots。
- `node --check`、固定排课映射检查和 `git diff --check` 已通过。
- 2026-07-11 Codex 在当前微信开发者工具会话中观察到已登录原生页显示“今日计划课程 / 10:00-11:00 / 测试1”，证明既有登录会话下班级接口返回与固定排课映射成功；这不是用户手机验收。
- 2026-07-11 用户截图再次确认：原生页显示“今日计划课程 / 10:00-11:00 / 测试1”，Console 仅见基础库与 SharedArrayBuffer 弃用警告，未见本任务请求错误。
- 2026-07-11 用户明确确认：P1-MP-03D 验收通过。
- 测试账号密码、令牌、Cookie、密钥和真实环境配置不得写入代码、任务文档、日志或自动化命令。

## 允许修改

- `miniprogram-webview-shell/pages/webview/index.js`
- `miniprogram-webview-shell/pages/webview/index.wxml`
- `miniprogram-webview-shell/pages/webview/index.wxss`
- `CURRENT-TASK.md`（只更新事实、证据、状态和下一动作）

## 禁止修改

- `frontend/`
- `backend/`
- 数据库及正式数据
- 老师旧版 H5
- API、Schema、Model、依赖和构建配置
- 测试账号密码及任何密钥
- 班级详情、学生、课后评价和家长文案功能

## 完成标准

- [x] 已登录原生页只请求老师授权班级接口，不再请求 `LessonSnapshots`。
- [x] 按本地当天星期从 `weeklyScheduleSlots` 或旧版 `scheduleDays` 计算计划课程，并按开始时间排序。
- [x] 界面明确标示“今日计划课程”，并展示班级名称与时间。
- [x] 空态与读取失败有中文提示和重试，且不影响登录状态。
- [x] 不改 H5、后端、接口、数据库或密钥。
- [x] 通过最小代码检查与用户原生页面人工验收。

## 证据边界

- 固定排课只代表计划课程，不能被描述为真实出勤或实际开课。
- 代码检查不能证明 staging 数据实际返回；只有用户原生页面真实测试可证明。
- 用户明确验收前不得标记为 `ACCEPTED`。

## 下一动作

P1-MP-03D 已验收完成。等待用户单独决定是否提交并冻结该验收状态。

## 停止条件

- 当前任务保持 `ACCEPTED`；不得恢复 `LessonSnapshots` 请求、修 Feishu timeout、改后端或新增原生页面。
- 不得提交、打标签、推送或上线，除非用户另行明确授权。
