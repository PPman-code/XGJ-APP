import { Fragment, useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { SheetActions } from '../../../components/ui/SheetContent';
import {
  COURSE_FILTER_GROUPS, courseAttrsOf, hasCourseFilter, matchesCourseFilter,
  type CourseChoiceOption, type CourseFilterKey, type CourseFilterState,
} from './course-choice-model';
import { scheduleAvailabilityHint } from './PersonPickerAvailability';
import { SearchSelectionSheet, type SearchSelectionOption, type SearchSelectionSheetProps } from './SearchSelectionSheet';

type BaseProps = Omit<SearchSelectionSheetProps, 'searchPlaceholder' | 'emptyText' | 'countUnit' | 'hideSearch' |
  'showCampusFilter' | 'description' | 'campuses' | 'defaultCampus' | 'options'>;

type CourseProps = BaseProps & { kind: 'course'; options: readonly CourseChoiceOption[]; campus?: never; showTimeHint?: never };

type RoomProps = BaseProps & {
  kind: 'room';
  options: readonly SearchSelectionOption[];
  /** 教室受班级校区限制时才传：传了就只列这个校区的教室，并在列表上方写清约束。 */
  campus?: { id: string; label: string };
  showTimeHint?: boolean;
  /** 多选：教室课表那类一次要看好几间教室的场景。 */
  multiple?: boolean;
  values?: readonly string[];
  onToggle?: (value: string) => void;
};

type Props = CourseProps | RoomProps;

/**
 * 课程 / 教室两个轻量列表。班级走 ClassChoiceSheet（带筛选），不在这里。
 * 忙闲只由入参决定，弹层里不放开关：正式业务按上课时段自动判断，预览里由右侧「页面配置」控制。
 */
export function ScheduleChoiceSheet(props: Props) {
  // 课程多一层筛选（六维度 + 草稿态），单独一个组件，教室这条线不用背这些状态。
  return props.kind === 'course' ? <CourseChoiceSheet {...props} /> : <RoomChoiceSheet {...props} />;
}

function RoomChoiceSheet({ title, options, campus, showTimeHint, multiple, values, onToggle, onOpenChange, ...props }: RoomProps) {
  const [selectedOpen, setSelectedOpen] = useState(false);
  const countButton = useRef<HTMLButtonElement>(null);
  // 不带校区约束时（课表里的教室课表）就列全部教室，并且把搜索放开——跨校区的教室一眼看不完。
  const scoped = campus
    ? options.filter(option => typeof option !== 'string' && option.campus === campus.id)
    : options;
  const picked = values ?? [];
  const close = () => onOpenChange(false);

  const sheet = <SearchSelectionSheet
    {...props}
    title={title}
    options={scoped}
    onOpenChange={onOpenChange}
    // 时段没选时，标题下面用小字提示「会按所选时段算忙闲」，和选择老师的提示同一规格。
    description={showTimeHint ? <span className="sheet-title-hint">{scheduleAvailabilityHint}</span> : undefined}
    // 教室受班级校区限制，这条约束单独占选项上方一整格，左对齐。
    hint={campus ? `班级所在校区：${campus.label}` : undefined}
    searchLabel="搜索教室"
    searchPlaceholder="搜索教室名称"
    emptyText={campus ? '该校区暂无教室' : '没有匹配的教室'}
    hideSearch={Boolean(campus)}
    {...(multiple ? {
      multiple: true,
      values: picked,
      onToggle,
      // 底部左边是「已选 N 间」，点开看已选，右边「完成」收起。
      footer: <SheetActions
        note={<button
          ref={countButton}
          type="button"
          className="sheet-selected-trigger"
          disabled={!picked.length}
          aria-haspopup="dialog"
          aria-expanded={selectedOpen}
          onClick={() => setSelectedOpen(true)}
        >
          <span>已选 {picked.length} 间</span>
          <Icon name={selectedOpen ? 'down' : 'up'} size="sm" />
        </button>}
        primary={{ label: '完成', onClick: close }}
      />,
    } : {})}
  />;

  if (!multiple) return sheet;

  return <>
    {sheet}
    <BottomSheet
      stacked
      open={selectedOpen}
      onOpenChange={setSelectedOpen}
      title={`已选教室（${picked.length} 间）`}
      finalFocus={picked.length ? countButton : undefined}
    >
      {/* 和「选择教室」列表同一套行：同样的字号行高，右侧把勾换成叉号，点了就移除，删空了自动收起。 */}
      {picked.length ? <div className="sheet-selection-list" role="group" aria-label="已选教室列表">
        {picked.map(room => <div key={room} className="sheet-selection-option" aria-selected="true">
          <span>{room}</span>
          <button
            type="button"
            className="student-picker-remove-btn touch-target"
            aria-label={`移除 ${room}`}
            onClick={() => {
              onToggle?.(room);
              if (picked.length === 1) setSelectedOpen(false);
            }}
          ><Icon name="close-circle-fill" size="md" /></button>
        </div>)}
      </div> : <p className="student-picker-selected-empty">暂未选择教室</p>}
    </BottomSheet>
  </>;
}

function CourseChoiceSheet({ title, options, ...props }: CourseProps) {
  // 已应用的筛选与筛选弹层里的草稿分开：点「重置」只清草稿，取消整个弹层不影响列表。
  // 每个维度都是多选，空数组表示「全部」；维度之间取交集。
  const [filter, setFilter] = useState<CourseFilterState>({});
  const [draft, setDraft] = useState<CourseFilterState>({});
  const [filterOpen, setFilterOpen] = useState(false);
  const filtered = hasCourseFilter(filter);
  const visible = options.filter(option => matchesCourseFilter(courseAttrsOf(option), filter));

  function openFilter() {
    const next: CourseFilterState = {};
    for (const { key } of COURSE_FILTER_GROUPS) {
      const picked = filter[key];
      if (picked?.length) next[key] = [...picked];
    }
    setDraft(next);
    setFilterOpen(true);
  }

  function toggleDraft(key: CourseFilterKey, value: string) {
    setDraft(current => {
      const picked = current[key] ?? [];
      return { ...current, [key]: picked.includes(value) ? picked.filter(item => item !== value) : [...picked, value] };
    });
  }

  return <>
    <SearchSelectionSheet
      {...props}
      title={title}
      options={visible}
      emptyText={filtered ? '没有符合筛选条件的课程' : '没有匹配的课程'}
      searchLabel="搜索课程"
      searchPlaceholder="搜索课程名称"
      searchAccessory={<button
        type="button"
        className="sheet-filter-trigger touch-target"
        data-active={filtered || undefined}
        aria-label="筛选课程"
        aria-haspopup="dialog"
        aria-expanded={filterOpen}
        onClick={openFilter}
      >
        <Icon name="list-filter" size="base" />
      </button>}
    />
    <BottomSheet stacked open={filterOpen} onOpenChange={setFilterOpen} title="筛选课程"
      footer={<SheetActions
        secondary={{ label: '重置', onClick: () => setDraft({}) }}
        primary={{ label: '确定', onClick: () => { setFilter(draft); setFilterOpen(false); } }}
      />}>
      <div className="sheet-filter-panel">
        {COURSE_FILTER_GROUPS.map(group => (
          <Fragment key={group.key}>
            <p className="sheet-filter-label">{group.label}</p>
            <div className="sheet-filter-chips" role="group" aria-label={group.label}>
              {/* 每组首项都是「全部」，默认选中（等于这一维没选东西）。 */}
              <Button
                className="sheet-choice-option"
                variant="soft"
                aria-pressed={(draft[group.key] ?? []).length === 0}
                onClick={() => setDraft(current => ({ ...current, [group.key]: [] }))}
              >
                全部
              </Button>
              {group.options.map(option => (
                <Button
                  key={option.value}
                  className="sheet-choice-option"
                  variant="soft"
                  disabled={option.disabled}
                  aria-pressed={(draft[group.key] ?? []).includes(option.value)}
                  onClick={() => toggleDraft(group.key, option.value)}
                >
                  {option.value}
                  {option.disabled ? <span className="sheet-filter-option-status">已停用</span> : null}
                </Button>
              ))}
            </div>
          </Fragment>
        ))}
      </div>
    </BottomSheet>
  </>;
}
