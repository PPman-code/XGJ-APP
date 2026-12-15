import { timeOverlaps } from './course-time';

/** 「课表显示方式」的值与默认值：组件、课表页和示例页共用这一份。
 *  单独成文件，免得和组件同文件时被 react-refresh 规则拦下。 */

export type WeekLayout = 'period' | 'range';
/** 「按时间范围」里的一段分组；id 只用来在草稿里认行。 */
export type WeekRange = { id: string; start: string; end: string };
export type ScheduleDisplayValue = { layout: WeekLayout; ranges: readonly WeekRange[] };

/** 「课表显示方式」的默认值：按时段（上午 / 下午 / 晚上固定三段）。 */
export const defaultWeekRanges: readonly WeekRange[] = [
  { id: 'morning', start: '08:00', end: '12:00' },
  { id: 'afternoon', start: '12:00', end: '18:00' },
  { id: 'evening', start: '18:00', end: '21:00' },
];

/** 查老师忙闲的默认查询时段。 */
export const defaultBusyRanges: readonly WeekRange[] = [
  { id: 'slot-1', start: '08:00', end: '10:00' },
  { id: 'slot-2', start: '10:00', end: '14:00' },
];

export function rangeConflictAt(ranges: readonly WeekRange[], index: number) {
  const current = ranges[index];
  for (let i = 0; i < ranges.length; i += 1) {
    if (i === index) continue;
    const other = ranges[i];
    if (current.start === other.start && current.end === other.end) {
      return `第 ${index + 1} 段与第 ${i + 1} 段时间段重复`;
    }
    if (timeOverlaps(current.start, current.end, other.start, other.end)) {
      return `第 ${index + 1} 段与第 ${i + 1} 段（${other.start}–${other.end}）时间重叠`;
    }
  }
  return null;
}

export function firstRangeConflict(ranges: readonly WeekRange[]) {
  for (let i = 0; i < ranges.length; i += 1) {
    const conflict = rangeConflictAt(ranges, i);
    if (conflict) return conflict;
  }
  return null;
}
