# P0-NATIVE-V1 RC 独立 Review 修复自检证据

## 结论

- 原候选：`c0fd33a617d7d8d598b5fd3df065faa6ae112c52`
- Review：`CHANGES_REQUIRED / P0=0 / P1=2`
- 修复状态：`CANDIDATE_COMMIT=SELF`
- 自检：`PASS_WITH_EXPLICIT_NOT_RUN`
- DevTools／真机：`NOT_RUN`
- tag／Push／deploy／upload：`NOT_RUN`

## Review 缺陷与修复

1. 完成补课 PATCH 原来只信任历史记录中的 Teacher；现在重新读取当前 DanceClass，要求当前负责人仍是该 Teacher，且记录 School 与当前班级 School 一致。
2. 修改已保存评价原来在内存比较 `expectedUpdatedAt` 后普通 `save()`；现在用 `_id + teacher + student + danceClass + school + updatedAt` 执行原子 `findOneAndUpdate`。并发更新或归属漂移返回 `409`。
3. 修改评价同时补齐 Student School 与 DanceClass School 的实时一致性检查。

## 实际执行并通过

- `node --check backend/controllers/studentProgress-controller.js`
- `node --check backend/scripts/testProgressCreateOwnership.js`
- `node --check miniprogram-webview-shell/scripts/test-native-core-api.js`
- `node backend/scripts/testProgressCreateOwnership.js`
- `node backend/scripts/testV1ReleaseContracts.js`
- `node backend/scripts/testClassLessonRecordOwnership.js`
- `node backend/scripts/testStudentLessonRecordContract.js`
- `node backend/scripts/smokeClassroomMainlineGuard.js`：`47/47`
- `node miniprogram-webview-shell/scripts/test-native-core-api.js --local-guards`
- Native calendar、custom actions、draft regeneration `26/26`、growth、guided evaluation、R6 `27/27`、preclass `25/25`、private dormant compatibility、R7 `23/23`、slider、teacher guidance、teaching memory
- `node miniprogram-webview-shell/scripts/validate-native-pages.js`：`7` 页
- `node miniprogram-webview-shell/scripts/validate-native-core-chain.js`：`92/92`；production origin `1/1` 接受、`19/19` 拒绝；网络调用 `0`
- manifest 当前工作树 payload SHA：`40/40 PASS`
- `git diff --check`
- governance drift audit：`PASS / conflicts_found=[] / side_effects=NONE_READ_ONLY`

Backend 脚本通过只读 `NODE_PATH` 复用 `/Users/wanghao/Documents/舞蹈老师教务系统-backend-authz/backend/node_modules`。RC 与 Backend accepted 的 `backend/package-lock.json` SHA-256 均为
`a1e456665eb4df9e1c729eec3720ced03f5c0ddd923c3b1d29bc00aba33a17e5`；没有安装或修改依赖。

## 明确失败与 NOT_RUN

- `testTransitionPublicApiGate.js` 首次因 RC worktree 缺少 `dotenv` 未启动；复用同锁文件依赖后，因缺少受保护的 `backend/.env.authz.local` 在读取凭据前停止。未复制或读取 env，结论为 `NOT_RUN`。
- `smokeLessonSnapshot.js` 要求飞书环境变量；未读取、补造或写入凭据，结论为 `NOT_RUN`。不依赖飞书的 Class/Student lesson contract 已分别 PASS。
- 原 Native core local guard 使用旧源码字符串断言普通 `record.save()` 形态，第一次回归失败；已将测试改为检查原子 CAS、School 对齐和 `409` 合同，之后完整 deterministic Native 回归 PASS。

## 外部真实设备门

- Cloudflare DoH：`api.orpheusclass.cn` A 查询返回 `Status=3 / NXDOMAIN`。
- Google DoH：`api.orpheusclass.cn` A 查询返回 `Status=3 / NXDOMAIN`。
- HTTPS `/api/health` 未建立 TLS，HTTP code `000`。
- 因 Native production origin 被安全锁定为 `https://api.orpheusclass.cn`，在 DNS、TLS 和 Backend 部署完成前，真实设备无法形成 production API 闭环。

## Git 边界

修复候选应只包含：

- `CURRENT-TASK.md`
- `backend/controllers/studentProgress-controller.js`
- `backend/scripts/testProgressCreateOwnership.js`
- `docs/handoffs/P0-NATIVE-V1-RELEASE-CANDIDATE-R1.md`
- `docs/release/V1_RELEASE_CANDIDATE_MANIFEST.json`
- `docs/release/P0-NATIVE-V1-RC-REPAIR-SELF-CHECK-20260729.md`
- `miniprogram-webview-shell/scripts/test-native-core-api.js`

`miniprogram-webview-shell/project.config.json` 是 DevTools 自动改写的未归属本机配置，必须排除。用户已明确授权把以上 7 个文件创建为一个本地 scoped candidate commit；本文件所在提交即该候选，精确 SHA 由 `git rev-parse HEAD` 解析。不授权 tag、Push、微信上传、提审或发布。
