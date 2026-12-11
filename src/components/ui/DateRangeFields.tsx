import { useState } from 'react';
import { Button } from './Button';
import { Calendar } from './Calendar';
import { RangeEndpoints } from './RangeEndpoints';
import { WheelPicker } from './WheelPicker';
import { dateRangePresets, formatDateRange, rangeForPreset, type DateRange, type DateRangePeriod, type DateRangePreset } from '../../lib/date-range';
import './DateRangeFields.css';

interface Props {
  today: string;
  precision?: 'date' | 'month-day';
  presets?: readonly DateRangePreset[];
  showPresets?: boolean;
  labels?: readonly [string, string];
  period: DateRangePeriod | null;
  value: DateRange;
  onChange: (period: DateRangePeriod | null, value: DateRange) => void;
  /** wheel: 起止各一个滚轮字段；calendar: 合并成一个字段，点开用区间日历选。 */
  fieldMode?: 'wheel' | 'calendar';
  /** calendar 模式下那一个字段的标题。 */
  mergedLabel?: string;
  /** calendar 模式下弹出的日历标题。 */
  calendarTitle?: string;
}
const defaultLabels = ['开始日期', '结束日期'] as const;
/** 起止同一天时那一个字段的标题。 */
const singleDayLabel = '日期';
const pad = (value: number) => String(value).padStart(2, '0');
const shiftYears = (today: string, delta: number) => `${Number(today.slice(0, 4)) + delta}-${today.slice(5)}`;
// 区间文案统一走 formatDateRange，避免各页各写一套分隔符（`2026-11-16 至 2026-11-30`）。
const formatRange = ([start, end]: DateRange) => formatDateRange(start, end);

// Controlled fields only: each caller owns its draft, reset and confirmation semantics.
export function DateRangeFields({ today, period, value, onChange, presets = dateRangePresets, showPresets = true, labels = defaultLabels, precision = 'date', fieldMode = 'wheel', mergedLabel = '日期区间', calendarTitle = '选择日期区间' }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const monthDayOnly = precision === 'month-day';
  // 区间日历的草稿：点确定才写回，取消不影响外层已选值。
  const [calendarDraft, setCalendarDraft] = useState<string[] | null>(null);
  const activeIndex = active ?? 0;
  const [year, month, day] = (value[activeIndex] || today).split('-').map(Number);
  const baseYear = Number(today.slice(0, 4));
  const firstYear = Math.min(baseYear - 100, year);
  const lastYear = Math.max(baseYear + 100, year);
  const calendarYear = monthDayOnly ? 2000 : year;
  const days = new Date(Date.UTC(calendarYear, month, 0)).getUTCDate();
  const columns = [
    { key: 'year', label: '年', options: Array.from({ length: lastYear - firstYear + 1 }, (_, index) => ({ value: String(firstYear + index), label: `${firstYear + index}年` })) },
    { key: 'month', label: '月', options: Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), label: `${index + 1}月` })) },
    { key: 'day', label: '日', options: Array.from({ length: days }, (_, index) => ({ value: String(index + 1), label: `${index + 1}日` })) },
  ];
  const useCalendar = fieldMode === 'calendar' && !monthDayOnly;
  // 起止同一天就只摆一个日期字段，不要并排显示两个一样的日期。
  const singleDay = Boolean(value[0]) && value[0] === value[1];
  function displayDate(date: string) {
    return date ? monthDayOnly ? `${date.slice(5, 7)}月${date.slice(8, 10)}日` : date : '';
  }
  function updateDate(parts: string[]) {
    const [nextYear, nextMonth, nextDay] = (monthDayOnly ? ['2000', ...parts] : parts).map(Number);
    const clampedDay = Math.min(nextDay, new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate());
    const iso = `${nextYear}-${pad(nextMonth)}-${pad(clampedDay)}`;
    // 单天时改的就是「那一天」，两端一起走；否则只改当前聚焦的那一端。
    if (singleDay) {
      onChange('自定义', [iso, iso]);
      return;
    }
    const next: DateRange = [...value];
    next[activeIndex] = iso;
    onChange('自定义', next);
  }
  return <div className="date-range-fields">
    {!monthDayOnly && showPresets && <div className="date-range-options" role="group" aria-label="快捷时段">
      {presets.map(name => <Button key={name} className="sheet-choice-option" variant="soft" aria-pressed={period === name}
        onClick={() => {
          setActive(null);
          onChange(name, rangeForPreset(name, today));
        }}>{name}</Button>)}
    </div>}
    {useCalendar
      ? <RangeEndpoints labels={[mergedLabel]} values={[formatRange(value)]} active={null} icon="calendar"
        onSelect={() => setCalendarDraft([value[0], value[1]].filter(Boolean))} />
      : <RangeEndpoints labels={singleDay ? [singleDayLabel] : labels} values={singleDay ? [displayDate(value[0])] : [displayDate(value[0]), displayDate(value[1])]} active={active} icon="calendar"
        onSelect={index => {
          const nextActive = active === index ? null : index;
          setActive(nextActive);
          if (!value[index] && nextActive !== null) {
            const next: DateRange = [...value];
            next[index] = monthDayOnly ? `2000-${today.slice(5)}` : today;
            onChange('自定义', next);
          }
        }} />}
    {!useCalendar && active !== null && <WheelPicker label={`选择${(singleDay ? [singleDayLabel] : labels)[activeIndex]}`} columns={monthDayOnly ? columns.slice(1) : columns}
      value={monthDayOnly ? [String(month), String(day)] : [String(year), String(month), String(day)]} onChange={updateDate} />}
    {useCalendar && calendarDraft && <Calendar open stacked title={calendarTitle}
      onOpenChange={open => { if (!open) setCalendarDraft(null); }}
      mode="range"
      values={calendarDraft}
      onValuesChange={setCalendarDraft}
      onConfirm={() => {
        const [start = '', end = ''] = calendarDraft;
        // 只选了一天就是那一天，不要留成「X 起」这种没收口的区间。
        onChange('自定义', start && !end ? [start, start] : !start && end ? [end, end] : [start, end]);
        setCalendarDraft(null);
      }}
      minDate={shiftYears(today, -5)}
      maxDate={shiftYears(today, 5)}
      today={today} />}
  </div>;
}
