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
type LegacyScheduleSwatch = 'blue' | 'leaf' | 'apricot' | 'coral' | 'butter' | 'sakura' | 'lotus'
  | 'mint' | 'lemon' | 'lilac' | 'sky' | 'cloud' | 'silver' | 'graphite';

export type ScheduleSwatch = LegacyScheduleSwatch | `palette-${SchedulePaletteColor}`;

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

export type ScheduleColorTab = 'background' | 'info';

export const scheduleInfoOptions = [
  { value: 'className', label: '班级' },
  { value: 'campus', label: '校区' },
  { value: 'room', label: '教室' },
  { value: 'students', label: '学员' },
  { value: 'instructor', label: '任课老师' },
  { value: 'advisor', label: '学管师' },
] as const;

type ScheduleInfoField = (typeof scheduleInfoOptions)[number]['value'];

export type ScheduleColorValue = {
  dimension: ColorDimension;
  swatches: Partial<Record<CustomColorDimension, Partial<Record<string, ScheduleSwatch>>>>;
  visibleInfo: readonly ScheduleInfoField[];
  applyToOthers: boolean;
};

export const defaultScheduleColorValue: ScheduleColorValue = {
  dimension: 'state',
  swatches: {},
  visibleInfo: ['className', 'room', 'instructor'],
  applyToOthers: false,
};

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
  return (['campus', 'instructor', 'room', 'students', 'advisor'] as const)
    .filter(field => visibleInfo.includes(field) && values[field])
    .map(field => ({ field, text: values[field] }));
}

const defaultCategorySwatches: Partial<Record<CustomColorDimension, Record<string, ScheduleSwatch>>> = {
  teaching: { 集体班: 'lilac', 一对一: 'blue', 一对多: 'leaf' },
  opening: { 'not-started': 'apricot', started: 'mint' },
};

export function hasCustomScheduleColors(dimension: ColorDimension, value: ScheduleColorValue) {
  if (!isCustomColorDimension(dimension)) return false;
  const defaults = defaultCategorySwatches[dimension];
  return Object.entries(value.swatches[dimension] ?? {}).some(([category, swatch]) =>
    swatch !== undefined && swatch !== defaults?.[category]);
}

export function scheduleCategoryColor(dimension: CustomColorDimension, category: string, value: ScheduleColorValue) {
  const swatch = value.swatches[dimension]?.[category] ?? defaultCategorySwatches[dimension]?.[category];
  return swatch
    ? { 'data-swatch': swatch, style: paletteStyles.get(swatch) }
    : { 'data-tone': category === 'upcoming' ? 'tone-a' : 'tone-neutral' };
}

const autoSwatches = ['blue', 'leaf', 'apricot', 'coral', 'butter', 'sakura', 'lotus', 'mint', 'lemon', 'lilac', 'sky'] as const;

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
  return { 'data-swatch': autoSwatches[hash % autoSwatches.length] };
}
