import { useEffect, useRef, useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { CellGroup } from './Cell';
import { Icon } from './Icon';
import { SheetActions } from './SheetContent';
import { formatDateRange } from '../../lib/date-range';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  value?: string;
  onChange?: (date: string) => void;
  multiple?: boolean;
  /** week: 点任意一天即选中该天所在的整周；range: 点两次选起止日期。两者都用 values 提交。 */
  mode?: 'day' | 'week' | 'range';
  values?: readonly string[];
  onValuesChange?: (dates: string[]) => void;
  onConfirm: () => void;
  minDate: string;
  maxDate?: string;
  today: string;
  stacked?: boolean;
  onPending?: () => void;
  /** 首次打开时聚焦的月份（ISO 日期），不传则取 value 所在月，都没有时定位到今天所在月。 */
  initialMonth?: string;
  /** 单选场景点一天就提交并关闭，不渲染底部操作栏。 */
  confirmOnSelect?: boolean;
  /** 需要打点的日期（ISO）：日期数字下面显示一个品牌色小圆点，用来标出「这天有课」。 */
  markedDates?: readonly string[];
}
const pad = (value: number) => String(value).padStart(2, '0');
const monthNumber = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;

/** 某天所在的整周（周一至周日），升序。 */
function weekRange(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const monday = new Date(year, month - 1, day);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const next = new Date(monday);
    next.setDate(monday.getDate() + index);
    return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
  });
}

/** Candidate single- or multi-date calendar. The caller owns the selection draft and commits it. */
export function Calendar(props: Props) {
  const [selectedSheetOpen, setSelectedSheetOpen] = useState(false);
  const selectedCountButton = useRef<HTMLButtonElement>(null);
  const weekMode = props.mode === 'week';
  const rangeMode = props.mode === 'range';
  // 周选择、区间选择与多选一样用 values 高亮。
  const valuesMode = props.multiple || weekMode || rangeMode;
  const selectedDates = valuesMode ? [...(props.values ?? [])].sort() : [];
  // 周/区间这两种「选一段」的场景在确定按钮左侧点明已选区间：周给整周起止，区间给已选的起止（只选了头一天就标「起」）。
  const selectionNote = weekMode
    ? selectedDates.length === 7 ? formatDateRange(selectedDates[0], selectedDates[6]) : ''
    : rangeMode
      ? selectedDates.length > 1 ? formatDateRange(selectedDates[0], selectedDates[1])
        : selectedDates.length === 1 ? formatDateRange(selectedDates[0], '') : ''
      : undefined;

  // Remount the content on each opening so scrolling and the month window start at the current draft.
  return <>
    <BottomSheet open={props.open} onOpenChange={open => { if (!open) setSelectedSheetOpen(false); props.onOpenChange(open); }}
      title={props.title} className="calendar-sheet" stacked={props.stacked}
      footer={props.confirmOnSelect ? undefined : valuesMode && !props.multiple ? (
        <SheetActions
          note={<span aria-live="polite">{selectionNote}</span>}
          primary={{ label: '确定', onClick: () => { props.onConfirm(); props.onOpenChange(false); } }}
        />
      ) : props.multiple ? (
        <div className="calendar-multi-footer">
          <button
            ref={selectedCountButton}
            type="button"
            className="calendar-multi-count"
            disabled={selectedDates.length === 0}
            aria-haspopup="dialog"
            aria-expanded={selectedSheetOpen}
            onClick={() => setSelectedSheetOpen(true)}
          >
            <span>已选 {selectedDates.length} 天</span>
            <Icon name={selectedSheetOpen ? 'down' : 'up'} size="sm" />
          </button>
          <div className="calendar-multi-actions">
            <Button variant="soft" onClick={() => props.onOpenChange(false)}>取消</Button>
            <Button onClick={() => { props.onConfirm(); props.onOpenChange(false); }}>确定</Button>
          </div>
        </div>
      ) : (
        <SheetActions secondary={props.onPending ? { label: '待定', onClick: () => { props.onPending?.(); props.onOpenChange(false); } } : undefined}
          primary={{ label: '确定', onClick: () => { props.onConfirm(); props.onOpenChange(false); } }} />
      )}>
      {props.open && <CalendarMonths focusMonth={props.initialMonth ? monthNumber(props.initialMonth) : undefined} {...props} />}
    </BottomSheet>
    {props.multiple && (
      <BottomSheet
        open={props.open && selectedSheetOpen}
        onOpenChange={setSelectedSheetOpen}
        title={`已选日期（${selectedDates.length} 天）`}
        stacked
        finalFocus={selectedCountButton}
      >
        <div className="calendar-selected-list" aria-label="已选日期列表">
          <CellGroup variant="block">
            {selectedDates.map(date => (
              <div key={date} className="calendar-selected-row field-divider">
                <span>{date}</span>
                <button
                  type="button"
                  className="calendar-selected-remove touch-target"
                  aria-label={`移除 ${date}`}
                  onClick={() => {
                    const next = selectedDates.filter(item => item !== date);
                    props.onValuesChange?.(next);
                    if (next.length === 0) setSelectedSheetOpen(false);
                  }}
                >
                  <Icon name="close-circle-fill" size="md" />
                </button>
              </div>
            ))}
          </CellGroup>
        </div>
      </BottomSheet>
    )}
  </>;
}
function CalendarMonths({ value, onChange, multiple, mode, values, onValuesChange, onOpenChange, minDate, maxDate, today, focusMonth, confirmOnSelect, markedDates }: Omit<Props, 'initialMonth'> & { focusMonth?: number }) {
  const weekMode = mode === 'week';
  const rangeMode = mode === 'range';
  const markedSet = markedDates?.length ? new Set(markedDates) : null;
  const [rangeStart, rangeEnd] = rangeMode ? [values?.[0], values?.[1]] : [];
  const minimum = monthNumber(minDate);
  const maximum = maxDate ? monthNumber(maxDate) : (Math.floor(minimum / 12) + 101) * 12 - 1;
  // 没选过任何日期时首屏落在今天所在的月份，而不是 minDate 那个最早月份。
  const draftMonth = monthNumber(value || today || minDate);
  const initial = Math.min(maximum, Math.max(minimum, focusMonth ?? draftMonth));
  const [start, setStart] = useState(initial);
  const [end, setEnd] = useState(Math.min(maximum, initial + 11));
  // 顶部年份条跟随滚动，点箭头切年时把窗口换成目标年并滚到该年 1 月。
  const [visibleMonth, setVisibleMonth] = useState(initial);
  const visibleYear = Math.floor(visibleMonth / 12);
  const [scrollTarget, setScrollTarget] = useState<{ month: number; key: number } | null>(
    focusMonth == null ? null : { month: initial, key: 0 },
  );
  const root = useRef<HTMLDivElement>(null);
  const sticky = useRef<HTMLDivElement>(null);

  // 定位到目标月份：容器在 Drawer.Content 上，重挂载不会重置它，只能手动修 scrollTop。
  useEffect(() => {
    if (!scrollTarget) return;
    const frame = requestAnimationFrame(() => {
      const scroller = root.current?.closest<HTMLElement>('.sheet-content');
      const section = root.current?.querySelector<HTMLElement>(`[data-month="${scrollTarget.month}"]`);
      if (!scroller || !section) return;
      const delta = section.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      scroller.scrollTop += delta - (sticky.current?.offsetHeight ?? 0);
      setVisibleMonth(scrollTarget.month);
    });
    return () => cancelAnimationFrame(frame);
  }, [scrollTarget]);

  // 滚动时同步年份条：取吸顶区下沿所在的那一月。
  useEffect(() => {
    const scroller = root.current?.closest<HTMLElement>('.sheet-content');
    if (!scroller) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const sections = root.current?.querySelectorAll<HTMLElement>('[data-month]');
      if (!sections?.length) return;
      const line = scroller.getBoundingClientRect().top + (sticky.current?.offsetHeight ?? 0) + 4;
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top > line) break;
        current = section;
      }
      setVisibleMonth(Number(current.dataset.month));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const weekdayLabels = weekMode ? ['一', '二', '三', '四', '五', '六', '日'] : ['日', '一', '二', '三', '四', '五', '六'];
  // 前插月份会让 DOM 变长、可视位置整体上移，滚回原来那一月再让窗口长大。
  function loadEarlier() {
    setStart(current => Math.max(minimum, current - 12));
    setScrollTarget(current => ({ month: visibleMonth, key: (current?.key ?? 0) + 1 }));
  }
  function loadLater() {
    setEnd(current => Math.min(maximum, current + 12));
    setScrollTarget(current => ({ month: visibleMonth, key: (current?.key ?? 0) + 1 }));
  }

  // 年份条右侧的快捷回跳：周选择给「本周」，单日选择给「今」，区间与多选不需要。
  const showCurrentWeek = weekMode && !(values ?? []).includes(today);
  const showToday = !weekMode && !multiple && !rangeMode && value !== today;
  function jumpToToday() {
    if (weekMode) onValuesChange?.(weekRange(today));
    else onChange?.(today);
    if (confirmOnSelect) { onOpenChange(false); return; }
    setScrollTarget(current => ({ month: monthNumber(today), key: (current?.key ?? 0) + 1 }));
  }

  const minYear = Math.floor(minimum / 12);
  const maxYear = Math.floor(maximum / 12);
  function jumpToYear(year: number) {
    const first = Math.min(maximum, Math.max(minimum, year * 12));
    setStart(first);
    setEnd(Math.min(maximum, first + 11));
    setScrollTarget(current => ({ month: first, key: (current?.key ?? 0) + 1 }));
  }

  return <div className="calendar" ref={root}>
    <div className="calendar-sticky" ref={sticky}>
      <div className="calendar-yearbar">
        <button type="button" className="icon-button touch-target calendar-year-prev" aria-label="上一年" disabled={visibleYear <= minYear} onClick={() => jumpToYear(visibleYear - 1)}>
          <Icon name="left" size="sm" />
        </button>
        <strong>{visibleYear}年</strong>
        <div className="calendar-yearbar-tools">
          {(showCurrentWeek || showToday) && (
            <Button variant="soft" size="sm" className="calendar-today-btn touch-target"
              aria-label={showCurrentWeek ? '回到本周' : '回到今天'} onClick={jumpToToday}>
              {showCurrentWeek ? '本周' : '今'}
            </Button>
          )}
          <button type="button" className="icon-button touch-target calendar-year-next" aria-label="下一年" disabled={visibleYear >= maxYear} onClick={() => jumpToYear(visibleYear + 1)}>
            <Icon name="right" size="sm" />
          </button>
        </div>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">{weekdayLabels.map(day => <span key={day}>{day}</span>)}</div>
    </div>
    {start > minimum && <Button variant="text" className="calendar-load" onClick={loadEarlier}>查看更早月份</Button>}
    {Array.from({ length: end - start + 1 }, (_, index) => {
      const month = start + index;
      const year = Math.floor(month / 12);
      const m = month % 12;
      // 周选择以周一为首列，让一周七天连续排在同一行；其余模式保持周日在首列。
      const offset = (new Date(year, m, 1).getDay() + (weekMode ? 6 : 0)) % 7;
      const days = new Date(year, m + 1, 0).getDate();
      return <section className="calendar-month" key={month} data-month={month} aria-label={`${year}年${m + 1}月`}>
        <h3>{year}年{m + 1}月</h3>
        <div className="calendar-days">
          {Array.from({ length: offset }, (_, blank) => <span aria-hidden="true" key={`blank-${blank}`} />)}
          {Array.from({ length: days }, (_, day) => {
            const date = `${year}-${pad(m + 1)}-${pad(day + 1)}`;
            const pressed = rangeMode
              ? date === rangeStart || date === rangeEnd
              : weekMode || multiple ? (values ?? []).includes(date) : value === date;
            const inRange = rangeMode && !!rangeStart && !!rangeEnd && date > rangeStart && date < rangeEnd;
            const marked = !!markedSet?.has(date);
            return <button type="button" className="calendar-day" key={date} aria-label={date} aria-pressed={pressed}
              aria-current={date === today ? 'date' : undefined}
              data-in-range={inRange || undefined}
              data-marked={marked || undefined}
              disabled={date < minDate || (!!maxDate && date > maxDate)} onClick={() => {
                if (weekMode) {
                  onValuesChange?.(weekRange(date));
                  return;
                }
                // 区间：没选或已选完 → 重新起头；已选开始 → 往前点则改用它当新的开始。
                if (rangeMode) {
                  if (!rangeStart || rangeEnd) onValuesChange?.([date]);
                  else onValuesChange?.(date >= rangeStart ? [rangeStart, date] : [date]);
                  return;
                }
                if (multiple) {
                  const curr = values ?? [];
                  const next = curr.includes(date) ? curr.filter(item => item !== date) : [...curr, date].sort();
                  onValuesChange?.(next);
                  return;
                }
                onChange?.(date);
                // 单选即时生效：点完就收起日历，不再走底部「确定」。
                if (confirmOnSelect) onOpenChange(false);
              }}>{day + 1}{marked && <span className="calendar-day-dot" aria-hidden="true" />}</button>;
          })}
        </div>
      </section>;
    })}
    {end < maximum && <Button variant="text" className="calendar-load" onClick={loadLater}>查看更多月份</Button>}
  </div>;
}
