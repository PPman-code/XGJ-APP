export const weekdayHeaders = ['一', '二', '三', '四', '五', '六', '日'] as const;

export function parseIso(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toIso(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDays(iso: string, delta: number) {
  const date = parseIso(iso);
  date.setDate(date.getDate() + delta);
  return toIso(date);
}

export function shiftMonths(iso: string, delta: number) {
  const date = parseIso(iso);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + delta);
  const maxDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, maxDay));
  return toIso(date);
}

export function getMonday(iso: string) {
  const date = parseIso(iso);
  const weekday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - weekday);
  return toIso(date);
}

export function getWeekDays(iso: string) {
  const monday = parseIso(getMonday(iso));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      iso: toIso(d),
      day: d.getDate(),
      weekday: weekdayHeaders[i],
    };
  });
}

export function getMonthGrid(iso: string) {
  const date = parseIso(iso);
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const gridStart = new Date(year, month, 1 - startOffset);

  return Array.from({ length: totalCells }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return {
      iso: toIso(d),
      day: d.getDate(),
      inMonth: d.getMonth() === month,
    };
  });
}

export function formatMonthHeading(iso: string) {
  const d = parseIso(iso);
  return `${d.getFullYear()}年${d.getMonth() + 1}月`;
}

/**
 * 日期展示以完整 ISO（`2026-11-23`）为标准，只有宽度实在放不下时才退到这里：
 * 省略年份、保留连字符，输出 `11-23`。目前仅用于顶部周切换条。
 */
export function formatShortDate(iso: string) {
  return `${iso.slice(5, 7)}-${iso.slice(8, 10)}`;
}
