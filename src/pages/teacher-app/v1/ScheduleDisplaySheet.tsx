import { useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Icon } from '../../../components/ui/Icon';
import { SheetActions, SheetChoiceGroup } from '../../../components/ui/SheetContent';
import { WheelPicker, type WheelColumn } from '../../../components/ui/WheelPicker';
import { useToast } from '../../../components/ui/useToast';
import { shiftTime } from './course-time';
import { firstRangeConflict, rangeConflictAt, type ScheduleDisplayValue, type WeekLayout, type WeekRange } from './schedule-display-model';
import './schedule-display.css';

// 一段区间合成一行，点开弹出一组并排滚轮：开始时分 - 结束时分，四列一次调完。
const hours = Array.from({ length: 24 }, (_, hour) => {
  const value = String(hour).padStart(2, '0');
  return { value, label: `${value}时` };
});
const minutes = Array.from({ length: 60 }, (_, minute) => {
  const value = String(minute).padStart(2, '0');
  return { value, label: `${value}分` };
});
const rangeWheelColumns: WheelColumn[] = [
  { key: 'startHour', label: '开始小时', options: hours },
  { key: 'startMinute', label: '开始分钟', options: minutes },
  { key: 'endHour', label: '结束小时', options: hours },
  { key: 'endMinute', label: '结束分钟', options: minutes },
];

/** 一段区间最短也要留一小时：起点顶过终点时，把终点往前推，而不是让区间倒挂或者空掉。 */
function fitWeekRange(range: WeekRange): WeekRange {
  if (range.start < range.end) return range;
  if (!shiftTime(range.start, 1)) return { ...range, start: '23:00', end: '23:59' };
  return { ...range, end: shiftTime(range.start, 60) ?? '23:59' };
}

/** 可增减的时间范围列表 + 堆叠滚轮选时弹层，课表显示方式与查老师忙闲共用。 */
export function TimeRangeList({ ranges, onChange, showCancel = true }: {
  ranges: WeekRange[];
  onChange: (next: WeekRange[]) => void;
  showCancel?: boolean;
}) {
  const [rangePickerId, setRangePickerId] = useState<string | null>(null);
  const [rangeDraft, setRangeDraft] = useState<WeekRange | null>(null);
  const rangeIdRef = useRef(0);
  const { showToast } = useToast();

  const pickerRanges = rangeDraft && rangePickerId
    ? ranges.map(range => (range.id === rangePickerId ? rangeDraft : range))
    : null;
  const pickerIndex = pickerRanges?.findIndex(range => range.id === rangePickerId) ?? -1;
  const pickerConflict = pickerRanges && pickerIndex >= 0 ? rangeConflictAt(pickerRanges, pickerIndex) : null;

  function openRangePicker(range: WeekRange) {
    setRangePickerId(range.id);
    setRangeDraft({ ...range });
  }

  function closeRangePicker() {
    setRangePickerId(null);
    setRangeDraft(null);
  }

  function confirmRangePicker() {
    if (!rangePickerId || !rangeDraft) return;
    if (pickerConflict) {
      showToast({ message: pickerConflict });
      return;
    }
    onChange(ranges.map(range => (range.id === rangePickerId ? fitWeekRange(rangeDraft) : range)));
    closeRangePicker();
  }

  function removeWeekRange(id: string) {
    if (ranges.length <= 1) return;
    onChange(ranges.filter(range => range.id !== id));
  }

  function addWeekRange() {
    const last = ranges[ranges.length - 1];
    if (last && last.end >= '23:59') {
      showToast({ message: '当天已排满，无法再添加范围' });
      return;
    }
    const start = last ? last.end : '08:00';
    const end = shiftTime(start, 120) ?? '23:59';
    rangeIdRef.current += 1;
    onChange([...ranges, { id: `range-${rangeIdRef.current}`, start, end }]);
  }

  return <>
    <section className="schedule-range-editor" aria-label="时间范围">
      <ul className="schedule-range-list">
        {ranges.map((range, index) => (
          <li key={range.id} className="schedule-range-row">
            <button type="button" className="schedule-range-remove" aria-label={`删除第 ${index + 1} 段 ${range.start}–${range.end}`}
              disabled={ranges.length === 1} onClick={() => removeWeekRange(range.id)}>
              <Icon name="minus-circle-fill" size="md" />
            </button>
            <button type="button" className="schedule-range-field" aria-haspopup="dialog"
              aria-expanded={rangePickerId === range.id}
              aria-label={`第 ${index + 1} 段时间范围 ${range.start}–${range.end}`}
              onClick={() => openRangePicker(range)}>
              <span className="schedule-range-start">{range.start}</span>
              <span className="schedule-range-dash" aria-hidden="true">–</span>
              <span className="schedule-range-end">{range.end}</span>
              <Icon name="clock-circle" size="sm" className="schedule-range-clock" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="schedule-range-add" onClick={addWeekRange}>
        <span className="schedule-range-add-icon"><Icon name="plus-circle-fill" size="md" /></span>添加范围
      </button>
    </section>

    <BottomSheet
      open={rangePickerId !== null}
      onOpenChange={next => { if (!next) closeRangePicker(); }}
      title="选择时间范围"
      stacked
      footer={<SheetActions
        secondary={showCancel ? { label: '取消', onClick: closeRangePicker } : undefined}
        primary={{ label: '确定', onClick: confirmRangePicker }}
      />}
    >
      {rangeDraft && <div className="schedule-range-picker">
        <WheelPicker
          label="选择时间范围"
          columns={rangeWheelColumns}
          value={[...rangeDraft.start.split(':'), ...rangeDraft.end.split(':')]}
          onChange={([startHour, startMinute, endHour, endMinute]) => {
            setRangeDraft(fitWeekRange({
              ...rangeDraft,
              start: `${startHour}:${startMinute}`,
              end: `${endHour}:${endMinute}`,
            }));
          }}
        />
      </div>}
    </BottomSheet>
  </>;
}

/** 列表行里给一眼看出当前用的是哪种显示方式。 */
export function ScheduleDisplaySummary({ value }: { value: ScheduleDisplayValue }) {
  return <span>{value.layout === 'period' ? '按时段' : `按时间范围 · ${value.ranges.length} 段`}</span>;
}

/**
 * 「课表显示方式」业务组件：按时段 / 按时间范围，后者可自行增减区间。
 * 弹层里改的都是草稿，点「确定」才通过 onConfirm 写回；直接关掉不影响调用方。
 * 和 ScheduleTimeSheet 一样由调用方条件渲染，所以自身恒 open。
 */
export function ScheduleDisplaySheet({ value, onOpenChange, onConfirm }: {
  value: ScheduleDisplayValue;
  onOpenChange: (open: boolean) => void;
  onConfirm: (value: ScheduleDisplayValue) => void;
}) {
  const [draftLayout, setDraftLayout] = useState<WeekLayout>(value.layout);
  const [draftRanges, setDraftRanges] = useState<WeekRange[]>(() => value.ranges.map(range => ({ ...range })));

  // 分段重复 / 交叉时不给确定。
  const draftConflict = firstRangeConflict(draftRanges);

  return (
    <BottomSheet
      open
      onOpenChange={onOpenChange}
      title="课表显示方式"
      footer={<SheetActions primary={{
        label: '确定',
        disabled: Boolean(draftConflict),
        onClick: () => onConfirm({ layout: draftLayout, ranges: draftRanges }),
      }} />}
    >
      <SheetChoiceGroup
        label="展示方式"
        hideLabel
        options={[
          { value: 'period', label: '按时段' },
          { value: 'range', label: '按时间范围' },
        ]}
        value={[draftLayout]}
        onToggle={next => setDraftLayout(next as WeekLayout)}
        hint={draftLayout === 'period'
          ? '上午 / 下午 / 晚上三段，固定分组'
          : `按下面设置的 ${draftRanges.length} 段分组，可自行增减`}
      />
      {draftLayout === 'range' && <TimeRangeList ranges={draftRanges} onChange={setDraftRanges} />}
    </BottomSheet>
  );
}
