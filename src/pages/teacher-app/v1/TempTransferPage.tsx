import { useMemo, useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Cell } from '../../../components/ui/Cell';
import { Checkbox } from '../../../components/ui/Checkbox';
import { DateRangePickerSheet } from '../../../components/ui/DateRangePickerSheet';
import { Dialog } from '../../../components/ui/Dialog';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { FilterSheet } from '../../../components/ui/FilterPage';
import { FilterSectionChips } from '../../../components/ui/FilterSection';
import { Icon } from '../../../components/ui/Icon';
import { Radio, RadioGroup } from '../../../components/ui/Radio';
import { useToast } from '../../../components/ui/useToast';
import { dateRangeLabel, periodForRange, type DateRange } from '../../../lib/date-range';
import { AppPage } from './AppPage';
import { ClassPickerPage, type ClassChoiceOption } from './ClassPickerPage';
import { useSlidePageExit } from './useSlidePageExit';
import {
  createTempTransferLessons, defaultTransferRange, formatLessonDate, inDateRange,
  timeConflicts, TRANSFER_DATE_PRESETS, type TempTransferLesson,
} from './temp-transfer-model';
import './schedule-repeat-summary.css';
import './student-picker.css';
import './temp-transfer.css';

/** 任课老师和业务组件里的多选筛选一样：空数组 = 全部。 */
type FilterValue = { teachers: string[]; status: 'upcoming' | 'finished' };

export function TempTransferPage({
  studentName, course, currentClass, classOptions, instructors, today, sourceLabel, sourceClass, sourceTime, existingLessons,
  preview, onBack, onConfirm,
}: {
  studentName: string;
  course: string;
  /** 来源课节所在班级，也是「调课班级」的默认值。 */
  currentClass: string;
  /** 与排课表单「选择上课班级」同一份班级数据。 */
  classOptions: readonly ClassChoiceOption[];
  instructors: readonly string[];
  today: string;
  /** 二次确认里「从什么」那一半。 */
  sourceLabel: string;
  sourceClass?: string;
  sourceTime?: string;
  /** 学员已有的排课，勾选上课冲突检查时拿来比对。 */
  existingLessons: readonly { title?: string; date: string; start: string; end: string }[];
  preview?: boolean;
  onBack: () => void;
  onConfirm: (lesson: TempTransferLesson, checkConflict: boolean) => void;
}) {
  const { showToast } = useToast();
  const { exiting, exit, complete } = useSlidePageExit();
  const [range, setRange] = useState<DateRange>(() => defaultTransferRange(today));
  const [className, setClassName] = useState(currentClass);
  const [filter, setFilter] = useState<FilterValue>({ teachers: [], status: 'upcoming' });
  const [draftFilter, setDraftFilter] = useState<FilterValue>(filter);
  const [filterOpen, setFilterOpen] = useState(false);
  const [picker, setPicker] = useState<'range' | 'class' | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkConflict, setCheckConflict] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const filterButton = useRef<HTMLButtonElement>(null);
  const rangeButton = useRef<HTMLButtonElement>(null);

  const classes = useMemo(() => classOptions.map(option => option.title), [classOptions]);
  const currentCampus = useMemo(
    () => classOptions.find(option => option.title === currentClass)?.campus,
    [classOptions, currentClass],
  );
  const selectedClassOption = useMemo(
    () => classOptions.find(option => option.title === className) ?? null,
    [classOptions, className],
  );
  const lessons = useMemo(() => createTempTransferLessons({ course, classes, instructors, today }), [course, classes, instructors, today]);
  const rangePeriod = periodForRange(range, today, TRANSFER_DATE_PRESETS);
  const rangeLabel = rangePeriod === '自定义' ? dateRangeLabel(range) : rangePeriod ?? '全部';
  // 「本月」看整月：调课要能挑到本月里还没上的课，业务组件的快捷时段默认只到今天。
  const inRange = (date: string) => rangePeriod === '本月'
    ? date.slice(0, 7) === today.slice(0, 7)
    : inDateRange(date, range);
  const visible = lessons.filter(lesson => lesson.className === className
    && inRange(lesson.date)
    && (filter.teachers.length === 0 || filter.teachers.includes(lesson.instructor))
    && lesson.status === filter.status);
  const selected = visible.find(lesson => lesson.id === selectedId) ?? null;
  const filterActive = filter.teachers.length > 0 || filter.status !== 'upcoming';
  const conflictingLessons = selected && checkConflict
    ? existingLessons.filter(lesson => timeConflicts(selected, lesson))
    : [];

  function openConfirm() {
    if (!selected) {
      showToast({ message: '请选择要调到哪节课' });
      return;
    }
    setConfirmOpen(true);
  }

  return <>
    <AppPage
      title={`${studentName}的临时调课`}
      className="temp-transfer-page"
      enterFromRight
      exiting={exiting}
      onExitComplete={complete}
      preview={preview}
      onBack={() => exit(onBack)}
      backLabel="返回"
      actions={<button ref={filterButton} type="button" className="app-page-icon-button"
        aria-label="筛选排课" aria-haspopup="dialog" aria-expanded={filterOpen}
        data-active={filterActive || undefined}
        onClick={() => { setDraftFilter(filter); setFilterOpen(true); }}>
        <Icon name="list-filter" />
      </button>}
      headerExtra={<div className="temp-transfer-class-bar">
        <Cell
          label="班级选择"
          value={<span className="schedule-repeat-value">
            <span className="schedule-repeat-value-title">{className}</span>
            {selectedClassOption && (
              <span className="schedule-repeat-value-detail">
                <span className="schedule-repeat-value-line">
                  {[selectedClassOption.campusLabel ?? selectedClassOption.campus, selectedClassOption.course]
                    .filter(Boolean)
                    .map((segment, index) => <span className="schedule-repeat-value-segment" key={index}>{segment}</span>)}
                </span>
              </span>
            )}
          </span>}
          arrow
          onClick={() => setPicker('class')}
        />
      </div>}
      footer={<div className="temp-transfer-footer product-footer product-footer--row">
        <Checkbox className="temp-transfer-conflict" variant="square" label="上课冲突检查"
          checked={checkConflict} onChange={setCheckConflict} />
        <Button onClick={openConfirm}>确定</Button>
      </div>}
    >
      <div className="student-picker-filter-bar">
        <div className="student-picker-filters">
          <button ref={rangeButton} type="button" className="student-picker-filter-btn"
            aria-label="时间区间筛选" aria-haspopup="dialog" aria-expanded={picker === 'range'}
            data-active={rangePeriod !== '本月' ? 'true' : undefined}
            onClick={() => setPicker('range')}>
            <span>{rangeLabel}</span>
            <Icon name="down" size="sm" />
          </button>
        </div>
        <span className="student-picker-count temp-transfer-count">{visible.length} 节课</span>
      </div>
      {visible.length === 0
        ? <div className="temp-transfer-empty" role="status">
          <EmptyStateIllustration />
          <span>当前条件下没有可调入的排课</span>
        </div>
        : <RadioGroup label={`${className}的排课`} value={selectedId ?? ''} onChange={setSelectedId} className="temp-transfer-list">
          {visible.map(lesson => <Radio
            key={lesson.id}
            value={lesson.id}
            variant="dot"
            className="temp-transfer-lesson"
            label={`${formatLessonDate(lesson.date, today)} ${lesson.start}–${lesson.end}`}
            description={<span className="temp-transfer-lesson-meta">
              <span>任课老师：{lesson.instructor}</span>
              <span>上课教室：{lesson.room}</span>
              <span>上课进度：{lesson.progress.replace(/^第\s*|\s*节$/g, '')}</span>
              <span>上课人数：{lesson.students}</span>
            </span>}
          />)}
        </RadioGroup>}
    </AppPage>

    {picker === 'range' && <DateRangePickerSheet open title="选择日期区间" today={today}
      presets={TRANSFER_DATE_PRESETS} value={range} finalFocus={rangeButton}
      onOpenChange={open => { if (!open) setPicker(null); }}
      onConfirm={value => { setRange(value); setPicker(null); }} />}

    <FilterSheet open={filterOpen} onOpenChange={setFilterOpen} title="筛选排课" finalFocus={filterButton}
      onReset={() => setDraftFilter({ teachers: [], status: 'upcoming' })}
      onConfirm={() => { setFilter(draftFilter); setFilterOpen(false); setSelectedId(null); }}>
      <div className="sheet-filter-plain">
        <FilterSectionChips label="上课状态"
          options={[{ value: 'upcoming', label: '未上课' }, { value: 'finished', label: '已上课' }]}
          value={[draftFilter.status]} onToggle={value => setDraftFilter(current => ({ ...current, status: value as FilterValue['status'] }))} />
        {/* 复用业务组件「筛选（简单）」里的多选：可选多位老师，「全部」清空，空数组即全部。 */}
        <FilterSectionChips label="任课老师"
          options={[{ value: '全部', label: '全部' }, ...instructors.map(name => ({ value: name, label: name }))]}
          value={draftFilter.teachers.length ? draftFilter.teachers : ['全部']}
          onToggle={value => setDraftFilter(current => ({ ...current,
            teachers: value === '全部' ? []
              : current.teachers.includes(value) ? current.teachers.filter(name => name !== value)
                : [...current.teachers, value] }))} />
      </div>
    </FilterSheet>

    {selected && <Dialog open={confirmOpen} onOpenChange={setConfirmOpen} title="临时调课确认"
      actions={[
        { label: '取消' },
        { label: conflictingLessons.length > 0 ? '仍然调课' : '确定', onSelect: () => onConfirm(selected, checkConflict) },
      ]}>
      <div className="temp-transfer-confirm">
        <p className="temp-transfer-confirm-lead">确认将 {studentName} 临时调课：</p>
        <div className="temp-transfer-confirm-card">
          <div className="temp-transfer-confirm-row">
            <span className="temp-transfer-confirm-tag">原课节</span>
            <span className="temp-transfer-confirm-detail">
              {sourceClass && <strong>{sourceClass}</strong>}
              <span className="temp-transfer-confirm-time">{sourceTime ?? sourceLabel}</span>
            </span>
          </div>
          <div className="temp-transfer-confirm-row" data-target="true">
            <span className="temp-transfer-confirm-tag">调入课节</span>
            <span className="temp-transfer-confirm-detail">
              <strong>{selected.className}</strong>
              <span className="temp-transfer-confirm-time">{formatLessonDate(selected.date, today)} {selected.start}–{selected.end}</span>
            </span>
          </div>
        </div>
        {checkConflict && (conflictingLessons.length > 0
          ? <div className="temp-transfer-confirm-conflict" role="alert">
            <Icon name="info-circle" size="sm" />
            <div>
              <strong>发现上课冲突（{conflictingLessons.length} 节）</strong>
              <p>{conflictingLessons.slice(0, 2).map(item => `${item.title ? `${item.title} ` : ''}${formatLessonDate(item.date, today)} ${item.start}–${item.end}`).join('；')}{conflictingLessons.length > 2 ? ' 等' : ''}</p>
            </div>
          </div>
          : <p className="temp-transfer-confirm-clear">已检查上课冲突：所选时段暂无冲突</p>)}
      </div>
    </Dialog>}

    {picker === 'class' && <div className="temp-transfer-class-picker-layer">
      <ClassPickerPage title="选择可调入的班级" preview={preview} classes={classOptions} value={className}
        lockedCampus={currentCampus} lockedCourse={course}
        onSelect={value => { setClassName(value); setSelectedId(null); setPicker(null); }}
        onBack={() => setPicker(null)} />
    </div>}
  </>;
}
