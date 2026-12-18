# 组件注册表

Recommended 表示推荐复用的工程 API；移动端视觉基线仍需业务页评审。

| 组件 | 用途 | 状态 | 公开入口 |
| --- | --- | --- | --- |
| ListEnd | 非空列表加载完成后的静态结尾提示；默认“这是我的底线” | Candidate | src/components/ui/ListEnd.tsx |
| Button | 主要、次要、轻量操作 | Recommended | src/components/ui/Button.tsx |
| Input | 受控表单输入，横排 / 垂直 / 标签外置 | Candidate | src/components/ui/Input.tsx |
| DateRangeFields | 快捷时段、起止日期与内联年月日滚轮，可选月日精度；提交与重置由调用方管理 | Candidate | src/components/ui/DateRangeFields.tsx |
| Search | 受控搜索输入及可选排序/筛选操作 | Recommended | src/components/ui/Search.tsx |
| AppSearch | 教师端 App 整页搜索、结果插槽与取消返回 | Candidate | src/pages/teacher-app/v1/AppSearch.tsx |
| Icon | 本地 SVG 图标 | Recommended | src/components/ui/Icon/index.ts |
| Radio / RadioGroup | 单项选择、圆点或对勾标记 | Recommended | src/components/ui/Radio.tsx |
| Checkbox / CheckboxGroup | 多项选择、全选半选、列表与卡片 | Recommended | src/components/ui/Checkbox.tsx |
| Toggle | 开关选择 | Recommended | src/components/ui/Toggle.tsx |
| Tag | 浅底静态文字标签，支持功能色、色板色、sm/md/lg 和胶囊 | Candidate | src/components/ui/Tag.tsx |
| Avatar | 人员照片与姓名首字回退，按身份稳定分配色板配色 | Candidate | src/components/ui/Avatar.tsx |
| Badge | 红点、未读数量与角标 | Recommended | src/components/ui/Badge.tsx |
| Cell / CellGroup | 基础列表行与分组；required/media/block 为候选扩展 | Recommended | src/components/ui/Cell.tsx |
| Loading | 环形、三点、文字与重试状态 | Candidate | src/components/ui/Loading.tsx |
| PullToRefresh | 顶部下拉刷新与异步状态；保留既有滚动层 | Candidate | src/components/ui/PullToRefresh.tsx |
| ToastProvider / useToast | 居中轻提示与异步加载反馈；横向/自定义图标为候选扩展 | Recommended | src/components/ui/Toast.tsx |
| Collapse / CollapseItem | 列表与卡片折叠，摘要常驻 | Recommended | src/components/ui/Collapse.tsx |
| PopoverMenu | 带箭头的深/浅色操作菜单，图标与红点 | Recommended | src/components/ui/PopoverMenu.tsx |
| Popover | 锚定式轻量提示与操作 | Recommended | src/components/ui/Popover.tsx |
| SheetSelectionList / SheetChoiceGroup / SheetActions | 上拉浮层的选择列表、分组选择与操作栏 | Recommended | src/components/ui/SheetContent.tsx |
| Calendar | 纵向月份列表、星期吸顶、单日期草稿与确认；可选待定操作 | Candidate | src/components/ui/Calendar.tsx |
| WeekPickerSheet | 按周一至周日选择整周，供课表和业务组件预览复用 | Candidate | src/pages/teacher-app/v1/WeekPickerSheet.tsx |
| TeacherPickerPage | 老师单选与多选，支持列表搜索与按组织浏览 | Candidate | src/pages/teacher-app/v1/TeacherPickerPage.tsx |
| ScheduleChoiceSheet | 排课课程、班级、教室选择，排课页与业务组件预览共用 | Candidate | src/pages/teacher-app/v1/ScheduleChoiceSheet.tsx |
| ScheduleTimeSheet | 常用上课时段与自定义起止时间选择 | Candidate | src/pages/teacher-app/v1/ScheduleTimeSheet.tsx |
| RollCallAbsenceSheet | 点名提交时填写缺勤原因，点名页与业务组件预览共用 | Candidate | src/pages/teacher-app/v1/RollCallAbsenceSheet.tsx |
| CaseImagePreview | 退案图片预览：固定深色整屏、左右滑动、导航计数与删除确认、56px 可拓展工具栏 | Candidate | src/components/CaseImagePreview.tsx |
| ImageCropPage | 整屏正方形裁切：移动、缩放及确认后回传图片；个人资料头像与业务组件预览共用 | Candidate | src/components/ImageCropPage.tsx |
| ScheduleRepeatSheet | 排课重复方式、日期和跳过节假日设置 | Candidate | src/pages/teacher-app/v1/ScheduleRepeatSheet.tsx |
| Picker | 顶部取消/标题/确认的经典滚轮弹窗 | Recommended | src/components/ui/Picker.tsx |
| WheelPicker | 单列、多列滚轮；禁用项与受控联动 | Recommended | src/components/ui/WheelPicker.tsx |
| BottomSheet | 底部选择与信息弹层 | Recommended | src/components/ui/BottomSheet.tsx |
| Dialog | 默认文字按钮的提示/确认；可显式选择其他外观 | Recommended | src/components/ui/Dialog.tsx |
| InfoDialog | 居中使用说明与单按钮确认 | Recommended | src/components/ui/InfoDialog.tsx |
| ActionSheet | 底部动作选项与取消 | Recommended | src/components/ui/ActionSheet.tsx |
| WechatPreviewHeader / WechatPreviewHistory | 桌面项目预览中的微信顶部与浏览历史外壳 | Recommended | src/components/ui/WechatPreviewChrome.tsx |
| MobilePage | 满屏滚动、安全区、底部区域与可选微信外观预览 | Recommended | src/components/ui/MobilePage.tsx |
| MenuCell | 带图标与箭头的功能入口 | Recommended | src/components/ui/MenuCell.tsx |
| ProductTabBar | 首页与我的共用产品底部导航 | Recommended | src/components/ProductTabBar.tsx |
| Tabs | 受控横向内容分类，统一选中、键盘焦点和下划线；吸顶由页面组合 | Candidate | src/components/ui/Tabs.tsx |
| TabBar | 底部主导航，当前项由页面控制 | Recommended | src/components/ui/TabBar.tsx |

详细 API 见 components.md。原生 input/label/fieldset/radio 作为受控基础元素可在当前工具示例使用；进入第二个真实业务页面前按需要封装共享字段组件。

意向客户列表新增 Recommended：SideDrawer（右侧筛选抽屉），公开入口 src/components/ui/SideDrawer.tsx；API 见 components.md。
