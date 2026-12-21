import { parseIso, shiftDays, weekdayHeaders } from './schedule-date';
import { timeOverlaps, type CourseTimeSlot } from './course-time';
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
  /** 排课对应的课程名；冲突卡片里单列一行「课程」，演示数据可能没有。 */
  course?: string;
  /** 这条已有排课的上课状态（未上课 / 已上课 / 已取消），冲突卡片里单列一行「状态」。 */
  status?: string;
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

/** 冲突原因：逐条比对已有排课，同一条数据可能同时撞上多项；对应行右侧标「冲突」。 */
export type ScheduleConflictReason = '班级' | '教室' | '任课老师' | '助教';

/**
 * 一条冲突数据（弹层里一张卡片）：已有排课标「排课」，磨课 / 公开课这类日程标「日程」。
 * 卡片按老系统那条数据的字段铺开，`conflictFields` 里有的字段在行尾标「冲突」。
 */
export type ScheduleConflictCard = {
  kind: '排课' | '日程';
  /** 卡片标题：排课是班级名，日程是日程名（如「磨课」）。 */
  title: string;
  date: string;
  start: string;
  end: string;
  campus: string;
  /** 排课才有教室；线上课写「线上课」。 */
  room?: string;
  instructor?: string;
  assistants?: readonly string[];
  /** 班级名：和当前排的班级相同就算「班级」冲突。 */
  group?: string;
  course?: string;
  status?: string;
  conflictFields: readonly ScheduleConflictReason[];
};

/** 保存前检查：逐条已有排课比对班级、教室、老师，返回与本次排课存在冲突的数据。 */
export function collectScheduleConflicts(
  submission: Pick<ScheduleSubmission, 'group' | 'room' | 'online' | 'instructor' | 'assistants'>,
  slots: readonly CourseTimeSlot[],
  bookings: readonly ScheduleBookings[],
): ScheduleConflictCard[] {
  return bookings.flatMap(booking => {
    const overlaps = slots.some(slot => booking.date === slot.date && timeOverlaps(booking.start, booking.end, slot.start, slot.end));
    if (!overlaps) return [];
    const reasons: ScheduleConflictReason[] = [];
    if (booking.title === submission.group.title) reasons.push('班级');
    if (!booking.online && !submission.online && booking.campus === submission.group.campus && booking.room === submission.room) reasons.push('教室');
    const bookingTeachers = [booking.instructor, ...booking.assistants];
    // 新排课的任课老师 / 助教只要在这条数据里任教（不论当时是任课还是助教）就算与授课人员冲突。
    if (submission.instructor && bookingTeachers.includes(submission.instructor)) reasons.push('任课老师');
    if (submission.assistants.some(name => bookingTeachers.includes(name))) reasons.push('助教');
    if (!reasons.length) return [];
    return [{
      kind: '排课' as const,
      title: booking.title,
      date: booking.date,
      start: booking.start,
      end: booking.end,
      campus: booking.campus,
      room: booking.online ? '线上课' : booking.room,
      instructor: booking.instructor,
      assistants: booking.assistants,
      group: booking.title,
      course: booking.course,
      status: booking.status,
      conflictFields: reasons,
    }];
  });
}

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
