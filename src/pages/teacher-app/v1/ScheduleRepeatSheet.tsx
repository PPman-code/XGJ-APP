import { useId, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Calendar } from '../../../components/ui/Calendar';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Icon } from '../../../components/ui/Icon';
import { RangeEndpoints } from '../../../components/ui/RangeEndpoints';
import { useToast } from '../../../components/ui/useToast';
import { formatDateRange } from '../../../lib/date-range';
import { shiftMonths, weekdayHeaders } from './schedule-date';
import { describeScheduleRepeat, type RepeatRule, type ScheduleRepeat } from './schedule-form-model';
import './schedule-repeat.css';

type RepeatSubField = 'once' | 'custom' | 'range';
const repeatSubLabels: Record<RepeatSubField, string> = {
  once: '选择上课日期',
  custom: '添加上课日期',
  range: '选择排课起始日期',
};

/**
 * 选好选项后给出这次排课的结果预览；数据不全时返回 null，不占位。
 * 方式名已由上面的选项按钮高亮表达，这里只放「日期 · 节数」一行；
 * 「周几重复」和「已跳过节假日」合并成第二行，中间用点号分开。
 * 设了「最多排课数量」并真的截掉尾巴时，再补一行说明按上限取了多少节。
 */
function repeatHint(repeat: ScheduleRepeat) {
  const description = describeScheduleRepeat(repeat);
  if (!description) return null;
  const lines = [
    [description.weekdayText, description.skipHolidays ? '已跳过节假日' : undefined].filter(Boolean) as string[],
    description.limited ? [`已按上限取前 ${description.maxCount} 节，区间内共 ${description.available} 节`] : [],
  ].filter(line => line.length > 0);
  return <div className="schedule-repeat-hint">
    <Icon name="info-circle" size="base" className="schedule-repeat-hint-icon" />
    <div className="schedule-repeat-hint-body">
      <span className="schedule-repeat-hint-line">
        <span className="schedule-repeat-hint-date">{description.prefix}</span>
        <span className="schedule-repeat-hint-sep" aria-hidden="true"> · </span>
        <span className="schedule-repeat-hint-count">
          {description.expected ? '预计 ' : '共 '}
          <span className="schedule-repeat-count">{description.count} 节</span>
        </span>
      </span>
      {lines.map((line, index) => <span className="schedule-repeat-hint-line" key={index}>
        {line.map((text, position) => <span key={text}>
          {position > 0 && <span className="schedule-repeat-hint-sep" aria-hidden="true"> · </span>}
          {text}
        </span>)}
      </span>)}
    </div>
  </div>;
}

export function ScheduleRepeatSheet({ value, initialDate, today, onOpenChange, onConfirm }: {
  value: ScheduleRepeat;
  initialDate: string;
  today: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: (value: ScheduleRepeat) => void;
}) {
  const [ruleDraft, setRuleDraft] = useState<RepeatRule>(value.rule);
  const [onceDateDraft, setOnceDateDraft] = useState(value.onceDate);
  const [startDraft, setStartDraft] = useState(value.startDate);
  const [endDraft, setEndDraft] = useState(value.endDate);
  const [weekdaysDraft, setWeekdaysDraft] = useState(value.weekdays);
  const [datesDraft, setDatesDraft] = useState(value.dates);
  const [repeatSubField, setRepeatSubField] = useState<RepeatSubField | null>(null);
  const [dateDraft, setDateDraft] = useState(initialDate);
  const [datesCalendarDraft, setDatesCalendarDraft] = useState<string[]>([]);
  // 周排课的起止区间：一个字段选一段，点两下日历定下开始与截止。
  const [rangeDraft, setRangeDraft] = useState<string[]>([]);
  const [skipHolidaysDraft, setSkipHolidaysDraft] = useState(value.skipHolidays);
  // 「最多排课数量」存成字符串：输入过程里允许空，确认时才转成数字。
  const [maxCountDraft, setMaxCountDraft] = useState(value.maxCount ? String(value.maxCount) : '');
  const maxCountId = useId();
  const { showToast } = useToast();

  // 草稿快照：提示条按当前选择实时算节数，和确定后写回的值同源。
  // 只排一次只有一节课，没有「跳过节假日」这个操作，这里统一按 false 处理，避免把唯一的一节跳掉。
  const draftRepeat: ScheduleRepeat = {
    rule: ruleDraft,
    onceDate: onceDateDraft,
    startDate: startDraft,
    endDate: endDraft,
    weekdays: weekdayHeaders.filter(day => weekdaysDraft.includes(day)),
    dates: datesDraft,
    skipHolidays: ruleDraft === 'once' ? false : skipHolidaysDraft,
    // 节数上限只属于按周排课，切到别的规则时不带过去。
    maxCount: ruleDraft === 'weekly' && maxCountDraft ? Number(maxCountDraft) : undefined,
  };
  const hint = repeatHint(draftRepeat);
  // 起止没选全时按已选部分展示，避免出现「2026-12-10 起」上半截后又接空文本的半截区间。
  const rangeText = formatDateRange(startDraft, endDraft);

  function openRepeatCalendar(sub: RepeatSubField) {
    if (sub === 'once') setDateDraft(onceDateDraft || initialDate);
    else if (sub === 'range') setRangeDraft(startDraft ? [startDraft, endDraft].filter(Boolean) : []);
    else {
      setDatesCalendarDraft(datesDraft);
      setDateDraft(datesDraft[datesDraft.length - 1] || initialDate);
    }
    setRepeatSubField(sub);
  }

  // 只排一次的日期点一下就生效，不需要再按确定。
  function selectOnceDate(date: string) {
    setDateDraft(date);
    setOnceDateDraft(date);
    setRepeatSubField(null);
  }

  function confirmRepeatCalendar() {
    if (repeatSubField === 'custom') {
      setDatesDraft(datesCalendarDraft);
    } else if (repeatSubField === 'range') {
      setStartDraft(rangeDraft[0] ?? '');
      setEndDraft(rangeDraft[1] ?? '');
    }
  }

  function confirmRepeatRule() {
    if (ruleDraft === 'once' && !onceDateDraft) {
      showToast({ message: '请选择上课日期' });
      return;
    }
    if (ruleDraft === 'weekly') {
      if (!weekdaysDraft.length) { showToast({ message: '请选择重复星期' }); return; }
      if (!startDraft || !endDraft) { showToast({ message: '请选择排课起始日期' }); return; }
      if (startDraft > endDraft) { showToast({ message: '截止日期不能早于开始日期' }); return; }
      // 上限留空就是「按区间排满」，填了就必须是正整数。
      if (maxCountDraft && !(Number(maxCountDraft) > 0)) { showToast({ message: '最多排课数量需大于 0' }); return; }
    }
    if (ruleDraft === 'custom' && !datesDraft.length) {
      showToast({ message: '请选择上课日期' });
      return;
    }
    onConfirm({
      rule: ruleDraft,
      onceDate: onceDateDraft,
      startDate: startDraft,
      endDate: endDraft,
      weekdays: weekdayHeaders.filter(day => weekdaysDraft.includes(day)),
      dates: datesDraft,
      // 只排一次没有跳过节假日的概念，写回时也固定 false。
      skipHolidays: ruleDraft === 'once' ? false : skipHolidaysDraft,
      // 切到别的排课方式时把上限一并清掉，避免残留一个用不上的数字。
      maxCount: ruleDraft === 'weekly' && maxCountDraft ? Number(maxCountDraft) : undefined,
    });
  }

  return <>
    <BottomSheet open onOpenChange={onOpenChange} title="设置重复规则"
      className="schedule-repeat-sheet"
      footer={
        <div className="schedule-repeat-footer" data-single={ruleDraft === 'once' || undefined}>
          {/* 只排一次就一节课，跳过节假日会把它整节跳掉，所以这个选项不出现。 */}
          {ruleDraft !== 'once' && <Checkbox variant="square" label="跳过节假日" checked={skipHolidaysDraft} onChange={setSkipHolidaysDraft} />}
          <Button className="schedule-repeat-confirm" onClick={confirmRepeatRule}>确定</Button>
        </div>
      }>
      <div className="schedule-repeat-body">
        <div className="schedule-repeat-options" role="group" aria-label="排课方式">
          {([
            ['once', '只排一次'],
            ['weekly', '按周排课'],
            ['custom', '自由排课'],
          ] as const).map(([value, label]) => (
            <Button
              key={value}
              className="sheet-choice-option"
              variant="soft"
              aria-pressed={ruleDraft === value}
              onClick={() => setRuleDraft(value)}
            >
              {label}
            </Button>
          ))}
        </div>

        {ruleDraft === 'once' && <div className="schedule-repeat-subpanel">
          <RangeEndpoints labels={['上课日期']} values={[onceDateDraft]} active={null} icon="calendar"
            onSelect={() => openRepeatCalendar('once')} />
        </div>}

        {ruleDraft === 'weekly' && <div className="schedule-repeat-subpanel">
          <p className="schedule-repeat-sublabel">请选择重复日期</p>
          <div className="schedule-repeat-weekdays" role="group" aria-label="重复星期">
            {weekdayHeaders.map(day => {
              const selected = weekdaysDraft.includes(day);
              return <button
                key={day}
                type="button"
                className="sheet-choice-option"
                aria-pressed={selected}
                onClick={() => setWeekdaysDraft(current =>
                  current.includes(day) ? current.filter(item => item !== day) : [...current, day]
                )}
              >
                {`每周${day}`}
              </button>;
            })}
          </div>
          <RangeEndpoints labels={['排课起始日期']} values={[rangeText]} active={null} icon="calendar"
            onSelect={() => openRepeatCalendar('range')} />
          {/* 区间可能排得很长，用它把节数收住：只排从起始日期往后数的前 N 节。 */}
          <div className="schedule-repeat-max">
            <label className="schedule-repeat-max-label" htmlFor={maxCountId}>最多排课数量</label>
            <div className="schedule-repeat-max-box">
              <input
                id={maxCountId}
                className="schedule-repeat-max-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                placeholder="不填则按区间排满"
                value={maxCountDraft}
                onChange={event => setMaxCountDraft(event.target.value.replace(/\D/g, ''))}
              />
              {maxCountDraft && <span className="schedule-repeat-max-unit">节</span>}
            </div>
          </div>
        </div>}

        {ruleDraft === 'custom' && <div className="schedule-repeat-subpanel">
          <RangeEndpoints labels={['上课日期']} values={[datesDraft.length ? `已选 ${datesDraft.length} 天` : '']} active={null} icon="calendar"
            onSelect={() => openRepeatCalendar('custom')} />
        </div>}

        {hint}
      </div>
    </BottomSheet>

    {repeatSubField && <Calendar open stacked onOpenChange={open => { if (!open) setRepeatSubField(null); }}
      title={repeatSubLabels[repeatSubField]}
      mode={repeatSubField === 'range' ? 'range' : 'day'}
      multiple={repeatSubField === 'custom'}
      values={repeatSubField === 'custom' ? datesCalendarDraft : repeatSubField === 'range' ? rangeDraft : undefined}
      onValuesChange={repeatSubField === 'custom' ? setDatesCalendarDraft : repeatSubField === 'range' ? setRangeDraft : undefined}
      value={repeatSubField === 'custom' ? (datesCalendarDraft[datesCalendarDraft.length - 1] || initialDate) : repeatSubField === 'range' ? (rangeDraft[0] || initialDate) : dateDraft}
      confirmOnSelect={repeatSubField === 'once'}
      onChange={repeatSubField === 'once' ? selectOnceDate : setDateDraft} onConfirm={confirmRepeatCalendar} today={today}
      minDate={shiftMonths(initialDate, -12)} />}
  </>;
}
