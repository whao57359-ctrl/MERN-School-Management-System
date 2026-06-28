# Phase 2 Visual Growth Report Plan

## 1. Stage Transition

Phase 2 当前从 P0 进入 P1-A：可视化成长报告设计与最小实现准备。

- P0 已完成本地老师端课后成长反馈闭环
- Day 1 真实用户测试已完成
- 当前可以开始规划可视化成长报告
- 但不应直接进入大规模功能开发

P1-A 的重点不是“做很多功能”，而是把可视化的产品边界、数据来源、第一版范围和后续判断规则先定清楚。

## 2. Why Visualization Now

现在可以进入可视化阶段，是因为：

- 家长需要更快理解孩子变化
- 单次文字反馈已经验证基本价值
- 下一步需要让“最近几次课的变化”更直观
- 可视化的目标是辅助家长理解，不是替代老师判断

> Day 1 detailed observations need to be filled from classroom trial notes. This plan only defines the implementation boundary and product direction.

## 3. Current P0 Baseline

P0 仍然是：

```text
老师记录课堂观察 → 生成课后成长反馈 → 复制到微信群 → 家长验证孩子变化 → 老师记录家长反馈 → 下节课继续跟进
```

P1-A 不能破坏 P0 闭环。任何可视化设计都必须让老师更容易解释孩子变化，而不是增加老师课后的填写负担。

## 4. P1-A Scope

当前允许进入设计的范围：

- 最近三次课变化
- 老师端成长趋势卡片
- 家长可验证表达行为指标
- 可视化文案结构
- 数据来源盘点
- 最小实现方案设计

第一版优先做老师端辅助判断和辅助转述，不直接扩成完整家长端系统。

## 5. Out of Scope

当前暂不做：

- 图片化周报
- 图片导出
- CSV 批量导入
- 图表库接入
- 家长端完整页面
- 微信小程序展示
- parent-safe API 扩展
- dance content API 扩展
- 复杂数据看板
- 多班级横向对比
- 教师绩效分析

这些能力只有在真实试用证明它们是当前反馈闭环的必要条件时，才进入下一轮讨论。

## 6. Parent-Verifiable Behavior Metrics

第一版可视化围绕五个家长可验证表达行为设计。

| Metric | Parent meaning | Observable signal |
|---|---|---|
| 敢发声 | 孩子是否愿意开口表达 | 是否敢喊节奏、回答老师、主动说出动作 |
| 敢数节奏 | 孩子是否能主动参与节奏 | 是否能跟音乐数拍、提醒自己节奏 |
| 敢跳 | 孩子是否愿意身体参与 | 是否减少退缩、能跟着完成动作 |
| 敢完整展示 | 孩子是否能把片段连起来 | 是否能从头到尾完成一段组合 |
| 敢表演 | 孩子是否愿意被看见 | 是否愿意站到前面、面对同学或家长展示 |

不要优先做复杂技术指标。家长最容易理解的是孩子是否更敢表达、更敢展示、更愿意参与。

## 7. Suggested First Visual Report

第一版可视化成长报告建议聚焦：

```text
最近三次课变化 + 五个家长可验证表达行为
```

优先形式：

```text
老师端成长趋势卡片
```

而不是图片化周报、复杂雷达图、完整家长端页面、小程序展示、图表库大规模接入或图片导出。

### 7.1 Student Summary Card

- 学生姓名
- 最近三次课日期
- 当前成长关键词
- 老师一句话观察

示例结构：

| Item | Content |
|---|---|
| 学生 |  |
| 最近三次课 |  |
| 成长关键词 |  |
| 老师一句话观察 |  |

### 7.2 Three-Class Change Timeline

展示最近三次课的变化：

| Class | Main observation | Growth signal | Teacher note |
|---|---|---|---|
| 第 1 次 |  |  |  |
| 第 2 次 |  |  |  |
| 第 3 次 |  |  |  |

### 7.3 Five Behavior Progress View

围绕五个表达行为，展示每个行为最近三次课是否有变化。

建议先用简单等级，不要复杂分数：

```text
未观察到
开始出现
明显进步
稳定表现
```

示例结构：

| Behavior | Class 1 | Class 2 | Class 3 | Trend note |
|---|---|---|---|---|
| 敢发声 |  |  |  |  |
| 敢数节奏 |  |  |  |  |
| 敢跳 |  |  |  |  |
| 敢完整展示 |  |  |  |  |
| 敢表演 |  |  |  |  |

### 7.4 Parent-Friendly Text Summary

自动生成一段家长能看懂的总结，例如：

```text
最近三次课里，孩子最明显的变化是从“需要老师提醒”到“能主动完成一小段展示”。目前最值得继续鼓励的是敢发声和敢完整展示。下节课老师会继续观察孩子在节奏表达和完整展示上的稳定性。
```

## 8. Data Source Check

当前不要为了可视化立即改数据库模型。第一版应先盘点已有数据是否足够支持“最近三次课变化 + 五个表达行为”的老师端卡片。

至少检查这些字段是否已有：

- 今日训练内容
- 孩子今天的进步
- 表达力变化
- 当前问题
- 下节课目标
- 家长配合建议
- 学生
- 日期
- 老师记录
- 家长反馈

数据来源初步判断：

| Visual need | Existing data available? | Source field | Gap |
|---|---|---|---|
| 最近三次课 | Yes | 学生、日期、老师记录 / StudentProgress 记录 | 需要按学生取最近三条 |
| 敢发声 | Partial | 表达力变化、老师记录、家长反馈 | 当前不是结构化字段，需要从文本归纳 |
| 敢数节奏 | Partial | 今日训练内容、表达力变化、老师记录 | 当前不是结构化字段，需要从文本归纳 |
| 敢跳 | Partial | 今日训练内容、孩子今天的进步、老师记录 | 当前不是结构化字段，需要从文本归纳 |
| 敢完整展示 | Partial | 表达力变化、孩子今天的进步、老师记录 | 当前不是结构化字段，需要从文本归纳 |
| 敢表演 | Partial | 表达力变化、家长反馈、老师记录 | 当前不是结构化字段，需要从文本归纳 |

如果数据不足，优先建议：

```text
先从现有六字段文本中人工归纳，不急着新增字段
```

## 9. Minimal Implementation Recommendation

如果后续进入代码实现，第一版建议按以下顺序：

1. 先在老师端增加“最近三次课成长摘要”卡片
2. 从已有训练记录中取最近三条
3. 用文本和简单标签展示变化
4. 暂不接图表库
5. 暂不做图片导出
6. 暂不做家长端页面
7. 老师先验证这张卡片是否能帮助发给家长

第一版实现目标应是“老师更快回忆和转述变化”，不是“完成一个漂亮报表系统”。

## 10. Decision Rules

后续是否进入真正开发，按以下规则判断：

- 如果老师只是想更快回忆最近几次课：先做老师端趋势卡片
- 如果家长明确要求“能不能看到最近变化”：再做最近三次课展示
- 如果家长希望转发图片：再进入图片化周报
- 如果老师需要批量整理历史学生：再考虑 CSV 导入
- 如果文本卡片已经够用：不要急着引入图表库
- 如果没有明确转发需求：不要做图片导出

决策时优先看真实课堂反馈，不以技术可做性倒推产品范围。

## 11. Risks

当前阶段主要风险：

- 可视化过早复杂化
- 为了图表而图表
- 家长看不懂指标
- 老师填写负担增加
- 数据不足导致展示不准确
- P1 功能反过来破坏 P0 使用效率

风险控制原则：

- 能用文本和标签表达，就先不用图表库
- 能用老师端卡片验证，就先不做家长端页面
- 能用最近三次课验证，就先不做长期趋势大屏
- 数据不足时先人工归纳，不急着改模型

## 12. Next Step

下一步不是直接开发，而是：

1. 补充 Day 1 真实观察结果
2. 从 Day 1 反馈中判断“最近三次课变化”是否刚需
3. 设计老师端成长趋势卡片草图
4. 再决定是否让 Codex 进入最小代码实现

进入实现前，应再次确认：

- 是否仍保持 P0 反馈闭环不被破坏
- 是否确实需要最近三次课变化
- 是否可以不引入图表库
- 是否可以不做图片导出
- 是否可以不扩小程序接口

## Day 1 Evidence

Day 1 user testing supports entering P1-A, but not full P1.

Evidence:

- 1 class tested
- 6 students tested
- average teacher input time was about 5 minutes
- hardest field was 动作内容
- most edited generated message part was 学生姓名
- parents understood 打分 most easily
- parents had difficulty understanding 节奏到底该怎么数

Product interpretation:

- P0 should remain unchanged
- P1-A should focus on recent change, scoring / levels, rhythm explanation, and teacher input assistance
- full P1 features such as image export, weekly visual reports, CSV import, mini-program display, and full parent portal should remain postponed
