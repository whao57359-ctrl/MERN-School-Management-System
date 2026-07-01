# Phase 2 Product Backlog: Teaching Decision Card And Action Knowledge

Date: 2026-07-01

Branch: `codex/phase-2-parent-safe-api`

Baseline commit: `00f8fb1 feat: add phase 2 p1cb33 teacher lesson snapshot read`

Baseline tag: `v0.2-phase2-p1cb33-accepted`

Scope: docs-only product backlog. This document records future product direction and implementation candidates. It does not implement features, modify frontend, backend, schema/model/API, package files, databases, scripts, tags, or push state.

## 1. Product Direction

The current product core remains:

```text
少儿拉丁舞学生成长追踪
+ 课后家长沟通
+ 下节课教学决策
+ 老师教学经验产品化
```

The system should not stop at:

```text
课后记录 -> 生成家长反馈
```

The stronger long-term loop is:

```text
课前查看上节课卡点
-> 本节课按重点教学
-> 课后记录真实表现
-> 生成家长反馈
-> 沉淀下节课教学重点
```

The product should help the teacher answer three questions:

1. 这节课孩子发生了什么变化？
2. 这个变化说明孩子现在卡在哪里？
3. 所以下节课老师应该怎么教，家长应该期待什么？

This backlog does not interrupt the current Phase 2 P1-C-B implementation stream. It records candidate future mainlines for later sequencing.

## 2. Backlog Direction 1: Next-Lesson Teaching Decision Card

Product positioning:

```text
从“课后反馈工具”
升级为“课前教学决策 + 课后家长反馈闭环”
```

This feature is not for prettier parent copy. It exists to help the teacher quickly know, before the next lesson:

- 上节课练了什么
- 孩子有什么可见变化
- 当前主要卡点是什么
- 下节课应该继续什么
- 哪些内容不应该急着推进
- 家长应该知道下节课大概会继续解决什么

Minimum future fields:

```text
本节课内容
可见变化
当前卡点
原因判断
下节课重点
下节课训练方式
家长配合建议
```

Teacher-facing version should support direct teaching decisions. Example:

```text
问题：伦巴基本步抢拍
判断：动作记忆占用注意力，音乐处理弱
下节课重点：重拍识别 -> 慢速音乐 -> 基本步连接
训练方法：拍手数拍、口令辅助、分段跟音乐
观察点：是否能在无口令情况下踩到重拍
```

Parent-facing version should help parents understand growth and next direction in a warmer tone, without over-promising. Example:

```text
这节课孩子动作记忆更稳定，也更愿意抬头表现。
跟音乐时节奏还需要继续稳定。
下节课会继续帮助孩子把动作和音乐结合起来。
在家可以听音乐轻轻数节奏，不需要强行纠正动作细节。
```

Boundaries:

- Do not generate guaranteed promises.
- Do not write `下节课一定学会`.
- Do not write `下节课彻底解决`.
- Prefer wording such as `继续巩固`, `重点加强`, `尝试连接`, and `逐步过渡`.
- This is a product backlog item only and does not enter implementation in this round.

Suggested implementation sequence:

1. First add next-lesson focus style fields to the training record structure.
2. Then add `下节课方向` to parent reports.
3. Then show `上节课卡点 / 本节课建议重点` on the teacher homepage or student detail page.
4. Finally consider rule-based or AI-assisted recommendations.

## 3. Backlog Direction 2: Standard And Latin Dance Action Knowledge Cards

Product positioning:

Future versions can gradually introduce public ballroom / Latin syllabus references, action catalogs, and technical reference material on top of teacher feedback and student growth records.

The goal is not a dance encyclopedia and not copying public textbooks. The useful product loop is:

```text
学生当前卡点
-> 匹配可选动作 / 训练方式
-> 帮助老师优化动作储备和教学习惯
-> 支持下节课教学决策
```

Minimum future action knowledge card fields:

```text
舞种
动作名
来源体系
难度层级
适合阶段
常见卡点
教学提示
家长语言
授权 / 来源备注
```

Example:

```text
舞种：Rumba
动作名：Basic Movement
来源体系：自建 / 参考公开 syllabus
难度层级：少儿初级 1
适合阶段：节奏建立期
常见卡点：抢拍、重心不稳、低头
教学提示：先数拍，再慢速音乐跟走
家长语言：正在练习把动作和音乐配合起来
授权 / 来源备注：不复制教材原文，仅保留来源参考和自建教学转译
```

Boundaries:

- Do not directly copy copyrighted textbook text, technical book content, or video content.
- Do not treat public syllabus material as an automatic teaching standard.
- Do not replace teacher judgment in live lessons.
- Do not mix different systems without source labels.
- Prioritize children-focused Latin teaching translation, not an adult competition technique encyclopedia.
- Standard materials are only a skeleton. Real classroom feedback and children-focused teaching translation are the core asset.

Suggested implementation sequence:

1. Do not build a large action library in the current stage.
2. First complete the next-lesson teaching decision card loop.
3. Then self-build 10-20 children-focused Latin action knowledge cards.
4. Then connect action cards with student blockers.
5. Only after that consider public standard material source management and authorization notes.

## 4. Backlog Direction 3: Future Tool Set And Integration Direction

Long-term product judgment:

If the current tool loop works, the next step is not immediate horizontal expansion. The priority is to preserve and productize one method:

```text
行业经验
-> 结构化记录
-> AI 生成辅助内容
-> 真实用户反馈
-> 数据积累
-> 决策建议
-> 工作流产品化
```

Possible future path:

```text
课后成长反馈工具
-> 学生下节课提醒卡
-> 学生成长数据积累
-> 动作知识卡
-> 周期成长报告
-> 老师工作流集成
-> 多老师 / 多领域扩展
```

Boundaries:

- Do not expand the current product into a large system now.
- Every new tool must strengthen real teaching continuity.
- Do not add tools only to increase feature count.
- Prefer integrating existing tools over rebuilding basic infrastructure.
- Build the core teaching intelligence layer in this project.
- Let external systems own basic capabilities such as class rosters, schedules, documents, sending, and archiving.

## 5. Current Non-Goals

This backlog does not authorize the current implementation stream to:

- Modify frontend code.
- Modify backend code.
- Modify schema/model/API.
- Modify package files.
- Add real database fields.
- Add real APIs.
- Add action library JSON data.
- Add public material crawling scripts.
- Introduce external dependencies.
- Enter P1-C-B-34.
- Push or tag.

---

【任务路由标志 / HANDOFF MARKER】
项目：舞蹈老师教务系统
当前阶段：Phase 2 P1-C-B-33 accepted 后产品待办归档
执行分支：codex/phase-2-parent-safe-api
起始 commit：00f8fb1 feat: add phase 2 p1cb33 teacher lesson snapshot read
最终 commit：
本次修改文件：PHASE2_PRODUCT_BACKLOG_TEACHING_DECISION_AND_ACTION_KNOWLEDGE.md
是否改代码：No
是否改前端/后端/API/schema：No
是否 build：No
是否 commit：
是否 tag：No
是否 push：No
Final git status：
下一接收方：GPT
接收方动作：检阅教学决策卡、动作知识卡和未来工具集产品待办，确认其作为后续候选主线，不打断当前 Phase 2 实现流
【任务转发至GPT检阅｜NEXT=GPT_REVIEW】
【END HANDOFF】
