# P1-C-B-99 教师内部建议卡确认保存实现说明

## 本轮目标

在 P1-C-B-98A 已有“老师课后观察”和“教师内部建议卡草稿”的基础上，补齐最小闭环：

- 根据 `teacherObservationText`、评分标签和成长反馈规则化生成教师内部建议卡草稿。
- 老师可编辑建议卡字段。
- 老师点击“确认并保存教师建议卡”后，将建议卡写入当前课后记录。
- 刷新页面后优先回显已保存的教师内部建议卡。

## 新增字段

`studentProgress.internalAdviceCard`

- `lessonObservation`：本节观察
- `currentBlocker`：当前卡点
- `nextLessonFocus`：下节课重点
- `teachingStrategy`：老师下节课怎么教
- `parentSupportSuggestion`：家长如何配合
- `teacherNote`：老师内部备注
- `status`：`draft` / `confirmed`
- `source`：本轮固定 `rule_based`
- `confirmedAt`：老师确认时间

## 前端入口

入口位于老师端 `TrainingRecord` 页面，“老师课后观察”区域之后、“提交记录”按钮之前的教师内部建议卡区域。

页面显示：

- 本节观察
- 当前卡点
- 下节课重点
- 下节课教法
- 家长配合建议
- 老师备注
- “确认并保存教师建议卡”按钮

如果当前记录已有已保存建议卡，页面显示“教师建议卡已确认”，并允许老师继续修改后再次保存。

## 保存逻辑

课后记录首次提交仍走现有 `ProgressCreate` 链路，并可携带一份 `draft` 状态的规则化建议卡。

老师点击“确认并保存教师建议卡”时，前端调用最小新增接口：

```text
PATCH /Progress/:id/InternalAdviceCard
```

后端只更新当前记录的 `internalAdviceCard`，并强制写入：

- `status: confirmed`
- `source: rule_based`
- `confirmedAt: 当前时间`

该接口不覆盖：

- `teacherObservationText`
- 家长反馈文案
- 五维评分
- 成长反馈
- 成长图片相关逻辑

## Staging 验收方式

1. 使用 staging teacher 登录。
2. 进入测试班级和学生的 `TrainingRecord` 页面。
3. 输入或保留“老师课后观察”。
4. 查看规则化教师内部建议卡草稿。
5. 修改建议卡字段。
6. 点击“确认并保存教师建议卡”。
7. 刷新页面，确认建议卡字段回显，且显示“教师建议卡已确认”。
8. 确认原有家长反馈、评分、成长图片、课后记录不崩。

## 本轮边界

- 未调用真实 AI。
- 未接入语音。
- 未接经验库。
- 未修改 AI 家长文案 prompt。
- 未发布 production。
