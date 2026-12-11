import { timeOverlaps } from './course-time';
import type { PersonPickerAvailability } from './PersonPickerAvailability';

/**
 * 这个人在这节课的时段里有没有别的课。没排课就是空的，算空闲。
 * 单独一个文件：组件文件只导出组件，否则 fast refresh 会整页重挂。
 */
export function personHasConflict(availability: PersonPickerAvailability, identity: string) {
  const { slot, dates, schedules } = availability;
  const courseTimes = schedules.get(identity) ?? [];
  return courseTimes.some(course => (dates ? dates.has(course.date) : course.date === slot.date)
    && timeOverlaps(course.start, course.end, slot.start, slot.end));
}
