# Phase 2 Classroom Trial Log

## 1. Trial Purpose

本轮真实课堂小范围试用的目的：

- 验证老师端本地 MVP 是否能在真实课堂后使用
- 验证六字段课后成长反馈是否容易填写
- 验证生成文案是否能直接复制给家长
- 验证家长是否更容易理解孩子变化
- 不验证 P1 功能，不扩展新模块

本轮不验证可视化成长报告、图片化周报、CSV 批量导入、图表库选型、图片导出、小程序接口扩展或新功能模块。

## 2. Current P0 Boundary

当前 P0 仍是课后成长反馈闭环：

```text
老师记录课堂观察 → 生成课后成长反馈 → 复制到微信群 → 家长验证孩子变化 → 老师记录家长反馈 → 下节课继续跟进
```

当前阶段优先验证真实课堂里“老师能不能顺手记录、家长能不能读懂、下节课能不能继续跟进”，不是扩展功能面。

## 3. Current P1 Boundary

以下内容暂不做，除非真实课堂试用后证明它们已经成为当前 P0 的必要条件：

- 可视化成长报告
- 图片化周报
- CSV 批量导入
- 图表库选型
- 图片导出
- 小程序接口扩展
- parent-safe API 扩展
- dance content API 扩展

判断原则：先验证老师和家长之间的反馈闭环，再决定是否需要任何 P1 能力提前。

## 4. Per-Class Trial Record Template

每节课后复制一份表格填写。

| Item | Record |
|---|---|
| 日期 |  |
| 班级 / 学生 |  |
| 今日训练内容 |  |
| 孩子今天的进步 |  |
| 表达力变化 |  |
| 当前问题 |  |
| 下节课目标 |  |
| 家长配合建议 |  |
| 最难填写字段 |  |
| 填写耗时 |  |
| 生成文案是否可直接发送 |  |
| 是否需要手动修改 |  |
| 复制到微信是否顺手 |  |
| 家长反馈原话 |  |
| 家长是否理解孩子变化 |  |
| 是否出现“想看最近几次变化”的需求 |  |
| 老师下一节课调整动作 |  |

## 5. Six-Field Friction Checklist

围绕六字段记录老师填写阻力。每个字段都按“顺手 / 卡顿 / 很难”判断，并记录真实卡点。

| Field | Trial Question | 顺手 / 卡顿 / 很难 | 卡顿原因 | 老师原话 | 是否需要改字段名 | 是否需要给示例 |
|---|---|---|---|---|---|---|
| 今日训练内容 | 是否容易写 |  |  |  |  |  |
| 孩子今天的进步 | 是否容易观察 |  |  |  |  |  |
| 表达力变化 | 是否容易描述 |  |  |  |  |  |
| 当前问题 | 是否容易说得不伤家长 |  |  |  |  |  |
| 下节课目标 | 是否容易具体 |  |  |  |  |  |
| 家长配合建议 | 是否容易落地 |  |  |  |  |  |

记录重点不是追求字段完整，而是找出老师真实卡住的位置。

## 6. Parent Message Evaluation

生成文案发给家长前后，按以下标准判断。

| Evaluation Item | Yes / No | Notes |
|---|---|---|
| 家长能看懂 |  |  |
| 语气自然 |  |  |
| 不像系统模板 |  |  |
| 不伤害孩子 |  |  |
| 有具体变化 |  |  |
| 有下节课目标 |  |  |
| 有家长能配合的动作 |  |  |

额外记录：

- 家长第一反应：
- 老师是否愿意直接发送：
- 需要删改的句子：
- 最打动家长的句子：

## 7. WeChat Copy Test

记录复制到微信的真实体验。

| Check | Result | Notes |
|---|---|---|
| 是否一键复制成功 |  |  |
| 粘贴到微信是否格式正常 |  |  |
| 是否需要额外删改 |  |  |
| 是否适合直接发班级群 |  |  |
| 是否适合直接私聊 |  |  |
| 是否有内容太长问题 |  |  |

如果复制体验不顺手，优先记录具体摩擦点，不直接跳到小程序或图片报告方案。

## 8. Parent Verification Signals

重点记录家长能验证的表达行为：

- 敢发声
- 敢数节奏
- 敢跳
- 敢完整展示
- 敢表演

不要把本轮试用重点放在复杂技术指标上。家长更容易感知的是孩子在表达、展示、自信、参与上的变化。

观察记录模板：

| Signal | 家长是否能验证 | 家长原话 | 老师观察 | 下节课是否继续跟进 |
|---|---|---|---|---|
| 敢发声 |  |  |  |  |
| 敢数节奏 |  |  |  |  |
| 敢跳 |  |  |  |  |
| 敢完整展示 |  |  |  |  |
| 敢表演 |  |  |  |  |

## 9. Decision Rules After Trial

试用后按以下规则判断下一步，不直接扩功能。

- 如果老师卡在字段填写：优先改字段名、提示语、示例，不扩功能
- 如果文案不能直接发：优先改生成文案结构，不做图片报告
- 如果复制微信不顺手：优先改复制区域或按钮，不做小程序
- 如果家长追问“最近有没有变化”：再讨论“最近三次课变化”
- 如果家长反馈已经足够理解：继续保持 P0，不进入 P1

P1 项目只有在真实试用证明它是反馈闭环的必要条件时，才进入讨论。

## 10. Trial Summary Template

试用结束后填写。

| Summary Item | Result |
|---|---|
| 本轮试用班级数 |  |
| 本轮试用学生数 |  |
| 老师平均填写耗时 |  |
| 最难填写字段 |  |
| 最常被修改的文案部分 |  |
| 家长最容易理解的表达行为 |  |
| 家长最不理解的部分 |  |
| 是否需要最小代码修改 |  |
| 是否仍保持 P0 |  |
| 是否有任何 P1 项目需要提前 |  |

试用结论：

```text
本轮是否验证 P0 课后成长反馈闭环：

老师端最大阻力：

家长端最大反馈：

下一节课继续跟进动作：

是否需要最近三次课变化：

是否进入任何 P1：
```

## Day 1 Trial Result

| Item | Result |
|---|---|
| Trial classes | 1 |
| Trial students | 6 |
| Average teacher input time | 5 min |
| Hardest field | 动作内容 |
| Most edited message part | 学生姓名 |
| Most understandable parent signal | 打分 |
| Least understood parent part | 节奏到底该怎么数 |
| Keep P0? | Yes |
| Any P1 item should be brought forward? | Yes, but only P1-A minimal visualization |

### Day 1 Conclusion

P0 remains valid. The classroom feedback loop can continue.

The next product pressure is not full P1 expansion. The real pressure is:

- helping the teacher describe 动作内容 faster
- reducing manual edits around student names
- showing parent-friendly scoring / levels
- explaining how rhythm should be counted
- showing recent class-to-class change more clearly
