import { Calendar } from '../../../components/ui/Calendar';
import { getWeekDays } from './schedule-date';

/** 选择周沿用公共日历组件（Calendar 的 week 模式）：上下滑动切换月份，点任意一天即选中整周。 */
export function WeekPickerSheet({
  open,
  onOpenChange,
  draft,
  onDraftChange,
  onConfirm,
  today,
  title = '选择周',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: string;
  onDraftChange: (iso: string) => void;
  onConfirm: () => void;
  today: string;
  title?: string;
}) {
  return (
    <Calendar
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      mode="week"
      initialMonth={draft}
      values={getWeekDays(draft).map(day => day.iso)}
      onValuesChange={dates => {
        const monday = dates[0];
        if (monday) onDraftChange(monday);
      }}
      onConfirm={onConfirm}
      minDate={MIN_DATE}
      today={today}
    />
  );
}

/** 周选择不受业务日期范围限制，只留一个足够早的下界让日历能一直往前翻。 */
const MIN_DATE = '2000-01-01';
