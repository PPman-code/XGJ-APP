export type DateRange = [string, string];
export type DateRangePreset = '全部' | '今天' | '昨天' | '本周' | '最近7天' | '最近30天' | '本月' | '上月';
export type DateRangePeriod = DateRangePreset | '自定义';
/** 快捷时段：第一项「全部」表示不限定日期、即清空区间，也是没有选值时的默认高亮项。 */
export const dateRangePresets: DateRangePreset[] = ['全部', '今天', '昨天', '本周', '最近7天', '最近30天', '本月', '上月'];

/** Calendar-only arithmetic; callers provide their own local ISO day. */
export function rangeForPreset(period: DateRangePreset, today: string): DateRange {
  const [year, month, day] = today.split('-').map(Number);
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  const daysAgo = (days: number) => iso(new Date(Date.UTC(year, month - 1, day - days)));
  if (period === '全部') return ['', ''];
  if (period === '今天') return [today, today];
  if (period === '昨天') return [daysAgo(1), daysAgo(1)];
  if (period === '本周') { const offset = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7; return [daysAgo(offset), today]; }
  if (period === '最近7天') return [daysAgo(6), today];
  if (period === '最近30天') return [daysAgo(29), today];
  if (period === '本月') return [`${today.slice(0, 8)}01`, today];
  return [iso(new Date(Date.UTC(year, month - 2, 1))), iso(new Date(Date.UTC(year, month - 1, 0)))];
}

export function periodForRange(value: DateRange, today: string, presets: readonly DateRangePreset[] = dateRangePresets): DateRangePeriod | null {
  if (!value[0] && !value[1]) return presets.includes('全部') ? '全部' : null;
  return presets.find(period => {
    const range = rangeForPreset(period, today);
    return range[0] === value[0] && range[1] === value[1];
  }) ?? '自定义';
}

/** 区间日期的统一展示：`2026-11-16 至 2026-11-30`；同一天就是那一天；只有一端时是「X 起」「截至 X」。 */
export function formatDateRange(start: string, end: string): string {
  if (!start && !end) return '';
  if (!end) return `${start} 起`;
  if (!start) return `截至 ${end}`;
  // 起止同一天：就是一个日子，不要写成「X 至 X」。
  if (start === end) return start;
  return `${start} 至 ${end}`;
}

export function dateRangeLabel([start, end]: DateRange): string {
  if (!start && !end) return '全部';
  return formatDateRange(start, end);
}
