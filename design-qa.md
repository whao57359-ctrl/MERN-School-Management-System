# ORPHEUS 家长成长图片 Design QA

- source visual truth path: `/Users/wanghao/.codex/generated_images/019f79c2-7af4-7852-a4ab-92d122d64458/call_yPn3RgpQhVSH9I3Keq2L8pSq.png`
- implementation screenshot path: `/Users/wanghao/.codex/visualizations/2026/07/19/019f79c2-7af4-7852-a4ab-92d122d64458/orpheus-growth-implemented.png`
- viewport: `690 × 1460`
- state: 出勤；课堂构成 `2 / 3 / 4`；十二节完整五维历史；当前五维完整；两行家长建议
- full-view comparison evidence: `/Users/wanghao/.codex/visualizations/2026/07/19/019f79c2-7af4-7852-a4ab-92d122d64458/orpheus-growth-comparison.png`
- focused top comparison: `/Users/wanghao/.codex/visualizations/2026/07/19/019f79c2-7af4-7852-a4ab-92d122d64458/orpheus-growth-comparison-top.png`
- focused lower comparison: `/Users/wanghao/.codex/visualizations/2026/07/19/019f79c2-7af4-7852-a4ab-92d122d64458/orpheus-growth-comparison-lower.png`

## Findings

- `2026-07-20` 用户真机截图发现原课堂构成说明文字基线 `y=322` 与环形图描边外缘顶部 `y=316` 重叠，原“没有未解决 P2”的结论已被真机证据推翻。
- 本轮源码已将说明文字基线调整为 `y=308`，环形图调整为中心 `y=412`、半径 `72`、描边 `32`；外缘顶部为 `y=324`，形成 `16px` 明确安全边界，外缘底部继续落在既有区域底边 `y=500`。
- 当前没有已知未解决的 P0 或 P1；上述 P2 修复仍等待新的手机真机图片确认，不能仅凭自动坐标守卫标记视觉验收通过。
- 字体与排版：标题、正文和辅助文字层级与确认稿一致；微信旧版 Canvas 只提供字号接口，字重比效果稿略轻，归为 P3。
- 间距与布局节奏：课堂构成、长期五维趋势、本节能力画像和家长建议的纵向重量已重新平衡；趋势五轨没有重叠，首／中／末日期没有互相遮挡。
- 颜色与 token：使用既有 ORPHEUS 青蓝、靛青、鼠尾草、琥珀、紫灰和浅青背景；数值使用品牌青蓝，缺失值继续使用次级文字色。
- 图像质量与资产：所有图表由 Canvas 原生矢量路径绘制，导出为双倍尺寸；效果稿中的日期、出勤和家长建议装饰图标没有加入，因为当前生成链没有对应的已确认图片资产，信息内容未缺失，归为 P3。
- 文案与内容：家长图只保留课堂构成、长期五维趋势、本节能力画像和家长配合建议；没有本节五维方格、老师观察、本节可见变化、下节课重点或重复横向分布条。

## Comparison history

1. 首轮实现发现 P1：课堂构成背景引用了不存在的 `brandSoft`，渲染为深灰；改为既有 `brandPrimarySoft`。修复后证据见最终全图与顶部聚焦对比。
2. 第二轮发现 P1：Canvas 的右对齐状态泄漏到下一行，导致图例色块压住文字；每行绘制前显式恢复左对齐。修复后顶部和下部图例均保持独立列对齐。
3. 第三轮发现 P2：画布过高、能力画像和家长建议占用偏重；重新分配模块高度，将画布调整为 `690 × 1460`，放大课堂构成环形图并压缩趋势轨道纵向占用，没有缩小正文或数据含义。修复后全图比例和视觉重心与确认稿一致。
4. 真机验收发现 P2：课堂构成说明文字与环形图上缘重叠。两个图片生成入口已统一调整标题、说明文字与环形图坐标，并新增“说明文字基线到环形图描边外缘至少 `16px`”的确定性守卫；等待新候选真机复验。

## Implementation checklist

- [x] 课堂构成环形图上移并放大
- [x] 删除重复横向分布条
- [x] 五维拆为五条长期历史轨道
- [x] 超过五节只标首／中／末日期
- [x] 能力画像左图右值
- [x] 家长图隐藏老师内部信息
- [x] 长文本保持两行可读并省略溢出
- [x] 说明文字与环形图上缘保留明确安全边界

## Follow-up polish

- P3：如果未来为成长图片确认专用图标资产，可补齐效果稿中的装饰图标；不影响本次信息结构和验收。

final result: waiting manual retest
