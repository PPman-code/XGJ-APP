import type { SearchSelectionOption } from './SearchSelectionSheet';

/**
 * 课程选择的六维筛选。这一版只做交互，选项是本项目里的模拟数据：
 * 期段「暑」按截图带上「已停用」标记，选中态、空结果都能走通；
 * 等接真实数据时，把 COURSE_FILTER_GROUPS 和 demoCourseAttrs 换成接口返回即可。
 */
export type CourseFilterKey = 'year' | 'term' | 'grade' | 'subject' | 'type' | 'classType';

export type CourseFilterOption = {
  value: string;
  /** 已停用的选项照常展示，但点不动。 */
  disabled?: boolean;
};

export type CourseFilterGroup = {
  key: CourseFilterKey;
  label: string;
  options: readonly CourseFilterOption[];
};

const options = (...values: string[]): CourseFilterOption[] => values.map(value => ({ value }));

export const COURSE_FILTER_GROUPS: readonly CourseFilterGroup[] = [
  { key: 'year', label: '年份', options: options('2021', '2022', '2023', '2024', '2025', '2026') },
  {
    key: 'term',
    label: '期段',
    options: [{ value: '寒' }, { value: '春' }, { value: '暑', disabled: true }, ...options('秋', '临时新增', 'VTP')],
  },
  { key: 'grade', label: '年级', options: options('初三（演示版）', '博后', '中班', '大班', '小班', '小学三年级11') },
  { key: 'subject', label: '科目', options: options('素质拓展', '致学评测', '活动课室内', '活动课户外', '情商', '思维') },
  { key: 'type', label: '类型', options: options('引流', '特训系统课', '折扣系统课', '常规系统课', '特训班', '掌科类常规') },
  { key: 'classType', label: '班型', options: options('常规', 'VIP', '常规班') },
];

/** 课程身上带的六个维度；缺哪个就表示这一维没值。 */
export type CourseAttrs = Partial<Record<CourseFilterKey, string>>;

/** 筛选结果：每个维度一个数组，空数组 = 全部；同维度内是「或」，维度之间是「且」。 */
export type CourseFilterState = Partial<Record<CourseFilterKey, readonly string[]>>;

/** 课程选项可以带维度信息；只给名字的字符串仍然可用，只是不带维度。 */
export type CourseChoiceOption = SearchSelectionOption & CourseAttrs;

/**
 * 模拟的课程档案。名字与项目里现有的课程（业务组件预览、排课表单）一一对应，
 * 让筛选真的能把列表收窄；年份故意留 2021 / 2022 没有课程，方便看空结果。
 */
const demoCourseAttrs: Record<string, CourseAttrs & { campus: string }> = {
  少儿水彩: { campus: 'east', year: '2026', term: '秋', grade: '小学三年级11', subject: '素质拓展', type: '常规系统课', classType: '常规班' },
  素描基础: { campus: 'west', year: '2026', term: '春', grade: '初三（演示版）', subject: '素质拓展', type: '折扣系统课', classType: 'VIP' },
  阅读写作: { campus: 'east', year: '2025', term: '秋', grade: '小学三年级11', subject: '思维', type: '常规系统课', classType: '常规班' },
  语文课: { campus: 'south', year: '2025', term: '寒', grade: '中班', subject: '致学评测', type: '引流', classType: '常规' },
  钢琴启蒙: { campus: 'south', year: '2024', term: '临时新增', grade: '大班', subject: '情商', type: '特训系统课', classType: 'VIP' },
  漫画创作: { campus: 'east', year: '2024', term: 'VTP', grade: '小班', subject: '活动课室内', type: '特训班', classType: '常规班' },
  创意手工: { campus: 'west', year: '2023', term: '春', grade: '博后', subject: '活动课户外', type: '掌科类常规', classType: '常规' },
  少儿编程: { campus: 'north', year: '2025', term: '秋', grade: '小学三年级11', subject: '致学评测', type: '常规系统课', classType: '常规班' },
  硬笔书法: { campus: 'east', year: '2025', term: '春', grade: '大班', subject: '素质拓展', type: '常规系统课', classType: '常规班' },
  尤克里里: { campus: 'south', year: '2024', term: '秋', grade: '中班', subject: '活动课室内', type: '特训班', classType: '常规' },
  陶艺体验: { campus: 'west', year: '2024', term: '寒', grade: '小班', subject: '活动课户外', type: '引流', classType: '常规' },
  英语绘本: { campus: 'north', year: '2025', term: '春', grade: '小班', subject: '致学评测', type: '折扣系统课', classType: '常规班' },
  国际象棋: { campus: 'east', year: '2023', term: '秋', grade: '大班', subject: '素质拓展', type: '特训系统课', classType: 'VIP' },
  儿童口才: { campus: 'south', year: '2023', term: '春', grade: '中班', subject: '活动课室内', type: '掌科类常规', classType: '常规' },
  体适能训练: { campus: 'north', year: '2023', term: 'VTP', grade: '大班', subject: '活动课户外', type: '常规系统课', classType: '常规班' },
};

/** 把课程名补成带维度信息的选项，调用方直接 map 过去就行。 */
export function courseOption(name: string): CourseChoiceOption {
  return { value: name, label: name, ...demoCourseAttrs[name] };
}

export function courseAttrsOf(option: CourseChoiceOption): CourseAttrs {
  return typeof option === 'string' ? {} : option;
}

/** 筛选没选任何东西时不算生效，列表也不该被收窄。 */
export function hasCourseFilter(filter: CourseFilterState) {
  return COURSE_FILTER_GROUPS.some(group => Boolean(filter[group.key]?.length));
}

export function matchesCourseFilter(attrs: CourseAttrs, filter: CourseFilterState) {
  return COURSE_FILTER_GROUPS.every(({ key }) => {
    const picked = filter[key];
    if (!picked?.length) return true;
    const value = attrs[key];
    return value !== undefined && picked.includes(value);
  });
}
