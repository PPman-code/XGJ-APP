import { timeOverlaps, type CourseTimeSlot } from './course-time';
import { parseIso } from './schedule-date';

export type PersonPickerAvailability = {
  slot: CourseTimeSlot;
  dates?: ReadonlySet<string>;
  schedules: ReadonlyMap<string, readonly CourseTimeSlot[]>;
};

export const scheduleAvailabilityHint = '选择上课时段后，自动显示忙闲';

const timeFormat = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' });

export function PersonAvailabilityTime({ availability }: { availability?: PersonPickerAvailability }) {
  if (!availability) return null;
  const { date, start, end } = availability.slot;
  const dateCount = availability.dates?.size ?? 1;
  return <p className="person-picker-availability-time">
    课节时段 {dateCount > 1 ? `共 ${dateCount} 天` : <time dateTime={date}>{timeFormat.format(parseIso(date))}</time>} {start}–{end}
  </p>;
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
  const { slot, dates, schedules } = availability;
  const courseTimes = schedules.get(identity);
  if (!courseTimes) return null;
  const conflict = courseTimes.some(course => (dates ? dates.has(course.date) : course.date === slot.date)
    && timeOverlaps(course.start, course.end, slot.start, slot.end));
  return <span className="person-picker-availability-status" data-conflict={conflict || undefined}>
    <span className="person-picker-availability-dot" aria-hidden="true" />
    {conflict ? '冲突' : '空闲'}
  </span>;
}
