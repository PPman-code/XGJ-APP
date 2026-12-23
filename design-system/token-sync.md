# Token 来源与同步

来源：相邻 WOne_PC_Design，导入日期 2026-10-12。本次为本地规范继承，没有重新拉取 Figma。
PC 色板、roles 完整复制；通用颜色、字体、间距、圆角、动效和层级保留。PC 业务组件及最小画布宽度不进入移动端 token。
原 PC 语义快照：tokens/sources/pc-tokens-2026-10-12.json。
导入文件哈希：tokens/sources/pc-import-manifest.json。后续 PC 修改不会自动覆盖本项目。

## 当前生成链路

- L1 `palette.json` 管理完整色阶和固定单色，生成 `src/styles/palette.css`。柠檬黄和新生绿保留用于色板及业务配色，主题色切换由 `src/theme-preview.ts` 排除这两组。
- L2 `roles.json` 管理角色的浅深色族映射，生成 `src/styles/roles.css`。黑白透明度目前由这一层从单色派生。
- L3 `tokens.json` 管理通用用途和浅深取档，`tokens-specialized.json` 管理组件及效果色，两份文件共同生成 `src/styles/tokens.css`。品牌文字、状态填充、链接文字等可在 L3 通用表格中逐项查询。Button 组件 Token 可别名引用通用语义；头像可直接引用 L1 色阶。
- `module-colors.json` 直接声明浅深值，生成 `src/styles/module-colors.css`，在独立的「模块配色」中展示。
- 预览数据随源文件生成到 `src/handoff/token-catalog.generated.ts`。运行 `pnpm generate:tokens` 生成，运行 `pnpm check:generated` 确认同步。生成链路构建时使用项目内文件，页面与组件使用 `--color-*`。
- 新增语义 Token 时，在交付说明中列出变量名、用途及源文件。工作区按生成目录中的 CSS 变量名识别新增项，在侧栏 L3 入口和对应的「通用 Token」或「组件 Token」Tab 显示红点。分别点击入口或分类清除对应红点。首次打开工作区时记录现有目录，已读状态保存在当前浏览器。

## App 中性背景、填充与边框

| 用途 | CSS 变量 | 浅色 | 深色 |
| --- | --- | --- | --- |
| 页面画布 | `--color-background-page` | `#F7F8FA` | `#17171A` |
| 卡片、列表组和弹层的内容表面 | `--color-background-surface` | `#FFFFFF` | `#2E2E30` |
| 内嵌区和浅底控件 | `--color-fill-neutral-subtle` | `#F7F8FA` | `#484849` |
| 输入区和默认中性控件 | `--color-fill-neutral` | `#F2F3F5` | `#5F5F60` |
| 透出页面底色的工具按钮和分段底槽 | `--color-fill-neutral-translucent` | 4% 黑 | 6% 白 |
| 需要更明确轮廓的中性实底 | `--color-fill-neutral-bold` | `#C9CDD4` | `#78787A` |
| 内容表面上的辅助分隔线 | `--color-border-subtle` | `#F2F3F5` | `#484849` |
| 卡片与控件的常规描边 | `--color-border` | `#E5E6EB` | `#5F5F60` |
| 高强调轮廓 | `--color-border-bold` | `#C9CDD4` | `#78787A` |

浅色常用叠放是灰色画布、白色内容表面、浅灰内嵌区，内嵌区里的白底控件可复用内容表面。深色按同样用途取色。填充已经能分出轮廓时可以省掉描边。需要描边时，结合相邻底色选择强度；如果边框是识别控件的唯一线索，按实际配对校验对比度。

## 链接、状态与品牌色的用法

2026-12-08：默认 `brand` 改用 `xiaoguanjiaPurple` / `darkXiaoguanjiaPurple`。浅色品牌实底以原稿的 600 档 `#7568FF` 为基准，深色实底沿用 500 档并解析为 `#9689FF`。登录主按钮也引用品牌实底。浅色实底沿用白字，对比度约 4.05∶1。

- 可点击的正文链接和帮助入口使用 `--color-text-link`。普通说明和提示内容使用 `--color-text-subtle`。
- 品牌操作、品牌表达与通用选中态使用 `role.brand` 派生的语义色。链接继续使用 `role.link`。
- 品牌、成功、警告、危险文字在浅色和深色均取各自角色的 600 档。功能 Tag 和页面状态文字共享此配置。状态文字用于小字号时，现有浅底组合的对比度低于 4.5∶1。
- 低强调状态底色使用 `--color-fill-{success|warning|danger}-subtle`。品牌主操作的实色底使用 `--color-fill-brand-bold`，浅色取品牌 600 档，深色取品牌 500 档，搭配 `--color-text-on-solid`。品牌低强调填充 `--color-fill-brand-subtle` 的深色取 900 档。
- 普通分隔线沿用中性弱边框。彩色浅底需要描边时，可按用途复用同色系边框，例如品牌浅底模块用 `--color-border-brand-subtle`。
- 品牌、成功、警告、危险边框均提供 `subtle` 和 `bold`。轻描边用弱档，浅色主题取 200、深色主题取 800。明显轮廓用强档，浅色主题取 600、深色主题取 500。输入错误使用 `--color-border-danger-bold`。
- 通用选中边框和焦点轮廓共用 `--color-border-brand-bold`，映射品牌浅色主题的 600 档、深色主题的 500 档。选中项需要轻描边时使用 `--color-border-brand-subtle`，可搭配 `--color-fill-brand-subtle` 和 `--color-text-brand`。实色选中标记使用 `--color-fill-brand-bold`。

## 迁移记录

- 已迁移：品牌、成功、警告、危险边框统一为弱、强两档，供不同强调程度的场景使用。旧品牌边框、选中边框和焦点轮廓的颜色统一迁到同色值的品牌强边框，危险边框迁到同色值的危险强边框。填充按当前用途保留中性三档、反色和功能色的浅底与实底。

- 已迁移：横排 Input 与基础 Cell 共用 56px 行高 Token，外置 Input 使用 48px 高、6px 圆角的框体 Token。工作区原生筛选字段沿用原 12px 圆角。

- 已迁移：L3 预览采用通用 / 组件两份清单，合并展示每个组件跨文件的颜色和尺寸。源文件中的存量 Token 已纳入预览，数据来源沿用生成目录。

- 已迁移：深色弱填充、默认填充、弱边框和默认边框已按上表调整取档。共享控件继续使用原公开变量。深色实机细调留待按页面验收。
- 已迁移：移除闲置的 L2 信息色角色及 L3 信息文字、图标、填充和边框。通用选择卡片和筛选项的选中颜色跟随品牌角色，普通说明复用次要文字。
- 已迁移：功能 Tag 和状态示例改用 L3 通用颜色，移除 `color.mobile.status.*`。页面原来直接用三个通用状态文字色的调用同步获得新取档。
- 已迁移：24 项原由 L2 派生的语义色移入 L3，涵盖品牌、状态、链接和聚焦边框。浅深引用和公开 CSS 变量名沿用原映射，页面继续使用既有变量。
- 已迁移：首页黄色占位从 L2 公共角色移除。首页专属 Token 直接引用 `palette.gold.500` 和 `palette.darkGold.500`，沿用现有变量与两种主题的解析色值。
- 已迁移（2026-12-17）：移除周课表配色闲置 Token：`color.schedule.swatch.*`（14 套旧色系 × 底色填充 / 左侧色条，共 28 项）与 `color.schedule.tag.*`（未上课 / 已上课 / 已取消 × 底色 / 文字，共 6 项）。周课表选色、默认色与按老师 / 课程 / 教室的自动配色均已改用 `color.schedule.palette.*` 15 套色板；对应 CSS 规则与 `LegacyScheduleSwatch` 旧色号同步删除。
- 待整理：黑白透明阶梯的定义位置。

以下保留此前导入与演进记录。

默认 Light，通过 URL 的 theme 参数切换 Dark；iframe 明确传递相同主题。示例不跨会话持久化。

2026-12-07：工作区侧栏用太阳／月亮开关切换浅深模式，并可从 L1 的完整亮暗配对色阶选择主色预览。选择通过 URL 的 `brand` 参数同步至工作区、iframe、独立预览与手机预览，临时映射 L2 品牌角色的整组色阶。L2 和 L3 显示预览映射及其解析值。默认选项使用 `roles.json` 中的品牌定义；各源文件与功能色、链接色、中性色的映射保持原定义。
移动端新增 layout/component 和字号是 0.1.0 初始基线。继承语义不代表所有前景/背景组合自动满足对比度要求，具体组件仍需检查。

移动端可读性调整：主按钮使用品牌实色填充与共享按压叠加；继承的 10 个 `*-hovered` 语义 token 已于 2026-11-27 从 `tokens.json` 移除，移动端组件不提供 hover 状态，不维护独立移动端按钮蓝；Dark 主操作保留深色文字；状态文字选用既有较深色阶，警告用深色文字和橙色标记。2026-10-20 根据移动端设计稿纠偏：最低强调辅助文字（`color.text.subtlest`）恢复至 `neutral.700`，占位文字（`color.text.placeholder`）恢复至 `neutral.650`，恢复移动端指标与弱文字的真实层次。物理色板保持来源快照不变。

2026-10-21 用户更新 layout.touchTarget=40px，替代原 44px 最低值；只改源 tokens.json 并重新生成 CSS 和 token catalog。显式组件布局高度独立维护，不能全局替换所有 44px。

2026-11-03 用户确认扩展八个固定头像物理色；以独立物理色名family加入色板，Role区分学员/老师用途，color.avatar.*消费角色，Light/Dark保持原值。老师浅底首字增加固定深色语义角色；现有通用品牌/警告/紫色/中性色均未改值。

2026-11-24 用户确认教师端App悬浮Tab选中亮蓝#1890FF；以appTabBlue物理family、appTabAccent用途Role及color.appTab.selected语义token加入，Light/Dark一致。仅导航选择态消费；全局品牌色及其余调用点不迁移。

2026-11-26 对照 Figma `6492:4856` 加入 AIRA 对话专用输入栏、发送和顶部柔光颜色。浅色使用设计稿配色，深色输入栏映射至既有中性角色，顶部柔光在场景内降低强度。

2026-11-26 按 Figma `6495:5043` 更新 AIRA 输入栏状态。新增弹层底面和输入占位文字语义色，仅在 AIRA 对话中使用，浅色弹层及键盘避让区使用 `#F8F8F8`。

2026-11-26 为 AIRA 用户消息添加专用气泡颜色 `#1477D2`，与白字对比度约为 4.57:1。

2026-11-27 用户确认页面颜色分级边界：常规业务页面严格消费通用语义 token；登录、AI（AIRA）、首页、「我的」及营销/会员等展示型页面允许在各自模块 CSS 局部变量内独立配色，不再往全局 `palette.json` 插入半步色阶或向根 `tokens.json` 新增单页前缀变量。既有 `my-*`、`attendance-*`、`aira-*` 存量全局变量暂保留兼容，后续不新增。

2026-11-27 中性色阶收敛与 Layer 交替模型：将 `palette.neutral` 从 17 档收敛为明度单调递增的 11 档均匀色阶（`100 / 150 / 200 / 300 / 400 / 500 / 600 / 650 / 700 / 800 / 900`），移除倒挂的 `350` 与单页补丁 `175 / 275`，AIRA 弹层底色 `#F8F8F8` 移回 `aira-chat.css` 局部定义；`neutral.150` 定为 `#F6F6F6` 并作为通用页面底色 `color.background.page`，浅色表面遵循类似 Carbon 的 `Layer 0 (page: 150 #F6F6F6) → Layer 1 (surface: 100 #FFFFFF) → Layer 2 (subtle: 200 #F5F7FA) → Layer 3 (100 #FFFFFF)` 灰白交替循环。

2026-12-04 对照 Arco Design 色板补齐第一层。参考 `arco.design/react/docs/palette`（13 色 × 10 梯队，6 号为主色）。

**映射规则**：项目生成器要求色阶为 `100–900` 整数，Arco 的 `1–10` 按 `1→100 … 9→900` 对应，第 10 档（极深）不纳入，主色落在 `600`。

**纯增量，未改任何既有值**：`palette.css` 210 → 283 行，`roles.css` +28 行，`tokens.css` 零变化；原 210 个 `--palette-*` 值 0 改动、0 删除，页面视觉不受影响。

- 亮色家族补深档：`blue` +900、`red` +800/900、`green` +800/900、`orange` +800/900、`violet` +900、`cyan` +900、`slate` +800/900。取值来自 Arco 同色系 8/9 档，补档后各家族明度仍单调递减。
- `gold` 由 1 档补为 9 档；`600` 保留首页占位色 `#FFC600`（Arco `gold-6` 为 `#F7BA1E`），其余档取 Arco。
- 新增 6 个 Arco 色系：`orangered` `yellow` `lime` `purple` `pinkpurple` `magenta`，各 9 档。暂不新增 role 映射，待有消费方时按用途登记。

**未对齐项（需单独决策）**：`blue.600` `#2878E8`、`cyan.600` `#1D9F9F`、`violet.600` `#7A5AF8`、`slate.600` `#909399` 为项目自有主色，与 Arco `blue-6` `#3491FA`、`cyan-6` `#14C9C9`、`purple-6` `#722ED1`、`gray-6` `#86909C` 不同；`red` `orange` `green` 的 600 档与 Arco 完全一致。暗色家族（`dark*`）未补档，因 Arco 未公开对应暗色板。


2026-12-04（下午）**整体切换为 Arco 色板体系**，取代当天上午的增量补齐。

**结构**：第一层拆成两个源文件，生成两份 CSS。
- `palette.json` → `src/styles/palette.css`：Arco 14 色系（`red` `orangered` `orange` `gold` `yellow` `lime` `green` `cyan` `blue` `arcoblue` `purple` `pinkpurple` `magenta` `gray`）× 亮/暗各 10 档 + `white` 纯白画布常量，共 29 家族 / 281 阶。
- `palette-module.json` → `src/styles/palette-module.css`：透明度工具色（`blackAlpha` `whiteAlpha`）、AIRA、我的页、头像粉彩、App 导航强调色，共 19 家族 / 77 阶。**不进入 Arco 主色板**，仅供既有模块消费。

**档位映射**：Arco 为 1–10 梯队，项目用 `100–1000`（第 10 档对应 1000）。为此把生成器色阶上限从 900 放宽到 1000（`scripts/token-tools.mjs`）。

**暗色方向**：Arco 官方 dark 算法输出为 100 最暗 → 1000 最亮，与项目「数字越大越深」的约定相反，已整体反转，使亮暗两栏可上下对照。暗色由 `@arco-design/color@0.4.0` 官方 dark 算法生成，非手写。

**主色变更（V 级）**：`brand` 由项目自定 `blue #2878E8` 改为 Arco `arcoblue`，亮色 `600 #165DFF`（白字对比 5.19:1）、暗色 `500 #3C7EFF`。中性色由 11 档 `neutral`（含 150/650 半档）改为 Arco `gray` 10 档；纯白从 `neutral.100` 拆出为 `canvas` 角色指向 `white`。

**语义重标定**：`tokens.json` 全部 290 条 `$light/$dark` 引用按亮度就近映射到新档位，再对 `text` / `icon` / `background` / `border` / 状态色和白牌手动校准为 Arco 语义（如 `text.DEFAULT` 亮 `gray.1000` / 暗 `darkGray.100`，暗色层叠 page `1000` → surface `900` → subtle `800`）。暗色状态标签文字从 `500` 调到 `200`，`color.mobile.status.*` 对比度由 3.06–4.31 提升到 5.47–8.33。

主色板新增色系时，`palette.json` 须同时提交亮色与暗色两套 100–1000 完整十档。生成和一致性检查会拦截缺档、缺少配套色阶及跨文件重复的家族。L1 直接读取 `palette.json` 的全部色族，包括从模块源迁入的 `blackAlpha` 和 `whiteAlpha`。原 `white.100` 已删除，画布角色改用 `whiteAlpha.100`，亮暗仍解析为 `#FFFFFF`。

工作区的专属物理色由独立「模块配色」分组下的「模块专属色」（`/#/palette/modules`）查看，直接按 `palette-module.json` 的色族顺序显示。两份色板均提供对应 JSON 源文件链接，显示完整键名和 HEX。

L3 预览从生成目录读取。「通用 Token」覆盖 `tokens.json` 的通用颜色、排版、间距、圆角、布局、阴影、动效和层级。「组件 Token」覆盖 `tokens-specialized.json` 的颜色定义与 `tokens.json` 的 `component.*` 定义，同一组件的颜色和尺寸在同一组展示。两页均按实际条目生成分组、数量和表格。表格提供源键名、变量名复制、当前主题解析值及原始引用，已实现预览的组件附有直达入口。

同组条目沿用源文件的档位顺序。间距按数值键从小到大展示，文字排版依次展示字体、字号、行高和字重，便于逐档核对。

源文件迁移已应用到 App 和组件示例的当前调用。控件填充由原 `color.background.*` 移入 `color.fill.*`，实色上的文字和标记使用 `color.text.onSolid`；重复的浅边框和高强调品牌文字分别合并到默认边框和 `color.text.brand.accessible`。移除无当前调用或组合 Token 引用的遗留项。现用变量在亮暗主题的解析色值均保持原值；已导出的独立预览按快照保留。

按压统一复用组件效果里的共享叠加。`overlay.pressed` 为浅色黑 4%、深色白 6%，`overlay.pressedBold` 为实底控件的黑 10%。文字按钮沿用透明度衰减。新增通用色或组件色时按实际用途定义。

主题强调文字统一为 `color.text.brand`，承接原 `color.text.brand.accessible` 的亮暗映射。链接使用 `color.text.link`，当前与品牌文字共用亮色品牌 700、暗色品牌 300。共享文字链接、登录协议和帮助入口已迁移，行内协议链接加下划线。

L2 以 `roles.json` 为源，展示品牌、功能、链接、中性，工具色角色按需展开。工具色提供纯白表面，以及按压、遮罩和阴影使用的黑白透明色族映射。页面和组件使用对应的 L3 语义变量。链接使用独立 `role.link`，映射至亮色 arcoblue 700、暗色 darkArcoblue 300。

模块角色已迁入 `roles-module.json`，编译时与公共角色合并校验。「模块配色」的默认视图按 AIRA、App 导航、首页和我的分组，从 `tokens-specialized.json` 对应的语义色反查模块角色。尚未被引用的模块角色也能单独查看。「物理色阶」视图逐项对应 `palette-module.json`。本次迁移是角色文件与工作区展示的调整。

通用颜色 `tokens.json` 仍通过 L2 的完整角色引用取色。对 `tokens-specialized.json` 中的组件和模块专属颜色，生成器允许每个主题使用完整角色引用、直接指向现有物理色阶，或填写大写六位／八位 HEX。头像底色以浅色、深色值直接定义成组，首字共用白色 100% 的物理色，原有九个转发角色和对应的单档色族已移除。

基础 14 色系的标签配色及操作菜单深色表面均已迁移为 L3 专属语义色直接引用 L1。操作菜单沿用原来的亮暗色阶，L2 的三个分类色角色和操作菜单的转发角色已移除。

2026-12-04（晚）**模块专属色平铺为单文件**，取代此前的 palette-module / roles-module 双层。

用户决定：模块专属色数量有限，统一平铺、不层层引用。

**结构**：
- `palette.json`（唯一色板）→ `palette.css`：Arco 14 色系 × 亮/暗 × 10 档 + `blackAlpha`/`whiteAlpha`，共 30 家族。
- `roles.json`（唯一角色文件）→ `roles.css`：11 个公共角色（brand/status/link/neutral/utility），`homeYellow` 归入 status 组。
- `tokens.json` + `tokens-specialized.json` → `tokens.css`：通用语义 + 标准色组件语义（标签/遮罩/阴影/气泡/首页等，引主色板或角色）。
- **`module-colors.json` → `module-colors.css`（新增）**：头像粉彩、AIRA、我的页、App 导航等非 Arco 特殊色，共 30 个，平铺 `light`/`dark` 两个 HEX，直接生成 `--color-*`，不经过 palette/role 层。新增模块色直接在此追加条目即可。

删除了 `palette-module.json`、`roles-module.json`。生成器新增 `compileModuleColorsCss` / `validateModuleColors`，色阶校验上限已放宽到 1000（对应 Arco 1–10 梯队）。

**角色分组白名单**：`brand / status / link / neutral / utility`（移除了 module，因为模块角色已随模块色平铺消失）。

**工作区**：侧栏「模块配色」分组下的「模块专属色」（`/#/palette/modules`）改为展示 `module-colors.json` 的平铺色（按 AIRA / App 导航 / 我的页 / 头像分组），不再有「物理色阶」视图与 roles-module 链接。

**修复**：迁移遗漏的旧语义引用——`--color-text-primary/secondary/muted` 分别改回 `--color-text/subtle/subtlest`，`--color-icon-secondary` → `--color-icon-subtle`，`--color-background-*-subtlest/bold` → `--color-fill-*-subtle/bold`（共 33 处）。AIRA/登录/工作台的柔光与玻璃拟态色本就是页面局部 CSS 变量（定义在 app-page.css / workbench-v3.css / teacher-login.css），不在 token 层，非悬空。
