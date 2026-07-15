# 老师端原生小程序 staging 候选

本目录是儿童拉丁舞课后成长反馈系统的老师端原生小程序候选，不再承载旧 `web-view` 壳实验。

## 当前产品主链

```text
登录
-> 周历 / 月历课表（班级课 + 私教课）
-> 班级课：课堂记录 -> 独立学员清单 -> 单学员点评 -> 成长记录
-> 私教课：本人排课 -> 单学员私教记录 -> 成长记录
-> 我的班级 / 学生成长 / 我的
```

班级课堂内容与单学员点评分层保存；私教记录绑定本人私教排课，不写入普通班级课次。

## Staging API

运行时只使用以下 staging origin，由统一请求层追加 `/api/...`：

```text
https://dance-2026-staging.vip.cpolar.cn
```

该地址不是生产环境，不得用于正式发布或微信审核。真机测试前需要在小程序后台配置完全一致的 HTTPS request 合法域名，并人工确认 AppID。代码和文档不得保存 AppSecret、Token、密码或真实测试账号。

## 最小验证

在仓库根目录运行：

```text
node miniprogram-webview-shell/scripts/validate-native-pages.js
node miniprogram-webview-shell/scripts/validate-native-core-chain.js
node miniprogram-webview-shell/scripts/test-native-slider-draft.js
node miniprogram-webview-shell/scripts/test-native-private-lesson.js
```

微信开发者工具编译和预览二维码只属于候选证据；最终移动端验收必须由用户使用真实手机完成。此目录的提交不等于 accepted tag、发布、生产部署或上线。
