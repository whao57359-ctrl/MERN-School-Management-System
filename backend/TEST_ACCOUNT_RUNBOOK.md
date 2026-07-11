# 测试账号统一运行说明

唯一测试身份由 `scripts/testAccountRegistry.js` 管理。密码不写入仓库、文档或命令历史，只能保存在本机 gitignored 环境变量中。

## 先查看清理范围

```bash
cd backend
npm run test-accounts:dry-run
```

该命令只显示：当前已存在的统一账号、候选旧账号，以及将受影响的班级、学员和成长记录数量；不写入数据库。

## 受控执行

在本机私密环境中配置四个变量后执行：

```text
TEST_ACCOUNT_ADMIN_AUDIO_PASSWORD
TEST_ACCOUNT_ADMIN_NIAN_PASSWORD
TEST_ACCOUNT_TEACHER_WANGHAO_PASSWORD
TEST_ACCOUNT_TEACHER_LIMINGGUI_PASSWORD
TEST_ACCOUNT_RECONCILE_CONFIRM=unify-test-accounts
```

随后运行：

```bash
cd backend
npm run test-accounts:apply
```

执行前会拒绝生产型数据库目标。执行会更新唯一测试账号，并删除注册表中明确列出的旧测试账号及其关联的班级、学员、成长记录。

旧 `seed.js`、教师试用 seed、staging seed 和 public-smoke seed 已停用，避免再次生成旧账号。
