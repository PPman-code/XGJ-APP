import { useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Icon } from '../../../components/ui/Icon';
import { SheetActions, SheetChoiceGroup } from '../../../components/ui/SheetContent';
import { WheelPicker, type WheelColumn } from '../../../components/ui/WheelPicker';
import { useToast } from '../../../components/ui/useToast';
import { shiftTime, timeOverlaps } from './course-time';
import type { ScheduleDisplayValue, WeekLayout, WeekRange } from './schedule-display-model';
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

/** 分段之间不允许重复或交叉：周课表按开始时间归列，重叠会让同一节课进两列。 */
function rangeConflictAt(ranges: readonly WeekRange[], index: number) {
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

function firstRangeConflict(ranges: readonly WeekRange[]) {
  for (let i = 0; i < ranges.length; i += 1) {
    const conflict = rangeConflictAt(ranges, i);
    if (conflict) return conflict;
  }
  return null;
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
  // 时间范围单独弹一层滚轮：记着正在改哪一段，以及这一层里的起止草稿。
  const [rangePickerId, setRangePickerId] = useState<string | null>(null);
  const [rangeDraft, setRangeDraft] = useState<WeekRange | null>(null);
  // 新加的区间拿个不重号的 id：用序号而不是时间戳，免得同一毫秒连点两次撞上。
  const rangeIdRef = useRef(0);
  const { showToast } = useToast();

  // 分段重复 / 交叉时不给确定：两个弹层都当场把冲突报出来。
  const draftConflict = firstRangeConflict(draftRanges);
  const pickerRanges = rangeDraft && rangePickerId
    ? draftRanges.map(range => (range.id === rangePickerId ? rangeDraft : range))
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
    // 重叠 / 重复在确定的那一刻用轻提示说一声，弹层留着让人继续改；
    // 只有主动取消（或 × / 点遮罩）才走 closeRangePicker 丢草稿、恢复原来的数据。
    if (pickerConflict) {
      showToast({ message: pickerConflict });
      return;
    }
    updateWeekRange(rangePickerId, rangeDraft);
    closeRangePicker();
  }

  /** 一段区间最短也要留一小时：起点顶过终点时，把终点往前推，而不是让区间倒挂或者空掉。 */
  function fitRange(range: WeekRange): WeekRange {
    if (range.start < range.end) return range;
    // 起点已是当天最后一分钟：没有往后推的余地，往回退一小时。
    if (!shiftTime(range.start, 1)) return { ...range, start: '23:00', end: '23:59' };
    return { ...range, end: shiftTime(range.start, 60) ?? '23:59' };
  }

  function updateWeekRange(id: string, patch: Partial<Pick<WeekRange, 'start' | 'end'>>) {
    setDraftRanges(current => current.map(range => (range.id === id
      ? fitRange({ ...range, ...patch })
      : range)));
  }

  function removeWeekRange(id: string) {
    // 只剩一段时不给删：分组总得有一个，删空就没法看了。
    setDraftRanges(current => (current.length > 1 ? current.filter(range => range.id !== id) : current));
  }

  function addWeekRange() {
    const last = draftRanges[draftRanges.length - 1];
    if (last && last.end >= '23:59') {
      showToast({ message: '当天已排满，无法再添加范围' });
      return;
    }
    // 新的一段接在上一段结束处，默认两小时；接不上（已经到 23:59）就退到当天最后一分钟。
    const start = last ? last.end : '08:00';
    const end = shiftTime(start, 120) ?? '23:59';
    rangeIdRef.current += 1;
    const id = `range-${rangeIdRef.current}`;
    setDraftRanges(current => [...current, { id, start, end }]);
  }

  return <>
    {/* 两个平铺选项，默认「按时段」（上午 / 下午 / 晚上固定三段）。
        选「按时间范围」才把可以增减的区间摆出来；弹层里改的都是草稿，点「确定」才写回周课表。 */}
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
      {draftLayout === 'range' && <section className="schedule-range-editor" aria-label="时间范围">
        <ul className="schedule-range-list">
          {draftRanges.map((range, index) => (
            <li key={range.id} className="schedule-range-row">
              <button type="button" className="schedule-range-remove" aria-label={`删除第 ${index + 1} 段 ${range.start}–${range.end}`}
                disabled={draftRanges.length === 1} onClick={() => removeWeekRange(range.id)}>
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
          {/* 和上面删除按钮共用同一个 28px 图标列：圆加号与圆减号对齐，文字与区间框对齐。 */}
          <span className="schedule-range-add-icon"><Icon name="plus-circle-fill" size="md" /></span>添加范围
        </button>
      </section>}
    </BottomSheet>

    {/* 时间范围单独弹一层：滚轮不塞在区间列表里，四列「时 / 分 – 时 / 分」一次调完，
        也有自己的取消 / 确定，点确定才写回上面那层的草稿。 */}
    <BottomSheet
      open={rangePickerId !== null}
      onOpenChange={next => { if (!next) closeRangePicker(); }}
      title="选择时间范围"
      stacked
      footer={<SheetActions
        secondary={{ label: '取消', onClick: closeRangePicker }}
        primary={{ label: '确定', onClick: confirmRangePicker }}
      />}
    >
      {rangeDraft && <div className="schedule-range-picker">
        <WheelPicker
          label="选择时间范围"
          columns={rangeWheelColumns}
          value={[...rangeDraft.start.split(':'), ...rangeDraft.end.split(':')]}
          onChange={([startHour, startMinute, endHour, endMinute]) => {
            setRangeDraft(fitRange({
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
