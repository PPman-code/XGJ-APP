import type { CSSProperties } from 'react';
import palette from '../../../../design-system/tokens/palette.json';
import specializedTokens from '../../../../design-system/tokens/tokens-specialized.json';
import { CLASS_FORMS, type ClassForm } from './class-choice-model';

export type CustomColorDimension = 'state' | 'teaching' | 'opening';
export type ColorDimension = CustomColorDimension | 'instructor' | 'course' | 'room';

export const colorDimensionOptions: readonly { value: ColorDimension; label: string }[] = [
  { value: 'state', label: '按上课状态' },
  { value: 'instructor', label: '按任课老师' },
  { value: 'teaching', label: '按教学形式' },
  { value: 'course', label: '按课程' },
  { value: 'opening', label: '按开课状态' },
  { value: 'room', label: '按上课教室' },
];

export function isCustomColorDimension(dimension: ColorDimension): dimension is CustomColorDimension {
  return dimension === 'state' || dimension === 'teaching' || dimension === 'opening';
}

type SchedulePaletteColor = keyof typeof specializedTokens.color.schedule.palette;

export type SchedulePaletteSwatch = `palette-${SchedulePaletteColor}`;
// 旧色系 swatch（blue / leaf / apricot …）已全部迁到色板 palette-*，不再有旧色号。
export type ScheduleSwatch = SchedulePaletteSwatch;

export const scheduleSwatches = (Object.keys(specializedTokens.color.schedule.palette) as SchedulePaletteColor[])
  .map(family => {
    const name = family.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
    const token = `--color-schedule-palette-${name}`;
    return {
      value: `palette-${family}` as const,
      label: palette.families[family].$label.replace(/（亮）$/, ''),
      style: {
        '--schedule-swatch-fill': `var(${token}-fill)`,
        '--schedule-swatch-bar': `var(${token}-main)`,
      } as CSSProperties,
    };
  });

const paletteStyles = new Map<ScheduleSwatch, CSSProperties>(scheduleSwatches.map(({ value, style }) => [value, style]));

export type ScheduleColorPhase = 'upcoming' | 'finished' | 'canceled';

export const scheduleColorPhases: readonly { value: ScheduleColorPhase; label: string }[] = [
  { value: 'upcoming', label: '未上课' },
  { value: 'finished', label: '已上课' },
  { value: 'canceled', label: '已取消' },
];

export type ScheduleOpeningStatus = 'not-started' | 'started';

export const scheduleColorCategories = {
  state: scheduleColorPhases,
  teaching: CLASS_FORMS.map(value => ({ value, label: value })),
  opening: [
    { value: 'not-started', label: '未开课' },
    { value: 'started', label: '已开课' },
  ],
} satisfies Record<CustomColorDimension, readonly { value: string; label: string }[]>;

export type ScheduleColorTab = 'background' | 'label' | 'info';

// 展示信息选项顺序：上排「班级 / 任课老师 / 教室」，下排「学员 / 校区 / 学管师」。
export const scheduleInfoOptions = [
  { value: 'className', label: '班级' },
  { value: 'instructor', label: '任课老师' },
  { value: 'room', label: '教室' },
  { value: 'students', label: '学员' },
  { value: 'campus', label: '校区' },
  { value: 'advisor', label: '学管师' },
] as const;

type ScheduleInfoField = (typeof scheduleInfoOptions)[number]['value'];

export type ScheduleColorValue = {
  dimension: ColorDimension;
  swatches: Partial<Record<CustomColorDimension, Partial<Record<string, ScheduleSwatch>>>>;
  labelSwatches?: Partial<Record<ScheduleColorPhase, SchedulePaletteSwatch>>;
  visibleInfo: readonly ScheduleInfoField[];
  applyToOthers: boolean;
};

export const defaultScheduleColorValue: ScheduleColorValue = {
  dimension: 'state',
  swatches: {},
  visibleInfo: ['className', 'room', 'instructor'],
  applyToOthers: false,
};

/**
 * 当前配色草稿是否已偏离初始默认值（配色方式、卡片背景色、标签颜色、展示信息、同步选项任一不同），
 * 用来决定预览区右上角是否显示「恢复默认」。
 */
export function hasScheduleColorChanges(value: ScheduleColorValue) {
  if (value.dimension !== defaultScheduleColorValue.dimension) return true;
  if (value.applyToOthers !== defaultScheduleColorValue.applyToOthers) return true;
  const visibleInfoSame = value.visibleInfo.length === defaultScheduleColorValue.visibleInfo.length
    && defaultScheduleColorValue.visibleInfo.every(field => value.visibleInfo.includes(field));
  if (!visibleInfoSame) return true;
  const hasBackgroundSwatches = Object.values(value.swatches).some(
    dimensionSwatches => Object.keys(dimensionSwatches ?? {}).length > 0,
  );
  if (hasBackgroundSwatches) return true;
  return Object.keys(value.labelSwatches ?? {}).length > 0;
}

/** 当前页签下的设置是否相对初始默认值有改动（决定页签内「恢复默认」是否出现）。 */
export function hasScheduleTabChanges(tab: ScheduleColorTab, value: ScheduleColorValue) {
  if (tab === 'background') {
    return value.dimension !== defaultScheduleColorValue.dimension
      || Object.values(value.swatches).some(dimensionSwatches => Object.keys(dimensionSwatches ?? {}).length > 0);
  }
  if (tab === 'label') return Object.keys(value.labelSwatches ?? {}).length > 0;
  const visibleInfoSame = value.visibleInfo.length === defaultScheduleColorValue.visibleInfo.length
    && defaultScheduleColorValue.visibleInfo.every(field => value.visibleInfo.includes(field));
  return !visibleInfoSame;
}

/** 「恢复默认」只恢复当前页签下的操作：背景色 = 配色方式 + 背景色板，标签颜色 = 标签色，展示信息 = 展示项。 */
export function resetScheduleColorTab(tab: ScheduleColorTab, value: ScheduleColorValue) {
  if (tab === 'background') {
    return { ...value, dimension: defaultScheduleColorValue.dimension, swatches: {} };
  }
  if (tab === 'label') return { ...value, labelSwatches: {} };
  return { ...value, visibleInfo: defaultScheduleColorValue.visibleInfo };
}

export function scheduleCardDetails(lesson: {
  campus: string;
  room: string;
  students: readonly string[];
  instructor: string;
  advisor: string;
}, visibleInfo: readonly ScheduleInfoField[]) {
  const { students } = lesson;
  const values = {
    ...lesson,
    students: students.length > 2
      ? `${students.slice(0, 2).join('、')}等${students.length}人`
      : students.join('、'),
    advisor: lesson.advisor ? `学管师 ${lesson.advisor}` : '',
  };
  // 周课表卡片内的信息顺序固定为：校区 → 教室 → 任课老师 → 学管师 → 学员（教室紧跟在校区下面）。
  return (['campus', 'room', 'instructor', 'advisor', 'students'] as const)
    .filter(field => visibleInfo.includes(field) && values[field])
    .map(field => ({ field, text: values[field] }));
}

const defaultCategorySwatches: Partial<Record<CustomColorDimension, Record<string, ScheduleSwatch>>> = {
  // 教学形式：集体班默认品牌紫（校管家紫）、一对一默认橙色（活力橙）、一对多默认绿色（仙野绿）。
  teaching: { 集体班: 'palette-xiaoguanjiaPurple', 一对一: 'palette-orange', 一对多: 'palette-green' },
  // 开课状态：未开课默认中性灰，已开课默认品牌紫（校管家紫）。
  opening: { 'not-started': 'palette-gray', started: 'palette-xiaoguanjiaPurple' },
};

/**
 * 「选择颜色」第一项「默认」的色块：教学形式按分类展示默认色；
 * 上课状态 / 开课状态 / 标签颜色按状态展示品牌色（未上课、已开课）或中性色（已上课 / 已取消、未开课）。
 * `duplicateSwatch` 是默认色在下面的色板里对应的那一格，展示时要把重复的那格去掉。
 */
export function scheduleDefaultSwatch(dimension: CustomColorDimension | null, category: string): {
  swatch?: ScheduleSwatch;
  style?: CSSProperties;
  duplicateSwatch?: SchedulePaletteSwatch;
} {
  const swatch = dimension ? defaultCategorySwatches[dimension]?.[category] : undefined;
  // 开课状态默认色直接是色板里的灰色 / 校管家紫，和色板重复，要去掉重复的那格；色板色要靠内联样式上色。
  if (swatch) {
    return swatch.startsWith('palette-')
      ? { swatch, style: paletteStyles.get(swatch), duplicateSwatch: swatch as SchedulePaletteSwatch }
      : { swatch };
  }
  if (category === 'upcoming') {
    return {
      duplicateSwatch: 'palette-xiaoguanjiaPurple',
      style: {
        '--schedule-swatch-fill': 'var(--color-fill-brand-subtle)',
        '--schedule-swatch-bar': 'var(--color-fill-brand-bold)',
      } as CSSProperties,
    };
  }
  return {
    duplicateSwatch: 'palette-gray',
    style: {
      '--schedule-swatch-fill': 'var(--color-schedule-palette-gray-fill)',
      '--schedule-swatch-bar': 'var(--color-schedule-palette-gray-main)',
    } as CSSProperties,
  };
}

export function scheduleCategoryColor(dimension: CustomColorDimension, category: string, value: ScheduleColorValue) {
  const swatch = value.swatches[dimension]?.[category] ?? defaultCategorySwatches[dimension]?.[category];
  return swatch
    ? { 'data-swatch': swatch, style: paletteStyles.get(swatch) }
    : { 'data-tone': category === 'upcoming' ? 'tone-a' : 'tone-neutral' };
}

export function scheduleStatusColor(phase: ScheduleColorPhase, value: ScheduleColorValue) {
  const swatch = value.labelSwatches?.[phase];
  return swatch ? { 'data-label-swatch': swatch, style: paletteStyles.get(swatch) } : {};
}

// 周课表状态标签统一白底，配置颜色只改变文字颜色。
function statusTagStyle(text: string): CSSProperties {
  return { '--tag-soft': 'var(--color-background-surface)', '--tag-text': text } as CSSProperties;
}

export function scheduleStatusTagProps(phase: ScheduleColorPhase, value: ScheduleColorValue) {
  const swatch = value.labelSwatches?.[phase];
  if (!swatch) {
    // 默认标签色：未上课用品牌色文字，已上课 / 已取消用中性灰文字。
    return {
      style: statusTagStyle(phase === 'upcoming'
        ? 'var(--color-text-brand)'
        : 'var(--color-schedule-palette-gray-main)'),
    };
  }
  const family = swatch.slice('palette-'.length).replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  return { style: statusTagStyle(`var(--color-schedule-palette-${family}-main)`) };
}

// 自动配色（按任课老师 / 按课程 / 按上课教室）从「选择颜色」这组彩色里随机取色，排除中性灰。
const autoSwatches = scheduleSwatches.filter(swatch => swatch.value !== 'palette-gray');

type ColorCourse = {
  phase: ScheduleColorPhase;
  teachingForm: ClassForm;
  openingStatus: ScheduleOpeningStatus;
  instructor: string;
  course: string;
  campus: string;
  room: string;
};

export function scheduleCardColor(course: ColorCourse, value: ScheduleColorValue) {
  const dimension = value.dimension;
  if (isCustomColorDimension(dimension)) {
    const category = dimension === 'state' ? course.phase : dimension === 'teaching' ? course.teachingForm : course.openingStatus;
    return scheduleCategoryColor(dimension, category, value);
  }

  // 按身份稳定分色，切换日期或筛选时，同一项保留原色。
  const key = dimension === 'instructor' ? course.instructor : dimension === 'course' ? course.course : `${course.campus} · ${course.room}`;
  const hash = [...key].reduce((sum, ch) => (Math.imul(sum, 31) + ch.charCodeAt(0)) >>> 0, 0);
  const swatch = autoSwatches[hash % autoSwatches.length];
  return { 'data-swatch': swatch.value, style: paletteStyles.get(swatch.value) };
}
