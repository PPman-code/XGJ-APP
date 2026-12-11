import { parseIso, shiftDays, weekdayHeaders } from './schedule-date';
import type { CourseTimeSlot } from './course-time';
import type { ClassForm, ClassType } from './class-choice-model';

export type ScheduleClass = {
  title: string;
  course: string;
  /**
   * 课程管理里给这个班挂了多门课程时列在这里；不填就按 `course` 那一门处理。
   * 排课默认跟着班级走出一门课程，挂了多门才让人在课程行上切换。
   */
  courses?: readonly string[];
  campus: string;
  students: readonly string[];
  /** 班级的招生上限：班级选择里按「在读/容量」显示。不填或为 0 说明没设上限，只报在读人数。 */
  capacity?: number;
  head: string;
  instructor?: string;
  assistants?: readonly string[];
  /** 班级类型、授课形式与结业状态，供班级弹层的筛选使用；不填按「常规班级、未结业」处理。 */
  type?: ClassType;
  form?: ClassForm;
  graduated?: boolean;
};

/** 这个班级在课程管理里挂了哪几门课程：一门是常态，多门才有得切换。 */
export function getClassCourses(classes: readonly ScheduleClass[], title: string) {
  const names = classes
    .filter(item => item.title === title)
    .flatMap(item => item.courses ?? [item.course]);
  return [...new Set(names)];
}

export type ScheduleBookings = CourseTimeSlot & {
  title: string;
  campus: string;
  room: string;
  instructor: string;
  assistants: readonly string[];
  online?: boolean;
};

export type ScheduleSubmission = {
  group: ScheduleClass;
  course: string;
  instructor: string;
  assistants: string[];
  room: string;
  online: boolean;
  slots: CourseTimeSlot[];
};

const demoHolidays = new Set(['01-01', '05-01', '10-01']);

export type RepeatRule = 'once' | 'weekly' | 'custom';

export type ScheduleRepeat = {
  rule: RepeatRule;
  onceDate: string;
  startDate: string;
  endDate: string;
  weekdays: string[];
  dates: string[];
  skipHolidays: boolean;
  /**
   * 按周排课时可选的节数上限：日期区间算出来再多，也只排前这么多节。
   * 不填表示按区间排满；填了就得是正整数。
   */
  maxCount?: number;
};

export const emptyScheduleRepeat: ScheduleRepeat = {
  rule: 'weekly', onceDate: '', startDate: '', endDate: '', weekdays: [], dates: [], skipHolidays: false,
};

export type ScheduleRepeatDescription = {
  /** 排课方式名称，例如「只排一次」。 */
  title: string;
  /** 日期区间，例如「2026-11-02 至 2026-11-20」；单次排课就是一个日期。 */
  prefix: string;
  /** 周几重复的说明，例如「周一、周二、周三重复排课」；只有按周排课才有。 */
  weekdayText?: string;
  /** 周几的极简写法，给字段值用：七天全选说「每天重复」，否则「周一周二周三重复」。 */
  weekdaySummary?: string;
  /** 最终会排出的课节数。 */
  count: number;
  /** 按日期区间本可以排出的节数，没设上限时与 `count` 相同。 */
  available: number;
  /** 加了「最多排课数量」并真的截掉了尾巴时为 true，用来提示「已按上限截断」。 */
  limited: boolean;
  /** 设了节数上限时是那个上限，否则 undefined。 */
  maxCount?: number;
  /** 批量排课用「预计排课」，单次用「排课」。 */
  expected: boolean;
  skipHolidays: boolean;
};

/** 把重复规则拆成「方式 + 区间 + 节数」，供字段值和弹层提示共用；数据不全时返回 null。 */
export function describeScheduleRepeat(repeat: ScheduleRepeat): ScheduleRepeatDescription | null {
  const { rule, onceDate, startDate, endDate, weekdays, dates, skipHolidays, maxCount } = repeat;
  // 满区间能排几节 vs 按上限截断后排出几节：前者用来判断上限有没有真的截掉尾巴。
  const available = getScheduleDates({ ...repeat, maxCount: undefined }).length;
  const count = getScheduleDates(repeat).length;
  const limit = rule === 'weekly' && typeof maxCount === 'number' && maxCount > 0 ? maxCount : undefined;
  const limited = count < available;
  if (rule === 'once') {
    if (!onceDate) return null;
    return { title: '只排一次', prefix: onceDate, count, available, limited, expected: false, skipHolidays };
  }
  if (rule === 'weekly') {
    if (!weekdays.length || !startDate || !endDate || startDate > endDate) return null;
    const ordered = weekdayHeaders.filter(day => weekdays.includes(day)).map(day => `周${day}`).join('、');
    const all = weekdays.length === 7;
    return {
      title: '每周重复',
      prefix: `${startDate} 至 ${endDate}`,
      // 七天全选不再把七个星期逐一列出，直接说「每天重复排课」。
      weekdayText: all ? '每天重复排课' : `${ordered}重复排课`,
      weekdaySummary: all ? '每天重复' : `${ordered.replaceAll('、', '')}重复`,
      count,
      available,
      limited,
      maxCount: limit,
      expected: true,
      skipHolidays,
    };
  }
  if (!dates.length) return null;
  const sorted = [...dates].sort();
  const prefix = sorted.length > 1 ? `${sorted[0]} 至 ${sorted[sorted.length - 1]}` : sorted[0];
  return { title: '自由排课', prefix, count, available, limited, expected: true, skipHolidays };
}

export function getScheduleDates(repeat: ScheduleRepeat) {
  const { rule, onceDate, startDate, endDate, dates, weekdays, skipHolidays, maxCount } = repeat;
  const included = (date: string) => !skipHolidays || !demoHolidays.has(date.slice(5));
  if (rule === 'once') return onceDate && included(onceDate) ? [onceDate] : [];
  if (rule === 'custom') return dates.filter(included).sort();
  if (!startDate || !endDate || startDate > endDate) return [];
  if (!weekdays.length) return [];

  const result: string[] = [];
  for (let date = startDate; date <= endDate; date = shiftDays(date, 1)) {
    if (!included(date)) continue;
    const weekday = weekdayHeaders[(parseIso(date).getDay() + 6) % 7];
    if (weekdays.includes(weekday)) result.push(date);
  }
  // 「最多排课数量」只对按周排课生效：从起始日期往后数，超出的不再排出。
  // 自由排课是手点出来的日期，本身已经是最终结果；只排一次也就一节。
  return maxCount && maxCount > 0 ? result.slice(0, maxCount) : result;
}
