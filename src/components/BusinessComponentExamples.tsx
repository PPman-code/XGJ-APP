import { useEffect, useRef, useState } from 'react';
import { CaseImagePreview } from './CaseImagePreview';
import { ImageCropPage } from './ImageCropPage';
import { RollCallAbsenceSheet } from '../pages/teacher-app/v1/RollCallAbsenceSheet';
import { CampusPickerSheet } from '../pages/teacher-app/v1/CampusPickerSheet';
import { ClassPickerPage, type ClassChoiceOption, type ClassForm } from '../pages/teacher-app/v1/ClassPickerPage';
import { RoomPickerPage } from '../pages/teacher-app/v1/RoomPickerPage';
import { ScheduleChoiceSheet } from '../pages/teacher-app/v1/ScheduleChoiceSheet';
import { courseOption } from '../pages/teacher-app/v1/course-choice-model';
import { ScheduleRepeatSheet } from '../pages/teacher-app/v1/ScheduleRepeatSheet';
import { ScheduleTimeSheet, ScheduleTimeSummary } from '../pages/teacher-app/v1/ScheduleTimeSheet';
import { ScheduleDisplaySheet, ScheduleDisplaySummary } from '../pages/teacher-app/v1/ScheduleDisplaySheet';
import { defaultWeekRanges, type ScheduleDisplayValue } from '../pages/teacher-app/v1/schedule-display-model';
import { emptyScheduleRepeat, getScheduleDates } from '../pages/teacher-app/v1/schedule-form-model';
import { ScheduleRepeatSummary } from '../pages/teacher-app/v1/ScheduleRepeatSummary';
import { useToast } from './ui/useToast';
import { StudentPickerPage } from '../pages/teacher-app/v1/StudentPickerPage';
import { TeacherPickerPage, type TeacherRoleMap } from '../pages/teacher-app/v1/TeacherPickerPage';
import { getOrganizationTeachers } from '../pages/teacher-app/v1/teacher-organization';
import { WeekPickerSheet } from '../pages/teacher-app/v1/WeekPickerSheet';
import { PersonAvailabilityStatus, type PersonPickerAvailability } from '../pages/teacher-app/v1/PersonPickerAvailability';
import { createSeedStudents, type EnrollmentStudent } from '../pages/teacher-app/v1/enrollment/enrollment-model';
import { HUNAN_CAMPUS_OPTIONS } from '../mocks/campuses';
import { getMonday, shiftDays, toIso } from '../pages/teacher-app/v1/schedule-date';
import { demoTeacherSchool } from '../mocks/teacher-organization';
import { dateRangeLabel, type DateRange } from '../lib/date-range';
import { Cell, CellGroup } from './ui/Cell';
import { Avatar } from './ui/Avatar';
import { DateRangePickerSheet } from './ui/DateRangePickerSheet';
import { FilterPage, FilterSheet } from './ui/FilterPage';
import { FilterSection, FilterSectionChips, FilterSectionCollapse, FilterSectionRow, FilterSectionRows } from './ui/FilterSection';

const DEMO_STUDENTS = createSeedStudents();
const DEMO_ABSENT_STUDENTS = DEMO_STUDENTS.slice(0, 2).map(({ name, avatar }) => ({ name, photo: avatar }));

/** 筛选演示用的条件值：归属单选，状态与级别可多选（空数组 = 全部）。 */
type DemoFilter = {
  scope: 'all' | 'self' | 'subordinates';
  statuses: string[];
  levels: string[];
  /** 复杂筛选里走下拉的条件：归属人、校区和跟进顾问。 */
  campus: string;
  advisor: string;
  sources: string[];
  customThree: string[];
  customTwo: string[];
  customLong: string[];
};
/** 复杂筛选里平铺的那几组维度。 */
type DemoDimensionKey = 'statuses' | 'levels' | 'sources' | 'customThree' | 'customTwo' | 'customLong';
const DEMO_FILTER_STATUSES = ['待跟进', '已联系', '已到访', '已成交', '已流失'];
const DEMO_FILTER_LEVELS = ['A 高意向', 'B 中意向', 'C 低意向'];
const DEMO_FILTER_SOURCES = ['地推', '转介绍', '线上投放', '门店自然客流'];
const DEMO_FILTER_ADVISORS = ['李老师', '王老师', '周老师', '陈老师'];
const DEMO_CUSTOM_THREE = ['选项一', '选项二', '选项三', '选项四', '选项五'];
const DEMO_CUSTOM_TWO = ['标准字段 A', '标准字段 B', '标准字段 C'];
const DEMO_CUSTOM_LONG = [
  '常规短选项',
  '这是一个超长的自定义字段选项用于测试换行',
  '短标签',
  '另一条字数较多的自定义选项文本自动换行展示',
  '中等长度字段',
];
const EMPTY_DEMO_FILTER: DemoFilter = {
  scope: 'all',
  statuses: [],
  levels: [],
  campus: '',
  advisor: '',
  sources: [],
  customThree: [],
  customTwo: [],
  customLong: [],
};

/** 业务组件的设计进度：done = 🟢 已完成，wip = 🔴 仍在修改。改状态只动这张表。 */
const COMPONENT_STATUS = {
  选择校区: 'done',
  选择课程: 'done',
  选择班级: 'done',
  选择教室: 'done',
  '选择教室（页面）': 'done',
  '选择教室（多选）': 'done',
  选择学员: 'done',
  '选择学员（多选）': 'done',
  选择老师: 'done',
  '选择老师（多选）': 'done',
  选择一周: 'done',
  选择日期区间: 'done',
  重复规则: 'done',
  缺勤原因: 'done',
  上课时段: 'done',
  课表显示方式: 'done',
  图片预览: 'done',
  裁切图片: 'wip',
  '筛选（复杂）': 'done',
  '筛选（简单）': 'done',
} as const satisfies Record<string, 'done' | 'wip'>;

/** 标记只是进度提示，用 aria-hidden 让它不进入读屏的可访问名。 */
function ComponentStatus({ label }: { label: keyof typeof COMPONENT_STATUS }) {
  const done = COMPONENT_STATUS[label] === 'done';
  return <span className="business-component-status" aria-hidden="true" title={done ? '已完成' : '进行中'}>{done ? '🟢' : '🔴'}</span>;
}

const demoCourses = [
  '少儿水彩', '素描基础', '阅读写作', '语文课', '钢琴启蒙', '漫画创作', '创意手工',
  '少儿编程', '硬笔书法', '尤克里里', '陶艺体验', '英语绘本', '国际象棋', '儿童口才', '体适能训练',
];
const demoRooms = [
  { value: '美术1教室', campus: 'east' },
  { value: '美术2教室', campus: 'east' },
  { value: '阅览室', campus: 'east' },
  { value: '钢琴室', campus: 'south' },
  { value: '手工坊', campus: 'west' },
  { value: '综合教室A', campus: 'north' },
  { value: '综合教室B', campus: 'north' },
] as const;
const demoRoomPageOptions = [
  ...demoRooms,
  { value: '书法教室', campus: 'east' },
  { value: '创客实验室', campus: 'east' },
  { value: '舞蹈教室', campus: 'south' },
  { value: '合唱教室', campus: 'south' },
  { value: '音乐排练室', campus: 'south' },
  { value: '陶艺教室', campus: 'west' },
  { value: '绘本教室', campus: 'west' },
  { value: '科学活动室', campus: 'west' },
  { value: '多媒体教室', campus: 'north' },
  { value: '体能训练室', campus: 'north' },
  { value: '编程教室', campus: 'north' },
];
// 班级模拟数据：覆盖每个课程与各个校区，并带上班级类型、结业状态、任课老师和在读人数，
// 用来演示筛选和列表里那一屏字段。容量为 0 表示这个班没设上限。
const demoClasses: readonly ClassChoiceOption[] = [
  { title: '少儿水彩 · A 班', course: '少儿水彩', campus: 'east', type: '常规班级', teacher: '李老师', students: { enrolled: 6, capacity: 10 } },
  { title: '少儿水彩 · B 班', course: '少儿水彩', campus: 'west', type: '常规班级', teacher: '李老师', students: { enrolled: 4, capacity: 10 } },
  { title: '少儿水彩 · 启蒙班', course: '少儿水彩', campus: 'east', type: '试听班级', teacher: '王老师', students: { enrolled: 3, capacity: 8 } },
  { title: '素描基础 · A 班', course: '素描基础', campus: 'east', type: '常规班级', teacher: '王老师', students: { enrolled: 8, capacity: 8 } },
  { title: '素描基础 · C 班', course: '素描基础', campus: 'east', type: '常规班级', teacher: '王老师', students: { enrolled: 5, capacity: 8 } },
  { title: '素描基础 · 冲刺班', course: '素描基础', campus: 'center', type: '补课班级', teacher: '陈老师', students: { enrolled: 2, capacity: 6 } },
  { title: '素描基础 · 结业 A 班', course: '素描基础', campus: 'east', type: '常规班级', graduated: true, teacher: '王老师', students: { enrolled: 8, capacity: 8 } },
  { title: '阅读写作 · B 班', course: '阅读写作', campus: 'east', type: '常规班级', teacher: '周老师', students: { enrolled: 7, capacity: 12 } },
  { title: '阅读写作 · 提升班', course: '阅读写作', campus: 'binjiang', type: '补课班级', teacher: '周老师', students: { enrolled: 3, capacity: 8 } },
  { title: '语文提升 · B 班', course: '语文课', campus: 'east', type: '常规班级', teacher: '李老师', students: { enrolled: 8, capacity: 10 } },
  { title: '语文提升 · 试听班', course: '语文课', campus: 'east', type: '试听班级', teacher: '周老师', students: { enrolled: 1, capacity: 6 } },
  { title: '创意手工 · A 班', course: '创意手工', campus: 'north', type: '常规班级', teacher: '李老师', students: { enrolled: 9, capacity: 10 } },
  { title: '创意手工 · 周末班', course: '创意手工', campus: 'north', type: '常规班级', teacher: '李老师', students: { enrolled: 8, capacity: 10 } },
  { title: '创意手工 · 结业班', course: '创意手工', campus: 'north', type: '常规班级', graduated: true, teacher: '周老师', students: { enrolled: 9, capacity: 9 } },
  { title: '钢琴启蒙 · A 班', course: '钢琴启蒙', campus: 'south', type: '常规班级', teacher: '陈老师', students: { enrolled: 6, capacity: 6 } },
  { title: '钢琴启蒙 · 补课班', course: '钢琴启蒙', campus: 'south', type: '补课班级', teacher: '陈老师', students: { enrolled: 2, capacity: 4 } },
  { title: '漫画创作 · A 班', course: '漫画创作', campus: 'west', type: '常规班级', teacher: '王老师', students: { enrolled: 7, capacity: 8 } },
  { title: '漫画创作 · 试听班', course: '漫画创作', campus: 'west', type: '试听班级', teacher: '王老师', students: { enrolled: 0, capacity: 6 } },
];
// 班级的授课形式：正式环境随班级档案一起下来，演示数据按班级一个对一个标，剩下的大班课都算集体班。
const demoClassForms: Record<string, ClassForm> = {
  '素描基础 · A 班': '一对多',
  '素描基础 · C 班': '一对多',
  '素描基础 · 冲刺班': '一对一',
  '阅读写作 · 提升班': '一对多',
  '语文提升 · 试听班': '一对一',
  '钢琴启蒙 · A 班': '一对一',
  '钢琴启蒙 · 补课班': '一对一',
  '漫画创作 · A 班': '一对多',
  '漫画创作 · 试听班': '一对一',
};
const demoTeachers = getOrganizationTeachers(demoTeacherSchool);
const availabilitySlot = { date: '2026-12-09', start: '14:00', end: '15:00' };
const overlappingLesson = { date: availabilitySlot.date, start: '14:30', end: '15:30' };
const followingLesson = { date: availabilitySlot.date, start: '15:00', end: '16:00' };
const demoAvailability: PersonPickerAvailability = {
  slot: availabilitySlot,
  schedules: new Map([
    ['teacher-zhou', [followingLesson]],
    ['teacher-he', [overlappingLesson]],
    ['teacher-xie', [followingLesson]],
    ['teacher-yang', [overlappingLesson]],
    ['u1', [overlappingLesson]],
    ['u2', [followingLesson]],
    ['u4', []],
    ['美术1教室', [followingLesson]],
    ['美术2教室', [overlappingLesson]],
    ['阅览室', [followingLesson]],
    ['钢琴室', [followingLesson]],
    ['手工坊', [overlappingLesson]],
    ['综合教室A', [followingLesson]],
    ['综合教室B', [overlappingLesson]],
  ]),
};

function demoCampusLabel(id: string) {
  return HUNAN_CAMPUS_OPTIONS.find(campus => campus.id === id)?.label;
}

export function BusinessComponentExamples({ preview, only, initialAvailability = true, initialCampusLocation = true }: { preview: boolean; only?: 'campus' | 'student'; initialAvailability?: boolean; initialCampusLocation?: boolean }) {
  const [picker, setPicker] = useState<'student' | 'students' | 'teacher' | 'teachers' | null>(null);
  const [showAvailability, setShowAvailability] = useState(initialAvailability);
  const [showCampusLocation, setShowCampusLocation] = useState(initialCampusLocation);
  const [sheet, setSheet] = useState<'campus' | 'course' | 'class' | 'room' | 'roomPage' | 'rooms' | 'week' | 'repeat' | 'time' | 'dateRange' | 'display' | 'absence' | null>(null);
  const [absenceReasons, setAbsenceReasons] = useState<Record<string, string>>({});
  // 筛选两个形态的演示：同一份条件，一个整屏、一个底部弹层。
  const [filterDemo, setFilterDemo] = useState<'page' | 'sheet' | null>(null);
  const [casePreview, setCasePreview] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [croppedAvatar, setCroppedAvatar] = useState<string>();
  const cropTrigger = useRef<HTMLButtonElement>(null);
  const restoreCropFocus = useRef(false);
  const [filterValue, setFilterValue] = useState<DemoFilter>(EMPTY_DEMO_FILTER);
  // 弹层里的草稿，点「确定」才写回 filterValue。
  const [filterDraft, setFilterDraft] = useState<DemoFilter>(filterValue);
  // 复杂筛选里的下拉条件：点开一行，就地补一个单选的小弹层。
  const [complexPicker, setComplexPicker] = useState<'scope' | 'campus' | 'advisor' | null>(null);
  useEffect(() => {
    if (!cropOpen && restoreCropFocus.current) {
      cropTrigger.current?.focus();
      restoreCropFocus.current = false;
    }
  }, [cropOpen]);
  useEffect(() => {
    // 右侧「页面配置」按这个上下文决定显示哪个开关：校区弹层给「显示地区定位」，
    // 教室弹层和老师/学员弹层给「显示闲忙」。
    const context = sheet === 'campus' ? 'campus' : sheet === 'room' ? 'room' : picker;
    window.parent.postMessage({ type: 'ssx-business-picker-context', picker: context }, window.location.origin);
  }, [picker, sheet]);
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'ssx-business-availability') {
        setShowAvailability(Boolean(event.data.value));
      } else if (event.data?.type === 'ssx-business-campus-location') {
        setShowCampusLocation(Boolean(event.data.value));
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  const [selected, setSelected] = useState<EnrollmentStudent>(DEMO_STUDENTS[0]);
  const [selectedMultiple, setSelectedMultiple] = useState<EnrollmentStudent[]>(() => DEMO_STUDENTS.slice(0, 2));
  const [campusId, setCampusId] = useState<string>(HUNAN_CAMPUS_OPTIONS[0].id);
  const [courseName, setCourseName] = useState<string>('');
  const [className, setClassName] = useState<string>('');
  const [roomName, setRoomName] = useState<string>('');
  const [roomPageValues, setRoomPageValues] = useState<string[]>([]);
  const [roomNames, setRoomNames] = useState<string[]>(['美术1教室', '钢琴室']);
  const classCampus = demoClasses.find(item => item.title === className)?.campus;
  const [teacherIds, setTeacherIds] = useState<string[]>([]);
  const [teacherRoles, setTeacherRoles] = useState<TeacherRoleMap>({});
  // 角色是跟着 id 一起回传的，这里顺手露一眼，确认调用方真的拿到了。
  const roleSummary = Object.keys(teacherRoles).length ? ` · ${[...new Set(Object.values(teacherRoles))].join('/')}` : '';
  const [teacherId, setTeacherId] = useState<string>();
  const [today] = useState(() => toIso(new Date()));
  const [week, setWeek] = useState(today);
  const [weekDraft, setWeekDraft] = useState(week);
  const [dateRange, setDateRange] = useState<DateRange>(['', '']);
  const [repeat, setRepeat] = useState(emptyScheduleRepeat);
  const [time, setTime] = useState<[string, string] | null>(null);
  // 课表显示方式：和周课表用同一个业务组件，示例页只存已应用的值。
  const [display, setDisplay] = useState<ScheduleDisplayValue>({ layout: 'period', ranges: defaultWeekRanges });
  const { showToast } = useToast();
  const pickedDates = getScheduleDates(repeat);
  const scheduleAvailability = time && pickedDates.length ? {
    slot: { date: pickedDates[0], start: time[0], end: time[1] },
    dates: new Set(pickedDates),
    schedules: demoAvailability.schedules,
  } : !time && repeat === emptyScheduleRepeat ? demoAvailability : undefined;
  const weekStart = getMonday(week);
  const closePicker = () => setPicker(null);
  const closeSheet = () => setSheet(null);

  // 同一份筛选内容，交给全屏页或底部弹层都能用——这就是两个组件同签名换形态的意义。
  function toggleFilterArray(key: 'statuses' | 'levels', value: string) {
    setFilterDraft(current => ({
      ...current,
      [key]: value === '全部' ? [] : current[key].includes(value)
        ? current[key].filter(item => item !== value)
        : [...current[key], value],
    }));
  }
  // 简单的筛选就是两三个平铺组：不套分类框，条件直接铺出来，靠组标题分段。
  const demoFilterBody = <div className="sheet-filter-plain">
    <FilterSectionChips
      label="客户归属"
      options={[{ value: 'all', label: '全部客户' }, { value: 'self', label: '自己负责' }, { value: 'subordinates', label: '包含下属' }]}
      value={[filterDraft.scope]}
      onToggle={scope => setFilterDraft(current => ({ ...current, scope: scope as DemoFilter['scope'] }))}
    />
    <FilterSectionChips
      label="客户状态"
      options={['全部', ...DEMO_FILTER_STATUSES].map(value => ({ value, label: value }))}
      value={filterDraft.statuses.length ? filterDraft.statuses : ['全部']}
      onToggle={value => toggleFilterArray('statuses', value)}
    />
  </div>;

  // 复杂的筛选是混搭：有的条件靠下拉（选项多、要一层弹层慢慢挑），有的就地平铺。
  function toggleDemoDimension(key: DemoDimensionKey, value: string) {
    setFilterDraft(current => {
      const picked = current[key];
      const next = value === '全部' ? [] : picked.includes(value) ? picked.filter(item => item !== value) : [...picked, value];
      return { ...current, [key]: next };
    });
  }
  const demoComplexFilterBody = <>
    <FilterSection title="内收选项">
      <FilterSectionRows label="内收选项">
        <FilterSectionRow
          label="归属人"
          summary={filterDraft.scope === 'self' ? '自己负责' : filterDraft.scope === 'subordinates' ? '包含下属' : ''}
          onClick={() => setComplexPicker('scope')}
        />
        <FilterSectionRow
          label="所属校区"
          summary={filterDraft.campus}
          onClick={() => setComplexPicker('campus')}
        />
      </FilterSectionRows>
    </FilterSection>
    <FilterSection title="内收+平铺选项">
      <FilterSectionRows label="内收+平铺选项">
        <FilterSectionRow
          label="跟进顾问"
          summary={filterDraft.advisor}
          onClick={() => setComplexPicker('advisor')}
        />
      </FilterSectionRows>
      <div className="sheet-filter-card-body">
        <FilterSectionChips
          label="客户状态"
          options={['全部', ...DEMO_FILTER_STATUSES].map(value => ({ value, label: value }))}
          value={filterDraft.statuses.length ? filterDraft.statuses : ['全部']}
          onToggle={value => toggleFilterArray('statuses', value)}
        />
        <FilterSectionChips
          label="意向级别"
          options={['全部', ...DEMO_FILTER_LEVELS].map(value => ({ value, label: value }))}
          value={filterDraft.levels.length ? filterDraft.levels : ['全部']}
          onToggle={value => toggleFilterArray('levels', value)}
        />
        {/* 平铺也能收起：默认只露一行标题，点开才铺标签。
            收起时标题后面挂着「已选 N 项」，条件藏在里面也看得见。 */}
        <FilterSectionCollapse
          label="客户来源"
          options={['全部', ...DEMO_FILTER_SOURCES].map(value => ({ value, label: value }))}
          value={filterDraft.sources.length ? filterDraft.sources : ['全部']}
          onToggle={value => toggleDemoDimension('sources', value)}
        />
      </div>
    </FilterSection>
    <FilterSection title="自定义字段">
      <div className="sheet-filter-card-body">
        <FilterSectionCollapse
          label="一行三个"
          columns={3}
          defaultOpen
          options={['全部', ...DEMO_CUSTOM_THREE].map(value => ({ value, label: value }))}
          value={filterDraft.customThree.length ? filterDraft.customThree : ['全部']}
          onToggle={value => toggleDemoDimension('customThree', value)}
        />
        <FilterSectionCollapse
          label="一行两个"
          columns={2}
          defaultOpen
          options={['全部', ...DEMO_CUSTOM_TWO].map(value => ({ value, label: value }))}
          value={filterDraft.customTwo.length ? filterDraft.customTwo : ['全部']}
          onToggle={value => toggleDemoDimension('customTwo', value)}
        />
        <FilterSectionCollapse
          label="一行两个（文字超长换行）"
          columns={2}
          defaultOpen
          options={['全部', ...DEMO_CUSTOM_LONG].map(value => ({ value, label: value }))}
          value={filterDraft.customLong.length ? filterDraft.customLong : ['全部']}
          onToggle={value => toggleDemoDimension('customLong', value)}
        />
      </div>
    </FilterSection>
  </>;
  // 摘要报的是「几项条件」：平铺的各组各算条数，下拉的校区/顾问有值就算一条。
  const filterCount = filterValue.statuses.length + filterValue.levels.length + filterValue.sources.length
    + filterValue.customThree.length + filterValue.customTwo.length + filterValue.customLong.length
    + (filterValue.campus ? 1 : 0) + (filterValue.advisor ? 1 : 0);
  const filterSummary = filterCount > 0
    ? `已选 ${filterCount} 项条件`
    : filterValue.scope === 'self' ? '自己负责' : filterValue.scope === 'subordinates' ? '包含下属' : '全部客户';
  function openFilterDemo(kind: 'page' | 'sheet') {
    setFilterDraft(structuredClone(filterValue));
    setFilterDemo(kind);
  }
  const filterShellProps = {
    title: '筛选客户',
    preview,
    onReset: () => setFilterDraft({ ...EMPTY_DEMO_FILTER }),
    onConfirm: () => { setFilterValue(filterDraft); setFilterDemo(null); },
  };

  if (casePreview || cropOpen) {
    const closeCrop = () => {
      restoreCropFocus.current = true;
      setCropOpen(false);
    };
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 'calc(var(--z-index-overlay) - 1)' }}>
        {cropOpen ? <ImageCropPage src={`${import.meta.env.BASE_URL}mock/teachers/avatar-03.png`} preview={preview}
          onCancel={closeCrop} onComplete={image => {
            setCroppedAvatar(image);
            closeCrop();
            showToast({ message: '已应用裁切图片', type: 'success' });
          }} /> : <CaseImagePreview preview={preview} onBack={() => setCasePreview(false)} />}
      </div>
    );
  }

  const classOverlay = sheet === 'class' && (
    <ClassPickerPage
      title="选择班级"
      classes={demoClasses.map(item => ({
        ...item,
        campusLabel: demoCampusLabel(item.campus ?? ''),
        form: demoClassForms[item.title] ?? '集体班',
      }))}
      value={className}
      onSelect={next => {
        const picked = demoClasses.find(item => item.title === next);
        if (picked) {
          if (picked.campus !== classCampus) setRoomName('');
          if (picked.course && picked.course !== courseName) setCourseName(picked.course);
        }
        setClassName(next);
        closeSheet();
      }}
      onBack={closeSheet}
      preview={preview}
    />
  );

  const roomOverlay = sheet === 'roomPage' && (
    <RoomPickerPage
      title="选择教室"
      rooms={demoRoomPageOptions.map(room => ({
        value: room.value,
        campus: room.campus,
        campusLabel: demoCampusLabel(room.campus),
      }))}
      values={roomPageValues}
      onSelect={next => {
        setRoomPageValues(next);
        closeSheet();
      }}
      onBack={closeSheet}
      preview={preview}
    />
  );

  const peopleOverlay = picker && (
    picker === 'teacher' || picker === 'teachers' ? <TeacherPickerPage
      preview={preview}
      school={demoTeacherSchool}
      availability={showAvailability ? scheduleAvailability : undefined}
      showTimeHint={showAvailability && !scheduleAvailability && !time}
      multiple={picker === 'teachers'}
      selectedIds={picker === 'teachers' ? teacherIds : teacherId ? [teacherId] : []}
      onConfirm={(ids, roles) => {
        if (picker === 'teachers') { setTeacherIds(ids); setTeacherRoles(roles); }
        else setTeacherId(ids[0]);
        closePicker();
      }}
      onBack={closePicker}
    /> : <StudentPickerPage
      preview={preview}
      multiple={picker === 'students'}
      students={DEMO_STUDENTS}
      availability={showAvailability ? demoAvailability : undefined}
      showAvailability={showAvailability}
      campuses={HUNAN_CAMPUS_OPTIONS}
      selectedStudentId={selected.id}
      selectedStudentIds={selectedMultiple.map(item => item.id)}
      onSelect={student => { setSelected(student); closePicker(); }}
      onConfirmMultiple={students => { setSelectedMultiple(students); closePicker(); }}
      onBack={closePicker}
    />
  );

  const pickerOverlay = classOverlay || roomOverlay || peopleOverlay;

  return <>
    <div className="demo-section business-examples" inert={Boolean(pickerOverlay)} aria-hidden={pickerOverlay ? true : undefined}>
      {/* 分类展示：校区 / 课程 / 班级 / 教室一类（教室及往上）；学员与老师选人一类；筛选一类；其余归「其他」。每一类是一张卡片，卡片间隔 12px。 */}
      {only !== 'student' && (
        <CellGroup label="校区 / 课程 / 班级 / 教室">
          <Cell leading={<ComponentStatus label="选择校区" />} label="选择校区" value={demoCampusLabel(campusId)} arrow onClick={() => setSheet('campus')} />
          {!only && <>
            <Cell leading={<ComponentStatus label="选择课程" />} label="选择课程" value={courseName || '请选择'} arrow onClick={() => setSheet('course')} />
            <Cell leading={<ComponentStatus label="选择班级" />} label="选择班级" value={className || '请选择'} arrow onClick={() => setSheet('class')} />
            <Cell leading={<ComponentStatus label="选择教室" />} label="选择教室" required value={roomName || (classCampus ? '请选择' : '请先选择班级')} arrow onClick={() => {
              if (classCampus) setSheet('room');
              else showToast({ message: '请先选择上课班级' });
            }} />
            <Cell leading={<ComponentStatus label="选择教室（页面）" />} label="选择教室（页面）" description="可从所有教室中多选" value={roomPageValues.length ? `已选 ${roomPageValues.length} 间` : '请选择'} arrow onClick={() => setSheet('roomPage')} />
            {/* 多选不挑校区：跨校区一起看，底部「已选 N 间」可以点开查看。 */}
            <Cell leading={<ComponentStatus label="选择教室（多选）" />} label="选择教室（多选）" value={roomNames.length ? `已选 ${roomNames.length} 间` : '请选择'} arrow onClick={() => setSheet('rooms')} />
          </>}
        </CellGroup>
      )}
      {only !== 'campus' && (
        <CellGroup label="老师学员选择">
          <Cell leading={<ComponentStatus label="选择学员" />} label="选择学员" value={`${selected.name} · ${demoCampusLabel(selected.campus)}`} arrow onClick={() => setPicker('student')} />
          <Cell leading={<ComponentStatus label="选择学员（多选）" />} label="选择学员（多选）" value={selectedMultiple.length ? `已选 ${selectedMultiple.length} 人` : '请选择'} arrow onClick={() => setPicker('students')} />
          {!only && <>
            <Cell leading={<ComponentStatus label="选择老师" />} label="选择老师" value={demoTeachers.find(teacher => teacher.id === teacherId)?.name ?? '请选择'} arrow onClick={() => setPicker('teacher')} />
            <Cell leading={<ComponentStatus label="选择老师（多选）" />} label="选择老师（多选）" value={teacherIds.length ? `已选 ${teacherIds.length} 人${roleSummary}` : '请选择'} arrow onClick={() => setPicker('teachers')} />
          </>}
        </CellGroup>
      )}
      {!only && <>
        <CellGroup label="筛选">
          {/* 两个是同签名组件：条件多就走整屏页（右侧滑入），
              只有一两组就用跟着内容长高的弹层。复杂的那个是混搭——选项多的走下拉、少的就地平铺。 */}
          <Cell leading={<ComponentStatus label="筛选（复杂）" />} label="筛选（复杂）" value={filterSummary} arrow onClick={() => openFilterDemo('page')} />
          <Cell leading={<ComponentStatus label="筛选（简单）" />} label="筛选（简单）" value={filterSummary} arrow onClick={() => openFilterDemo('sheet')} />
        </CellGroup>
        <CellGroup label="其他">
          <Cell leading={<ComponentStatus label="选择一周" />} label="选择一周" value={`${weekStart} 至 ${shiftDays(weekStart, 6)}`} arrow onClick={() => {
            setWeekDraft(week);
            setSheet('week');
          }} />
          <Cell leading={<ComponentStatus label="选择日期区间" />} label="选择日期区间" value={dateRangeLabel(dateRange)} arrow onClick={() => setSheet('dateRange')} />
          <Cell leading={<ComponentStatus label="重复规则" />} label="重复规则" value={<ScheduleRepeatSummary value={repeat} />} arrow onClick={() => setSheet('repeat')} />
          <Cell leading={<ComponentStatus label="缺勤原因" />} label="缺勤原因"
            value={Object.values(absenceReasons).join('、') || '请选择'} arrow onClick={() => setSheet('absence')} />
          <Cell leading={<ComponentStatus label="上课时段" />} label="上课时段" value={time ? <ScheduleTimeSummary value={time} /> : '请选择'} arrow onClick={() => setSheet('time')} />
          <Cell leading={<ComponentStatus label="课表显示方式" />} label="课表显示方式" value={<ScheduleDisplaySummary value={display} />} arrow onClick={() => setSheet('display')} />
          <Cell leading={<ComponentStatus label="图片预览" />} label="图片预览" value="8 张" arrow onClick={() => setCasePreview(true)} />
          <Cell leading={<ComponentStatus label="裁切图片" />} label="裁切图片" arrow buttonRef={cropTrigger}
            value={croppedAvatar ? <Avatar name="示例头像" identity="示例头像" src={croppedAvatar} /> : undefined} onClick={() => setCropOpen(true)} />
        </CellGroup>
      </>}
      <FilterPage
        {...filterShellProps}
        open={filterDemo === 'page'}
        onOpenChange={open => { if (!open) setFilterDemo(null); }}
      >{demoComplexFilterBody}</FilterPage>
      <FilterSheet
        {...filterShellProps}
        open={filterDemo === 'sheet'}
        onOpenChange={open => { if (!open) setFilterDemo(null); }}
      >{demoFilterBody}</FilterSheet>
      {/* 复杂筛选里那两个下拉条件各自的二级弹层：都是单选，选完直接落回草稿。 */}
      <FilterSheet
        open={complexPicker === 'scope'}
        onOpenChange={open => { if (!open) setComplexPicker(null); }}
        title="选择归属人"
        onReset={() => setFilterDraft(current => ({ ...current, scope: 'all' }))}
        onConfirm={() => setComplexPicker(null)}
      >
        <FilterSection title="归属人" className="sheet-filter-card--choices">
          <FilterSectionChips
            label="归属人"
            options={[{ value: 'all', label: '全部客户' }, { value: 'self', label: '自己负责' }, { value: 'subordinates', label: '包含下属' }]}
            value={[filterDraft.scope]}
            onToggle={scope => setFilterDraft(current => ({ ...current, scope: scope as DemoFilter['scope'] }))}
          />
        </FilterSection>
      </FilterSheet>
      <FilterSheet
        open={complexPicker === 'campus'}
        onOpenChange={open => { if (!open) setComplexPicker(null); }}
        title="选择所属校区"
        onReset={() => setFilterDraft(current => ({ ...current, campus: '' }))}
        onConfirm={() => setComplexPicker(null)}
      >
        <FilterSection title="所属校区" className="sheet-filter-card--choices">
          <FilterSectionChips
            label="所属校区"
            options={[{ value: '', label: '全部校区' }, ...HUNAN_CAMPUS_OPTIONS.map(campus => ({ value: campus.label, label: campus.label }))]}
            value={[filterDraft.campus]}
            onToggle={campus => setFilterDraft(current => ({ ...current, campus }))}
          />
        </FilterSection>
      </FilterSheet>
      <FilterSheet
        open={complexPicker === 'advisor'}
        onOpenChange={open => { if (!open) setComplexPicker(null); }}
        title="选择跟进顾问"
        onReset={() => setFilterDraft(current => ({ ...current, advisor: '' }))}
        onConfirm={() => setComplexPicker(null)}
      >
        <FilterSection title="跟进顾问" className="sheet-filter-card--choices">
          <FilterSectionChips
            label="跟进顾问"
            options={[{ value: '', label: '全部顾问' }, ...DEMO_FILTER_ADVISORS.map(advisor => ({ value: advisor, label: advisor }))]}
            value={[filterDraft.advisor]}
            onToggle={advisor => setFilterDraft(current => ({ ...current, advisor }))}
          />
        </FilterSection>
      </FilterSheet>
      <CampusPickerSheet
        options={HUNAN_CAMPUS_OPTIONS}
        open={sheet === 'campus'}
        onOpenChange={open => { if (!open) closeSheet(); }}
        currentCampus={campusId}
        showLocation={showCampusLocation}
        onSelect={setCampusId}
        preview={preview}
      />
      {!only && <>
        {sheet === 'course' && <ScheduleChoiceSheet kind="course" title="选择课程"
          open onOpenChange={open => { if (!open) closeSheet(); }}
          campuses={HUNAN_CAMPUS_OPTIONS.slice(0, 4)}
          defaultCampus="all"
          showCampusFilter
          options={demoCourses.map(courseOption)} value={courseName} preview={preview}
          onSelect={next => {
            // 换课程后，已选班级若不属于这门课就清掉，避免留下课程和班级对不上的组合。
            if (next !== courseName && demoClasses.find(item => item.title === className)?.course !== next) {
              setClassName('');
              setRoomName('');
            }
            setCourseName(next);
          }} />}
        {sheet === 'room' && classCampus && <ScheduleChoiceSheet kind="room"
          title="选择教室"
          availability={showAvailability ? scheduleAvailability : undefined}
          showTimeHint={showAvailability && !scheduleAvailability && !time}
          options={demoRooms.map(room => ({
            ...room,
            trailing: showAvailability && scheduleAvailability ? <PersonAvailabilityStatus availability={scheduleAvailability} identity={room.value} /> : undefined,
          }))}
          value={roomName}
          open
          onOpenChange={open => { if (!open) closeSheet(); }}
          onSelect={setRoomName}
          campus={{ id: classCampus, label: demoCampusLabel(classCampus) ?? classCampus }}
        />}
        {sheet === 'rooms' && <ScheduleChoiceSheet kind="room"
          title="选择教室"
          open
          onOpenChange={open => { if (!open) closeSheet(); }}
          options={demoRooms.map(room => ({ ...room }))}
          multiple
          values={roomNames}
          onToggle={room => setRoomNames(previous => previous.includes(room)
            ? previous.filter(item => item !== room)
            : [...previous, room])}
          preview={preview}
        />}
        <WeekPickerSheet
          title="选择一周"
          open={sheet === 'week'}
          onOpenChange={open => { if (!open) closeSheet(); }}
          today={today}
          draft={weekDraft}
          onDraftChange={setWeekDraft}
          onConfirm={() => { setWeek(weekDraft); closeSheet(); }}
        />
        {sheet === 'absence' && <RollCallAbsenceSheet
          students={DEMO_ABSENT_STUDENTS}
          presentCount={5}
          presentChargedCount={5}
          absentChargedCount={1}
          initialReasons={absenceReasons}
          onCancel={closeSheet}
          onConfirm={reasons => { setAbsenceReasons(reasons); closeSheet(); }}
        />}
        {sheet === 'repeat' && <ScheduleRepeatSheet value={repeat} initialDate={today} today={today}
          onOpenChange={open => { if (!open) closeSheet(); }}
          onConfirm={value => { setRepeat(value); closeSheet(); }} />}
        {sheet === 'time' && <ScheduleTimeSheet value={time}
          onOpenChange={open => { if (!open) closeSheet(); }}
          onConfirm={value => { setTime(value); closeSheet(); }} />}
        {sheet === 'display' && <ScheduleDisplaySheet value={display}
          onOpenChange={open => { if (!open) closeSheet(); }}
          onConfirm={value => { setDisplay(value); closeSheet(); }} />}
        <DateRangePickerSheet
          open={sheet === 'dateRange'}
          onOpenChange={open => { if (!open) closeSheet(); }}
          title="选择日期区间"
          today={today}
          value={dateRange}
          onConfirm={setDateRange}
        />
      </>}
    </div>
    {pickerOverlay && <div style={{ position: 'fixed', inset: 0, zIndex: 'calc(var(--z-index-overlay) - 1)' }}>{pickerOverlay}</div>}
  </>;
}
