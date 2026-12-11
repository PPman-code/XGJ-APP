import { useState, type RefObject } from 'react';
import { dateRangePresets, periodForRange, type DateRange, type DateRangePeriod, type DateRangePreset } from '../../lib/date-range';
import { BottomSheet } from './BottomSheet';
import { DateRangeFields } from './DateRangeFields';
import { SheetActions } from './SheetContent';

export interface DateRangePickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  today: string;
  value: DateRange;
  precision?: 'date' | 'month-day';
  presets?: readonly DateRangePreset[];
  showPresets?: boolean;
  labels?: readonly [string, string];
  onConfirm: (value: DateRange) => void;
  finalFocus?: RefObject<HTMLElement | null>;
  stacked?: boolean;
}

export function DateRangePickerSheet({
  open,
  onOpenChange,
  title = '选择日期区间',
  today,
  value,
  precision = 'date',
  presets,
  showPresets = true,
  labels,
  onConfirm,
  finalFocus,
  stacked,
}: DateRangePickerSheetProps) {
  const [draftState, setDraftState] = useState<{
    value: DateRange;
    period: DateRangePeriod | null;
    resetKey: number;
  } | null>(null);
  const [error, setError] = useState('');

  const draft = draftState?.value ?? value;
  const period = draftState ? draftState.period : periodForRange(value, today, presets);
  const resetKey = draftState?.resetKey ?? 0;

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDraftState(null);
      setError('');
    }
    onOpenChange(nextOpen);
  }

  function reset() {
    setDraftState(current => ({
      value: ['', ''],
      // 清空即回到「全部」，快捷时段里那一项保持高亮。
      period: (presets ?? dateRangePresets).includes('全部') ? '全部' : null,
      resetKey: (current?.resetKey ?? 0) + 1,
    }));
    setError('');
  }

  function confirm() {
    // 只选了一天就算单天：补成同一天，别留成没头没尾的开放区间。
    const [start, end] = draft;
    const next: DateRange = start && !end ? [start, start] : !start && end ? [end, end] : [start, end];
    if (next[0] && next[1] && next[0] > next[1]) {
      setError('开始日期不能晚于结束日期');
      return;
    }
    onConfirm(next);
    handleOpenChange(false);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      stacked={stacked}
      finalFocus={finalFocus}
      footer={<SheetActions secondary={{ label: '重置', onClick: reset }} primary={{ label: '确认', onClick: confirm }} />}
    >
      <DateRangeFields
        key={resetKey}
        today={today}
        precision={precision}
        presets={presets}
        showPresets={showPresets}
        labels={labels}
        fieldMode="calendar"
        mergedLabel="自定义起始日期"
        calendarTitle={title}
        period={period}
        value={draft}
        onChange={(nextPeriod, nextValue) => {
          setDraftState(current => ({
            value: nextValue,
            period: nextPeriod,
            resetKey: current?.resetKey ?? 0,
          }));
          setError('');
        }}
      />
      {error && <p className="prospect-error" role="alert">{error}</p>}
    </BottomSheet>
  );
}
