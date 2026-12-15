import { rangeForPreset, type DateRange, type DateRangePreset } from '../../../lib/date-range';
import { parseIso, shiftDays } from './schedule-date';

/** 临时调课候选课节：一节课就是一条可单选的「上课时间」。 */
export type TempTransferLesson = {
  id: string;
  className: string;
  course: string;
  date: string;
  start: string;
  end: string;
  room: string;
  progress: string;
  instructor: string;
  students: number;
  status: 'upcoming' | 'finished';
};

/** 时间区间直接复用业务组件「选择日期区间」的快捷时段，默认「本月」。 */
export const TRANSFER_DATE_PRESETS: readonly DateRangePreset[] = ['今天', '昨天', '本周', '最近7天', '最近30天', '本月'];

export function defaultTransferRange(today: string): DateRange {
  return rangeForPreset('本月', today);
}

export function inDateRange(date: string, [start, end]: DateRange): boolean {
  if (!start && !end) return true;
  if (!end) return date >= start;
  if (!start) return date <= end;
  return date >= start && date <= end;
}

const weekdayLabels = ['日', '一', '二', '三', '四', '五', '六'];

export function formatLessonDate(date: string, today: string): string {
  const d = parseIso(date);
  return `${d.getMonth() + 1}月${d.getDate()}日 周${weekdayLabels[d.getDay()]}${date === today ? ' · 今天' : ''}`;
}

function stableHash(text: string): number {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

const timeSlots = [
  ['09:00', '10:30'],
  ['10:45', '12:15'],
  ['14:00', '15:30'],
  ['16:00', '17:30'],
  ['18:30', '20:00'],
] as const;
const rooms = ['教室 01', '教室 02', '教室 03', '教室 05'];

/**
 * 一份稳定的模拟排课池：同一课程下的每个班级各排若干节，日期落在今天前后，
 * 老师 / 教室 / 人数 / 进度都按 id 哈希，刷新不会乱跳。
 */
export function createTempTransferLessons({ course, classes, instructors, today }: {
  course: string;
  classes: readonly string[];
  instructors: readonly string[];
  today: string;
}): TempTransferLesson[] {
  const lessons: TempTransferLesson[] = [];
  classes.forEach((className, classIndex) => {
    for (let index = 0; index < 20; index += 1) {
      const id = `${className}-${index}`;
      const hash = stableHash(id);
      // 14 节落在今天及本月后续几天（保证默认「本月 + 未上课」足够长可滚动），6 节落在今天之前供「已上课」筛选查看。
      const offset = index < 14 ? (classIndex + index) % 6 : -((index - 13) % 5 + 1);
      const date = shiftDays(today, offset);
      const slot = timeSlots[(hash + index) % timeSlots.length];
      lessons.push({
        id,
        className,
        course,
        date,
        start: slot[0],
        end: slot[1],
        room: rooms[(hash >>> 3) % rooms.length],
        progress: `第 ${((hash + index) % 12) + 1}/12 节`,
        instructor: instructors[(hash >>> 5) % instructors.length],
        students: 8 + (hash >>> 7) % 9,
        status: date < today ? 'finished' : 'upcoming',
      });
    }
  });
  return lessons.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
}

/** 上课冲突检查：同一天里时间段有交叠就算冲突。 */
export function timeConflicts(a: { date: string; start: string; end: string }, b: { date: string; start: string; end: string }): boolean {
  return a.date === b.date && a.start < b.end && b.start < a.end;
}
