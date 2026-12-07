/** 语义 token 的分组顺序与中文名；只影响展示，不改变 tokens.json。 */

export const TOKEN_GROUP_ORDER: readonly string[] = [
  'text', 'icon', 'background', 'fill', 'border',
  'button', 'avatar', 'tag', 'mobile', 'search', 'popover', 'popoverMenu', 'toast',
  'home', 'overlay', 'shadow',
];

export const TOKEN_GROUP_LABEL: Record<string, string> = {
  text: '文字',
  icon: '图标',
  background: '背景',
  fill: '填充',
  border: '边框',
  button: '按钮',
  avatar: '头像',
  tag: '标签',
  overlay: '覆盖层',
  shadow: '阴影',
  mobile: '组件示例状态',
  search: '搜索',
  popover: '气泡',
  popoverMenu: '气泡菜单',
  toast: '轻提示',
  home: '首页',
};

/** `color.text.link` → `text` */
export const groupOf = (name: string) => name.split('.')[1] ?? 'other';
export const groupLabel = (key: string) => TOKEN_GROUP_LABEL[key] ?? key;
