# Phase 2 EdTech Reference Research

Date: 2026-06-30

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `f82cfd6 feat: add fixed schedule for dance classes`

Scope: research and planning only. No business code, frontend, backend, schema, dependency, tag, push, or accepted-status change is included in this document.

## 1. 本次调研目的

Phase 2 已经验证了一个重要方向：老师端成长报告、家长可读微信文案、图片化成长报告、五维成长趋势和固定上课时间，确实能帮助真实课堂沟通。但班级、课表、学员、家长、考勤、收费、课包、老师课表、通知等能力不是本项目独有问题，而是教务系统和舞蹈机构软件的成熟通用领域。

后续不应继续靠用户逐项试错、从零设计通用教务模块。更合理的策略是：

- 通用模块：参考成熟教务系统、舞蹈机构管理软件和开源 school management 项目，只做本项目当前阶段的最小可用闭环。
- 差异化模块：继续围绕少儿拉丁舞成长反馈、老师专业观察、家长可读表达和图片化传播自研。
- 每次开发前先判断“这是通用教务能力，还是少儿拉丁差异化能力”，再决定设计深度。

核心判断：

| 类型 | 策略 |
|---|---|
| 通用教务模块 | 参考成熟系统，做最小字段、最小页面、最小验收 |
| 舞蹈机构常见模块 | 参考舞蹈机构软件，先判断本机构近期是否真实需要 |
| 少儿拉丁差异化模块 | 自研，围绕课堂反馈、家长理解和成长可视化 |
| 高风险商业模块 | 单独规划，不混入课堂试用任务 |

## 2. 参考系统类型

### 2.1 舞蹈机构管理软件

这类系统主要解决舞蹈机构日常运营：班级排课、学生报名、家长账户、考勤、收费、通知、演出/汇演、服装和老师日程。

联网参考：

- [Jackrabbit Dance](https://www.jackrabbitdance.com/)：产品模块覆盖报名、账单/支付、家长体验、报表、studio management、recital/costume 等舞蹈机构运营能力。
- [Jackrabbit Dance class management](https://www.jackrabbitdance.com/features/class-management/)：强调课程排期、日历、考勤、缺勤和补课。
- [Studio Pro / DanceStudio-Pro](https://gostudiopro.com/dance)：模块覆盖 lead management、registration、classes、scheduling、tuition/payments、communication。
- [Class Manager](https://classmanager.com/)：定位为 class management software，覆盖 billing、scheduling、communications、CRM/customer data。
- [Class Manager feature note](https://classmanager.com/blog/why-class-manager-is-the-best-class-management-software-for-new-class-based-businesses)：提到 classes/scheduling、invoicing、automated billing、attendance tracking、parent portal、chats。

结论：舞蹈机构软件普遍把“班级/课表/报名/考勤/收费/家长沟通”作为基础设施，而不是差异化亮点。本项目不应在这些模块上发明复杂新模式。

### 2.2 培训机构 / 教培 SaaS

这类系统主要解决培训机构的学生、老师、课程、排课、出勤、课时、账单、提醒、家长沟通。

联网参考：

- [Teachworks tutoring management software](https://teachworks.com/tutoring-management-software)：覆盖 scheduling、tutors、students、billing、online teaching。
- [Teachworks](https://teachworks.com/)：用户评价中强调 invoicing、lesson reminders、class notes、tutor schedules、employee payments。

结论：培训机构 SaaS 的成熟模式通常围绕“排课驱动账单、考勤驱动课消、提醒驱动沟通”。本项目近期可参考其信息结构，但不应立即做完整收费和课包。

### 2.3 学校管理系统

学校管理系统通常覆盖学生档案、班级、老师、科目、课表、考勤、成绩、费用、通知、家长/学生门户和报表。

联网参考：

- [Frappe Education](https://github.com/frappe/education)：开源教育系统，功能包括学生/教师管理、考勤、招生、费用、课程排期、考试规划、学生门户。
- [openSIS GitHub topic result](https://github.com/topics/school-management-software?o=desc&s=forks)：openSIS 属于学生信息系统方向，覆盖 SIS、attendance、gradebook、student portal、teacher portal、parent portal 等。
- [Open-source school management systems overview](https://medevel.com/17-os-school-sis-sms/)：概括 SMS/SIS/ERP 通常管理学生记录、考勤、成绩、课表、招生、财务和沟通。

结论：学校管理系统的通用框架可作为模块边界参考，但本项目是小型舞蹈培训场景，不应照搬完整学校 ERP。

### 2.4 GitHub 开源 school management 项目

这类项目适合参考数据模型和模块拆分，而不是直接照搬质量或 UI。

联网参考：

- [GitHub school-management-system topic](https://github.com/topics/school-management-system)：常见主题包括 class organization、students/faculty、attendance、performance、feedback、marks、communication。
- [Yogndrr/MERN-School-Management-System](https://github.com/Yogndrr/MERN-School-Management-System)：MERN 项目，覆盖 Admin/Teacher/Student 角色、学生老师、班级科目、考勤、成绩/反馈。
- [Frappe Education](https://github.com/frappe/education)：更成熟的开源教育模块参考。
- [Academico](https://academico-sis.github.io/www/)：面向语言学校和小机构，覆盖 courses、students、attendance、grades、invoicing。
- [sarfarazunarr/school-management-software](https://github.com/sarfarazunarr/school-management-software)：提到 class timetable、conflict detection、attendance portal。

结论：开源项目普遍证明本项目已有的 Admin/Teacher/Student/Class/Attendance 架构属于成熟通用范式；真正需要自研的是舞蹈成长反馈表达，而不是基础教务骨架。

### 2.5 当前项目已有能力

当前仓库已经具备：

- 旧学校班级：`sclass`
- 舞蹈班级：`danceClass`
- 学生：`student`
- 老师：`teacher`
- 家长：`parent`
- 科目：`subject`
- 技能分类：`skillCategory`
- 动作库：`danceAction`
- 训练/成长记录：`studentProgress`
- 老师端成长报告：`TrainingRecord`
- parent-safe API 规划和部分实现
- 图片化成长报告和手机端老师录入流

主要问题不是没有模块，而是模块主线混杂：旧 `sclass` 和新 `danceClass` 并存，后续应逐步把舞蹈业务主线收敛到 `danceClass`。

## 3. 成熟教务系统通用模块清单

| 模块 | 成熟系统常见能力 | 本项目是否需要 | MVP 范围 | 暂不做内容 |
|---|---|---|---|---|
| 班级管理 | 创建班级、人数、老师、课程类型、状态 | 需要 | 使用 `danceClass` 作为舞蹈业务主线，字段含名称、舞种、级别、固定课表 | 多校区、多教室容量、复杂招生状态 |
| 固定课表 | 每周几、起止时间、老师、教室、日历视图 | 需要 | `每周几 HH:mm-HH:mm`，学生选择和报告中可读 | 冲突检测、拖拽日历、排课算法 |
| 学员管理 | 学员档案、班级归属、联系方式、状态 | 需要 | 姓名、班级、家长绑定、在读状态 | 复杂标签、市场来源、CRM 跟进 |
| 家长信息 | 家长姓名、电话、孩子绑定、通知接收 | 需要 | 一个孩子可绑定至少一个家长；用于报告查看和沟通 | 家长自助注册、复杂家庭账户权限 |
| 老师管理 | 老师资料、授课班级、课表、权限 | 需要 | 老师姓名、账号、授课班级、是否可录成长报告 | 排班工资、绩效、复杂权限 |
| 考勤 | 出勤、缺课、请假、迟到、统计 | 需要 | 老师在课堂快速记录状态；能看单个学生历史 | 打卡设备、人脸识别、地理定位 |
| 请假 / 补课 | 家长请假、老师确认、补课安排、课消调整 | 后续需要 | 先记录请假状态和备注 | 自动补课排班、复杂审批 |
| 收费 / 续费 | 账单、缴费、自动提醒、收据、欠费 | 暂后 | 先保留规划字段，不进入当前阶段 | 支付接入、发票、财务对账 |
| 课程消耗 / 课包 | 购买课时、上课扣课、剩余课时、续费提醒 | 暂后 | 等考勤稳定后再规划 | 多课包叠加、退款、冻结 |
| 通知 / 家长沟通 | 群发通知、私信、课后反馈、提醒 | 需要 | 先以微信文案复制为主；通知只做轻量记录 | 内置 IM、短信、推送系统 |
| 老师课表 | 老师今天/本周课程、学生列表 | 需要 | 老师首页显示本周固定课表和入口 | 多老师调课、冲突检测 |
| 学员成长记录 | 课堂记录、能力趋势、老师评语 | 已是核心 | `studentProgress` + 老师端成长报告继续演进 | 通用成绩系统照搬 |
| 家长端查看 | 家长看孩子报告、考勤、成长趋势 | 需要但慎重 | parent-safe API + 只读报告 | 完整小程序、支付、留言、复杂权限 |
| 报表统计 | 出勤率、学生数、收入、老师课量 | 后续需要 | 先做课堂试用必需统计 | 大屏、经营分析、复杂 BI |

## 4. 舞蹈机构特有模块

| 模块 | 舞蹈机构常见意义 | 本项目近期是否需要 | 建议 |
|---|---|---|---|
| 舞种 | 拉丁、芭蕾、街舞、中国舞等分类 | 需要 | 已在 `danceClass.danceStyle` 中体现，继续沿用 |
| 级别 | 初级/中级/高级或考级阶段 | 需要 | 继续保留，后续可改成更贴近少儿拉丁的阶段 |
| 班级阶段 | 启蒙、基础、提高、比赛、汇演 | P1 | 可作为 `danceClass` 后续字段，不急于本轮实现 |
| 表演 / 汇报演出 | 节目、队形、服装、音乐、彩排 | P2 | 等课堂反馈稳定后再规划 |
| 集训 / 比赛 | 集训安排、报名、成绩、视频 | P2 | 不进入当前 Phase 2 主线 |
| 服装 / 道具 | 服装尺码、道具、押金、发放 | 暂缓 | 当前真实课堂链路不依赖 |
| 动作库 | 舞种、分类、动作项、难度 | 需要 | 已有 `danceAction` 和 TrainingRecord 静态动作库，后续可统一 |
| 技术动作掌握 | 动作学习状态、完成度、历史变化 | 需要 | 和成长报告结合，不做成传统成绩表 |
| 课堂表现 | 注意力、表达、展示、配合 | 需要 | 属于本项目差异化重点 |
| 老师专业观察 | 用专业语言解释成长信号 | 需要 | 继续自研 |
| 家长反馈 | 家长能否理解、是否愿意配合 | 需要 | 先通过微信文案和人工反馈收集 |
| 作品 / 视频 / 图片留存 | 课堂照片、报告图、视频片段 | P1/P2 | 当前保留图片化成长报告；视频留存暂缓 |

## 5. 少儿拉丁舞差异化模块

以下能力是本项目真正应该自研的部分。成熟教务系统通常能记录“学生、班级、考勤、费用、通知”，但很少能生成适合少儿拉丁家长理解的课堂成长表达。

| 差异化能力 | 为什么不是普通教务系统能直接提供 |
|---|---|
| 课后成长反馈 | 普通系统多是评语/成绩，本项目需要把课堂练习转成家长能理解的成长语言 |
| 家长可读微信文案 | 本地语境依赖微信复制和家长群沟通，不是标准 ERP 文案 |
| 图片化成长报告 | 面向家长转发、保存和快速理解，不只是系统内报表 |
| 五维成长趋势 | 体能、软开、协调、动作、表现力贴合少儿拉丁课堂 |
| 敢发声 | 少儿课堂表达行为，不是普通考勤/成绩字段 |
| 敢跳 | 反映参与和身体表达，需要老师观察而非自动统计 |
| 敢表演 | 舞蹈特有的展示信心指标 |
| 敢完成展示 | 比“动作会不会”更贴近少儿阶段成长 |
| 节奏感 | 拉丁课堂核心能力，需要和动作、音乐、数拍关联 |
| 身体协调 | 舞蹈基础能力，不能只用体育体能指标替代 |
| 课堂专注 | 少儿真实课堂非常关键，应进入反馈语言 |
| 表达行为观察 | 把发声、节奏、展示、表演拆成家长可理解的信号 |
| 老师专业观察 | 需要把动作背后的成长意义讲清楚 |
| 下一节课目标 | 让家长知道下一步，不制造焦虑 |
| 家长配合建议 | 强调轻量配合和鼓励，而不是把家长变成教练 |

表达边界：

- 用户不是健身教练。
- 不宣称 AI 替代专业老师或专业教练。
- 家长建议应围绕鼓励、复习、观察兴趣和轻量配合。
- 当前系列表达应保持“一个健身新手的 AI 工作流实验”的谨慎边界，不能套到舞蹈老师系统的专业承诺上。

## 6. 当前项目已有模块对照

| 当前模块 | 当前已有能力 | 问题 | 是否继续沿用 | 后续建议 |
|---|---|---|---|---|
| admin class / `sclass` | 旧班级、科目、学生、老师关联 | 和舞蹈业务主线不一致，仍被旧页面大量使用 | 短期保留 | 不继续扩展旧 `sclass` 的舞蹈能力；只维护兼容 |
| `danceClass` | 舞蹈班级、舞种、级别、固定课表 | 已接入但仍不完整，和学生/老师分配链路未完全统一 | 继续作为主线 | 后续舞蹈业务优先扩展 `danceClass` |
| teacher dashboard | 老师首页、班级学生数、科目概览 | 偏旧学校系统，不够贴近“今天要上哪些课” | 继续但需重整 | 后续改成老师今日/本周课表 + 快速进入成长报告 |
| `TrainingRecord` | 老师端成长报告录入、按钮评分、课堂内容、微信文案、图片报告 | 文件变大，承担了过多差异化逻辑；但真实课堂已验证价值 | 继续沿用 | 只做小步优化；后续可拆组件但不在课堂试用期大重构 |
| `studentProgress` | 保存训练记录、分数、反馈、家长文案、历史趋势 | 混合了记录日期和展示文本；但目前可支撑成长报告 | 继续沿用 | 保持 `courseTime/date` 作为记录时间，不改为固定课表字符串 |
| attendance | 学生考勤、老师/管理员入口、出勤状态 | 仍偏学校科目模型，和舞蹈固定课表/课消未统一 | 需要重整 | 先做老师课堂快速考勤，暂不接课包扣课 |
| parent-safe API | 有 parent auth、parent miniapp 规划、部分接口 | 还不是完整产品链路，安全边界需谨慎 | 保留规划 | 家长端只读报告优先；任何正式家长端单独规划 |
| visual growth report | 图片化成长报告、五维趋势、内容构成 | 保存/分享仍有手机兼容问题 | 继续沿用 | 先用“显示成长图片”作为主路径，保存分享到相册另开专项 |
| mobile teacher flow | 手机端录入减法、Portal 提示、快捷反馈 | 已适配真实手机，但仍需人工验收 | 继续沿用 | 后续只围绕老师真实课堂速度优化 |

关于 `sclass` 与 `danceClass`：

- `sclass` 是旧学校系统遗留主线，适合保留兼容已有学生/科目/老师页面。
- `danceClass` 更符合舞蹈业务，已经承载舞种、级别、固定课表、老师端学生列表和成长报告上下文。
- 后续不应继续给 `sclass` 添加舞蹈业务字段；应逐步把舞蹈机构需要的班级、课表、学生、家长、老师关系收敛到 `danceClass`。
- 短期不要删除 `sclass`，因为旧页面和科目/考勤仍依赖它。正确路径是“新舞蹈功能优先用 `danceClass`，旧功能保留 fallback”。

## 7. 后续模块优先级建议

### P0

原则：支撑真实课堂老师使用、支撑家长能看懂成长反馈、支撑数据不乱。

- P1-C-B-6 固定课表人工验收。
- 老师端成长报告稳定性。
- `danceClass` 下的学生列表、固定课表、老师上下文一致性。
- 家长可读微信文案质量。
- 图片化成长报告“显示成长图片”主路径。
- `studentProgress` 历史记录不乱、图表不乱。

### P1

原则：减少老师重复录入、改善家长沟通、完善固定课表/学员/家长基础信息。

- `danceClass` / `student` / `parent` 最小模型重整方案。
- 学员和家长绑定最小页面。
- 老师今日/本周课表。
- 课堂内容快捷复用。
- 家长报告模板质量优化。
- 轻量通知或复制记录，不做内置 IM。

### P2

原则：业务有明确需求后再做，不提前重型化。

- 收费 / 续费。
- 课程消耗 / 课包。
- 请假 / 补课。
- 老师课量统计。
- 经营报表。
- 汇演 / 比赛 / 服装 / 道具管理。

### 暂缓

- 小程序。
- 复杂权限。
- 多校区。
- 商业支付。
- 完整 CRM。
- 大规模数据看板。
- 自动排课和冲突检测。
- 家长自助复杂操作。

## 8. 后续开发规则

1. 开发通用教务模块前，先查成熟系统，不从零设计。
2. 每次只做一个最小闭环。
3. 不为了“系统完整”盲目扩功能。
4. 通用模块优先满足真实课堂链路，不追求大而全。
5. 差异化模块围绕少儿拉丁成长反馈。
6. 任何涉及家长端、支付、权限、小程序的任务必须单独规划。
7. 每轮都要明确禁止事项。
8. 每轮必须保留人工验收路径。
9. 旧 `sclass` 只做兼容，不继续承载新舞蹈业务能力。
10. 新舞蹈业务优先以 `danceClass` 为主线。
11. `studentProgress.courseTime/date` 继续代表记录时间，不要混成固定课表文本。
12. 成熟系统里已经验证的模块，只参考字段和流程，不照搬复杂 UI。

## 9. 建议的下一阶段路线

1. 先完成 P1-C-B-6 固定课表人工验收。
2. 建立 `danceClass / student / parent` 最小模型重整计划，只规划，不急于迁移。
3. 梳理“学生属于哪个舞蹈班、家长绑定哪个学生、老师教哪个舞蹈班”的最小一致链路。
4. 优化老师端今日/本周课程入口，让老师少选、少找、少填。
5. 继续优化课堂内容快捷复用，减少每次录入重复点选。
6. 继续提升家长报告模板质量，重点看家长是否 30 秒内读懂。
7. 单独规划图片保存/分享体验，不混入教务模块。
8. 暂不进入收费、课包、小程序、复杂家长端、复杂权限。

## 10. 后续开发禁止事项基线

除非用户明确另开任务并确认范围，否则后续通用模块开发中默认禁止：

- 删除旧 `sclass`。
- 大规模重构后台。
- 新增支付、课包、收费系统。
- 新增小程序。
- 新增复杂权限系统。
- 暴露未审查的家长端写接口。
- 修改无关 API。
- 修改 package 或安装依赖。
- 把成熟系统的完整功能一次性搬进项目。

## 11. 本次调研参考来源

- Jackrabbit Dance: https://www.jackrabbitdance.com/
- Jackrabbit Dance class management: https://www.jackrabbitdance.com/features/class-management/
- Studio Pro / DanceStudio-Pro: https://gostudiopro.com/dance
- Class Manager: https://classmanager.com/
- Class Manager feature note: https://classmanager.com/blog/why-class-manager-is-the-best-class-management-software-for-new-class-based-businesses
- Teachworks tutoring management: https://teachworks.com/tutoring-management-software
- Teachworks: https://teachworks.com/
- GitHub school management system topic: https://github.com/topics/school-management-system
- Yogndrr/MERN-School-Management-System: https://github.com/Yogndrr/MERN-School-Management-System
- Frappe Education: https://github.com/frappe/education
- Academico: https://academico-sis.github.io/www/
- GitHub school management software topic: https://github.com/topics/school-management-software?o=desc&s=forks
- Open-source school management systems overview: https://medevel.com/17-os-school-sis-sms/
- sarfarazunarr/school-management-software: https://github.com/sarfarazunarr/school-management-software

联网状态：已联网验证。本文只引用模块结构和产品能力方向，不评价具体产品优劣，不照搬 UI。
