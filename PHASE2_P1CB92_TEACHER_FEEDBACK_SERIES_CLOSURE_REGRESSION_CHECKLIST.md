# P1-C-B-92 教师反馈系列收口与回归清单

## 本轮边界

1. P1-C-B-92 只做教师反馈系列收口与回归清单。
2. 不改 frontend/backend/API/schema/model/package。
3. 不修改本地拉丁舞动作知识库。
4. 不进入新功能实现，不新增/改造功能。
5. 不 push，不 tag。

## 当前稳定基线

- 当前分支：`codex/phase-2-parent-safe-api`
- 当前 HEAD：`ea47dd3 feat: add admin single lesson student chart view`
- 当前最新 accepted tag：`v0.2-phase2-p1cb90a-accepted`
- 已知未跟踪文件：`PROJECT-BRAIN.md`
- 说明：`PROJECT-BRAIN.md` 本轮不处理，不 stage，不 commit。

## 已完成任务总表（P1-C-B-80 到 P1-C-B-91）

| 任务 | 人话说明 | 状态 | commit/tag | 主要文件/范围 | 备注 |
|---|---|---|---|---|---|
| P1-C-B-80 | 教师反馈需求池整理 | 已完成 | `f961f43` / `v0.2-phase2-p1cb80-accepted` | `PHASE2_P1CB80_TEACHER_FEEDBACK_REQUIREMENT_POOL.md` | 本轮教师反馈系列起点文档 |
| P1-C-B-81 | “体能训练”改为“素质训练” | 已完成 | `ceb4f42` / `v0.2-phase2-p1cb81-accepted` | `Teacher/TrainingRecord` 展示文案与相关提交逻辑 | 字段兼容保持 |
| P1-C-B-82 | 五支舞基本步只读提取 | 已完成 | `fa8b875` / `v0.2-phase2-p1cb82-accepted` | `PHASE2_P1CB82_FIVE_DANCE_BASIC_STEPS_READONLY_CANDIDATES.md` | 主要为课后评价候选素材体系 |
| P1-C-B-83 | 现有课堂内容去重核对 | 已完成 | `a49b1de` / `v0.2-phase2-p1cb83-accepted` | `PHASE2_P1CB83_EXISTING_CONTENT_DUPLICATE_AUDIT.md` | 聚焦现有重复内容识别与校正 |
| P1-C-B-83A | 指定动作查重 no-op | 已完成（no-op） | 无新增 commit/tag | 复盘核对过程 | 该任务为核对/确认，不落新实现，不新标签 |
| P1-C-B-84 | 班级群文案点选内容继承 Plan | 已完成 | `4a67fad` / `v0.2-phase2-p1cb84-accepted` | `PHASE2_P1CB84_CLASS_GROUP_COPY_SELECTION_INHERITANCE_PLAN.md` | 已完成方案产出，后续在 85 落实现 |
| P1-C-B-85 | 班级群文案点选内容继承最小实现 | 已完成 | `3518eae` / `v0.2-phase2-p1cb85-accepted` | `frontend/src/pages/teacher/TrainingRecord.js`，相关 UI 与 sessionStorage 逻辑 | 采用前端态临时承载 |
| P1-C-B-86 | AI 家长微信文案稳定优化 | 已完成 | `c72374c` / `v0.2-phase2-p1cb86-accepted` | `backend/services/parentFeedbackDraftService.js` 等 | 文案长度与表达稳定性优化 |
| P1-C-B-87 | 课后评价选项联动 Plan | 已完成 | `4ec4662` / `v0.2-phase2-p1cb87-accepted` | `PHASE2_P1CB87_FEEDBACK_OPTION_LINKAGE_PLAN.md` | 行为联动方案确认 |
| P1-C-B-87A | 动作细节到下节课小目标最小联动 | 已完成 | `5ccb09c` / `v0.2-phase2-p1cb87a-accepted` | `frontend/src/pages/teacher/TrainingRecord.js` | 最小推荐联动 |
| P1-C-B-88 | 自定义选项 + 号 Plan | 已完成 | `5192cd0` / `v0.2-phase2-p1cb88-accepted` | `PHASE2_P1CB88_CUSTOM_FEEDBACK_OPTIONS_PLUS_PLAN.md` | 计划完成 |
| P1-C-B-88A | 自定义选项 +/- 最小实现 | 已完成 | `647fc9e` / `v0.2-phase2-p1cb88a-accepted` | `frontend/src/pages/teacher/TrainingRecord.js`（前端存储与按钮） | 采用本地持久化方案 |
| P1-C-B-89 | Admin 查看教师课后评价入口 Plan | 已完成 | `e45df10` / `v0.2-phase2-p1cb89-accepted` | `PHASE2_P1CB89_ADMIN_FEEDBACK_REVIEW_ENTRY_PLAN.md` | 方案确认 |
| P1-C-B-89A | Admin 班级详情课后评价查看入口实现 | 已完成 | `8218ac0` / `v0.2-phase2-p1cb89a-accepted` | `frontend/src/pages/admin/danceClassRelated/DanceClassDetails.js`，`backend/controllers/studentProgress-controller.js` | 仅最小列表展示 |
| P1-C-B-90 | Admin 单节课学生图表查看 Plan | 已完成 | `fc822c9` / `v0.2-phase2-p1cb90-accepted` | `PHASE2_P1CB90_ADMIN_SINGLE_LESSON_STUDENT_CHART_PLAN.md` | 方案准备 |
| P1-C-B-90A | Admin 单节课学生图表入口实现 | 已完成 | `ea47dd3` / `v0.2-phase2-p1cb90a-accepted` | `frontend/src/pages/admin/danceClassRelated/DanceClassDetails.js`，`backend/controllers/studentProgress-controller.js` | 已加最小内嵌图表入口 |
| P1-C-B-91 | 课后评价记录安全删除 | 已完成 | `383829f` / `v0.2-phase2-p1cb91-progress-delete-accepted` | `backend/controllers/studentProgress-controller.js`，`frontend/src/pages/admin/danceClassRelated/DanceClassDetails.js` | 删除仅限当前班级上下文 |

## 教师端回归清单

1. TrainingRecord 页面能正常进入。  
2. “体能训练”用户界面已显示为“素质训练”。  
3. 旧数据里的“体能训练”仍兼容。  
4. 班级群文案区域能点选本节课公共课堂内容。  
5. 公共课堂内容能继承到每个学生课后评价。  
6. 学生评价页可删改继承来的内容。  
7. AI 家长微信文案长度稳定。  
8. 连续点击 AI 生成时表达思路有变化。  
9. AI 文案不流水账复述点选内容。  
10. “动作细节”在“还需加强”被选择后，下节课小目标出现推荐。  
11. 自定义 + 号可新增选项。  
12. 自定义按钮区别显示（系统默认与自定义样式/行为可分辨）。  
13. 自定义按钮可用 - 删除。  
14. 默认系统按钮不可删除。  
15. 自定义项刷新后仍保留或删除后仍消失。  
16. 老师端课后评价提交/查看不受影响。  

## Admin 端回归清单

1. Admin 班级详情页能正常打开。  
2. 课后评价记录区域能加载。  
3. 不再出现“未提供用户身份”。  
4. 无记录时显示空状态。  
5. 有记录时按日期/课次分组。  
6. 展开课次后能看到学生记录。  
7. 展开学生记录后能看到文字/结构化评价内容。  
8. 查看图表按钮可打开单节课图表区域。  
9. 有 scores 时显示五维表现。  
10. 无 scores 时显示“暂无五维图表数据”。  
11. 有 growthFeedback 时显示成长反馈文案。  
12. 无 growthFeedback 时显示“暂无成长反馈文案”。  
13. 删除按钮仍可用。  
14. 删除前有二次确认。  
15. 删除成功后列表移除，刷新后仍不存在。  
16. 删除失败时不误删。  
17. Admin 删除必须绑定当前班级 classId。  
18. 老师端 TrainingRecord 不受 Admin 查看/图表/删除功能影响。  

## 安全与权限清单

- Admin 课后评价查看接口保留 Admin 权限校验。  
- Admin 删除 StudentProgress 必须带 `classId` / `danceClassId`。  
- Admin 只能删除当前班级上下文内的记录。  
- `classId` 缺失时阻止删除。  
- `classId` 不匹配时返回 403。  
- Teacher 仍只能删除自己提交的记录。  
- 当前删除仍是硬删除。  
- 尚未实现软删除、恢复、删除审计日志。  

## 已知限制 / 风险

1. `PROJECT-BRAIN.md` 仍是已知 untracked 文件。  
2. P1-C-B-85 班级公共内容继承是前端态 + `sessionStorage`/`localStorage` 方案，不是长期 LessonSession。  
3. P1-C-B-88A 自定义选项保存在 `localStorage`，不跨设备、不进后端。  
4. P1-C-B-91 删除当前仍为硬删除，无恢复机制。  
5. Admin 删除已限制到当前班级，但未上更细的校区/学校审计机制。  
6. P1-C-B-89A / 90A 暂按 `date`/`courseTime`/`createdAt` 近似聚合课次，长期需要 LessonSession。  
7. `backend npm test` 当前无有效 test script。  
8. 当前所有 tag 均为本地 tag，未 push。  

## 后续建议任务池（延期项）

- P1-C-B-87B 教师思维规则表：把“还需加强 -> 下节课小目标”关系做成非强制推荐规则，而不是机械一一映射。  
- P1-C-B-88B 教师个人自定义选项库：把本地存储自定义项升级为后端保存，支持跨设备和长期复用。  
- P1-C-B-88C 学校级高频选项沉淀：Admin 可看老师高频自定义项，决定是否升级为系统默认。  
- P1-C-B-89B Admin 审阅状态：Admin 可标记已查看、待补充、已检查。  
- P1-C-B-90B Admin 学员详情成长记录整合：单个学生详情页集中看历史课后图表。  
- P1-C-B-90C / LessonSession 化：把班级群文案、学生评价、单节课图表、Admin 审阅状态统一挂一节课实体。  
- P1-C-B-91B 删除安全增强：软删除、删除原因、审计日志、恢复机制。  

## 冻结结论

P1-C-B-80 到 P1-C-B-91 教师反馈系列已经完成一轮本地 accepted 冻结。  
当前不建议继续堆新功能。  
下一步应优先做全链路回归、Project OS 同步及是否 push 的决策。
