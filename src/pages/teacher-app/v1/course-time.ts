export type CourseTimeSlot = { date: string; start: string; end: string };

export function timeOverlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart < bEnd && bStart < aEnd;
}

function minutesOfDay(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

export function courseDurationMinutes(start: string, end: string) {
  return minutesOfDay(end) - minutesOfDay(start);
}

const LAST_MINUTE_OF_DAY = 23 * 60 + 59;

/** 同日按分钟偏移；超出当天返回 null，由调用方决定禁用或截断。 */
export function shiftTime(start: string, minutes: number) {
  if (!start || minutes <= 0) return null;
  const total = minutesOfDay(start) + minutes;
  if (total > LAST_MINUTE_OF_DAY) return null;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

// 首页预览使用固定时间，让时间轴和示例课次保持一致。
export const workbenchPreviewTime = '10:45';
