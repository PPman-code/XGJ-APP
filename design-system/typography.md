# 移动端字体规范

用户于 2026-10-14 提供并要求记录的移动端字体标准，优先于初始化时从 PC 继承的移动端字号、字重建议。
原始参考：[移动端字体规范](../design-assets/typography/mobile-type-spec-2026-10-14.png)。

| 字号（原图 pt） | 字重 | 行间距 | 使用场景 |
| --- | --- | --- | --- |
| 24 | Regular / Medium | 1.4 倍 | 超大标题 |
| 20 | Regular / Medium | 未指定 | 重要标题 |
| 18 | Regular / Medium | 未指定 | 评分等重要标题或阅读类文字 |
| 17 | Regular / Medium | 未指定 | 标题 |
| 16 | Regular / Medium | 未指定 | 按钮等大多数操作类文字 |
| 15 | Regular / Medium | 未指定 | 大多数正文或次重要文字 |
| 14 | Regular | 未指定 | 大多数次级文字 |
| 12 | Regular | 未指定 | 大多数辅助信息类文字 |
| 11 | Regular | 未指定 | 徽标数或补充文字 |
| 10 | Regular | 未指定 | 辅助信息类补充文字 |
| 9 | Regular | 未指定 | 小标签类文字 |

## Flutter 开发交付

设计稿、H5 和 Flutter 共用文字样式的用途、字号、行高和字重。实现值以 [通用 Token 的 typography 段](tokens/tokens.json)及已确认的组件规格为准。H5 的 `16px` 在本项目交付表中对应 Flutter 的 `fontSize: 16.0`（逻辑像素）。原图标注的 `pt` 保留在上表用于追溯。以 390 逻辑像素宽作为设计检查基准，窄屏与宽屏通过换行和布局适配，系统字体放大继续生效。

### 常用文字样式

| 用途 | 字号 / 行高（逻辑像素） | 字重 | Token 或取值来源 |
| --- | --- | --- | --- |
| 辅助补充 | 10 / 14 | 400 | `typography.fontSize.micro` ＋ `typography.lineHeight.micro` |
| 徽标、紧凑指标标签 | 11 / 20 | 400 | `badge` 档 |
| 辅助说明 | 12 / 20 | 400 | `caption` 档 |
| 较大辅助文字 | 13 / 沿用场景行高 | 沿用场景字重 | `typography.fontSize.captionLg` |
| 次要正文 | 14 / 22 | 400 | `secondary` 档 |
| 常规正文 | 15 / 24 | 400 | `regular` 档 |
| 输入内容、列表主要文字 | 16 / 24 | 400 | `body` 档 |
| 默认按钮文字 | 16 / 24 | 400 | `component.button.fontSize`、`component.button.fontWeight` 和组件行高 |
| 底部弹层标题 | 16 / 24 | 500 | `body` 档与 `typography.fontWeight.medium` |
| 导航及页面标题 | 17 / 24 | 500 | `titleSm` 档 |
| 重要标题及业务大数字 | 18 / 26 | 500 | `title` 档 |
| 重要标题 | 20 / 28 | 500 | `titleLg` 档 |
| 区块大标题 | 24 / 32 | 500 | `headline` 档，沿用 H5 当前 Token |

表中同时列出字号和行高的档位使用同名的 `typography.fontSize` 和 `typography.lineHeight` 条目。13px 档只定义字号。标题默认采用 Medium，原稿允许的 Regular 仍可用于弱化的场景。Flutter 的 `FontWeight.w400` 对应 Regular，`FontWeight.w500` 对应 Medium。

2026-12-18 更正描述（用户核对）：App 顶部导航 `.app-page-title` 与 iOS 导航栏标题实际用 17 / 24（`titleSm`），此前把「导航标题」写在 18 / 26 的 `title` 上是描述错位。两者数值未变，只对调用途描述：17px 归导航及页面标题，18px 归重要标题及业务大数字（工作台课程时间、经营数据、我的页姓名、工作统计百分比数字等）。

- 原稿 24 档的 1.4 倍行距与当前 `headline` 的 24/32 有差异。本交付表沿用现有 Token。需要按原稿还原标题时，先确认该场景取 33.6 还是 32。
- 原稿的 9 档目前没有通用 Token。32/40 的 `display` 属于 H5 工作区展示。存量页面中使用的 600/700 字重按具体场景核对。

### Flutter 接入

- 正文沿用 Flutter 宿主的默认字体和系统字形回退，H5 的 `sans` 字体栈留在 Web 实现。设计验收在 iOS 和 Android 分别核对中文、英文、数字与常见符号的混排。
- 由开发将语义样式集中接入宿主 `TextTheme`，组件特有的样式可在组件主题里引用。例如 16/24 的弹层标题如下。Flutter 的 `height` 是行高除以字号；实际首尾留白、基线和换行按渲染效果核对。 [Flutter TextStyle.height](https://api.flutter.dev/flutter/painting/TextStyle/height.html)

  ```dart
  const sheetTitle = TextStyle(
    fontSize: 16.0,
    height: 24.0 / 16.0,
    fontWeight: FontWeight.w500,
  );
  ```

- 文本沿用系统的字号辅助设置。使用自绘组件测量文字时，与实际渲染使用相同的 `TextScaler`。验收默认字号和系统放大字号下的按钮、输入框和两行中文标题，检查文字及操作区是否被裁切。 [Flutter MediaQuery.textScalerOf](https://api.flutter.dev/flutter/widgets/MediaQuery/textScalerOf.html)
- 课程时段、价格和指标等已指定的展示数字采用 [TCloudNumber-Regular.ttf](../public/fonts/numeric/TCloudNumber-Regular.ttf)。Flutter 在 `pubspec.yaml` 的 `flutter.fonts` 下登记字族 `TCloudNumber`、字重 `400`，在对应的数字样式里设置该字族。普通文字和缺失字形沿用宿主字体回退。 [Flutter 自定义字体](https://docs.flutter.dev/cookbook/design/fonts) · [Flutter 字形回退](https://api.flutter.dev/flutter/painting/TextStyle/fontFamilyFallback.html)

发送给开发时提供本节及 [Token 源文件](tokens/tokens.json)。专用数字字体按已确认的使用范围随交付提供。H5 组件预览用于对照场景和样式，正式 App 按 Flutter 的排版和缩放规则验收。

## 实现与迁移边界

- Regular 对应 CSS font-weight: 400，Medium 对应 500；不把 Medium 写成 600。
- 原图单位为 pt，不能未经核对直接按 CSS pt 换算；此记录不改变现有 CSS 的 px 数值。H5 的字号单位映射在实际组件调整时核对。
- 原图的破折号按未指定记录，不自动视为全部 1.4 倍。行高在组件实施时明确。
- 用户先前明确的出勤率卡片辅助指标标签继续为 11px / 20px、400。
- 9–12 的级别按表中辅助用途使用，不替代正文或输入文字；输入仍需满足手机输入体验，交互区域保持至少 40 × 40px（2026-10-21 用户更新）。
- 公共 Button 默认字号已于 2026-10-22 迁移为 16px/24px；sm 14px 与语义专用组件的显式规格保留。正文 16px、强调 600 等其余存量值仍需逐项核对，不表示已全局迁移。2026-10-20 已将 11px (`--typography-font-size-badge`)、15px (`--typography-font-size-regular`)、17px (`--typography-font-size-title-sm`)、20px (`--typography-font-size-title-lg`) 补充至 `tokens.json` 并自动生成到 `tokens.css`，后续各组件调整时逐步替换硬编码 px。
- 数字专用字体及报表数字的既有规格另行保留，参考图未规定这些数值。
- 日期区间对齐（2026-10-21）：同列比较的日期保留补零格式，并使用 `font-variant-numeric: tabular-nums`，防止比例数字造成等长日期视觉宽度不一。已核对客户筛选三项日期摘要及 DateRangeFields 起止日期；保持原字体族、字号和行高，不将所有正文改为等宽字体。其他数字场景按用途核对。


## 数字专用字体自托管
- 项目数字字体为 `TCloudNumber-Regular.ttf`，存放于 `public/fonts/numeric/`。`fonts.css` 用 `TCloudNumber` 从同源 URL 加载，登记 Regular 400。
- `--typography-font-family-numeric` 用于专用数字展示场景，取值固定为 `"TCloudNumber", sans-serif`：只用自托管的 TCloudNumber（Regular 400），不再保留 `XgjNumber-Bold` / `DIN Alternate` 等中间字族，仅留通用 `sans-serif` 作为缺失字形（如人民币符号）的系统回退（2026-12-17 用户确认）。
- 普通文本 `--typography-font-family-sans` 仍是一串字体家族：App 端跟随系统字体，H5 模拟环境没有系统字体约定，所以保留 `-apple-system` / `PingFang SC` 等作为回退栈（2026-12-17 用户说明）。
- 现有消费点包括课程主价格与弹窗价格、首页待办指标、出勤统计及组件示例中的专用数字。普通价格明细、原价、徽标不新增专用字体。
- 2026-11-23 用户指定教师端 App 工作台「今日课程」的时间段使用专用数字字体。范围为课程时段中的数字。

## 2026-11-02 学员模块字体变量迁移（D/V）

- 范围：students/v1/students.css、student-info/v1/student-info.css、student-info/v1/points-adjustment.css、ai-communication/v1/ai-communication.css；共用沟通样式的意向客户、沟通表单、AI录音/详情/待处理调用同步生效。
- 将95处有既有对应项的字号、23处400/500字重替换为--typography-*变量；逐项核对变量解析值与迁移前相同，其他CSS声明逐字保持。不调整颜色、混色比例、间距、尺寸、交互或业务。
- 16px→body、14px→secondary、12px→caption、11px→badge、15px→regular、18px→title、20px→title-lg、32px→display；Regular/Medium对应regular/medium字重变量。本次是既有数值到已有变量的迁移，不重新定义场景字号，不将所有语义相似文本统一成一个新字号。
- 4处10px字体仍为明确保留项：学员列表状态标签、AI按钮辅助说明、AI播放器说明、沟通附件缩略名称（AI辅助说明可能有后续覆盖，保留现有层叠）。2026-11-27 已补充 `10px / 14px` 全局变量 `--typography-font-size-micro` / `--typography-line-height-micro`，并移除与 `body` 重复的 `bodyLarge`。
- 原有行高均保留，包括沟通正文25px、辅助信息18/20/22px等；用户确认的24px收起区域、48px详情按钮及页面几何不变。
- 本轮仅完成上述文件的字号/字重变量迁移；其他模块、行高/间距变量化与先前审查的7项整改不在本轮，不声明已完成迁移。

### 跨平台字重说明的适用范围核对

2026-11-02 用户提醒后复核：WOne_PC_Design/design-system/foundations.md的2026-09-24字重规则写的是Mac/Windows：400常规、600必须加粗、500极少用、混排英文强调700。本项目foundations.md明确移动端优先采用本字体表的Regular400/Medium500，旧PC规则不再优先。tokens.json中的medium/semibold描述仍带PC平台说明，属于继承描述与移动规范的口径差异；本次不据此将移动500改600，也未新增iOS/Android检测或字重映射。不同手机字体的真实呈现仍需设备验收。

2026-11-02 筛选页面补充（用户确认）：字段标题16px、平铺选项及右侧摘要默认14px；必须完整显示的长右侧内容允许局部12px。字重沿用Regular400；分组说明另属辅助层级。当前迁移范围为学员与意向客户筛选，未批量改动其他页面或公共组件默认值。
