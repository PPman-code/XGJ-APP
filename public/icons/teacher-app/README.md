# 教师端 App 本地 SVG

来源：用户指定 Figma 文件 `hoN0voWKmRtnWBPuzMw1yB`，页面 `6407:10555`，下载于 2026-11-24。

- `settings.svg`：节点 `6411:10961`，24 × 24，Icon 名称 `teacher-settings`。
- `school-chevron.svg`：节点 `6411:10945`，16 × 16，Icon 名称 `school-chevron`。

SVG 原始文件保持不变。设置图标为深灰外环、浅灰内环的双色原稿，由 Icon 直接引用原文件，保留两种填色；学校下拉为单色，以 alpha 遮罩和 currentColor 跟随页面语义色。遵循用户「新增 SVG 直接命名存本地」要求，不并入 Iconfont 归档和生成物。


## 悬浮导航（2026-11-24）

Figma `6418:11705`：`tab-home.svg`（子节点6418:11708，原18.4286×19.7146，放在24px槽内）、`tab-mine.svg`（6418:11719，24×24）采用alpha遮罩表达语义选中/未选中颜色；`tab-aira.svg`（6418:11712，44×44）保留原始渐变与白色图形。

用户追加颜色律动和登录页同类翻转：`tab-aira-motion.svg` 是原始AIRA文件的动画版本，只加入作用于原有Ellipse 2、Ellipse 3和Star 4的CSS动画；路径、原始颜色、遮罩和尺寸均不改，原文件保留溯源。Icon的app-tab-aira消费动画版，减少动态效果时自然显示原稿静态状态。

2026-11-24 用户追加更明显的律动和立体感（V）：动画版改为约5秒的三阶段大幅色团流动，增加固定的球面暗部、左上高光、细亮边与局部阴影。原始SVG继续原样保留，白色AI路径与翻转阶段不变；减少动态效果时保留静态立体外观。

`profile-avatar.png`：来自 Figma hoN0voWKmRtnWBPuzMw1yB / 6407:10926 的人物原图（2026-11-24），教师App“我的”使用56px圆形槽，并按原稿图层百分比裁切。H5头像保持现有素材。

2026-11-25 用户修订（V，覆盖上一版立体处理）：恢复立体调整前的黄青原色及8/7秒柔和色团律动，移除球面暗部、固定高光、亮边与投影，仅叠加5秒缓慢位移的柔白高光。白色AI翻转、44px尺寸和按压反馈保持；减少动态效果时高光静止。

## 报名收费入口（2026-12-01）

用户提供的「学员收费.svg」「快速收费.svg」「仅收款.svg」分别保存为 `charge-hub-student.svg`、`charge-hub-quick.svg`、`charge-hub-collection.svg`。保留 32 × 32 原始 SVG，卡片通过 Icon 的 alpha 遮罩呈现白色图标。

「订单管理」入口使用用户提供的 `todo-line.svg`，本地文件为 `charge-hub-orders.svg`。保留 24 × 24 原始 SVG，通过 Icon 遮罩以 18 px 单元格图标规格显示。

老师选择的校区和部门行使用用户提供的 `organization-chart.svg`。保留 24 × 24 原稿，通过 Icon 遮罩以 18px 显示，外层沿用 40 × 40 的方形头像规格。

## 拍照打卡标记（2026-12-15）

用户提供「拍照打卡标记.svg」（扫码取景框 + 笑脸，16 × 16），本地文件为 `photo-checkin.svg`，Icon 名称 `photo-checkin`，单色 alpha 遮罩，颜色跟随 `--color-icon-brand`（品牌色）。用于点名页学员姓名右侧标识拍照打卡学员。


## 试听耳机图标（2026-12-16）

`headphone-fill.svg` 由用户提供，保留 24 × 24 原稿。Icon 名称为 `headphone-fill`，用于学员头像气泡中的试听操作。图标通过 alpha 遮罩取色，已设为试听时用警示色，其他时候沿用气泡白色。

## 拍照点名图标（2026-12-16）

用户提供 `camera-ai-2-fill.svg`、`camera-ai-2-line.svg`（24 × 24 相机 + AI 闪光），本地文件为 `camera-ai-fill.svg`、`camera-ai-line.svg`，Icon 名称 `photo-checkin-fill` / `photo-checkin-line`，单色 alpha 遮罩（跟随语义色）。外面入口（点名页「学员列表」标题旁 24px 高的拍照点名按钮）用面性 fill，菜单里面（导航「更多操作」里的拍照点名菜单项）用线性 line。

## 「我的」页菜单图标（2026-12-18）

用户提供 5 个 24 × 24 彩色原稿，替换教师端 App「我的」页 5 个菜单入口图标（仅 `appGroups`，H5 端 `groups` 不变）：

| 菜单 | 原图标（Iconfont） | 本地文件 | Icon 名称 | 原稿颜色 |
| --- | --- | --- | --- | --- |
| 自定义报表 | `chart-pie-2-line` | `mine-report.svg`（`Group.svg`） | `mine-report` | 橙红饼图 |
| 我的工资条 | `bill-line` | `mine-salary.svg`（`bill_line.svg`） | `mine-salary` | 紫色票据 |
| 帮助中心 | `question-line` | `mine-help.svg`（`Group-1.svg`） | `mine-help` | 橙色问号 |
| 表扬与投诉建议 | `chat-1-line` | `mine-feedback.svg`（`Group-2.svg`） | `mine-feedback` | 绿色文档 |
| 设置 | `teacher-settings` | `mine-settings.svg`（`settings 1.svg`） | `mine-settings` | 蓝色六边形 |

保留原稿各自填色，Icon 走 `original` 模式（`<image>` 引用），不走 alpha 遮罩；菜单单元格仍是 24px 槽、语义色文字与箭头不变。旧 `settings.svg` / `teacher-settings` 保留未删，仅不再被「我的」页引用。
