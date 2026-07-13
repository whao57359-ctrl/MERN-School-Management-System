# 当前唯一任务

## 任务身份

- 任务编号：`MP-RB-00G-WORKTREE-BOOTSTRAP`
- 任务名称：native rebuild worktree 唯一任务卡 bootstrap
- 当前状态：`WAITING_MANUAL_TEST`
- 任务类型：docs-only worktree bootstrap
- 前序任务：`MP-RB-00F-WORKTREE-PLAN ACCEPTED`

## 执行位置

- Worktree：`/Users/wanghao/Documents/舞蹈老师教务系统-native-rebuild`
- Branch：`codex/native-miniprogram-rebuild`
- 起始 HEAD：`ad23a392aa6f16d6339d62b5bc4d4b799c735a00`
- 来源 tag：`v0.2-pre-native-rebuild-candidate`

## 唯一目标

仅修正本 worktree 的唯一任务事实源，记录 candidate 基点、验证限制和原工作区隔离边界；不执行系统审计、业务代码修改、UI 设计、重构实现或产品验收。

## 本轮允许修改与暂存

- `CURRENT-TASK.md`

## 禁止修改与禁止动作

- 除 `CURRENT-TASK.md` 外的全部文件
- 原工作区 `/Users/wanghao/Documents/舞蹈老师教务系统` 的任何文件
- frontend、backend、小程序业务代码、数据、配置、依赖和运行环境
- tag、push、其他 branch/worktree、stash、restore、reset、revert、amend
- 启动 `MP-RB-01` 或任何重构实现

## 当前事实边界

- A（H5 主链修复）candidate commit：`614adbfbb7801da116231c7b20d5498eb1d11fc8`。
- B/E（静态守卫、validator、历史差距映射）candidate commit：`ff8288acc289d898a8ad5f796537ef7933080334`。
- M（元数据归一）candidate commit：`ad23a392aa6f16d6339d62b5bc4d4b799c735a00`。
- Candidate tag：`v0.2-pre-native-rebuild-candidate`，指向 `ad23a39`；不是 accepted、release 或 product-passed tag。
- 最新 H5 E2E 仍为 `FAILED`；candidate repairs、build 或静态守卫不能覆盖该事实。
- 原生 validator 只验证当前注册页面的静态完整性，不维护预期页面清单或 tabBar 契约，不能证明原生主链完整。
- C（H5 web-view 入口切换）与 D（原生视觉实验）的九项未提交 dirty 改动仍隔离保留在原工作区，没有进入本 worktree。
- 当前没有已确认的可运行移动产品基线；本 worktree 只是从 candidate checkpoint 建立的干净审计环境。

## 验证项

- [x] 本 worktree branch/HEAD 为 `codex/native-miniprogram-rebuild / ad23a39`。
- [x] 写入前本 worktree working tree 与 index 干净。
- [x] 仅修改并显式暂存 `CURRENT-TASK.md`。
- [x] 文件只有一个顶部 `当前状态` 字段，Markdown/diff check 通过。
- [x] 原工作区 branch/HEAD、index 与 C/D dirty 现场保持不变。
- [x] 未修改业务代码，未 tag、push 或启动 `MP-RB-01`。

## Bootstrap 验证结果

- 本任务卡替换了 candidate tag 中陈旧的 `MP-RB-00D-M / WAITING_MANUAL_TEST` 执行事实。
- Bootstrap 只建立可信任务路由，不产生系统审计结论或重构授权。
- 建议 commit message：`docs: bootstrap native rebuild worktree task gate`。

## 下一动作

完成 staged-set 独立复核后提交本任务卡；提交验收通过后，另建 `MP-RB-01-PLAN` 只读系统审计计划。不得直接进入业务代码修改。
