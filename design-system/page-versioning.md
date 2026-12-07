# 页面版本

业务页面后续放 src/pages/<page-name>/v1/，按实际需求注册固定路由。
大改版新增完整版本目录并保留旧路由；小调整留在当前版本。
冻结版本涉及共享组件变化时检查是否改变旧版，不以共享默认值静默改稿。

## 2026-12-04 · B/D 只保留教师端 App

按用户决定，项目只维护教师端 App 页面。移除教师端 H5、家长端 H5 的业务路由与页面目录（home、my、attendance v1/v2、students、student-info、prospective-students、ai-communication、parent-course-detail、enrollment-charge）；「我的」「意向客户」「扫码收费」三个模块保留供 App 内部复用，不设独立外层路由；筛选、加减积分、规格与选座沉淀到 /pages/samples/v1 交互示例页。page-registry.ts 只登记 teacherAppPages 与 samplePages，previewProjects 只剩教师端-app。规范文档中的页面任务路由按需在后续任务中收敛，历史条目保留为记录。

## 2026-10-15 · B/D 出勤率版本留存

当前仅对外展示出勤率 v2：首页只保留出勤率 v2，版本选择中隐藏 v1，交付目录不再列 v1。旧工作区 ?page=attendance 指向 v2，?page=attendance-v2 继续可用。v1 源码/数据/资源与固定路由 /pages/attendance/v1 均保留供历史回看，登记在 archivedBusinessPages，不删除。此决定取代之前两版并列入口与版本切换说明。

## 2026-10-16 · I/B/D 版本切换与命名

用户确认：出勤率报表原版显示为 1.0，当前改版显示为 1.1；分别保留 /pages/attendance/v1 与 /pages/attendance/v2 路由和独立源码。当前页面配置标题旁可切换两个版本，课次明细同样跟随版本；切换保留当前主题、身份和明细参数，独立打开及手机预览跟随当前版本。首页仍默认进入当前改版，交付目录只列当前版本。此规则取代上一节隐藏版本选择的决定。

只有改版确认上线时才增加展示版本；日常视觉、文案、配置修正不自动新增版本。右侧不提供统计身份配置，不新增未获用户授权的页面配置项。

## 教师端 App 首页 v4（2026-12-03 · B/D）

首页 v4 以 v2 为初始实现。工作区和独立 App 入口均默认显示 v4。页面配置可切换首页 v1、v2、v3、v4，明确选择的版本通过 `workbenchVersion` 保留在独立打开和手机预览地址中。

2026-10-26 · B/D：新增家长端逻辑项目，入口?page=parent-course-detail，独立路由/pages/parent-course-detail/v1，源码src/pages/parent-course-detail/v1/。当前空白占位、无业务交互/接口，后续直接从用户提供课程详情搭建，前置页面待补；教师端旧?page=home及所有业务路由保留。

2026-10-26 · V/I/D：家长端课程详情按用户截图搭建标题、售价/原价、三个套餐项目与固定底部操作。封面4:3占位，购物车图标待提供；收藏与套餐查看为本地模拟，购买及前置页面暂不实现。教师端与共享组件行为不变。
