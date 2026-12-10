import { parseIso, shiftDays, weekdayHeaders } from './schedule-date';
import type { CourseTimeSlot } from './course-time';
import type { ClassType } from './class-choice-model';

export type ScheduleClass = {
  title: string;
  course: string;
  campus: string;
  students: readonly string[];
  head: string;
  instructor?: string;
  assistants?: readonly string[];
  /** 班级类型与结业状态，供班级弹层的筛选使用；不填按「常规班级、未结业」处理。 */
  type?: ClassType;
  graduated?: boolean;
};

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
  /** 批量排课用「预计排课」，单次用「排课」。 */
  expected: boolean;
  skipHolidays: boolean;
};

/** 把重复规则拆成「方式 + 区间 + 节数」，供字段值和弹层提示共用；数据不全时返回 null。 */
export function describeScheduleRepeat(repeat: ScheduleRepeat): ScheduleRepeatDescription | null {
  const { rule, onceDate, startDate, endDate, weekdays, dates, skipHolidays } = repeat;
  const count = getScheduleDates(repeat).length;
  if (rule === 'once') {
    if (!onceDate) return null;
    return { title: '只排一次', prefix: onceDate, count, expected: false, skipHolidays };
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
      expected: true,
      skipHolidays,
    };
  }
  if (!dates.length) return null;
  const sorted = [...dates].sort();
  const prefix = sorted.length > 1 ? `${sorted[0]} 至 ${sorted[sorted.length - 1]}` : sorted[0];
  return { title: '自由排课', prefix, count, expected: true, skipHolidays };
}

export function getScheduleDates({
  rule, onceDate, startDate, endDate, dates, weekdays, skipHolidays,
}: ScheduleRepeat) {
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
  return result;
}
