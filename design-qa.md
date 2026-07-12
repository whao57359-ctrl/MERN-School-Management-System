# P1-MP-MASTER-03A Open Design 首页视觉对照

- source visual truth path: `/Users/wanghao/Downloads/低饱和 Open Design 色系预览.png`
- implementation screenshot path: `/var/folders/hv/crx0qgyx7xgcsycb68swk33r0000gn/T/com.openai.sky.CUAService/微信开发者工具 Screenshot 2026-07-11 at 4.05.57 PM.jpeg`
- viewport: 微信开发者工具 iPhone 12/13 (Pro) 模拟器
- state: 已登录老师，2026-07-11，今天 1 节固定排课

## Full-view comparison evidence

已在同一次视觉比较中打开完整 Open Design 画板和修正后的开发者工具截图。对照目标限定为画板第一张“课表”首页，不把其他七张页面纳入本任务。

最终实现与参考保持相同的主要比例层级：顶部短标题与圆形身份入口、单行七天紧凑日期栏、左侧课程数量标题、接近整行宽度的低饱和课程卡、右侧胶囊操作以及底部四入口导航。

## Focused region comparison evidence

未另做裁切：源文件为 2160×3840 原图，第一张手机中的日期栏、课程标题、课程卡和底部导航在原始图像检查中均可辨认；实现截图同样完整显示这些区域。重点逐项核对了日期栏横向占比、课程卡宽度、卡片内边距、圆角、标题层级和操作按钮位置。

## Required fidelity surfaces

- Fonts and typography: 使用微信原生系统字体；标题、日期、课程名、辅助文字的字号与粗细层级已靠近参考。原稿具体字体未提供，系统字体属于可接受的平台差异。
- Spacing and layout rhythm: 七天日期栏完整一屏显示；课程卡与内容区等宽；顶部、日期栏、分区标题和课程卡的垂直间距接近参考。
- Colors and visual tokens: 使用 02E0C/02E0D 锁定的系统预设糖果色，并复用 H5 `CLASS_COLORS` 六色表；颜色按 `classId` 稳定映射，同一班级在周日历色条与课程卡中始终一致。颜色不表达课程状态。
- Image quality and asset fidelity: 参考首页没有需要迁移的照片、插画或品牌图片；未以占位图片或代码绘图替代视觉资产。
- Copy and content: 保留真实授权班级、固定排课时间和计划边界；没有复制参考图中的虚构学生数量或课堂状态。

## Comparison history

1. P1：原日期栏横向滚动后只看到周六、周日，选中周二可能不可见。
   - fix: 改为七等分 Flex 日期栏，取消横向滚动。
   - post-fix evidence: 七个日期均在一屏完整显示，选中态持续可见。
2. P2：首轮 Open Design 比例调整后，原生 `button` 默认样式使课程卡只占约半行。
   - fix: 改为整行 `navigator` 课程卡，保留班级详情跳转。
   - post-fix evidence: 课程卡扩展到内容区整行。
3. P2：`navigator` 首轮整行样式未设置 `border-box`，内边距导致右侧溢出。
   - fix: 添加 `box-sizing: border-box`。
   - post-fix evidence: 最终截图中课程卡左右边界与日期栏和分区标题对齐，无横向溢出。
4. P1：日期栏错误沿用旧功能版“数字 + 节”，与确认稿中的班级色卡标记不一致。
   - fix: 删除数量文字；复核 02E0C/02E0D 后使用 H5 同一六色预设表按 `classId` 稳定映射，日期色条与课程卡共享班级颜色。
   - post-fix evidence: 最终截图中日期栏不再出现“1节/—”；周二、周四、周六均使用“测试1”班级的同一浅蓝色条，课程卡使用同一浅蓝预设色背景。

## Residual differences

- 微信原生导航栏和原生 tabBar 与静态 Open Design 画板的系统外壳不同，属于保留原生小程序能力的预期差异。
- staging 当前只有 1 节当天课程，参考稿展示 2 节；列表密度差异来自真实数据，不使用虚构课程填充。
- 这些差异不构成当前“首页比例”任务的 P0/P1/P2 问题。

## Interaction evidence

- 周二日期选择正常，标题切换为“7月7日 1 节课”。
- 课程卡 `navigator` 正常进入当前老师授权班级详情。
- Network 返回 `200`；班级色卡最终首页编译为 `Errors: 0, Warnings: 0`。

final result: passed
