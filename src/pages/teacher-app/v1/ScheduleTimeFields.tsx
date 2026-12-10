import { useMemo, useState } from 'react';
import { RangeEndpoints } from '../../../components/ui/RangeEndpoints';
import { WheelPicker, type WheelColumn } from '../../../components/ui/WheelPicker';
import { courseDurationMinutes, shiftTime } from './course-time';

const LAST_MINUTE_OF_DAY = 23 * 60 + 59;
const labels = ['开始时间', '时长', '结束时间'] as const;
const startColumns = [
  { key: 'hour', label: '小时', options: range(0, 23, '时') },
  { key: 'minute', label: '分钟', options: range(0, 59, '分') },
];

function range(from: number, to: number, unit: string, disabled?: (value: number) => boolean) {
  return Array.from({ length: to - from + 1 }, (_, index) => {
    const value = pad(from + index);
    return { value, label: `${value}${unit}`, disabled: disabled?.(from + index) };
  });
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

/**
 * 时长滚轮：左列小时、右列分钟，分钟逐分可选，不跳段。
 * 上限是「开始时间到当天最后一分钟」，落在最后一个小时时把排不下的分钟置灰。
 */
function durationColumns(available: number, hour: number): WheelColumn[] {
  const maxHour = Math.floor(available / 60);
  const lastMinute = available % 60;
  return [
    { key: 'hour', label: '小时', options: range(0, maxHour, '时') },
    { key: 'minute', label: '分钟', options: range(0, 59, '分', minute => hour >= maxHour && minute > lastMinute) },
  ];
}

/** 上课时间按「开始时间 + 时长」录入，结束时间由时长推导，不单独选择。 */
export function ScheduleTimeFields({ value, onChange }: {
  value: [string, string];
  onChange: (time: [string, string]) => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [start, end] = value;
  const duration = courseDurationMinutes(start, end);
  const available = availableMinutes(start);
  // 草稿时长超出上限时按上限显示，避免滚轮落不到任何一项。
  const draftDuration = Math.min(available, Math.max(0, duration));
  const draftHour = Math.floor(draftDuration / 60);
  // 选项只在「可用时长」或「小时」变化时重建：分钟内滚动期间保持同一个数组，滚轮不会被重置。
  const columns = useMemo(() => durationColumns(available, draftHour), [available, draftHour]);
  // 改开始时间时沿用原时长；放不下就退到当天还装得下的最大时长。
  const nextEnd = (nextStart: string, minutes: number) =>
    shiftTime(nextStart, minutes) ?? shiftTime(nextStart, availableMinutes(nextStart)) ?? '23:59';

  return <div className="date-range-fields schedule-time-fields">
    <RangeEndpoints labels={labels} values={[start, `${duration} 分钟`, end]} active={active}
      icon="clock-circle" readonlyIndexes={[2]}
      onSelect={index => setActive(active === index ? null : index)} />
    {active === 0 && <WheelPicker label="选择开始时间" columns={startColumns}
      value={start.split(':')} onChange={parts => {
        const nextStart = parts.join(':');
        onChange([nextStart, nextEnd(nextStart, duration)]);
      }} />}
    {active === 1 && <WheelPicker label="选择时长" columns={columns}
      // 取值要和滚轮选项一样补零，否则滚轮找不到当前项、默认停在第一行。
      value={[pad(draftHour), pad(draftDuration % 60)]}
      onChange={parts => {
        // 0 小时 0 分不是有效时长：顶到 1 分钟，而不是吞掉这次选择让滚轮回弹。
        const minutes = Math.max(1, Number(parts[0]) * 60 + Number(parts[1]));
        onChange([start, nextEnd(start, Math.min(minutes, availableMinutes(start)))]);
      }} />}
  </div>;
}

/** 给定开始时间，当天还能排下的最长时长。 */
function availableMinutes(start: string) {
  return Math.max(0, LAST_MINUTE_OF_DAY - minutesOfDay(start));
}

function minutesOfDay(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}
