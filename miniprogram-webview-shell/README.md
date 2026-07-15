# P1-MP-02C Web-view Shell Spike

This directory is a disposable spike for validating whether the existing teacher-side H5 can be hosted inside a WeChat Mini Program `web-view` container. It does not define the final Mini Program project structure.

## Scope

This spike only creates a minimal one-page shell:

```text
pages/webview/index -> web-view -> teacher H5 login page
```

It does not:

- publish a Mini Program;
- perform ICP filing or domain filing work;
- add payment;
- migrate Admin;
- add a parent side;
- rewrite the teacher H5;
- change backend API, routes, schema, model, env files, or database structure;
- include AppSecret, token, password, or any real secret.

## Staging API

The native teacher candidate uses this staging API base URL:

```text
https://dance-2026-staging.vip.cpolar.cn
```

The base URL intentionally has no `/api` suffix or endpoint path. Runtime requests append their existing `/api/...` paths through the centralized teacher request client.

This cpolar address is staging-only. It is not a production domain and must not be used for WeChat review or formal release.

Before real-device testing, add the exact HTTPS origin to the Mini Program request-domain configuration and confirm the AppID manually. Disabling domain validation is development-only and is not acceptance evidence.

## Developer Tools Verification

1. Import `miniprogram-webview-shell/` in WeChat Developer Tools.
2. Use a test AppID or development test configuration.
3. Do not enter or commit AppSecret.
4. During development debugging only, temporarily disable domain, web-view, TLS, and HTTPS certificate checks.
5. Confirm whether the `web-view` loads the teacher login page.
6. Run the minimum teacher chain:

```text
登录 -> 今日/本周课程 -> 班级详情 -> 学生列表 -> TrainingRecord -> 提交 -> AI 家长文案 -> 复制文案 -> 返回
```

## Result Status

Use one of these statuses for each verification item:

- `Pass`
- `Fail`
- `Blocked`
- `Not tested`

## Blocker Categories

Classify failures as one of:

- 容器问题
- 域名问题
- 登录态问题
- 复制问题
- 输入体验问题
- H5 本身问题

## Result Notes

Do not mark this spike as production-ready based only on Developer Tools with domain checks disabled. Record the actual device, Developer Tools setting, H5 URL, account role, failing step, browser/container behavior, and screenshot number when applicable.
