import { personHasConflict } from './person-conflict';
import { parseIso } from './schedule-date';
import type { CourseTimeSlot } from './course-time';

export type PersonPickerAvailability = {
  slot: CourseTimeSlot;
  dates?: ReadonlySet<string>;
  schedules: ReadonlyMap<string, readonly CourseTimeSlot[]>;
};

export const scheduleAvailabilityHint = '选择上课时段后，自动显示忙闲';

const timeFormat = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' });

/**
 * 「课节时段 12月9日 14:00–15:00」这句本身，不给外层标签：
 * 选择老师页把它放在导航标题下面（<p>），选择教室弹层放在标题下面的描述位（<span>）。
 */
export function AvailabilityTimeText({ availability }: { availability: PersonPickerAvailability }) {
  const { date, start, end } = availability.slot;
  const dateCount = availability.dates?.size ?? 1;
  return <>
    课节时段 {dateCount > 1 ? `共 ${dateCount} 天` : <time dateTime={date}>{timeFormat.format(parseIso(date))}</time>} {start}–{end}
  </>;
}

export function PersonAvailabilityTime({ availability }: { availability?: PersonPickerAvailability }) {
  if (!availability) return null;
  return <p className="person-picker-availability-time"><AvailabilityTimeText availability={availability} /></p>;
}

export function PersonPickerTitle({ title, availability, showTimeHint = false }: {
  title: string;
  availability?: PersonPickerAvailability;
  showTimeHint?: boolean;
}) {
  if (!availability && !showTimeHint) return <strong className="app-page-title">{title}</strong>;
  return <div className="person-picker-nav-title">
    <strong className="app-page-title">{title}</strong>
    {availability ? <PersonAvailabilityTime availability={availability} />
      : <p className="person-picker-availability-time">{scheduleAvailabilityHint}</p>}
  </div>;
}

export function PersonAvailabilityStatus({ availability, identity }: { availability: PersonPickerAvailability; identity: string }) {
  // 查不到这个人的排课就是没课：这个时段空着，能排。只有「有课且时段撞上」才叫冲突。
  const conflict = personHasConflict(availability, identity);
  return <span className="person-picker-availability-status" data-conflict={conflict || undefined}>
    <span className="person-picker-availability-dot" aria-hidden="true" />
    {conflict ? '冲突' : '空闲'}
  </span>;
}
