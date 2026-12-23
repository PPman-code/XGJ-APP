import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { DateRangePickerSheet } from '../../../components/ui/DateRangePickerSheet';
import { Dialog } from '../../../components/ui/Dialog';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { FilterSheet } from '../../../components/ui/FilterPage';
import { FilterSection, FilterSectionChips, FilterSectionRow, FilterSectionRows } from '../../../components/ui/FilterSection';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { ListEnd } from '../../../components/ui/ListEnd';
import { Popover } from '../../../components/ui/Popover';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { Search } from '../../../components/ui/Search';
import { SheetActions, SheetChoiceGroup, SheetSelectionList } from '../../../components/ui/SheetContent';
import { Tabs } from '../../../components/ui/Tabs';
import { Tag } from '../../../components/ui/Tag';
import { useToast } from '../../../components/ui/useToast';
import { campusLabelById } from '../../../mocks/campuses';
import { AppPage } from './AppPage';
import { sampleCourses, todayIso, type ScheduleData } from './SchedulePage';
import { formatMonthHeading, getMonthGrid, shiftMonths, weekdayHeaders } from './schedule-date';
import {
  formatLessonCount,
  getAssignedStudentIds,
  getScopedClasses,
  MANAGEMENT_CLASS_KINDS,
  MANAGEMENT_CAMPUSES,
  MANAGEMENT_CLASS_TYPES,
  MANAGEMENT_COURSE_TYPES,
  MANAGEMENT_TODAY,
  type ManagementClassKind,
  type ManagementClass,
  type ManagementClassType,
  type ManagementCourseType,
  type ManagementData,
  type ManagementStudent,
} from './management-data';
import type { ManagementScope } from './management-shared';

type ClassDetailTab = 'students' | 'schedule' | 'seats';
type AddStudentTab = 'unassigned' | 'assigned';
type ClassClosedStatus = '未结业' | '已结业';
type ClassScheduleStatus = '已排课' | '未排课';
type ClassSingleFilterKey = 'campus' | 'course' | 'room' | 'teacher' | 'assistant' | 'headteacher';

interface ClassListFilters {
  timeTypes: ManagementClassType[];
  courseTypes: ManagementCourseType[];
  classKinds: ManagementClassKind[];
  closedStatuses: ClassClosedStatus[];
  scheduleStatuses: ClassScheduleStatus[];
  campus: string;
  course: string;
  room: string;
  teacher: string;
  assistant: string;
  headteacher: string;
}

interface ClassFormDraft {
  name: string;
  type: ManagementClassType;
  campus: string;
  course: string;
  available: string;
  tags: string;
  teachers: string;
  headteacher: string;
  assistant: string;
  room: string;
  capacity: string;
  total: string;
  startDate: string;
  endDate: string;
  validity: string;
  note: string;
}

const classClosedStatusOptions: readonly ClassClosedStatus[] = ['未结业', '已结业'];
const classScheduleStatusOptions: readonly ClassScheduleStatus[] = ['已排课', '未排课'];
const classSingleFilterMeta: Record<ClassSingleFilterKey, string> = {
  campus: '校区',
  course: '所属课程',
  room: '上课教室',
  teacher: '任课老师',
  assistant: '助教',
  headteacher: '班主任',
};

const blockedSeatIndexes = new Set([6, 7, 8]);

function defaultClassFilters(): ClassListFilters {
  return {
    timeTypes: [],
    courseTypes: [],
    classKinds: [],
    closedStatuses: ['未结业'],
    scheduleStatuses: [],
    campus: '',
    course: '',
    room: '',
    teacher: '',
    assistant: '',
    headteacher: '',
  };
}

function copyClassFilters(filters: ClassListFilters): ClassListFilters {
  return {
    ...filters,
    timeTypes: [...filters.timeTypes],
    courseTypes: [...filters.courseTypes],
    classKinds: [...filters.classKinds],
    closedStatuses: [...filters.closedStatuses],
    scheduleStatuses: [...filters.scheduleStatuses],
  };
}

function countClassFilters(filters: ClassListFilters) {
  const closedActive = filters.closedStatuses.length > 0
    && !(filters.closedStatuses.length === 1 && filters.closedStatuses[0] === '未结业');
  return [
    filters.timeTypes.length > 0,
    filters.courseTypes.length > 0,
    filters.classKinds.length > 0,
    closedActive,
    filters.scheduleStatuses.length > 0,
    Boolean(filters.campus),
    Boolean(filters.course),
    Boolean(filters.room),
    Boolean(filters.teacher),
    Boolean(filters.assistant),
    Boolean(filters.headteacher),
  ].filter(Boolean).length;
}

function defaultClassTime(type: ManagementClassType) {
  if (type === '周末班') return '周六 09:00–10:30';
  if (type === '周中班') return '周三 18:30–20:00';
  return '周四 18:30–20:00';
}

function parseList(value: string) {
  return value.split(/[、,，\s]+/).map(item => item.trim()).filter(Boolean);
}

function ClassGroupAvatar({ members, className }: { members: readonly ManagementStudent[]; className: string }) {
  return <span className={className} aria-hidden="true">
    {members.slice(0, 4).map(member => <Avatar key={member.id} className="class-group-avatar-item" name={member.name} identity={member.id} src={member.avatar} />)}
  </span>;
}

function emptyClassDraft(): ClassFormDraft {
  return {
    name: '',
    type: '周末班',
    campus: '城东校区',
    course: '',
    available: '',
    tags: '',
    teachers: '',
    headteacher: '',
    assistant: '',
    room: '',
    capacity: '20',
    total: '32',
    startDate: MANAGEMENT_TODAY,
    endDate: '',
    validity: '30',
    note: '',
  };
}

function draftFromClass(classItem: ManagementClass): ClassFormDraft {
  return {
    name: classItem.name,
    type: classItem.type,
    campus: classItem.campus,
    course: classItem.course,
    available: classItem.availableCourses.join('、'),
    tags: classItem.tags,
    teachers: classItem.teachers.join('、'),
    headteacher: classItem.headteacher === '—' ? '' : classItem.headteacher,
    assistant: classItem.assistant === '—' ? '' : classItem.assistant,
    room: classItem.room === '待设置' ? '' : classItem.room,
    capacity: String(classItem.capacity),
    total: String(classItem.plannedLessons),
    startDate: classItem.startDate,
    endDate: classItem.endDate,
    validity: String(classItem.validity),
    note: classItem.note,
  };
}

function ClassFormSheet({ open, classItem, onOpenChange, onSave }: {
  open: boolean;
  classItem?: ManagementClass;
  onOpenChange: (open: boolean) => void;
  onSave: (next: ManagementClass) => void;
}) {
  const { showToast } = useToast();
  const [draft, setDraft] = useState<ClassFormDraft>(() => classItem ? draftFromClass(classItem) : emptyClassDraft());
  const [error, setError] = useState('');
  const editing = Boolean(classItem);

  function update<K extends keyof ClassFormDraft>(key: K, value: ClassFormDraft[K]) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setError('');
  }

  function save() {
    const capacity = Number(draft.capacity);
    const total = Number(draft.total);
    const validity = Number(draft.validity);
    if (!draft.name.trim() || !draft.course.trim() || !draft.tags.trim() || !draft.teachers.trim() || !draft.startDate) {
      setError('请填写班级名称、课程名称、班级标签、任课老师及计划开班日期。');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setError('班级容量须为正整数。');
      return;
    }
    if (classItem && capacity < classItem.memberIds.length) {
      setError(`班级容量不能小于当前在班人数 ${classItem.memberIds.length}。`);
      return;
    }
    if (!Number.isInteger(total) || total < 1 || !Number.isInteger(validity) || validity < 1) {
      setError('总排课次数和签到有效期须为正整数。');
      return;
    }
    const next: ManagementClass = {
      id: classItem?.id ?? `class-${Date.now()}`,
      name: draft.name.trim(),
      scheduleTitle: classItem?.scheduleTitle ?? draft.name.trim(),
      type: draft.type,
      courseType: classItem?.courseType ?? '集体班',
      classKind: classItem?.classKind ?? '普通',
      mine: classItem?.mine ?? true,
      campus: draft.campus,
      room: draft.room.trim() || '待设置',
      teachers: parseList(draft.teachers),
      headteacher: draft.headteacher.trim() || '—',
      assistant: draft.assistant.trim() || '—',
      course: draft.course.trim(),
      availableCourses: parseList(draft.available).length ? parseList(draft.available) : [draft.course.trim()],
      tags: draft.tags.trim(),
      time: classItem?.time ?? defaultClassTime(draft.type),
      capacity,
      plannedLessons: total,
      scheduledLessons: classItem?.scheduledLessons ?? 0,
      memberIds: classItem?.memberIds ?? [],
      startDate: draft.startDate,
      endDate: draft.endDate,
      validity,
      graduated: classItem?.graduated ?? false,
      note: draft.note.trim(),
    };
    onSave(next);
    showToast({ message: editing ? '班级信息已更新' : '班级已创建' });
    onOpenChange(false);
  }

  return <BottomSheet open={open} onOpenChange={onOpenChange} title={editing ? '修改班级' : '新增班级'} mode="editor"
    footer={<>{error && <p className="management-form-error" role="alert">{error}</p>}<SheetActions secondary={{ label: '取消', onClick: () => onOpenChange(false) }} primary={{ label: editing ? '保存修改' : '创建班级', onClick: save }} /></>}>
    <div className="class-form">
      {editing && classItem && <div className="class-edit-current">当前在班 <strong>{classItem.memberIds.length} 人</strong></div>}
      <Input layout="external" label="班级名称" required value={draft.name} onValueChange={value => update('name', value)} placeholder="例如：少儿声乐基础班" />
      <Input layout="external" label="课程名称" required value={draft.course} onValueChange={value => update('course', value)} placeholder="例如：少儿创意手工" />
      <Input layout="external" label="可上课课程" value={draft.available} onValueChange={value => update('available', value)} placeholder="多个课程可用顿号分隔" />
      <div className="class-form-section">
        <h3>班型</h3>
        <SheetChoiceGroup label="班型" hideLabel options={MANAGEMENT_CLASS_TYPES.map(type => ({ value: type, label: type }))}
          value={[draft.type]} onToggle={type => update('type', type as ManagementClassType)} />
      </div>
      <Input layout="external" label="班级标签" required value={draft.tags} onValueChange={value => update('tags', value)} placeholder="例如：周末班、基础班" />
      <div className="class-form-section">
        <h3>校区</h3>
        <SheetChoiceGroup label="校区" hideLabel options={MANAGEMENT_CAMPUSES.map(campus => ({ value: campus, label: campus }))}
          value={[draft.campus]} onToggle={campus => update('campus', campus)} />
      </div>
      <Input layout="external" label="班主任" value={draft.headteacher} onValueChange={value => update('headteacher', value)} placeholder="例如：李老师" />
      <Input layout="external" label="任课老师" required value={draft.teachers} onValueChange={value => update('teachers', value)} placeholder="例如：李老师、陈老师" />
      <Input layout="external" label="助教" value={draft.assistant} onValueChange={value => update('assistant', value)} placeholder="选填" />
      <Input layout="external" label="教室" value={draft.room} onValueChange={value => update('room', value)} placeholder="例如：美术教室 01" />
      <div className="class-form-grid">
        <Input layout="external" label="计划开班日期" required type="date" value={draft.startDate} onValueChange={value => update('startDate', value)} />
        <Input layout="external" label="计划结业日期" type="date" value={draft.endDate} onValueChange={value => update('endDate', value)} />
      </div>
      <div className="class-form-grid class-form-grid--three">
        <Input layout="external" label="班级容量" required type="number" inputMode="numeric" value={draft.capacity} onValueChange={value => update('capacity', value)} />
        <Input layout="external" label="总排课次数" required type="number" inputMode="numeric" value={draft.total} onValueChange={value => update('total', value)} />
        <Input layout="external" label="签到有效期（分钟）" required type="number" inputMode="numeric" value={draft.validity} onValueChange={value => update('validity', value)} />
      </div>
      <Input layout="external" label="备注" multiline optional value={draft.note} onValueChange={value => update('note', value)} placeholder="班级说明或注意事项" />
    </div>
  </BottomSheet>;
}

export function ClassListView({
  data,
  scope,
  creating,
  onCreatingChange,
  onOpenClass,
  onSaveClass,
}: {
  data: ManagementData;
  scope: ManagementScope;
  creating: boolean;
  onCreatingChange: (open: boolean) => void;
  onOpenClass: (classId: string) => void;
  onSaveClass: (next: ManagementClass) => void;
}) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<ClassListFilters>(() => defaultClassFilters());
  const [filterDraft, setFilterDraft] = useState<ClassListFilters>(() => defaultClassFilters());
  const [filterOpen, setFilterOpen] = useState(false);
  const [singleFilterKey, setSingleFilterKey] = useState<ClassSingleFilterKey | null>(null);
  const [singleFilterDraft, setSingleFilterDraft] = useState('');
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const keyword = query.trim().toLowerCase();
  const visible = getScopedClasses(data, scope).filter(classItem => {
    const haystack = [classItem.name, classItem.campus, classItem.teachers.join(' '), classItem.course, classItem.type].join(' ').toLowerCase();
    const closedStatus: ClassClosedStatus = classItem.graduated ? '已结业' : '未结业';
    const scheduleStatus: ClassScheduleStatus = classItem.scheduledLessons > 0 ? '已排课' : '未排课';
    return (!keyword || haystack.includes(keyword))
      && (filters.timeTypes.length === 0 || filters.timeTypes.includes(classItem.type))
      && (filters.courseTypes.length === 0 || filters.courseTypes.includes(classItem.courseType))
      && (filters.classKinds.length === 0 || filters.classKinds.includes(classItem.classKind))
      && (filters.closedStatuses.length === 0 || filters.closedStatuses.includes(closedStatus))
      && (filters.scheduleStatuses.length === 0 || filters.scheduleStatuses.includes(scheduleStatus))
      && (!filters.campus || classItem.campus === filters.campus)
      && (!filters.course || classItem.course === filters.course)
      && (!filters.room || classItem.room === filters.room)
      && (!filters.teacher || classItem.teachers.includes(filters.teacher))
      && (!filters.assistant || classItem.assistant === filters.assistant)
      && (!filters.headteacher || classItem.headteacher === filters.headteacher);
  });
  const filterCount = countClassFilters(filters);
  const filterActive = filterCount > 0;

  function openFilters() {
    setFilterDraft(copyClassFilters(filters));
    setFilterOpen(true);
  }

  function clearConditions() {
    setQuery('');
    setFilters(defaultClassFilters());
  }

  function toggleFilterValue(key: 'timeTypes' | 'courseTypes' | 'classKinds' | 'closedStatuses' | 'scheduleStatuses', value: string) {
    setFilterDraft(current => {
      const selected = current[key] as readonly string[];
      return {
        ...current,
        [key]: selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value],
      } as ClassListFilters;
    });
  }

  function openSingleFilter(key: ClassSingleFilterKey) {
    setSingleFilterDraft(filterDraft[key]);
    setSingleFilterKey(key);
  }

  function applySingleFilter(value: string) {
    if (!singleFilterKey) return;
    setFilterDraft(current => ({ ...current, [singleFilterKey]: value }));
    setSingleFilterKey(null);
  }

  function singleFilterOptions(key: ClassSingleFilterKey) {
    const values = key === 'campus' ? data.classes.map(item => item.campus)
      : key === 'course' ? data.classes.map(item => item.course)
        : key === 'room' ? data.classes.map(item => item.room)
          : key === 'teacher' ? data.classes.flatMap(item => item.teachers)
            : key === 'assistant' ? data.classes.map(item => item.assistant)
              : data.classes.map(item => item.headteacher);
    return [...new Set(values.filter(value => value && value !== '—'))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }

  return <>
    <div className="management-page class-management-page">
      <div className="class-management-heading">
        <div><strong>班级列表</strong><span aria-live="polite">共 {visible.length} 个</span></div>
        <div className="class-management-actions">
          {(keyword || filterActive) && <Button variant="text" onClick={clearConditions}>清除条件</Button>}
          <Button variant="text" icon="plus" onClick={() => onCreatingChange(true)}>新增班级</Button>
        </div>
      </div>
      <Search className="management-search" label="搜索班级" placeholder="班级名称、老师、校区" clearLabel="清除搜索"
        value={query} onValueChange={setQuery} actions={
          <button ref={filterButtonRef} type="button" className="icon-button management-tool-button" data-active={filterActive || undefined}
            aria-label={filterCount > 0 ? `筛选班级，已设置${filterCount}项` : '筛选班级'}
            aria-haspopup="dialog" aria-expanded={filterOpen} onClick={openFilters}>
            <Icon name="list-filter" size="base" />
            {filterActive && <span className="management-filter-dot" aria-hidden="true" />}
          </button>
        } />
      <div className="management-scope-body" key={scope}>
        {visible.length > 0 ? <>
        <div className="management-list class-management-list" role="list" aria-label="班级列表">
          {visible.map((classItem, index) => {
            const enrolled = classItem.memberIds.length;
            const full = enrolled >= classItem.capacity;
            const memberPreview = classItem.memberIds.slice(0, 4)
              .map(id => data.students.find(student => student.id === id))
              .filter((student): student is ManagementStudent => Boolean(student));
            return <article role="listitem" className={`management-card class-list-card${full ? ' is-full' : ''}`} key={classItem.id}
              style={{ '--management-scope-row-index': Math.min(index, 7) } as CSSProperties}>
              <button type="button" className="class-list-row" aria-label={`查看${classItem.name}班级详情`} onClick={() => onOpenClass(classItem.id)}>
                {full && <Tag size="sm" tone="warning" className="class-list-full">满班</Tag>}
                <span className="class-list-head">
                  <ClassGroupAvatar members={memberPreview} className="class-group-avatar" />
                  <span className="class-list-main">
                    <span className="class-list-row-head">
                      <strong>{classItem.name}</strong>
                      <span className="class-list-row-tags">
                        {parseList(classItem.tags).map(tag => <Tag key={tag} size="sm" tone="neutral">{tag}</Tag>)}
                      </span>
                    </span>
                    <span className="class-list-campus">{classItem.campus}</span>
                  </span>
                </span>
                <span className="class-list-fields">
                  <span className="class-list-row-meta">
                    <span><small>任课老师</small><span>{classItem.teachers.join('、')}</span></span>
                  </span>
                  <span className="class-list-row-meta class-list-count-row">
                    <span><small>在班人数</small><strong>{enrolled}/{classItem.capacity}</strong></span>
                    <span><small>已上/已排</small><strong>{classItem.scheduledLessons}/{classItem.plannedLessons}</strong></span>
                  </span>
                </span>
              </button>
            </article>;
          })}
        </div>
        <ListEnd />
      </> : <div className="management-empty" role="status">
        <EmptyStateIllustration />
        <h2>没有符合条件的班级</h2>
        <p>调整搜索关键词或筛选条件后再试</p>
        {(keyword || filterActive) && <Button variant="text" onClick={clearConditions}>清除条件</Button>}
      </div>}
      </div>
    </div>

    <FilterSheet open={filterOpen} onOpenChange={setFilterOpen} title="筛选班级" finalFocus={filterButtonRef}
      onReset={() => setFilterDraft(defaultClassFilters())}
      onConfirm={() => {
        setFilters(copyClassFilters(filterDraft));
        setFilterOpen(false);
      }}>
      <div className="sheet-filter-panel class-filter-panel">
        <FilterSection title="班级设置">
          <div className="class-filter-choice-groups">
            <FilterSectionChips label="班型" options={MANAGEMENT_CLASS_TYPES.map(value => ({ value, label: value }))}
              value={filterDraft.timeTypes} onToggle={value => toggleFilterValue('timeTypes', value as ManagementClassType)} />
            <FilterSectionChips label="课程类型" options={MANAGEMENT_COURSE_TYPES.map(value => ({ value, label: value }))}
              value={filterDraft.courseTypes} onToggle={value => toggleFilterValue('courseTypes', value as ManagementCourseType)} />
            <FilterSectionChips label="班级类型" options={MANAGEMENT_CLASS_KINDS.map(value => ({ value, label: value }))}
              value={filterDraft.classKinds} onToggle={value => toggleFilterValue('classKinds', value as ManagementClassKind)} />
          </div>
        </FilterSection>
        <FilterSection title="状态">
          <div className="class-filter-choice-groups">
            <FilterSectionChips label="结业状态" options={classClosedStatusOptions.map(value => ({ value, label: value }))}
              value={filterDraft.closedStatuses} onToggle={value => toggleFilterValue('closedStatuses', value as ClassClosedStatus)} />
            <FilterSectionChips label="排课情况" options={classScheduleStatusOptions.map(value => ({ value, label: value }))}
              value={filterDraft.scheduleStatuses} onToggle={value => toggleFilterValue('scheduleStatuses', value as ClassScheduleStatus)} />
          </div>
        </FilterSection>
        <FilterSection title="归属与人员">
          <FilterSectionRows label="归属与人员">
            {(Object.keys(classSingleFilterMeta) as ClassSingleFilterKey[]).map(key => <FilterSectionRow key={key}
              label={classSingleFilterMeta[key]} summary={filterDraft[key]} placeholder="不限" onClick={() => openSingleFilter(key)} />)}
          </FilterSectionRows>
        </FilterSection>
      </div>
    </FilterSheet>

    <BottomSheet stacked stackLevel={2} open={singleFilterKey !== null} onOpenChange={open => { if (!open) setSingleFilterKey(null); }}
      title={singleFilterKey ? `选择${classSingleFilterMeta[singleFilterKey]}` : ''}>
      {singleFilterKey && <SheetSelectionList label={classSingleFilterMeta[singleFilterKey]} indicator="list"
        options={[{ value: '', label: '不限' }, ...singleFilterOptions(singleFilterKey).map(value => ({ value, label: value }))]}
        value={singleFilterDraft} onChange={applySingleFilter} onReselect={() => setSingleFilterKey(null)} />}
    </BottomSheet>
    <ClassFormSheet key={creating ? 'create-open' : 'create-closed'} open={creating} classItem={undefined} onOpenChange={onCreatingChange} onSave={onSaveClass} />
  </>;
}

export function ClassDetailView({
  preview,
  classItem,
  data,
  backLabel,
  onBack,
  onOpenStudent,
  onSaveClass,
  onDeleteClass,
  scheduleData,
}: {
  preview: boolean;
  classItem: ManagementClass;
  data: ManagementData;
  backLabel: string;
  onBack: () => void;
  onOpenStudent: (studentId: string) => void;
  onSaveClass: (next: ManagementClass) => void;
  onDeleteClass: (classId: string) => void;
  scheduleData: ScheduleData;
}) {
  const { showToast } = useToast();
  const pageRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<ClassDetailTab>('students');
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [entryStart, setEntryStart] = useState('');
  const [entryEnd, setEntryEnd] = useState('');
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const [selectedRosterIds, setSelectedRosterIds] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [addQuery, setAddQuery] = useState('');
  const [addTab, setAddTab] = useState<AddStudentTab>('unassigned');
  const [addSelectedIds, setAddSelectedIds] = useState<string[]>([]);
  const [removePickerOpen, setRemovePickerOpen] = useState(false);
  const [removeQuery, setRemoveQuery] = useState('');
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removeDate, setRemoveDate] = useState(MANAGEMENT_TODAY);
  const [removeReason, setRemoveReason] = useState('');
  const [removeError, setRemoveError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [graduateOpen, setGraduateOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileStudentId, setProfileStudentId] = useState<string | null>(null);
  const [scheduleDate, setScheduleDate] = useState(todayIso);
  const [calendarFolded, setCalendarFolded] = useState(true);

  const members = classItem.memberIds
    .map(id => data.students.find(student => student.id === id))
    .filter((student): student is ManagementStudent => Boolean(student));
  const keyword = query.trim();
  const visibleMembers = members.filter(student => {
    const entryDate = student.joinedAt;
    return (!keyword || student.name.includes(keyword) || student.phone.includes(keyword))
      && (!entryStart || entryDate >= entryStart)
      && (!entryEnd || entryDate <= entryEnd);
  });
  const remaining = Math.max(0, classItem.capacity - members.length);
  const addKeyword = addQuery.trim();
  const assignedStudentIds = getAssignedStudentIds(data);
  const addCandidates = data.students
    .filter(student => !classItem.memberIds.includes(student.id))
    .filter(student => assignedStudentIds.has(student.id) === (addTab === 'assigned'))
    .filter(student => !addKeyword || student.name.includes(addKeyword) || student.phone.includes(addKeyword));
  const removeKeyword = removeQuery.trim();
  const removeCandidates = members.filter(student => !removeKeyword || student.name.includes(removeKeyword) || student.phone.includes(removeKeyword));
  const full = members.length >= classItem.capacity;
  const tabs: readonly { value: ClassDetailTab; label: string; panelId: string }[] = [
    { value: 'students', label: `学员（${members.length}）`, panelId: 'class-detail-panel' },
    { value: 'schedule', label: '课表', panelId: 'class-detail-panel' },
    { value: 'seats', label: '座位表', panelId: 'class-detail-panel' },
  ];
  const scheduleMonthDays = getMonthGrid(scheduleDate);
  const scheduleWeeks = Array.from({ length: scheduleMonthDays.length / 7 }, (_, index) =>
    scheduleMonthDays.slice(index * 7, index * 7 + 7));
  const activeScheduleWeek = Math.max(0, scheduleWeeks.findIndex(week => week.some(day => day.iso === scheduleDate)));
  const scheduleCourseCounts = new Map<string, number>();
  for (const course of scheduleData.courses ?? sampleCourses) {
    if (course.title !== classItem.scheduleTitle) continue;
    scheduleCourseCounts.set(course.date, (scheduleCourseCounts.get(course.date) ?? 0) + 1);
  }
  const scheduleMonth = scheduleDate.slice(0, 7);
  const scheduleMonthCount = [...scheduleCourseCounts.entries()]
    .filter(([date]) => date.startsWith(scheduleMonth))
    .reduce((total, [, count]) => total + count, 0);
  const seatCount = Math.max(classItem.capacity, Math.ceil((Math.max(classItem.capacity, members.length) + 3) / 5) * 5);
  let seatStudentIndex = 0;
  const seats = Array.from({ length: seatCount }, (_, index) => {
    const blocked = blockedSeatIndexes.has(index);
    return { index, blocked, student: blocked ? null : members[seatStudentIndex++] };
  });

  useEffect(() => {
    if (!expanded) return;
    const scroll = pageRef.current?.closest<HTMLElement>('.product-scroll');
    if (!scroll) return;
    let lastTop = scroll.scrollTop;
    const onScroll = () => {
      const nextTop = scroll.scrollTop;
      if (nextTop > lastTop + 8) {
        setExpanded(false);
        return;
      }
      lastTop = nextTop;
    };
    scroll.addEventListener('scroll', onScroll, { passive: true });
    return () => scroll.removeEventListener('scroll', onScroll);
  }, [expanded]);

  function toggleRosterStudent(studentId: string) {
    setSelectedRosterIds(current => current.includes(studentId) ? current.filter(id => id !== studentId) : [...current, studentId]);
  }

  function toggleAddStudent(studentId: string) {
    setAddSelectedIds(current => {
      if (current.includes(studentId)) return current.filter(id => id !== studentId);
      if (current.length >= remaining) {
        showToast({ message: `最多还可添加 ${remaining} 位学员` });
        return current;
      }
      return [...current, studentId];
    });
  }

  function addStudents() {
    if (!addSelectedIds.length) return;
    onSaveClass({ ...classItem, memberIds: [...classItem.memberIds, ...addSelectedIds] });
    showToast({ message: `已添加 ${addSelectedIds.length} 位学员` });
    setAddSelectedIds([]);
    setAddQuery('');
    setAddOpen(false);
  }

  function removeStudents() {
    if (!removeDate || !removeReason.trim()) {
      setRemoveError('请填写出班日期和出班原因。');
      return;
    }
    onSaveClass({ ...classItem, memberIds: classItem.memberIds.filter(id => !selectedRosterIds.includes(id)) });
    showToast({ message: `已从班级移除 ${selectedRosterIds.length} 位学员` });
    setRemoveOpen(false);
    setSelectedRosterIds([]);
    setRemoveReason('');
    setRemoveError('');
  }

  const rosterFooter = tab === 'students' && !classItem.graduated ? <div className="class-roster-footer">
    <Button variant="soft" disabled={!members.length} onClick={() => {
      setSelectedRosterIds([]);
      setRemoveQuery('');
      setRemovePickerOpen(true);
    }}>移除学员</Button>
    <Button disabled={full} onClick={() => {
      if (full) return;
      setAddSelectedIds([]);
      setAddQuery('');
      setAddTab('unassigned');
      setAddOpen(true);
    }}>{full ? '已满班' : '添加学员'}</Button>
  </div> : undefined;

  return <>
    <AppPage title="班级详情" preview={preview} background="brand" className="class-detail-shell" backLabel={backLabel} onBack={onBack} scrollKey={`class-${classItem.id}`}
      actions={<PopoverMenu label="班级更多操作" placement="bottom-end" open={moreOpen} onOpenChange={setMoreOpen}
        trigger={<button type="button" className="app-page-icon-button" aria-label="更多"><Icon name="more" size="md" /></button>}
        actions={[
          { key: 'schedule', label: '排课', icon: 'calendar', onSelect: () => setTab('schedule') },
          { key: 'edit', label: '修改', icon: 'pen', onSelect: () => setEditOpen(true) },
          { key: 'graduate', label: '结业', icon: 'check-circle', disabled: classItem.graduated, onSelect: () => setGraduateOpen(true) },
          { key: 'delete', label: '删除', icon: 'a-delete-oneshanchu1', danger: true, onSelect: () => setDeleteOpen(true) },
        ]} />}
      footer={rosterFooter}
      headerExtra={<div className="class-profile-identity class-profile-identity--sticky">
        <ClassGroupAvatar members={members} className="class-group-avatar class-group-avatar--hero" />
        <div>
          <div className="class-profile-name-row">
            <strong>{classItem.name}</strong>
            {parseList(classItem.tags).map(tag => <Tag key={tag} size="sm" tone="brand">{tag}</Tag>)}
            {full && <Tag size="sm" tone="warning" className="class-profile-full">满班</Tag>}
            {classItem.graduated && <Tag size="sm" tone="neutral">已结业</Tag>}
          </div>
          <p>{classItem.campus} · {classItem.teachers.join('、')}</p>
        </div>
      </div>}>
      <div ref={pageRef} className="class-detail-page">
        <section className="class-profile-hero" aria-label="班级信息">
          <dl className="class-profile-summary">
            <div><dt>在班人数</dt><dd>{members.length}/{classItem.capacity}</dd></div>
            <div><dt>已上/已排</dt><dd>{classItem.scheduledLessons}/{classItem.plannedLessons}</dd></div>
            <div><dt>教室</dt><dd>{classItem.room}</dd></div>
          </dl>
          {expanded && <dl className="class-profile-details">
            <div><dt>所属课程</dt><dd>{classItem.course}</dd></div>
            <div><dt>可上课课程</dt><dd>{classItem.availableCourses.join('、')}</dd></div>
            <div><dt>上课时间</dt><dd>{classItem.time || '尚未排课'}</dd></div>
            <div><dt>班级标签</dt><dd>{classItem.tags || '—'}</dd></div>
            <div><dt>开班日期</dt><dd>{classItem.startDate || '—'}</dd></div>
            <div><dt>结业日期</dt><dd>{classItem.endDate || '—'}</dd></div>
            <div><dt>班主任</dt><dd>{classItem.headteacher}</dd></div>
            <div><dt>任课老师</dt><dd>{classItem.teachers.join('、')}</dd></div>
            <div><dt>助教</dt><dd>{classItem.assistant}</dd></div>
            <div className="wide"><dt>备注</dt><dd>{classItem.note || '—'}</dd></div>
          </dl>}
          <button type="button" className="class-profile-expand" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
            <span>{expanded ? '收起班级信息' : '查看班级信息'}</span><Icon name={expanded ? 'up' : 'down'} size="sm" />
          </button>
        </section>
        <div className="class-detail-tabs">
          <Tabs label="班级详情分类" items={tabs} value={tab} onValueChange={next => { setProfileStudentId(null); setTab(next); }} />
        </div>
        <section className="class-detail-panel" id="class-detail-panel" role="tabpanel" aria-label={tabs.find(item => item.value === tab)?.label}>
          {tab === 'students' && <>
            <Search className="management-search class-roster-search" label="搜索班级学员" placeholder="搜索班级学员" clearLabel="清除搜索"
              value={query} onValueChange={setQuery} actions={<>
                <button type="button" className="class-roster-date-trigger" data-active={entryStart || entryEnd ? true : undefined}
                  aria-label="选择入班时间区间" aria-haspopup="dialog" aria-expanded={dateFilterOpen} onClick={() => setDateFilterOpen(true)}>
                  <Icon name="calendar" size="sm" />
                  <span>入班时间</span>
                  <Icon name="down" size="xs" />
                </button>
              </>} />
            {(keyword || entryStart || entryEnd) && <div className="class-roster-filter-summary" aria-live="polite">
              <span>筛选结果 <strong>{visibleMembers.length}</strong> / 共 {members.length} 人</span>
              <button type="button" className="management-clear-filters" onClick={() => { setQuery(''); setEntryStart(''); setEntryEnd(''); }}>清除筛选</button>
            </div>}
            {visibleMembers.length > 0 ? <div className="class-roster-list" role="list" aria-label="班级学员">
              {visibleMembers.map(student => {
                const visibleTags = student.tags.slice(0, 2);
                const extraTagCount = student.tags.length - visibleTags.length;
                const statusTone = student.status === '在读' ? 'success' : student.status === '试听' ? 'warning' : student.status === '休学' ? 'info' : 'neutral';
                const studentCategory = student.status === '试听' ? '试听学员' : student.status === '退学' ? '历史学员' : '正式学员';
                return <div className="class-roster-row" role="listitem" key={student.id}>
                  <div className="class-roster-main">
                    <Popover
                      appearance="dark"
                      placement="bottom-start"
                      className="class-roster-profile-popover"
                      label={`${student.name}的学员资料`}
                      open={profileStudentId === student.id}
                      onOpenChange={open => setProfileStudentId(current => open ? student.id : current === student.id ? null : current)}
                      trigger={<button type="button" className="class-roster-avatar-trigger" aria-label={`查看${student.name}的学员资料`}>
                        <Avatar className="management-avatar" name={student.name} identity={student.id} src={student.avatar} />
                      </button>}
                      content={<>
                        <header className="class-roster-profile-head">
                          <span><strong>{student.name}</strong><small>{student.code ?? '—'}</small></span>
                          <button type="button" className="class-roster-profile-open" aria-label={`进入${student.name}学员详情`}
                            onClick={() => { setProfileStudentId(null); onOpenStudent(student.id); }}>
                            <Icon name="right" size="sm" />
                          </button>
                        </header>
                        <p className="class-roster-profile-phone">{student.phone}</p>
                        {student.tags.length > 0 && <div className="class-roster-profile-tags" aria-label="学员标签">
                          {student.tags.map(tag => <span key={tag}>{tag}</span>)}
                        </div>}
                        <dl className="class-roster-profile-metrics">
                          <div><dt>学员状态</dt><dd><Tag size="sm" tone={statusTone}>{student.status}</Tag></dd></div>
                          <div><dt>学员类别</dt><dd>{studentCategory}</dd></div>
                        </dl>
                      </>}
                    />
                    <span className="class-roster-copy">
                      <span className="class-roster-heading">
                        <strong>{student.name}</strong>
                        {visibleTags.length > 0 && <span className="class-roster-tags" aria-label="学员标签">
                          {visibleTags.map(tag => <Tag key={tag} size="sm" tone="neutral">{tag}</Tag>)}
                          {extraTagCount > 0 && <Tag size="sm" tone="neutral" className="class-roster-tag-more">+{extraTagCount}</Tag>}
                        </span>}
                      </span>
                      <span className="class-roster-meta">
                        <small>{student.joinedAt} 入班</small>
                        <strong>剩余 {formatLessonCount(student.remainingLessons)} 课时</strong>
                      </span>
                    </span>
                  </div>
                </div>;
              })}
            </div> : <div className="class-detail-empty" role="status">
              <Icon name="user-group" size="lg" />
              <strong>{query || entryStart || entryEnd ? '没有匹配的学员' : '班级里还没有学员'}</strong>
              <span>{query || entryStart || entryEnd ? '调整关键词或入班日期后再试' : '点击“添加学员”后，学员会显示在这里'}</span>
            </div>}
          </>}
          {tab === 'schedule' && <div className="class-detail-month">
            <div className="class-detail-month-head">
              <button type="button" aria-label="上个月" onClick={() => setScheduleDate(current => shiftMonths(current, -1))}>
                <Icon name="left" size="base" />
              </button>
              <div>
                <strong>{formatMonthHeading(scheduleDate)}</strong>
                <small>共 {scheduleMonthCount} 节课</small>
              </div>
              <button type="button" className="today" aria-label="回到今天" onClick={() => setScheduleDate(todayIso)}>今</button>
              <button type="button" aria-label="下个月" onClick={() => setScheduleDate(current => shiftMonths(current, 1))}>
                <Icon name="right" size="base" />
              </button>
            </div>
            <div className="schedule-month-weekdays">{weekdayHeaders.map(day => <span key={day}>{day}</span>)}</div>
            <div className="class-detail-month-weeks">
              {scheduleWeeks.map((week, index) => <div key={`${scheduleMonth}-${index}`} className="class-detail-month-week" hidden={calendarFolded && index !== activeScheduleWeek}>
                <div className="schedule-month-cells">
                  {week.map(cell => {
                    const count = scheduleCourseCounts.get(cell.iso) ?? 0;
                    const selected = cell.iso === scheduleDate;
                    const isToday = cell.iso === todayIso;
                    return <button key={cell.iso} type="button" className="schedule-month-cell"
                      data-out={!cell.inMonth || undefined}
                      data-selected={selected || undefined}
                      data-today={isToday || undefined}
                      aria-pressed={selected}
                      aria-label={`${cell.iso}${count ? `，${count} 节课` : ''}`}
                      onClick={() => setScheduleDate(cell.iso)}>
                      <span className="schedule-month-num">{isToday && !selected ? '今' : cell.day}</span>
                      <small className="schedule-month-count">{count ? `${count}节` : ''}</small>
                    </button>;
                  })}
                </div>
              </div>)}
            </div>
            <button type="button" className="schedule-fold-btn" aria-expanded={!calendarFolded} aria-label={calendarFolded ? '展开月历' : '收起月历'}
              onClick={() => setCalendarFolded(value => !value)}>
              <svg className="schedule-fold-svg" data-folded={calendarFolded || undefined} width="36" height="10" viewBox="0 0 36 10" fill="none" aria-hidden="true">
                <path className="schedule-fold-line" d={calendarFolded ? 'M3 5L18 5L33 5' : 'M3 7.5L18 2.5L33 7.5'} stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>}
          {tab === 'seats' && <div className="class-detail-seats">
            <h2>{classItem.room || '未设置教室'}</h2>
            <div className="class-detail-stage">讲台</div>
            <div className="class-detail-legend">
              <span><i className="occupied" />已入座</span>
              <span><i />空座位</span>
              <span><i className="blocked" />不可用</span>
            </div>
            <div className="class-detail-seat-grid">
              {seats.map(seat => {
                const row = Math.floor(seat.index / 5) + 1;
                const column = (seat.index % 5) + 1;
                return <button key={seat.index} type="button" className={seat.blocked ? 'blocked' : seat.student ? 'occupied' : ''}
                  disabled={seat.blocked} onClick={() => seat.student
                    ? onOpenStudent(seat.student.id)
                    : showToast({ message: `座位 ${row}-${column} 暂未安排学员` })}>
                  <span>{seat.blocked ? '×' : seat.student ? seat.student.name : '空'}</span>
                  <small>{row}-{column}</small>
                </button>;
              })}
            </div>
          </div>}
        </section>
      </div>
    </AppPage>

    <BottomSheet open={addOpen} onOpenChange={setAddOpen} title={`添加学员 · 剩余 ${remaining} 个名额`} mode="editor"
      footer={<SheetActions secondary={{ label: '取消', onClick: () => setAddOpen(false) }} primary={{ label: addSelectedIds.length ? `添加学员（${addSelectedIds.length}）` : '请选择学员', disabled: !addSelectedIds.length, onClick: addStudents }} />}>
      <div className="class-add-sheet">
        <Search label="搜索可添加学员" placeholder="输入姓名或手机号" clearLabel="清除搜索" value={addQuery} onValueChange={setAddQuery} />
        <Tabs label="学员分组" value={addTab} onValueChange={value => setAddTab(value as AddStudentTab)} layout="content"
          items={[{ value: 'unassigned', label: '未分班', panelId: 'class-add-panel' }, { value: 'assigned', label: '已分班', panelId: 'class-add-panel' }]} />
        {addCandidates.length > 0 ? <div className="class-add-list" aria-label="可添加学员">
          {addCandidates.map(student => {
            const selected = addSelectedIds.includes(student.id);
            const disabled = !selected && addSelectedIds.length >= remaining;
            return <button key={student.id} type="button" className={selected ? 'selected' : ''} disabled={disabled}
              aria-pressed={selected} aria-label={`${selected ? '取消选择' : '选择'}${student.name}`} onClick={() => toggleAddStudent(student.id)}>
              <i aria-hidden="true">{selected && <Icon name="check" size="sm" />}</i>
              <Avatar className="management-avatar" name={student.name} identity={student.id} src={student.avatar} />
              <span className="class-add-copy"><strong>{student.name}</strong><small>{student.code} · {campusLabelById(student.campus)}</small><em>剩余课时：{formatLessonCount(student.remainingLessons)}</em></span>
            </button>;
          })}
        </div> : <div className="class-detail-empty" role="status">
          <Icon name="user-group" size="lg" />
          <strong>没有符合条件的学员</strong>
          <span>更换关键词或其他分组后再试</span>
        </div>}
      </div>
    </BottomSheet>

    <BottomSheet open={removePickerOpen} onOpenChange={setRemovePickerOpen} title="选择要移除的学员" mode="editor"
      footer={<SheetActions secondary={{ label: '取消', onClick: () => { setRemovePickerOpen(false); setSelectedRosterIds([]); setRemoveQuery(''); } }}
        primary={{
          label: selectedRosterIds.length ? `下一步（${selectedRosterIds.length}）` : '请选择学员',
          disabled: !selectedRosterIds.length,
          onClick: () => {
            setRemoveDate(MANAGEMENT_TODAY);
            setRemoveReason('');
            setRemoveError('');
            setRemovePickerOpen(false);
            setRemoveOpen(true);
          },
        }} />}>
      <div className="class-add-sheet">
        <Search label="搜索要移除的学员" placeholder="输入姓名或手机号" clearLabel="清除搜索" value={removeQuery} onValueChange={setRemoveQuery} />
        {removeCandidates.length > 0 ? <div className="class-add-list" aria-label="可移除学员">
          {removeCandidates.map(student => {
            const selected = selectedRosterIds.includes(student.id);
            return <button key={student.id} type="button" className={selected ? 'selected' : ''}
              aria-pressed={selected} aria-label={`${selected ? '取消选择' : '选择'}${student.name}`} onClick={() => toggleRosterStudent(student.id)}>
              <i aria-hidden="true">{selected && <Icon name="check" size="sm" />}</i>
              <Avatar className="management-avatar" name={student.name} identity={student.id} src={student.avatar} />
              <span className="class-add-copy"><strong>{student.name}</strong><small>{student.code} · {campusLabelById(student.campus)}</small><em>剩余课时：{formatLessonCount(student.remainingLessons)}</em></span>
            </button>;
          })}
        </div> : <div className="class-detail-empty" role="status">
          <Icon name="user-group" size="lg" />
          <strong>没有符合条件的学员</strong>
          <span>更换关键词后再试</span>
        </div>}
      </div>
    </BottomSheet>

    <BottomSheet open={removeOpen} onOpenChange={setRemoveOpen} title={`移除学员（${selectedRosterIds.length}）`} mode="editor"
      footer={<>{removeError && <p className="management-form-error" role="alert">{removeError}</p>}<SheetActions secondary={{ label: '取消', onClick: () => setRemoveOpen(false) }} primary={{ label: '确认移除', tone: 'danger', onClick: removeStudents }} /></>}>
      <div className="class-remove-sheet">
        <div className="class-remove-names">
          {members.filter(student => selectedRosterIds.includes(student.id)).map(student => <span key={student.id}>{student.name}</span>)}
        </div>
        <Input layout="external" label="出班日期" required type="date" value={removeDate} onValueChange={value => { setRemoveDate(value); setRemoveError(''); }} />
        <Input layout="external" label="出班原因" required multiline value={removeReason} onValueChange={value => { setRemoveReason(value); setRemoveError(''); }} placeholder="请输入出班原因" />
      </div>
    </BottomSheet>

    <DateRangePickerSheet open={dateFilterOpen} onOpenChange={setDateFilterOpen} title="选择入班时间区间"
      today={MANAGEMENT_TODAY} value={[entryStart, entryEnd]} onConfirm={value => { setEntryStart(value[0]); setEntryEnd(value[1]); }} />

    <Dialog open={graduateOpen} onOpenChange={setGraduateOpen} title="确认班级结业？" actions={[
      { label: '暂不结业' },
      { label: '确认结业', onSelect: () => { onSaveClass({ ...classItem, graduated: true }); showToast({ message: '班级已标记为结业' }); } },
    ]}><p>结业后将停止该班级的日常排课与分班操作。</p></Dialog>
    <ClassFormSheet key={`${classItem.id}-${editOpen ? 'open' : 'closed'}`} open={editOpen} classItem={classItem} onOpenChange={setEditOpen} onSave={onSaveClass} />
    <Dialog open={deleteOpen} onOpenChange={setDeleteOpen} title="确认删除班级？" actions={[
      { label: '取消' },
      { label: '删除', danger: true, onSelect: () => { onDeleteClass(classItem.id); setDeleteOpen(false); showToast({ message: '班级已删除' }); onBack(); } },
    ]}><p>删除「{classItem.name}」后，班级资料将从班级列表移除。</p></Dialog>
  </>;
}
