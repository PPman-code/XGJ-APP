import { useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { SheetActions, SheetSelectionList } from '../../../components/ui/SheetContent';
import { useToast } from '../../../components/ui/useToast';
import { courseDurationMinutes, shiftTime } from './course-time';
import { ScheduleTimeFields } from './ScheduleTimeFields';
import './schedule-time.css';

const DEFAULT_DURATION_MINUTES = 45;
const defaultTime: [string, string] = ['09:00', '09:45'];
const presetTimes: [string, string][] = [
  ['08:00', '09:00'],
  defaultTime,
  ['09:30', '10:30'],
  ['10:00', '11:00'],
  ['11:00', '12:00'],
  ['14:00', '15:00'],
  ['15:00', '16:30'],
  ['18:00', '19:00'],
];
const presetOptions = presetTimes.map(([start, end]) => ({
  value: `${start}–${end}`,
  label: `${start}–${end}`,
  // 时长是辅助信息，读屏的可访问名只保留时段本身。
  trailing: <span className="schedule-time-option-duration" aria-hidden="true">{courseDurationMinutes(start, end)} 分钟</span>,
}));
const CUSTOM_VALUE = '__custom__';

export function ScheduleTimeSummary({ value }: { value: readonly [string, string] }) {
  const [start, end] = value;
  return <span className="schedule-time-summary">
    <span>{start}–{end}</span> · <span>{courseDurationMinutes(start, end)} 分钟</span>
  </span>;
}

export function ScheduleTimeSheet({ value, stacked = false, onOpenChange, onConfirm }: {
  value: [string, string] | null;
  stacked?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (value: [string, string]) => void;
}) {
  const [custom, setCustom] = useState(false);
  const [timeDraft, setTimeDraft] = useState<[string, string]>(value ?? defaultTime);
  const { showToast } = useToast();
  const presetValue = value?.join('–') ?? '';
  const customSelected = presetValue !== '' && !presetOptions.some(option => option.value === presetValue);
  const options = [{ value: CUSTOM_VALUE, label: '自定义时段' }, ...presetOptions];

  function selectPreset(selected: string) {
    if (selected === CUSTOM_VALUE) {
      openCustom();
      return;
    }
    const index = presetOptions.findIndex(option => option.value === selected);
    if (index !== -1) onConfirm(presetTimes[index]);
  }

  function openCustom() {
    // 已有自定义时段就沿用；从预设或空值进来时，用「当前开始时间 + 45 分钟」当草稿。
    if (value && customSelected) {
      setTimeDraft(value);
    } else {
      const start = value?.[0] ?? defaultTime[0];
      setTimeDraft([start, shiftTime(start, DEFAULT_DURATION_MINUTES) ?? defaultTime[1]]);
    }
    setCustom(true);
  }

  function confirmCustom() {
    const [start, end] = timeDraft;
    if (!start || !end || start >= end) {
      showToast({ message: '请选择上课时长' });
      return;
    }
    onConfirm(timeDraft);
  }

  return <BottomSheet mode={custom ? 'editor' : 'selection'} stacked={stacked} open onOpenChange={onOpenChange}
    className="schedule-time-sheet"
    title={custom ? '自定义时段' : '上课时段'}
    onBack={custom ? () => setCustom(false) : undefined}
    footer={custom ? <SheetActions primary={{ label: '确定', onClick: confirmCustom }} /> : undefined}>
    {custom ? <ScheduleTimeFields value={timeDraft} onChange={setTimeDraft} /> : <>
      <SheetSelectionList label="上课时段" options={options} value={customSelected ? CUSTOM_VALUE : presetValue}
        onChange={selectPreset} onReselect={selectPreset} />
    </>}
  </BottomSheet>;
}
