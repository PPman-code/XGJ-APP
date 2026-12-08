/** 组件库分类导航：参考 TDesign Flutter 的 5 大分类。implemented 表示组件预览里已有示例可切换，未实现的留名待填充。 */

export type ComponentNavItem = {
  key: string;
  label: string;
  implemented: boolean;
};

export type ComponentNavGroup = {
  key: string;
  label: string;
  children: readonly ComponentNavItem[];
};

export const componentNavGroups: readonly ComponentNavGroup[] = [
  {
    key: 'basic',
    label: '基础',
    children: [
      { key: 'button', label: 'Button 按钮', implemented: true },
      { key: 'icon', label: 'Icon 图标', implemented: true },
      { key: 'divider', label: 'Divider 分割线', implemented: false },
      { key: 'fab', label: 'Fab 悬浮按钮', implemented: false },
      { key: 'link', label: 'Link 链接', implemented: false },
      { key: 'text', label: 'Text 文本', implemented: false },
    ],
  },
  {
    key: 'navigation',
    label: '导航',
    children: [
      { key: 'tabs', label: 'Tabs 选项卡', implemented: true },
      { key: 'tabbar', label: 'TabBar 标签栏', implemented: false },
      { key: 'drawer', label: 'Drawer 抽屉', implemented: false },
      { key: 'backtop', label: 'BackTop 返回顶部', implemented: false },
      { key: 'indexes', label: 'Indexes 索引', implemented: false },
      { key: 'navbar', label: 'Navbar 导航栏', implemented: false },
      { key: 'sidebar', label: 'SideBar 侧边栏', implemented: false },
      { key: 'steps', label: 'Steps 步骤条', implemented: false },
    ],
  },
  {
    key: 'input',
    label: '输入',
    children: [
      { key: 'input', label: 'Input 输入框', implemented: true },
      { key: 'search', label: 'Search 搜索框', implemented: true },
      { key: 'checkbox', label: 'Checkbox 多选框', implemented: true },
      { key: 'radio', label: 'Radio 单选框', implemented: true },
      { key: 'switch', label: 'Switch 开关', implemented: true },
      { key: 'picker', label: 'Picker 选择器', implemented: true },
      { key: 'calendar', label: 'Calendar 日历', implemented: true },
      { key: 'stepper', label: 'Stepper 步进器', implemented: false },
      { key: 'cascader', label: 'Cascader 级联选择器', implemented: false },
      { key: 'datetimepicker', label: 'DateTimePicker 时间选择器', implemented: false },
      { key: 'form', label: 'Form 表单', implemented: false },
      { key: 'rate', label: 'Rate 评分', implemented: false },
      { key: 'slider', label: 'Slider 滑动选择器', implemented: false },
      { key: 'textarea', label: 'Textarea 多行文本框', implemented: false },
      { key: 'treeselect', label: 'TreeSelect 树形选择', implemented: false },
      { key: 'upload', label: 'Upload 上传', implemented: false },
    ],
  },
  {
    key: 'data-display',
    label: '数据展示',
    children: [
      { key: 'tag', label: 'Tag 标签', implemented: true },
      { key: 'badge', label: 'Badge 徽标', implemented: true },
      { key: 'cell', label: 'Cell 单元格', implemented: true },
      { key: 'collapse', label: 'Collapse 折叠面板', implemented: true },
      { key: 'empty', label: 'Empty 空状态', implemented: false },
      { key: 'footer', label: 'Footer 页脚', implemented: false },
      { key: 'avatar', label: 'Avatar 头像', implemented: true },
      { key: 'image', label: 'Image 图片', implemented: false },
      { key: 'imageviewer', label: 'ImageViewer 图片预览', implemented: false },
      { key: 'progress', label: 'Progress 进度条', implemented: false },
      { key: 'result', label: 'Result 结果', implemented: false },
      { key: 'skeleton', label: 'Skeleton 骨架屏', implemented: false },
      { key: 'swiper', label: 'Swiper 轮播图', implemented: false },
      { key: 'table', label: 'Table 表格', implemented: false },
      { key: 'timecounter', label: 'TimeCounter 计时器', implemented: false },
    ],
  },
  {
    key: 'feedback',
    label: '反馈',
    children: [
      { key: 'toast', label: 'Toast 轻提示', implemented: true },
      { key: 'loading', label: 'Loading 加载', implemented: true },
      { key: 'dialog', label: 'Dialog 对话框', implemented: true },
      { key: 'actionsheet', label: 'ActionSheet 动作面板', implemented: true },
      { key: 'popover', label: 'Popover 弹出气泡', implemented: true },
      { key: 'dropdownmenu', label: 'DropdownMenu 下拉菜单', implemented: true },
      { key: 'pulldownrefresh', label: 'PullDownRefresh 下拉刷新', implemented: true },
      { key: 'popup', label: 'Popup 底部弹层', implemented: true },
      { key: 'message', label: 'Message 全局提示', implemented: false },
      { key: 'noticebar', label: 'NoticeBar 消息提醒', implemented: false },
      { key: 'swipecell', label: 'SwipeCell 滑动操作', implemented: false },
    ],
  },
];

export const businessPreviewKey = 'business-components';
export const businessPreviewLabels: Readonly<Partial<Record<string, string>>> = {
  [businessPreviewKey]: '业务组件',
  'campus-picker': '选择校区',
  'student-picker': '选择学员',
};
