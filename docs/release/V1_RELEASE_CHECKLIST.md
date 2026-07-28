# ORPHEUS Class V1.0 发布条件清单

本清单只登记状态，不代表已写入任何外部平台。当前本地 RC 可以进入 GPT Review，但所有微信上传、提审和正式发布动作仍被阻止。

## 本地候选门

- [x] 精确起始基线：`72908676b52b1563cd83588fadf47d4c012e2481`
- [x] Native accepted 输入已核验并按文件移植：`2237db541981644825dc045e14c839201e65ef24`
- [x] Backend accepted 输入已核验：`105eb1b72933bcb35b21a774c9dce1edb26612f3`
- [x] production endpoint 守卫精确输入：`c43946e7fa58bf7b4b7bd74eb5e3ed2aecfebb2c`
- [x] Task 9/10 ancestry 排除
- [x] 两个 PATCH 合同、鉴权与跨租户拒绝自动测试
- [x] production endpoint fail-closed 自动测试
- [x] 外部输出默认关闭自动测试
- [x] 7 页 V1 allowlist 静态检查
- [x] Native/Backend 相关自动测试与 production frontend build
- [ ] 微信开发者工具编译：`NOT_RUN`
- [ ] 同一精确 RC commit 真机回归：`NOT_RUN`
- [ ] GPT Review：`NEXT`

## 外部发布条件

| 条件 | 当前状态 | 阻断动作 |
|---|---|---|
| `api.orpheusclass.cn` DNS | `NOT_VERIFIED` | 上传、提审、发布 |
| TLS 证书与完整链 | `NOT_VERIFIED` | 上传、提审、发布 |
| ICP 备案 | `NOT_VERIFIED` | 正式发布 |
| 小程序备案 | `NOT_VERIFIED` | 提审、发布 |
| 正式 AppID | `NOT_VERIFIED` | 开发者工具正式上传 |
| 服务类目 | `NOT_VERIFIED` | 提审 |
| 隐私指引 | `NOT_VERIFIED` | 提审 |
| 微信 `request` 合法域名 | `NOT_VERIFIED` | 真机生产 API 与提审 |
| synthetic 审核教师账号 | `NOT_CREATED` | 审核进入核心闭环 |
| 微信提审资料与截图 | `NOT_PREPARED` | 提审 |

## 审核账号验收标准

后续由有权人员创建的明确测试账号必须是独立、最小权限、无真实学生隐私的教师账号；登录后必须能进入“课表 → 班级 → 精确课次 → 学员评价 → 保存/修改 → 缺勤补课 → 成长回读”的核心闭环。账号创建、凭证保存和微信后台配置不在本任务授权内。

## 明确未发生

未 Push、未 tag、未部署、未写 production/staging、未写真实数据库、未微信上传、未提审、未正式发布、未创建真实审核账号。
