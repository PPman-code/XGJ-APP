import { useEffect, useMemo, useRef, useState } from 'react';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { ActionSheet } from '../../../components/ui/ActionSheet';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Icon } from '../../../components/ui/Icon';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { AppSearch } from './AppSearch';
import { SheetActions, SheetChoiceGroup, SheetSelectionList } from '../../../components/ui/SheetContent';
import { Tag, type TagTone } from '../../../components/ui/Tag';
import { WheelPicker } from '../../../components/ui/WheelPicker';
import { useToast } from '../../../components/ui/useToast';
import { mockStudentPortraits } from '../../../mocks/student-avatars';
import { AppPage } from './AppPage';
import { BusinessDataAira } from './BusinessData';
import { RollCallPage, type RollCallCourse } from './RollCallPage';
import { StudentPickerPage, StudentPickerRow } from './StudentPickerPage';
import { ENROLLMENT_CAMPUSES, createSeedStudents, type EnrollmentStudent } from './enrollment/enrollment-model';
import { courseDurationMinutes, timeOverlaps, type CourseTimeSlot } from './course-time';
import { WeekPickerSheet } from './WeekPickerSheet';
import { ScheduleChoiceSheet } from './ScheduleChoiceSheet';
import { ScheduleFormPage } from './ScheduleFormPage';
import { TeacherPickerPage } from './TeacherPickerPage';
import { getOrganizationTeachers } from './teacher-organization';
import { demoTeacherSchool } from '../../../mocks/teacher-organization';
import type { ScheduleBookings, ScheduleClass, ScheduleSubmission } from './schedule-form-model';
import { parseIso, shiftDays, shiftMonths, getMonday, getWeekDays, getMonthGrid, formatMonthHeading, formatShortDate, weekdayHeaders } from './schedule-date';
import './schedule.css';

type ScheduleScope = 'mine' | 'all' | 'teacher' | 'room';
type ViewMode = 'month' | 'week';
type CoursePhase = 'upcoming' | 'finished' | 'canceled';
type WeekLayout = 'period' | 'range';
type RosterMode = 'all' | 'add' | 'remove';
type ColorDimension = 'state' | 'theme' | 'instructor' | 'course' | 'room';

type ScheduleCourse = {
  id: string;
  date: string;
  start: string;
  end: string;
  title: string;
  course: string;
  campus: string;
  room: string;
  online?: boolean;
  instructor: string;
  assistants: readonly string[];
  head: string;
  total: number;
  students: readonly string[];
  isMine: boolean;
} & (
  | { phase: 'finished'; attended: number }
  | { phase: 'upcoming' | 'canceled'; attended: 0 }
);

const scopeOptions: { value: ScheduleScope; label: string }[] = [
  { value: 'mine', label: '我的课表' },
  { value: 'all', label: '全部课表' },
  { value: 'teacher', label: '老师课表' },
  { value: 'room', label: '教室课表' },
];

const teacherPool = ['李老师', '王老师', '周老师', '陈老师'] as const;
const roomPool = [
  '城东校区 · 教室 01',
  '城东校区 · 教室 02',
  '城东校区 · 教室 03',
  '城西校区 · 教室 04',
  '城东校区 · 教室 05',
] as const;

const teachingModeOptions = [
  { value: '全部', label: '全部' },
  { value: '集体班', label: '集体班' },
  { value: '一对一', label: '一对一' },
  { value: '1对多', label: '1对多' },
];

const stateFilterOptions = [
  { value: '全部', label: '全部' },
  { value: 'upcoming', label: '未上课' },
  { value: 'finished', label: '已上课' },
  { value: 'canceled', label: '已取消' },
];

type FilterFieldKey = 'campus' | 'room' | 'course' | 'className' | 'instructor' | 'student' | 'assistant' | 'head' | 'counselor';

const filterFieldMeta: Record<FilterFieldKey, { label: string; emptyText: string }> = {
  campus: { label: '上课校区', emptyText: '全部' },
  room: { label: '教室', emptyText: '全部' },
  course: { label: '课程', emptyText: '全部' },
  className: { label: '班级', emptyText: '全部' },
  instructor: { label: '任课老师', emptyText: '请选择' },
  student: { label: '上课学员', emptyText: '全部' },
  assistant: { label: '助教', emptyText: '请选择' },
  head: { label: '班主任', emptyText: '请选择' },
  counselor: { label: '学管师', emptyText: '请选择' },
};

type ScheduleFilters = {
  campus: string[];
  room: string[];
  course: string[];
  className: string[];
  instructor: string[];
  student: string[];
  assistant: string[];
  head: string[];
  counselor: string[];
  teachingMode: string[];
  attendance: string[];
};

const emptyScheduleFilters = (): ScheduleFilters => ({
  campus: [],
  room: [],
  course: [],
  className: [],
  instructor: [],
  student: [],
  assistant: [],
  head: [],
  counselor: [],
  teachingMode: [],
  attendance: [],
});

const phaseLabel: Record<CoursePhase, string> = {
  upcoming: '未上课',
  finished: '已上课',
  canceled: '已取消',
};

/** 排课状态标签的统一色调：课表卡片与排课详情共用，未上课用品牌色、其余中性。 */
const phaseTone: Record<CoursePhase, TagTone> = {
  upcoming: 'brand',
  finished: 'neutral',
  canceled: 'neutral',
};

const periodSlots = [
  { id: 'morning', label: '上午', start: '00:00', end: '12:00' },
  { id: 'afternoon', label: '下午', start: '12:00', end: '18:00' },
  { id: 'evening', label: '晚上', start: '18:00', end: '24:00' },
] as const;

const rangeSlots = [
  { id: 'r1', label: '08:00–12:00', start: '08:00', end: '12:00' },
  { id: 'r2', label: '12:00–18:00', start: '12:00', end: '18:00' },
  { id: 'r3', label: '18:00–21:00', start: '18:00', end: '21:00' },
] as const;

const colorDimensionOptions: { value: ColorDimension; label: string }[] = [
  { value: 'state', label: '按上课状态' },
  { value: 'theme', label: '统一配色' },
  { value: 'instructor', label: '按任课老师（自动配色）' },
  { value: 'course', label: '按上课课程（自动配色）' },
  { value: 'room', label: '按上课教室（自动配色）' },
];

const todayIso = '2026-11-25';

const studentSamplePool = ['陈小宇', '周子涵', '林可', '刘悦', '陈嘉', '杨宁', '宋雨', '赵悦', '何沐', '许乐'] as const;
const extraStudentPool = [
  '张子轩', '李思琪', '王梓涵', '刘浩然', '黄诗涵', '周宇航', '吴若曦', '徐子墨', '孙语桐', '朱奕辰',
  '马欣怡', '胡俊熙', '郭雨泽', '林子琪', '何梓萱', '高铭轩', '罗语嫣', '郑博文', '谢依诺', '唐浩宇',
  '冯诗琪', '曹宇轩', '彭思远', '曾若涵', '肖一鸣', '田雨桐', '董子昂', '袁可欣', '潘泽宇', '邓安琪',
] as const;
const fortyStudentRoster = [...studentSamplePool, ...extraStudentPool];
const scheduleStudentPortraits: Partial<Record<string, string>> = {
  陈小宇: mockStudentPortraits[0].avatar,
  周子涵: mockStudentPortraits[1].avatar,
  林可: mockStudentPortraits[2].avatar,
  刘悦: mockStudentPortraits[3].avatar,
  陈嘉: mockStudentPortraits[4].avatar,
  杨宁: mockStudentPortraits[5].avatar,
};

function makeStudents(count: number, offset: number) {
  return Array.from({ length: count }, (_, idx) => studentSamplePool[(idx + offset) % studentSamplePool.length]);
}

const sampleCourses: readonly ScheduleCourse[] = [
  // 11-23 周一
  { id: 's-23-1', date: '2026-11-23', start: '09:00', end: '10:00', title: '少儿水彩 · A 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'], head: '周老师', phase: 'finished', attended: 6, total: 6, students: makeStudents(6, 0), isMine: true },
  { id: 's-23-2', date: '2026-11-23', start: '14:00', end: '15:30', title: '素描基础 · C 班', course: '素描基础', campus: '城东校区', room: '教室 03', instructor: '王老师', assistants: ['周老师', '陈老师'], head: '刘老师', phase: 'finished', attended: 8, total: 8, students: makeStudents(8, 2), isMine: false },
  // 11-24 周二
  { id: 's-24-1', date: '2026-11-24', start: '10:00', end: '11:00', title: '阅读写作 · B 班', course: '阅读写作', campus: '城东校区', room: '教室 02', instructor: '周老师', assistants: ['李老师'], head: '周老师', phase: 'upcoming', attended: 0, total: 7, students: makeStudents(7, 1), isMine: false },
  { id: 's-24-2', date: '2026-11-24', start: '16:30', end: '17:30', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', phase: 'finished', attended: 9, total: 9, students: makeStudents(9, 3), isMine: true },
  // 11-25 周三（今天，覆盖 已上课 / 未上课 / 已取消 三种排课状态）
  { id: 's-25-1', date: '2026-11-25', start: '08:30', end: '09:20', title: '少儿水彩 · A 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师', '陈老师'], head: '周老师', phase: 'finished', attended: 6, total: 6, students: makeStudents(6, 0), isMine: true },
  { id: 's-25-2', date: '2026-11-25', start: '09:40', end: '10:30', title: '阅读写作 · 青少年阅读理解与创意写作专项提升强化 B 班', course: '阅读写作', campus: '城东校区', room: '教室 02', instructor: '李老师', assistants: ['周老师', '王老师', '陈老师', '赵老师', '孙老师', '钱老师'], head: '刘老师', phase: 'upcoming', attended: 0, total: 40, students: fortyStudentRoster, isMine: true },
  { id: 's-25-3', date: '2026-11-25', start: '10:45', end: '11:40', title: '素描基础 · C 班', course: '素描基础', campus: '城东校区', room: '教室 03', instructor: '李老师', assistants: ['王老师'], head: '周老师', phase: 'finished', attended: 5, total: 8, students: makeStudents(8, 1), isMine: true },
  { id: 's-25-4', date: '2026-11-25', start: '13:00', end: '14:00', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', phase: 'upcoming', attended: 0, total: 9, students: makeStudents(9, 2), isMine: true },
  { id: 's-25-5', date: '2026-11-25', start: '14:30', end: '16:00', title: '语文提升班', course: '语文课', campus: '城东校区', room: '教室 02', instructor: '李老师', assistants: [], head: '周老师', phase: 'canceled', attended: 0, total: 8, students: makeStudents(8, 5), isMine: true },
  { id: 's-25-6', date: '2026-11-25', start: '16:30', end: '17:30', title: '钢琴启蒙 · B 班', course: '钢琴启蒙', campus: '城东校区', room: '教室 05', instructor: '陈老师', assistants: [], head: '刘老师', phase: 'canceled', attended: 0, total: 6, students: makeStudents(6, 3), isMine: false },
  { id: 's-25-7', date: '2026-11-25', start: '18:30', end: '19:30', title: '漫画创作 · A 班', course: '漫画创作', campus: '城东校区', room: '教室 03', instructor: '王老师', assistants: ['李老师', '陈老师'], head: '周老师', phase: 'upcoming', attended: 0, total: 7, students: makeStudents(7, 2), isMine: false },
  // 11-26 周四
  { id: 's-26-1', date: '2026-11-26', start: '09:00', end: '10:30', title: '素描基础 · C 班', course: '素描基础', campus: '城东校区', room: '教室 03', instructor: '王老师', assistants: ['周老师'], head: '刘老师', phase: 'upcoming', attended: 0, total: 8, students: makeStudents(8, 1), isMine: false },
  { id: 's-26-2', date: '2026-11-26', start: '14:00', end: '15:00', title: '少儿水彩 · B 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'], head: '周老师', phase: 'upcoming', attended: 0, total: 6, students: makeStudents(6, 4), isMine: true },
  // 11-27 周五
  { id: 's-27-1', date: '2026-11-27', start: '15:00', end: '16:00', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', phase: 'upcoming', attended: 0, total: 9, students: makeStudents(9, 0), isMine: true },
  { id: 's-27-2', date: '2026-11-27', start: '19:00', end: '20:00', title: '钢琴启蒙 · B 班', course: '钢琴启蒙', campus: '城东校区', room: '教室 05', instructor: '陈老师', assistants: [], head: '刘老师', phase: 'upcoming', attended: 0, total: 6, students: makeStudents(6, 2), isMine: false },
  // 11-28 周六
  { id: 's-28-1', date: '2026-11-28', start: '09:00', end: '10:30', title: '少儿水彩 · 周末班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'], head: '周老师', phase: 'upcoming', attended: 0, total: 10, students: makeStudents(10, 1), isMine: true },
  { id: 's-28-2', date: '2026-11-28', start: '10:45', end: '12:15', title: '钢琴启蒙 · B 班', course: '钢琴启蒙', campus: '城东校区', room: '教室 05', instructor: '陈老师', assistants: [], head: '刘老师', phase: 'upcoming', attended: 0, total: 6, students: makeStudents(6, 3), isMine: false },
  { id: 's-28-3', date: '2026-11-28', start: '14:00', end: '15:30', title: '阅读写作 · 周末班', course: '阅读写作', campus: '城东校区', room: '教室 02', instructor: '周老师', assistants: ['李老师'], head: '周老师', phase: 'upcoming', attended: 0, total: 10, students: makeStudents(10, 2), isMine: false },
  // 11-29 周日
  { id: 's-29-1', date: '2026-11-29', start: '10:00', end: '11:30', title: '创意手工 · 周末班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', phase: 'upcoming', attended: 0, total: 8, students: makeStudents(8, 4), isMine: true },
  // 月内其他日期
  { id: 's-18-1', date: '2026-11-18', start: '14:00', end: '15:00', title: '少儿水彩 · A 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'], head: '周老师', phase: 'finished', attended: 6, total: 6, students: makeStudents(6, 1), isMine: true },
  { id: 's-20-1', date: '2026-11-20', start: '16:00', end: '17:00', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', phase: 'finished', attended: 9, total: 9, students: makeStudents(9, 2), isMine: true },
  { id: 's-30-1', date: '2026-11-30', start: '09:00', end: '10:00', title: '少儿水彩 · A 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师', '陈老师'], head: '周老师', phase: 'finished', attended: 6, total: 6, students: makeStudents(6, 0), isMine: true },
  { id: 's-30-2', date: '2026-11-30', start: '10:30', end: '11:30', title: '阅读写作 · B 班', course: '阅读写作', campus: '城东校区', room: '教室 02', instructor: '李老师', assistants: ['周老师', '王老师', '陈老师'], head: '刘老师', phase: 'canceled', attended: 0, total: 7, students: makeStudents(7, 2), isMine: true },
  { id: 's-30-3', date: '2026-11-30', start: '14:00', end: '15:00', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: [], head: '刘老师', phase: 'upcoming', attended: 0, total: 9, students: makeStudents(9, 1), isMine: true },
];

const extraScheduleClasses: readonly ScheduleClass[] = [
  { title: '素描基础 · A 班', course: '素描基础', campus: '城东校区', students: makeStudents(8, 0), head: '刘老师', instructor: '王老师', assistants: ['周老师'] },
  { title: '语文提升 · B 班', course: '语文课', campus: '城东校区', students: makeStudents(8, 2), head: '周老师', instructor: '李老师', assistants: [] },
  { title: '钢琴启蒙 · A 班', course: '钢琴启蒙', campus: '城东校区', students: makeStudents(6, 1), head: '刘老师', instructor: '陈老师', assistants: ['王老师'] },
  { title: '漫画创作 · B 班', course: '漫画创作', campus: '城东校区', students: makeStudents(7, 4), head: '周老师', instructor: '王老师', assistants: ['李老师'] },
  // 这三条专门覆盖班级弹层的筛选：补课班、试听班、结业班各一条。
  { title: '少儿水彩 · 补课班', course: '少儿水彩', campus: '城东校区', students: makeStudents(4, 2), head: '周老师', instructor: '李老师', assistants: [], type: '补课班级' },
  { title: '阅读写作 · 试听班', course: '阅读写作', campus: '城东校区', students: makeStudents(3, 5), head: '刘老师', instructor: '周老师', assistants: [], type: '试听班级' },
  { title: '素描基础 · 结业 A 班', course: '素描基础', campus: '城东校区', students: makeStudents(8, 3), head: '刘老师', instructor: '王老师', assistants: [], graduated: true },
];
const scheduleClasses = [...new Map([...sampleCourses, ...extraScheduleClasses].map(course => [course.title, course])).values()];
const scheduleAvailabilitySamples: readonly ScheduleBookings[] = [
  { date: todayIso, start: '09:30', end: '10:30', title: '手工体验班', campus: '城西校区', room: '教室 04', instructor: '何老师', assistants: [] },
  { date: todayIso, start: '11:00', end: '12:00', title: '创意手工公开课', campus: '城西校区', room: '教室 06', instructor: '谢文静', assistants: [] },
  { date: todayIso, start: '14:30', end: '15:30', title: '音乐体验班', campus: '城东校区', room: '教室 05', instructor: '吴老师', assistants: [] },
];
const scheduleRooms = [...new Map([...sampleCourses, ...scheduleAvailabilitySamples]
  .map(({ campus, room }) => [`${campus} · ${room}`, { campus, room }])).values()];

function formatSelectedDateLabel(iso: string) {
  const d = parseIso(iso);
  const weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;
  return `${iso} ${weekdayNames[d.getDay()]}${iso === todayIso ? ' · 今天' : ''}`;
}

const autoColorTones = ['tone-a', 'tone-b', 'tone-c', 'tone-d', 'tone-e'] as const;
function courseColorTone(course: ScheduleCourse, dimension: ColorDimension) {
  if (dimension === 'theme') return 'tone-a';
  if (dimension === 'state') {
    return course.phase === 'upcoming' ? 'tone-a' : 'tone-neutral';
  }
  const key = dimension === 'instructor' ? course.instructor : dimension === 'course' ? course.course : `${course.campus}-${course.room}`;
  const hash = [...key].reduce((sum, ch, idx) => sum + ch.charCodeAt(0) * (idx + 1), 0);
  return autoColorTones[hash % autoColorTones.length];
}

export function SchedulePage({
  preview,
  backLabel = '返回首页',
  onBack,
  onOpenAira,
}: {
  preview?: boolean;
  backLabel?: string;
  onBack: () => void;
  onOpenAira: () => void;
}) {
  const { showToast } = useToast();
  const [courses, setCourses] = useState(sampleCourses);
  const [scheduleFormOpen, setScheduleFormOpen] = useState(false);
  const nextScheduleId = useRef(0);

  // 顶部范围切换（我的课表 / 全部课表 / 老师课表 / 教室课表）
  const [scope, setScope] = useState<ScheduleScope>('mine');
  const [scopeOpen, setScopeOpen] = useState(false);
  const scopeButtonRef = useRef<HTMLButtonElement>(null);

  // 月视图 / 周视图（老师、教室课表固定周视图）
  const [preferredView, setPreferredView] = useState<ViewMode>('month');
  const isResourceScope = scope === 'teacher' || scope === 'room';
  const viewMode: ViewMode = isResourceScope ? 'week' : preferredView;

  // 月历折叠 / 展开
  const [monthFolded, setMonthFolded] = useState(true);
  const [selectedDate, setSelectedDate] = useState(todayIso);

  // 老师 / 教室多选展示对象
  const [selectedTeachers, setSelectedTeachers] = useState<string[]>(['李老师', '王老师']);
  const [selectedRooms, setSelectedRooms] = useState<string[]>(['城东校区 · 教室 01', '城东校区 · 教室 02']);
  const [resourcePickerOpen, setResourcePickerOpen] = useState(false);
  // 老师课表选人走全屏老师多选页，教室课表选教室复用业务组件的「选择教室」。
  const [teacherPickerOpen, setTeacherPickerOpen] = useState(false);
  // 选老师、加学员这类子页面会把课表整页顶掉（DOM 卸载），滚动位置跟着丢；
  // 这里顺手记一份，等课表回来时让 AppPage 还回去。
  const calendarScrollTop = useRef(0);
  const organizationTeachers = useMemo(() => getOrganizationTeachers(demoTeacherSchool), []);

  // 筛选条件
  const [filters, setFilters] = useState<ScheduleFilters>(emptyScheduleFilters);
  const [draftFilters, setDraftFilters] = useState<ScheduleFilters>(emptyScheduleFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [pickerField, setPickerField] = useState<FilterFieldKey | null>(null);
  const [pickerDraft, setPickerDraft] = useState<string[]>([]);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

  // 周视图时段 & 配色
  const [weekLayout, setWeekLayout] = useState<WeekLayout>('period');
  const [colorDimension, setColorDimension] = useState<ColorDimension>('state');
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);

  // 周选择器 & 年月滚轮选择器
  const [weekPickerOpen, setWeekPickerOpen] = useState(false);
  const [weekPickerDraft, setWeekPickerDraft] = useState(todayIso);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [draftYear, setDraftYear] = useState(todayIso.slice(0, 4));
  const [draftMonth, setDraftMonth] = useState(todayIso.slice(5, 7));
  const swipeStartRef = useRef<{ id: number; x: number; y: number; axis: 'x' | 'y' | null } | null>(null);
  const suppressCalendarClickRef = useRef(false);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [swipeAnim, setSwipeAnim] = useState<{ delta: -1 | 0 | 1 } | null>(null);

  // 排课详情 & 上课学员增减
  const [detailCourseId, setDetailCourseId] = useState<string | null>(null);
  const detailCourse = courses.find(course => course.id === detailCourseId) ?? null;
  const [detailMetaExpanded, setDetailMetaExpanded] = useState(false);
  const [addStudentSheetCourse, setAddStudentSheetCourse] = useState<ScheduleCourse | null>(null);
  const [courseStudentsMap, setCourseStudentsMap] = useState<Record<string, { students: string[]; removed: string[]; removedAt?: Record<string, string>; tags?: Record<string, '临加' | '试听'> }>>({});
  const [rosterEditor, setRosterEditor] = useState<{ course: ScheduleCourse; mode: RosterMode; addTag?: '临加' | '试听' } | null>(null);
  const [rosterDraft, setRosterDraft] = useState<string[]>([]);
  const [removedStudentsOpen, setRemovedStudentsOpen] = useState(false);
  const [selectedRemovedNames, setSelectedRemovedNames] = useState<string[]>([]);

  function formatRemovedAt(date = new Date()) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function getCourseStudents(course: ScheduleCourse) {
    return courseStudentsMap[course.id]?.students ?? [...course.students];
  }

  function openRoster(course: ScheduleCourse, mode: RosterMode, addTag?: '临加' | '试听') {
    setRosterDraft(getCourseStudents(course));
    setRosterEditor({ course, mode, addTag });
  }

  const rosterMode = rosterEditor?.mode ?? 'all';
  const initialRoster = rosterEditor ? getCourseStudents(rosterEditor.course) : [];
  const rosterTitle = { all: '上课学员', add: '添加学员', remove: '移出学员' }[rosterMode];
  const rosterOptions = rosterMode === 'remove' ? initialRoster : studentSamplePool.filter(name => rosterMode === 'all' || !initialRoster.includes(name));
  const rosterSelection = rosterMode === 'remove' ? initialRoster.filter(name => !rosterDraft.includes(name)) : rosterDraft;
  const seedStudents = useMemo(() => createSeedStudents(), []);
  const seedStudentsByName = useMemo(
    () => new Map(seedStudents.map(s => [s.name, s])),
    [seedStudents],
  );

  function getStudentPortrait(name: string) {
    return scheduleStudentPortraits[name] ?? seedStudentsByName.get(name)?.avatar;
  }

  function toPickerStudents(names: readonly string[], campusName: string): EnrollmentStudent[] {
    const campusId = ENROLLMENT_CAMPUSES.find(c => c.label === campusName)?.id ?? 'east';
    return names.map((name, index) => {
      const matched = seedStudentsByName.get(name);
      if (matched) return matched;
      return {
        id: `schedule-stu-${name}`,
        name,
        phone: `1380000${String(1000 + index).slice(-4)}`,
        campus: campusId,
        status: '在读',
        avatar: scheduleStudentPortraits[name],
        arrears: 0,
        wallet: 0,
        points: 0,
      };
    });
  }

  // 查老师忙闲模式
  const [busyOpen, setBusyOpen] = useState(false);
  const [rollCall, setRollCall] = useState<{ date?: string } | null>(null);
  const [busyDate, setBusyDate] = useState(todayIso);
  const [busyWeekPickerOpen, setBusyWeekPickerOpen] = useState(false);
  const [busyWeekPickerDraft, setBusyWeekPickerDraft] = useState(todayIso);
  const [busyStart, setBusyStart] = useState('08:00');
  const [busyEnd, setBusyEnd] = useState('12:00');
  const [busyTeachers, setBusyTeachers] = useState<string[]>(['李老师', '王老师']);
  const [busyFilterOpen, setBusyFilterOpen] = useState(false);

  const selectedScopeLabel = scopeOptions.find(opt => opt.value === scope)?.label ?? '我的课表';

  const filterFieldOptions = useMemo<Record<FilterFieldKey, string[]>>(() => {
    const uniq = (arr: string[]) => Array.from(new Set(arr.filter(Boolean)));
    return {
      campus: uniq(courses.map(c => c.campus)),
      room: uniq(courses.map(c => `${c.campus} · ${c.room}`)),
      course: uniq(courses.map(c => c.course)),
      className: uniq(courses.map(c => c.title)),
      instructor: uniq([...teacherPool, ...courses.map(c => c.instructor)]),
      student: [...studentSamplePool],
      assistant: uniq([...teacherPool, ...courses.flatMap(c => c.assistants)]),
      head: uniq(courses.map(c => c.head)),
      counselor: ['张学管', '赵学管', '刘学管'],
    };
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter(course => {
      if (filters.campus.length > 0 && !filters.campus.includes(course.campus)) return false;
      if (filters.room.length > 0 && !filters.room.includes(`${course.campus} · ${course.room}`)) return false;
      if (filters.course.length > 0 && !filters.course.includes(course.course)) return false;
      if (filters.className.length > 0 && !filters.className.includes(course.title)) return false;
      if (filters.instructor.length > 0 && !filters.instructor.includes(course.instructor)) return false;
      if (filters.student.length > 0 && !course.students.some(s => filters.student.includes(s))) return false;
      if (filters.assistant.length > 0 && !course.assistants.some(a => filters.assistant.includes(a))) return false;
      if (filters.head.length > 0 && !filters.head.includes(course.head)) return false;
      if (filters.attendance.length > 0 && !filters.attendance.includes(course.phase)) return false;
      if (filters.teachingMode.length > 0) {
        const mode = course.total <= 1 ? '一对一' : course.total <= 6 ? '1对多' : '集体班';
        if (!filters.teachingMode.includes(mode)) return false;
      }
      if (scope === 'mine' && !course.isMine) return false;
      if (scope === 'teacher' && !selectedTeachers.includes(course.instructor)) return false;
      if (scope === 'room' && !selectedRooms.includes(`${course.campus} · ${course.room}`)) return false;
      return true;
    });
  }, [courses, scope, filters, selectedTeachers, selectedRooms]);

  const courseCountsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of filteredCourses) {
      map.set(c.date, (map.get(c.date) ?? 0) + 1);
    }
    return map;
  }, [filteredCourses]);

  const mondayIso = useMemo(() => getMonday(selectedDate), [selectedDate]);
  const sundayIso = useMemo(() => shiftDays(mondayIso, 6), [mondayIso]);
  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const splitMonthWeeks = (dateIso: string) => {
    const grid = getMonthGrid(dateIso);
    const weeks: (typeof grid)[] = [];
    for (let i = 0; i < grid.length; i += 7) {
      weeks.push(grid.slice(i, i + 7));
    }
    return weeks;
  };
  const prevStepDate = useMemo(
    () => (monthFolded ? shiftDays(selectedDate, -7) : shiftMonths(selectedDate, -1)),
    [selectedDate, monthFolded],
  );
  const nextStepDate = useMemo(
    () => (monthFolded ? shiftDays(selectedDate, 7) : shiftMonths(selectedDate, 1)),
    [selectedDate, monthFolded],
  );
  const prevMonthWeeks = useMemo(() => splitMonthWeeks(prevStepDate), [prevStepDate]);
  const monthWeeks = useMemo(() => splitMonthWeeks(selectedDate), [selectedDate]);
  const nextMonthWeeks = useMemo(() => splitMonthWeeks(nextStepDate), [nextStepDate]);

  const periodCount = useMemo(() => {
    if (viewMode === 'month') {
      const prefix = selectedDate.slice(0, 7);
      return filteredCourses.filter(c => c.date.startsWith(prefix)).length;
    }
    return filteredCourses.filter(c => c.date >= mondayIso && c.date <= sundayIso).length;
  }, [filteredCourses, viewMode, selectedDate, mondayIso, sundayIso]);

  function saveSchedule(submission: ScheduleSubmission) {
    const added = submission.slots.map((slot): ScheduleCourse => ({
      ...slot,
      id: `scheduled-local-${++nextScheduleId.current}`,
      title: submission.group.title,
      course: submission.course,
      campus: submission.group.campus,
      room: submission.online ? '在线课堂' : submission.room,
      online: submission.online,
      instructor: submission.instructor,
      assistants: submission.assistants,
      head: submission.group.head,
      students: submission.group.students,
      total: submission.group.students.length,
      phase: 'upcoming',
      attended: 0,
      isMine: submission.instructor === '李老师' || submission.assistants.includes('李老师'),
    }));
    setCourses(current => [...current, ...added]);
    setSelectedDate(submission.slots[0].date);
    setScope('all');
    setFilters(emptyScheduleFilters);
    setScheduleFormOpen(false);
    showToast({ message: `已新增 ${added.length} 节课` });
  }

  function undoAttendance(course: ScheduleCourse) {
    if (course.phase !== 'finished') return;
    setCourses(current => current.map(item => item.id === course.id && item.phase === 'finished'
      ? { ...item, phase: 'upcoming', attended: 0 }
      : item));
    showToast({ message: '已撤销上课，恢复为未点名' });
  }

  function getRollCallCourses(date: string): RollCallCourse[] {
    return courses.filter(course => course.date === date && course.phase !== 'canceled')
      .sort((a, b) => a.start.localeCompare(b.start))
      .map(course => {
        const total = getCourseStudents(course).length;
        return {
          ...course,
          total,
          phase: course.phase === 'finished' ? 'finished' : 'upcoming',
          attendance: course.phase === 'finished' ? 'recorded' : 'pending',
          courseType: total <= 1 ? '一对一' : total <= 6 ? '一对多' : '集体班',
        };
      });
  }

  function showDeleteScheduleFeedback() {
    showToast({ message: '删除排课暂未接入' });
  }

  const dayCourses = useMemo(
    () => filteredCourses.filter(c => c.date === selectedDate).sort((a, b) => a.start.localeCompare(b.start)),
    [filteredCourses, selectedDate],
  );

  const weekCourses = useMemo(
    () => filteredCourses.filter(c => c.date >= mondayIso && c.date <= sundayIso),
    [filteredCourses, mondayIso, sundayIso],
  );

  const filterCount =
    filters.campus.length +
    filters.room.length +
    filters.course.length +
    filters.className.length +
    filters.instructor.length +
    filters.student.length +
    filters.assistant.length +
    filters.head.length +
    filters.counselor.length +
    filters.teachingMode.length +
    filters.attendance.length;

  function handleStep(delta: number) {
    setSelectedDate(prev => (monthFolded ? shiftDays(prev, delta * 7) : shiftMonths(prev, delta)));
  }

  function finishSwipeAnim() {
    if (!swipeAnim) return;
    const { delta } = swipeAnim;
    setSwipeAnim(null);
    setSwipeOffset(0);
    if (delta !== 0) {
      handleStep(delta);
    }
  }

  useEffect(() => {
    if (!swipeAnim) return;
    const { delta } = swipeAnim;
    const timer = window.setTimeout(() => {
      setSwipeAnim(null);
      setSwipeOffset(0);
      if (delta !== 0) {
        setSelectedDate(prev => (monthFolded ? shiftDays(prev, delta * 7) : shiftMonths(prev, delta)));
      }
    }, 260);
    return () => window.clearTimeout(timer);
  }, [swipeAnim, monthFolded]);

  function openFilter() {
    setDraftFilters(filters);
    setFilterOpen(true);
  }

  function toggleDraftArray(key: keyof ScheduleFilters, value: string) {
    if (value === '全部') {
      setDraftFilters(prev => ({ ...prev, [key]: [] }));
      return;
    }
    setDraftFilters(prev => {
      const curr = prev[key];
      return {
        ...prev,
        [key]: curr.includes(value) ? curr.filter(item => item !== value) : [...curr, value],
      };
    });
  }

  function formatFieldSummary(key: FilterFieldKey, values: string[]) {
    if (values.length === 0) return filterFieldMeta[key].emptyText;
    return values.join('、');
  }

  // 老师课表里存的是姓名（表格按名字配对课程），老师选择页用的是 id，两头转一下。
  function teacherIdOf(name: string) {
    return organizationTeachers.find(teacher => teacher.name === name)?.id ?? name;
  }

  function openResourcePicker() {
    if (scope === 'teacher') setTeacherPickerOpen(true);
    else setResourcePickerOpen(true);
  }

  function toggleRoom(room: string) {
    setSelectedRooms(prev => (prev.includes(room) ? prev.filter(item => item !== room) : [...prev, room]));
  }

  function toggleResourceItem(item: string) {
    if (scope === 'teacher') {
      setSelectedTeachers(prev => (prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]));
    } else if (scope === 'room') {
      setSelectedRooms(prev => (prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]));
    }
  }

  function renderFilterOptions(field: FilterFieldKey, keyword: string) {
    const options = filterFieldOptions[field].filter(item => item.includes(keyword));
    return <>
      <SheetSelectionList multiple label={`${filterFieldMeta[field].label}选项`}
        options={[{ value: '__all__', label: '全部' }, ...options.map(item => ({ value: item, label: item }))]}
        value={pickerDraft.length ? pickerDraft : ['__all__']}
        onToggle={value => setPickerDraft(prev =>
          value === '__all__' ? [] : prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value]
        )} />
      {keyword && !options.length && <div className="app-search-empty" role="status"><EmptyStateIllustration />没有匹配的选项</div>}
    </>;
  }

  function renderRosterOptions(keyword: string) {
    const options = rosterOptions.filter(name => name.includes(keyword));
    if (!options.length) return <div className="app-search-empty" role="status"><EmptyStateIllustration />没有匹配的学员</div>;
    return <SheetSelectionList multiple label="上课学员名单"
      options={options.map(name => ({ value: name, label: name }))}
      value={rosterSelection}
      onToggle={name => setRosterDraft(prev => prev.includes(name) ? prev.filter(item => item !== name) : [...prev, name])} />;
  }

  if (scheduleFormOpen) {
    return <ScheduleFormPage preview={preview === true} initialDate={selectedDate} today={todayIso}
      classes={scheduleClasses} rooms={scheduleRooms} bookings={[...courses.filter(course => course.phase !== 'canceled'), ...scheduleAvailabilitySamples]}
      onBack={() => setScheduleFormOpen(false)} onSave={saveSchedule} />;
  }

  if (teacherPickerOpen && scope === 'teacher') {
    // 老师课表选老师：复用老师多选页，只是不在这里分「主讲 / 助教」。
    return <TeacherPickerPage school={demoTeacherSchool} preview={preview === true} multiple withRoles={false}
      selectedIds={selectedTeachers.map(teacherIdOf)}
      onBack={() => setTeacherPickerOpen(false)}
      onConfirm={ids => {
        setSelectedTeachers(ids.map(id => organizationTeachers.find(teacher => teacher.id === id)?.name ?? id));
        setTeacherPickerOpen(false);
      }} />;
  }

  if (rollCall) {
    return <RollCallPage preview={preview} initialDate={rollCall.date} coursesOnDate={rollCall.date ? getRollCallCourses : undefined}
      onBack={() => setRollCall(null)} backLabel="返回课表" onOpenAira={onOpenAira} />;
  }

  if (rosterEditor && (rosterEditor.mode === 'add' || rosterEditor.mode === 'remove')) {
    const { course, mode } = rosterEditor;
    const courseCampusId = ENROLLMENT_CAMPUSES.find(c => c.label === course.campus)?.id ?? 'east';
    const currentNames = getCourseStudents(course);
    const pickerStudents = mode === 'remove'
      ? toPickerStudents(currentNames, course.campus)
      : [
          ...seedStudents.filter(s => !currentNames.includes(s.name)),
          ...toPickerStudents(
            studentSamplePool.filter(name => !currentNames.includes(name) && !seedStudentsByName.has(name)),
            course.campus,
          ),
        ];
    const scheduledByName = new Map<string, CourseTimeSlot[]>();
    if (mode === 'add') {
      for (const scheduled of courses) {
        if (scheduled.phase === 'canceled' || scheduled.id === course.id) continue;
        for (const name of getCourseStudents(scheduled)) {
          const existing = scheduledByName.get(name);
          if (existing) existing.push(scheduled);
          else scheduledByName.set(name, [scheduled]);
        }
      }
    }
    const schedules = new Map<string, readonly CourseTimeSlot[]>();
    for (const student of pickerStudents) {
      const scheduled = scheduledByName.get(student.name);
      if (scheduled) schedules.set(student.id, scheduled);
    }
    return (
      <StudentPickerPage
        key={`${course.id}-${mode}`}
        preview={preview}
        title={rosterTitle}
        multiple
        showCampusFilter={mode === 'add'}
        defaultCampus={mode === 'add' ? courseCampusId : 'all'}
        students={pickerStudents}
        availability={mode === 'add' ? { slot: course, schedules } : undefined}
        onBack={() => setRosterEditor(null)}
        onConfirmMultiple={(picked) => {
          const pickedNames = picked.map(s => s.name);
          const before = getCourseStudents(course);
          const nextStudents = mode === 'add'
            ? [...before, ...pickedNames.filter(name => !before.includes(name))]
            : before.filter(name => !pickedNames.includes(name));
          setCourseStudentsMap(prev => {
            const current = prev[course.id];
            const now = formatRemovedAt();
            const removed = mode === 'remove'
              ? [...new Set([...(current?.removed ?? []), ...pickedNames])]
              : (current?.removed ?? []).filter(name => !pickedNames.includes(name));
            const removedAt = { ...(current?.removedAt ?? {}) };
            const tags = { ...(current?.tags ?? {}) };
            if (mode === 'remove') {
              for (const name of pickedNames) {
                removedAt[name] = now;
                delete tags[name];
              }
            } else {
              for (const name of pickedNames) {
                delete removedAt[name];
                if (rosterEditor.addTag) {
                  tags[name] = rosterEditor.addTag;
                } else {
                  delete tags[name];
                }
              }
            }
            return { ...prev, [course.id]: { students: nextStudents, removed, removedAt, tags } };
          });
          showToast({ message: `已更新上课学员（${nextStudents.length} 人）` });
          setRosterEditor(null);
        }}
      />
    );
  }

  // ── 查老师忙闲子页面 ──
  if (busyOpen) {
    const busyMonday = getMonday(busyDate);
    const busyDays = getWeekDays(busyDate);
    const busySunday = shiftDays(busyMonday, 6);
    const isCurrentBusyWeek = busyMonday === getMonday(todayIso);

    return (
      <AppPage
        title="查老师忙闲"
        preview={preview}
        backIcon="left"
        backLabel="返回课表"
        onBack={() => setBusyOpen(false)}
        className="schedule-page"
        scrollKey="schedule-busy"
        actions={
          <button
            type="button"
            className="app-page-icon-button schedule-filter-btn"
            data-active={busyTeachers.length > 0 || undefined}
            aria-label="筛选老师忙闲"
            onClick={() => setBusyFilterOpen(true)}
          >
            <Icon name="list-filter" />
            {busyTeachers.length > 0 && <span className="schedule-active-dot" />}
          </button>
        }
        footer={<BusinessDataAira onOpen={onOpenAira} />}
      >
        <div className="schedule-sticky">
          <div className="schedule-toolbar">
            <div className="schedule-period-nav">
              <Button
                variant="text"
                className="schedule-period-trigger"
                aria-label="选择周"
                aria-haspopup="dialog"
                onClick={() => {
                  setBusyWeekPickerDraft(busyDate);
                  setBusyWeekPickerOpen(true);
                }}
              >
                <span>
                  {formatShortDate(busyMonday)} 至 {formatShortDate(busySunday)}
                </span>
                <Icon name="down" size="xs" />
              </Button>
            </div>
            {!isCurrentBusyWeek && (
              <div className="schedule-top-tools">
                <Button variant="soft" size="sm" className="schedule-today-btn touch-target" aria-label="回到今天" onClick={() => setBusyDate(todayIso)}>
                  今
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="schedule-busy-wrap">
          {busyTeachers.length === 0 ? (
            <div className="schedule-empty">
              <EmptyStateIllustration className="schedule-empty-image" />
              <p>请选择老师和时间范围</p>
              <Button variant="soft" size="sm" onClick={() => setBusyFilterOpen(true)}>
                去筛选
              </Button>
            </div>
          ) : (
            <div className="schedule-week-scroll">
              <div className="schedule-busy-table">
                <div className="schedule-week-head schedule-rail">
                  老师／时段
                  <small>
                    {busyStart}–{busyEnd}
                  </small>
                </div>
                {busyDays.map(day => (
                  <div key={day.iso} className="schedule-week-head" data-today={day.iso === todayIso || undefined}>
                    <span>
                      周{day.weekday}
                      {day.iso === todayIso ? ' · 今' : ''}
                    </span>
                    <strong>{day.iso}</strong>
                  </div>
                ))}

                {busyTeachers.map(teacher => (
                  <div key={teacher} className="schedule-busy-row">
                    <div className="schedule-rail schedule-busy-teacher">{teacher}</div>
                    {busyDays.map(day => {
                      const matches = courses.filter(
                        c =>
                          c.date === day.iso &&
                          c.instructor === teacher &&
                          timeOverlaps(c.start, c.end, busyStart, busyEnd),
                      );
                      const status = matches.length === 0 ? '闲' : matches.some(c => c.start <= busyStart && c.end >= busyEnd) ? '忙' : '部分忙';
                      const tone = status === '闲' ? 'free' : status === '忙' ? 'busy' : 'partial';
                      return (
                        <div key={day.iso} className="schedule-busy-cell">
                          <span className="schedule-busy-badge" data-tone={tone}>
                            {status}
                          </span>
                          {matches.map(m => (
                            <small key={m.id}>
                              {m.start}–{m.end}
                            </small>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <BottomSheet
          open={busyFilterOpen}
          onOpenChange={setBusyFilterOpen}
          title="筛选老师忙闲"
          footer={
            <SheetActions
              secondary={{
                label: '重置',
                onClick: () => {
                  setBusyStart('08:00');
                  setBusyEnd('12:00');
                  setBusyTeachers(['李老师', '王老师']);
                },
              }}
              primary={{ label: '确定', onClick: () => setBusyFilterOpen(false) }}
            />
          }
        >
          <div className="schedule-sheet-section">
            <h3>查询时段</h3>
            <div className="schedule-time-inputs">
              <label>
                开始时间
                <input type="time" value={busyStart} onChange={e => setBusyStart(e.target.value)} />
              </label>
              <label>
                结束时间
                <input type="time" value={busyEnd} onChange={e => setBusyEnd(e.target.value)} />
              </label>
            </div>
            <h3>选择老师</h3>
            <div className="schedule-check-chips">
              {teacherPool.map(t => {
                const active = busyTeachers.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    className="schedule-chip"
                    aria-pressed={active}
                    onClick={() => setBusyTeachers(prev => (prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]))}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
        </BottomSheet>
        <WeekPickerSheet
          open={busyWeekPickerOpen}
          today={todayIso}
          onOpenChange={setBusyWeekPickerOpen}
          draft={busyWeekPickerDraft}
          onDraftChange={setBusyWeekPickerDraft}
          onConfirm={() => {
            setBusyDate(busyWeekPickerDraft);
            setBusyWeekPickerOpen(false);
          }}
        />
      </AppPage>
    );
  }

  const hasRecordedAttendance = detailCourse?.phase === 'finished';
  const viewRemovedStudentsAction = {
    key: 'removed-students',
    label: '已调出学员',
    icon: 'schedule-student-removed' as const,
    onSelect: () => {
      setSelectedRemovedNames([]);
      setRemovedStudentsOpen(true);
    },
  };
  const detailStudents = detailCourse ? getCourseStudents(detailCourse) : [];
  // Mock courses only store a count. Assign it in roster order before sorting by photo.
  const presentStudents = new Set(detailCourse?.students.slice(0, detailCourse.attended));
  const presentStudentCount = detailStudents.filter(name => presentStudents.has(name)).length;
  const detailStudentTags = detailCourse ? courseStudentsMap[detailCourse.id]?.tags ?? {} : {};
  const removedStudents = detailCourse ? courseStudentsMap[detailCourse.id]?.removed ?? [] : [];
  const removedAtMap = detailCourse ? courseStudentsMap[detailCourse.id]?.removedAt ?? {} : {};
  const visibleDetailStudents = [...detailStudents].sort((first, second) => (
    Number(Boolean(getStudentPortrait(second))) - Number(Boolean(getStudentPortrait(first)))
  ));

  // ── 周视图渲染 ──
  const activeSlots = weekLayout === 'period' ? periodSlots : rangeSlots;
  const activeResources = scope === 'teacher' ? selectedTeachers : scope === 'room' ? selectedRooms : [''];

  return (
    <AppPage
      title={selectedScopeLabel}
      preview={preview}
      backIcon="left"
      backLabel={backLabel}
      onBack={onBack}
      className="schedule-page schedule-page--calendar"
      scrollKey="schedule"
      scrollTopRef={calendarScrollTop}
      navTitle={
        <>
          <h1 className="sr-only">课表</h1>
          <Button
            ref={scopeButtonRef}
            className="schedule-scope-button"
            variant="text"
            aria-label={`切换课表范围：${selectedScopeLabel}`}
            aria-haspopup="dialog"
            aria-expanded={scopeOpen}
            onClick={() => setScopeOpen(true)}
          >
            <span>{selectedScopeLabel}</span>
            <Icon name="down" size="sm" />
          </Button>
        </>
      }
      actions={
        <>
          <button
            type="button"
            className="app-page-icon-button"
            aria-label="快速排课"
            onClick={() => setScheduleFormOpen(true)}
          >
            <Icon name="plus-circle" />
          </button>
          <button
            ref={filterButtonRef}
            type="button"
            className="app-page-icon-button schedule-filter-btn"
            data-active={filterCount > 0 || undefined}
            aria-label="筛选排课"
            aria-haspopup="dialog"
            onClick={openFilter}
          >
            <Icon name="list-filter" />
            {filterCount > 0 && <span className="schedule-active-dot" />}
          </button>
        </>
      }
      footer={<BusinessDataAira onOpen={onOpenAira} />}
    >
      <div className="schedule-sticky">
        {/* 顶部工具行：左侧年月/周与课次上下结构，右侧今、配色、查忙闲与月/周切换 */}
        <div className="schedule-toolbar">
          <div className="schedule-period-nav">
            <div className="schedule-period-stack">
              {viewMode === 'week' ? (
                <Button
                  variant="text"
                  className="schedule-period-trigger"
                  aria-label="选择周"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setWeekPickerDraft(selectedDate);
                    setWeekPickerOpen(true);
                  }}
                >
                  <span>
                    {formatShortDate(mondayIso)} 至 {formatShortDate(sundayIso)}
                  </span>
                  <Icon name="down" size="xs" />
                </Button>
              ) : (
                <Button
                  variant="text"
                  className="schedule-period-trigger"
                  aria-label="选择月份"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setDraftYear(selectedDate.slice(0, 4));
                    setDraftMonth(selectedDate.slice(5, 7));
                    setMonthPickerOpen(true);
                  }}
                >
                  <span>{formatMonthHeading(selectedDate)}</span>
                  <Icon name="down" size="xs" />
                </Button>
              )}
              <span className="schedule-period-count">共 {periodCount} 节课</span>
            </div>
          </div>
          <div className="schedule-top-tools">
            {selectedDate !== todayIso && (
              <Button variant="soft" size="sm" className="schedule-today-btn touch-target" aria-label="回到今天" onClick={() => setSelectedDate(todayIso)}>
                今
              </Button>
            )}
            {viewMode === 'week' && (
              <button type="button" className="icon-button touch-target" aria-label="配色" aria-haspopup="dialog"
                aria-expanded={colorOpen} onClick={() => setColorOpen(true)}>
                <Icon name="schedule-palette" size="base" />
              </button>
            )}
            <button type="button" className="icon-button touch-target" aria-label="查忙闲" onClick={() => setBusyOpen(true)}>
              <Icon name="clock-circle" size="base" />
            </button>
            {!isResourceScope && (
              <div className="schedule-view-switch" role="group" aria-label="课表视图切换">
                <button type="button" className="schedule-view-btn" aria-pressed={viewMode === 'month'} onClick={() => setPreferredView('month')}>
                  月
                </button>
                <button type="button" className="schedule-view-btn" aria-pressed={viewMode === 'week'} onClick={() => setPreferredView('week')}>
                  周
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 已选筛选条件标签 */}
        {filterCount > 0 && (
          <div className="schedule-filter-chips">
            {filters.campus.map(c => (
              <button key={`campus-${c}`} type="button" className="schedule-filter-chip" onClick={() => setFilters(prev => ({ ...prev, campus: prev.campus.filter(x => x !== c) }))}>
                {c} ×
              </button>
            ))}
            {filters.course.map(c => (
              <button key={`course-${c}`} type="button" className="schedule-filter-chip" onClick={() => setFilters(prev => ({ ...prev, course: prev.course.filter(x => x !== c) }))}>
                {c} ×
              </button>
            ))}
            {filters.attendance.map(a => (
              <button key={`att-${a}`} type="button" className="schedule-filter-chip" onClick={() => setFilters(prev => ({ ...prev, attendance: prev.attendance.filter(x => x !== a) }))}>
                {phaseLabel[a as CoursePhase]} ×
              </button>
            ))}
            {(filters.room.length > 0 || filters.className.length > 0 || filters.instructor.length > 0 || filters.student.length > 0 || filters.assistant.length > 0 || filters.head.length > 0 || filters.counselor.length > 0 || filters.teachingMode.length > 0) && (
              <button type="button" className="schedule-filter-chip" onClick={() => setFilters(emptyScheduleFilters)}>
                清空筛选 ×
              </button>
            )}
          </div>
        )}

        {/* 月视图日历区（可折叠为周条，支持跟手左右滑动切换上/下月或周，上下滑动展开/收起月历） */}
        {viewMode === 'month' && (
          <div
            className="schedule-calendar-panel"
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0 || swipeAnim) return;
              suppressCalendarClickRef.current = false;
              swipeStartRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: null };
            }}
            onPointerMove={e => {
              const start = swipeStartRef.current;
              if (!start || start.id !== e.pointerId) return;
              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;
              if (!start.axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
                start.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
                suppressCalendarClickRef.current = true;
              }
              if (start.axis === 'x') {
                setSwipeOffset(dx);
              }
            }}
            onPointerUp={e => {
              const start = swipeStartRef.current;
              swipeStartRef.current = null;
              if (!start || start.id !== e.pointerId) return;
              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;
              if (Math.hypot(dx, dy) > 12) {
                suppressCalendarClickRef.current = true;
              }
              if (start.axis === 'x' || (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2)) {
                if (Math.abs(dx) > 44) {
                  setSwipeAnim({ delta: dx < 0 ? 1 : -1 });
                } else {
                  setSwipeAnim({ delta: 0 });
                }
              } else {
                setSwipeOffset(0);
                if (dy > 32 && Math.abs(dy) > Math.abs(dx) * 1.2) {
                  setMonthFolded(false);
                } else if (dy < -32 && Math.abs(dy) > Math.abs(dx) * 1.2) {
                  setMonthFolded(true);
                }
              }
            }}
            onPointerCancel={() => {
              swipeStartRef.current = null;
              if (swipeOffset !== 0) {
                setSwipeAnim({ delta: 0 });
              }
            }}
            onClickCapture={e => {
              if (!suppressCalendarClickRef.current) return;
              suppressCalendarClickRef.current = false;
              e.stopPropagation();
              e.preventDefault();
            }}
          >
            <div className="schedule-month-weekdays" aria-hidden="true">
              {weekdayHeaders.map(w => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <div className="schedule-month-viewport" role="grid" aria-label={monthFolded ? '本周日期' : '本月日期'}>
              <div
                className="schedule-month-track"
                data-animating={swipeAnim ? 'true' : undefined}
                style={{
                  transform: swipeAnim
                    ? `translate3d(${swipeAnim.delta === 1 ? '-200%' : swipeAnim.delta === -1 ? '0%' : '-100%'}, 0, 0)`
                    : `translate3d(calc(-100% + ${swipeOffset}px), 0, 0)`,
                }}
                onTransitionEnd={e => {
                  if (e.target === e.currentTarget && e.propertyName === 'transform') {
                    finishSwipeAnim();
                  }
                }}
              >
                {[
                  { key: 'prev', weeks: prevMonthWeeks, activeIso: prevStepDate, interactive: false },
                  { key: 'curr', weeks: monthWeeks, activeIso: selectedDate, interactive: true },
                  { key: 'next', weeks: nextMonthWeeks, activeIso: nextStepDate, interactive: false },
                ].map(panel => (
                  <div
                    key={panel.key}
                    className="schedule-month-weeks"
                    aria-hidden={!panel.interactive || undefined}
                  >
                    {panel.weeks.map((week, wIdx) => {
                      const isActiveWeek = week.some(c => c.iso === panel.activeIso);
                      const rowContent = (
                        <div className="schedule-month-cells">
                          {week.map(cell => {
                            const isSelected = panel.interactive && cell.iso === selectedDate;
                            const isToday = cell.iso === todayIso;
                            const count = courseCountsByDate.get(cell.iso) ?? 0;
                            return (
                              <button
                                key={cell.iso}
                                type="button"
                                className="schedule-month-cell"
                                data-out={(!monthFolded && !cell.inMonth) || undefined}
                                data-selected={isSelected || undefined}
                                data-today={isToday || undefined}
                                aria-pressed={isSelected}
                                tabIndex={!panel.interactive || (monthFolded && !isActiveWeek) ? -1 : undefined}
                                onClick={() => panel.interactive && setSelectedDate(cell.iso)}
                              >
                                <span className="schedule-month-num">{isToday && !isSelected ? '今' : cell.day}</span>
                                <small className="schedule-month-count">{count > 0 ? `${count}节` : ''}</small>
                              </button>
                            );
                          })}
                        </div>
                      );
                      if (isActiveWeek) return <div key={`${panel.key}-week-${wIdx}`}>{rowContent}</div>;
                      return (
                        <div
                          key={`${panel.key}-week-${wIdx}`}
                          className="schedule-month-collapse"
                          data-open={!monthFolded || undefined}
                          aria-hidden={monthFolded || undefined}
                        >
                          <div className="schedule-month-collapse-inner">{rowContent}</div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="schedule-fold-btn"
              aria-expanded={!monthFolded}
              aria-label={monthFolded ? '展开月历' : '收起月历'}
              onClick={() => setMonthFolded(f => !f)}
            >
              <svg
                className="schedule-fold-svg"
                data-folded={monthFolded || undefined}
                width="36"
                height="10"
                viewBox="0 0 36 10"
                fill="none"
                aria-hidden="true"
              >
                <path
                  className="schedule-fold-line"
                  d={monthFolded ? 'M3 5L18 5L33 5' : 'M3 7.5L18 2.5L33 7.5'}
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* 主内容区：月视图展示当日课程列表；周视图展示横向时间轴网格 */}
      {viewMode === 'month' ? (
        <section className="schedule-day-section" aria-label="当天课程安排">
          <header className="schedule-day-head">
            <h2>
              {formatSelectedDateLabel(selectedDate)}
              <span>（共{dayCourses.length}节课）</span>
            </h2>
            <button type="button" className="schedule-day-add-btn" aria-label="添加排课" onClick={() => setScheduleFormOpen(true)}>
              <Icon name="plus" size="base" />
            </button>
          </header>

          {dayCourses.length === 0 ? (
            <div className="schedule-empty">
              <EmptyStateIllustration className="schedule-empty-image" />
              <p>当天暂无课程</p>
              {filterCount > 0 && (
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => {
                    setFilters(emptyScheduleFilters);
                  }}
                >
                  清空筛选
                </Button>
              )}
            </div>
          ) : (
            <ul className="schedule-list">
              {dayCourses.map(course => {
                const courseStudents = getCourseStudents(course);
                const duration = courseDurationMinutes(course.start, course.end);
                return (
                  <li key={course.id} className="schedule-card" data-phase={course.phase}>
                    <button type="button" className="schedule-course-detail" onClick={() => setDetailCourseId(course.id)}>
                      <span className="schedule-course-timing">
                        <time className="schedule-course-time" dateTime={course.start}>{course.start}</time>
                        <time hidden className="schedule-course-duration" dateTime={`PT${duration}M`}>{duration}分钟</time>
                      </span>
                      <span className="schedule-course-info">
                        <strong className="schedule-course-name">{course.title}</strong>
                        <span className="schedule-course-desc">
                          {isResourceScope ? course.instructor : `${course.instructor} · ${course.room}`}
                        </span>
                      </span>
                      <Tag size="sm" className="schedule-status-tag"
                        tone={phaseTone[course.phase]}>
                        {phaseLabel[course.phase]}
                      </Tag>
                    </button>
                    <button type="button" className="schedule-students-trigger"
                      aria-label={course.phase === 'finished'
                        ? `${course.title}，出勤 ${course.attended}/${courseStudents.length} 人，查看上课学员`
                        : `${course.title}，共 ${courseStudents.length} 人，查看上课学员`}
                      onClick={() => openRoster(course, 'all')}
                    >
                      {course.phase === 'finished' ? `${course.attended}/${courseStudents.length}` : `${courseStudents.length}人`}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <button type="button" className="schedule-day-add-row" onClick={() => setScheduleFormOpen(true)}>新增排课…</button>
        </section>
      ) : (
        <div className="schedule-week-wrap">
          <div className="schedule-week-scroll" tabIndex={0} aria-label="周课表，左右滑动查看日期">
            <div className={`schedule-week-table${isResourceScope ? ' is-resource' : ''}`}>
              {/* 表头行 */}
              <div className={`schedule-week-head schedule-rail${isResourceScope ? ' is-resource-head' : ''}`}>
                <span className="schedule-rail-head-label">
                  {isResourceScope ? (scope === 'teacher' ? '老师／时段' : '教室／时段') : weekLayout === 'range' ? '时间范围' : '时段'}
                </span>
                {isResourceScope ? (
                  <PopoverMenu
                    label="周课表设置"
                    placement="bottom-start"
                    trigger={
                      <button type="button" className="schedule-slot-add-btn touch-target" aria-label="添加或设置时段">
                        <Icon name="plus" size="xs" />
                      </button>
                    }
                    actions={[
                      {
                        key: 'resource',
                        label: scope === 'teacher' ? '选择老师' : '选择教室',
                        icon: scope === 'teacher' ? 'user-group' : 'home',
                        count: scope === 'teacher' ? selectedTeachers.length : selectedRooms.length,
                        onSelect: openResourcePicker,
                      },
                      {
                        key: 'layout',
                        label: '编辑时段',
                        icon: 'clock-circle',
                        onSelect: () => setLayoutOpen(true),
                      },
                    ]}
                  />
                ) : (
                  <button
                    type="button"
                    className="schedule-slot-add-btn touch-target"
                    aria-label="编辑时段"
                    onClick={() => setLayoutOpen(true)}
                  >
                    <Icon name="settings" size="xs" />
                  </button>
                )}
              </div>
              {weekDays.map(day => (
                <div
                  key={day.iso}
                  className="schedule-week-head"
                  data-today={day.iso === todayIso || undefined}
                  data-selected={day.iso === selectedDate || undefined}
                  onClick={() => setSelectedDate(day.iso)}
                >
                  <span>
                    周{day.weekday}
                    {day.iso === todayIso ? ' · 今' : ''}
                  </span>
                  <strong>{day.iso}</strong>
                </div>
              ))}

              {/* 内容行 */}
              {activeResources.map(resource => {
                const resCourses = isResourceScope
                  ? weekCourses.filter(c => (scope === 'teacher' ? c.instructor === resource : `${c.campus} · ${c.room}` === resource))
                  : weekCourses;
                const shortResourceName = scope === 'room' ? resource.split(' · ')[1] ?? resource : resource;

                return activeSlots.map((slot, slotIndex) => (
                  <div
                    key={`${resource}-${slot.id}`}
                    className="schedule-week-row"
                    data-slot-divider={slotIndex < activeSlots.length - 1 ? 'dashed' : undefined}
                  >
                    {isResourceScope && slotIndex === 0 && (
                      <div className="schedule-resource-name" style={{ gridRow: `span ${activeSlots.length}` }}>
                        <span>{shortResourceName}</span>
                        <PopoverMenu
                          label={`${shortResourceName}操作`}
                          placement="bottom-start"
                          trigger={
                            <button type="button" className="schedule-resource-more touch-target" aria-label={`${shortResourceName}操作`}>
                              <Icon name="more" size="sm" />
                            </button>
                          }
                          actions={[
                            {
                              key: 'info',
                              label: '查看信息',
                              icon: scope === 'teacher' ? 'user' : 'home',
                              onSelect: () => showToast({ message: '查看信息暂未接入' }),
                            },
                            {
                              key: 'remove',
                              label: `移除${scope === 'teacher' ? '老师' : '教室'}`,
                              icon: 'a-delete-oneshanchu1',
                              danger: true,
                              onSelect: () => toggleResourceItem(resource),
                            },
                          ]}
                        />
                      </div>
                    )}
                    <div className="schedule-rail schedule-slot-rail">
                      {weekLayout === 'range' ? (
                        <span className="schedule-slot-range" aria-label={slot.label}>
                          <span className="schedule-slot-start">{slot.start}</span>
                          <span className="schedule-slot-sep" aria-hidden="true">-</span>
                          <span className="schedule-slot-end">{slot.end}</span>
                        </span>
                      ) : (
                        <span>{slot.label}</span>
                      )}
                    </div>
                    {weekDays.map(day => {
                      const cellCourses = resCourses
                        .filter(c => c.date === day.iso && c.start >= slot.start && c.start < slot.end)
                        .sort((a, b) => a.start.localeCompare(b.start));

                      return (
                        <div key={day.iso} className="schedule-week-cell" data-today={day.iso === todayIso || undefined}>
                          {cellCourses.map(course => (
                            <button
                              key={course.id}
                              type="button"
                              className="schedule-week-lesson"
                              data-tone={courseColorTone(course, colorDimension)}
                              data-phase={course.phase}
                              onClick={() => setDetailCourseId(course.id)}
                            >
                              <b>
                                {course.start}–{course.end}
                              </b>
                              <strong>{course.title}</strong>
                              {/* 「我的课表」和「全部课表」都要带任课老师；老师/教室课表里这一项已经在行头，这里补另一个。 */}
                              <span>
                                {isResourceScope
                                  ? scope === 'room' ? course.instructor : course.room
                                  : `${course.instructor} · ${course.room}`}
                              </span>
                              <span className="schedule-week-status">
                                {phaseLabel[course.phase]}
                              </span>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ));
              })}
            </div>
          </div>
          {isResourceScope && activeResources.length === 0 ? (
            <div className="schedule-empty">
              <EmptyStateIllustration className="schedule-empty-image" />
              <p>请选择要查看的{scope === 'teacher' ? '老师' : '教室'}</p>
              <Button variant="soft" size="sm" onClick={openResourcePicker}>
                添加{scope === 'teacher' ? '老师' : '教室'}
              </Button>
            </div>
          ) : (
            <p className="schedule-week-hint">左右滑动查看更多日期，点击课程卡片查看详情</p>
          )}
        </div>
      )}

      {/* 课表范围选择弹层 */}
      <BottomSheet open={scopeOpen} onOpenChange={setScopeOpen} title="选择课表范围" finalFocus={scopeButtonRef}>
        <SheetSelectionList
          label="课表范围"
          options={scopeOptions}
          value={scope}
          onChange={value => {
            setScope(value as ScheduleScope);
            setScopeOpen(false);
          }}
          onReselect={() => setScopeOpen(false)}
        />
      </BottomSheet>

      {/* 选教室复用业务组件：跨校区列出全部教室、可搜索，多选后「完成」收起 */}
      <ScheduleChoiceSheet
        kind="room"
        title="选择教室"
        open={resourcePickerOpen}
        onOpenChange={open => { if (!open) setResourcePickerOpen(false); }}
        options={roomPool}
        multiple
        values={selectedRooms}
        onToggle={toggleRoom}
      />

      {/* 筛选条件弹层 */}
      <BottomSheet
        open={filterOpen}
        onOpenChange={setFilterOpen}
        title="筛选排课"
        finalFocus={filterButtonRef}
        footer={
          <SheetActions
            secondary={{
              label: '重置',
              onClick: () => {
                const next = emptyScheduleFilters();
                setDraftFilters(next);
                setFilters(next);
                setFilterOpen(false);
              },
            }}
            primary={{
              label: '确定',
              onClick: () => {
                setFilters(draftFilters);
                setFilterOpen(false);
              },
            }}
          />
        }
      >
        <div className="schedule-filter-drawer">
          {(
            [
              { title: '上课地点', keys: ['campus', 'room'] as const },
              { title: '课程与班级', keys: ['course', 'className'] as const },
              { title: '人员', keys: ['instructor', 'student', 'assistant', 'head', 'counselor'] as const },
            ] as const
          ).map(group => (
            <section key={group.title} className="schedule-filter-card">
              <h3 className="schedule-filter-card-title">{group.title}</h3>
              <CellGroup label={group.title} variant="block">
                {group.keys.map(key => {
                  const selected = draftFilters[key];
                  return (
                    <Cell
                      key={key}
                      label={filterFieldMeta[key].label}
                      value={
                        <span className={selected.length === 0 ? 'schedule-filter-placeholder' : 'schedule-filter-value'}>
                          {formatFieldSummary(key, selected)}
                        </span>
                      }
                      arrow
                      onClick={() => {

                        setPickerDraft(selected);
                        setPickerField(key);
                      }}
                    />
                  );
                })}
              </CellGroup>
            </section>
          ))}
          <section className="schedule-filter-card schedule-filter-card--choices">
            <h3 className="schedule-filter-card-title">教学形式与上课状态</h3>
            <SheetChoiceGroup
              label="教学形式"
              options={teachingModeOptions}
              value={draftFilters.teachingMode.length > 0 ? draftFilters.teachingMode : ['全部']}
              onToggle={value => toggleDraftArray('teachingMode', value)}
            />
            <SheetChoiceGroup
              label="上课状态"
              options={stateFilterOptions}
              value={draftFilters.attendance.length > 0 ? draftFilters.attendance : ['全部']}
              onToggle={value => toggleDraftArray('attendance', value)}
            />
          </section>
        </div>
      </BottomSheet>

      {/* 筛选二级多选弹层 */}
      <BottomSheet
        open={pickerField !== null}
        onOpenChange={open => {
          if (!open) setPickerField(null);
        }}
        title={pickerField ? `选择${filterFieldMeta[pickerField].label}` : ''}
        footer={
          <SheetActions
            secondary={{ label: '取消', onClick: () => setPickerField(null) }}
            primary={{
              label: '确定',
              onClick: () => {
                if (pickerField) {
                  setDraftFilters(prev => ({ ...prev, [pickerField]: pickerDraft }));
                }
                setPickerField(null);
              },
            }}
          />
        }
      >
        {pickerField && (
          <>
            <AppSearch label={`搜索${filterFieldMeta[pickerField].label}`} preview={preview === true}>
              {keyword => renderFilterOptions(pickerField, keyword)}
            </AppSearch>
            {renderFilterOptions(pickerField, '')}
          </>
        )}
      </BottomSheet>

      {/* 月份滚轮选择弹层 */}
      <BottomSheet
        open={monthPickerOpen}
        onOpenChange={setMonthPickerOpen}
        title="选择月份"
        footer={
          <SheetActions
            secondary={{ label: '取消', onClick: () => setMonthPickerOpen(false) }}
            primary={{
              label: '确定',
              onClick: () => {
                const day = Number(selectedDate.slice(-2));
                const maxDay = new Date(Number(draftYear), Number(draftMonth), 0).getDate();
                setSelectedDate(`${draftYear}-${draftMonth}-${String(Math.min(day, maxDay)).padStart(2, '0')}`);
                setMonthPickerOpen(false);
              },
            }}
          />
        }
      >
        <WheelPicker
          label="选择年月"
          columns={[
            {
              key: 'year',
              label: '年',
              options: ['2025', '2026', '2027'].map(y => ({ value: y, label: `${y}年` })),
            },
            {
              key: 'month',
              label: '月',
              options: Array.from({ length: 12 }, (_, idx) => {
                const m = String(idx + 1).padStart(2, '0');
                return { value: m, label: `${idx + 1}月` };
              }),
            },
          ]}
          value={[draftYear, draftMonth]}
          onChange={([y, m]) => {
            setDraftYear(y);
            setDraftMonth(m);
          }}
        />
      </BottomSheet>

      {/* 周选择器 */}
      <WeekPickerSheet
        open={weekPickerOpen}
        today={todayIso}
        onOpenChange={setWeekPickerOpen}
        draft={weekPickerDraft}
        onDraftChange={setWeekPickerDraft}
        onConfirm={() => {
          setSelectedDate(weekPickerDraft);
          setWeekPickerOpen(false);
        }}
      />

      {/* 时段显示设置 */}
      <BottomSheet open={layoutOpen} onOpenChange={setLayoutOpen} title="时段显示方式">
        <SheetSelectionList
          label="展示维度"
          options={[
            { value: 'period', label: '按时段（上午 / 下午 / 晚上）' },
            { value: 'range', label: '按时间范围（08:00–12:00 / 12:00–18:00 / 18:00–21:00）' },
          ]}
          value={weekLayout}
          onChange={v => {
            setWeekLayout(v as WeekLayout);
            setLayoutOpen(false);
          }}
          onReselect={() => setLayoutOpen(false)}
        />
      </BottomSheet>

      {/* 周课表配色设置 */}
      <BottomSheet open={colorOpen} onOpenChange={setColorOpen} title="周课表配色">
        <SheetSelectionList
          label="配色方式"
          options={colorDimensionOptions}
          value={colorDimension}
          onChange={v => {
            setColorDimension(v as ColorDimension);
            setColorOpen(false);
          }}
          onReselect={() => setColorOpen(false)}
        />
      </BottomSheet>

      {/* 排课详情弹层 */}
      <BottomSheet
        open={detailCourse !== null}
        onOpenChange={open => {
          if (!open) {
            setDetailCourseId(null);
            setDetailMetaExpanded(false);
          }
        }}
        title="排课详情"
        className="schedule-detail-drawer"
        footer={
          detailCourse?.phase === 'canceled' ? (
            <div className="sheet-actions sheet-actions--single">
              <Button variant="text" tone="danger" icon="a-delete-oneshanchu1" onClick={showDeleteScheduleFeedback}>删除排课</Button>
            </div>
          ) : detailCourse ? (
            <div className="sheet-actions schedule-detail-actions">
              <PopoverMenu label="排课操作" placement="top-start"
                trigger={<Button variant="text" icon="more">更多</Button>}
                actions={hasRecordedAttendance ? [viewRemovedStudentsAction] : [
                  { key: 'add-student', label: '加入学员', icon: 'schedule-student-add', onSelect: () => setAddStudentSheetCourse(detailCourse) },
                  { key: 'remove-student', label: '移出学员', icon: 'schedule-student-remove', onSelect: () => openRoster(detailCourse, 'remove') },
                  viewRemovedStudentsAction,
                  { key: 'cancel', label: '取消排课', icon: 'schedule-cancel', onSelect: () => showToast({ message: '取消排课暂未接入' }) },
                  { key: 'delete', label: '删除排课', icon: 'a-delete-oneshanchu1', danger: true, onSelect: showDeleteScheduleFeedback },
                ]}
              />
              {hasRecordedAttendance
                ? <Button variant="text" tone="danger" icon="schedule-cancel" onClick={() => undoAttendance(detailCourse)}>撤销上课</Button>
                : <Button variant="text" icon="schedule-edit" onClick={() => showToast({ message: '编辑排课暂未接入' })}>编辑排课</Button>}
              <Button className={hasRecordedAttendance ? undefined : 'schedule-detail-rollcall-btn'} variant="text" icon="schedule-roll-call" onClick={() => {
                setDetailCourseId(null);
                setRollCall(hasRecordedAttendance ? {} : { date: detailCourse.date });
              }}>{hasRecordedAttendance ? '修改点名' : '点名'}</Button>
            </div>
          ) : undefined
        }
      >
        {detailCourse && (
          <div className="schedule-detail-sheet">
            <div className="schedule-detail-head">
              <h3>{detailCourse.title}</h3>
              <Tag
                size="sm"
                tone={phaseTone[detailCourse.phase]}
              >
                {phaseLabel[detailCourse.phase]}
              </Tag>
              <p className="schedule-detail-time">
                {formatSelectedDateLabel(detailCourse.date)} · {detailCourse.start}–{detailCourse.end}
              </p>
            </div>
            <button
              type="button"
              className="schedule-detail-meta"
              aria-expanded={detailMetaExpanded}
              onClick={() => setDetailMetaExpanded(prev => !prev)}
            >
              <span className="schedule-detail-meta-row">
                <Icon name="location" size="sm" />
                <span>{detailCourse.campus} · {detailCourse.room}</span>
              </span>
              <span className="schedule-detail-meta-row">
                <Icon name="user" size="sm" />
                <span>
                  {[
                    `任课 ${detailCourse.instructor}`,
                    `班主任 ${detailCourse.head || '—'}`,
                    `助教 ${detailCourse.assistants.join('、') || '—'}`,
                  ].join(' · ')}
                </span>
              </span>
            </button>
            <div className="schedule-detail-students">
              <h4>{hasRecordedAttendance ? `出勤 ${presentStudentCount}/${detailStudents.length}` : `上课学员（${detailStudents.length} 人）`}</h4>
              {detailStudents.length === 0 && <p className="schedule-detail-empty">暂无上课学员</p>}
              <ul className={hasRecordedAttendance ? 'schedule-detail-student-list' : 'schedule-detail-student-grid'} aria-label="上课学员名单">
                {visibleDetailStudents.map((name, i) => {
                  const photo = getStudentPortrait(name);
                  const studentTag = detailStudentTags[name];
                  const present = presentStudents.has(name);
                  return <li key={`${name}-${i}`} className="schedule-detail-student">
                    <span className="schedule-detail-student-avatar">
                      <Avatar name={name} identity={name} src={photo ? `${import.meta.env.BASE_URL}${photo.slice(1)}` : undefined} />
                      {studentTag && <span className="schedule-detail-student-tag">{studentTag}</span>}
                    </span>
                    <span>{name}</span>
                    {hasRecordedAttendance && <span className="schedule-detail-attendance-status" data-tone={present ? 'success' : 'danger'}>
                      {present ? '出勤' : '缺勤'}
                    </span>}
                  </li>;
                })}
                {detailCourse.phase !== 'canceled' && !hasRecordedAttendance && <>
                  <li role="none" className="schedule-detail-student">
                    <Button className="schedule-detail-roster-action" variant="ghost" iconOnly icon="schedule-student-add"
                      aria-label="添加学员" onClick={() => setAddStudentSheetCourse(detailCourse)} />
                  </li>
                  <li role="none" className="schedule-detail-student">
                    <Button className="schedule-detail-roster-action" variant="ghost" iconOnly icon="schedule-student-remove"
                      aria-label="移出学员" onClick={() => openRoster(detailCourse, 'remove')} />
                  </li>
                </>}
              </ul>
            </div>
          </div>
        )}
      </BottomSheet>

      <ActionSheet
        stacked
        open={addStudentSheetCourse !== null}
        onOpenChange={open => {
          if (!open) setAddStudentSheetCourse(null);
        }}
        title="加入学员"
        actions={[
          {
            label: '仅加入这节课',
            onSelect: () => {
              if (addStudentSheetCourse) openRoster(addStudentSheetCourse, 'add', '临加');
            },
          },
          {
            label: '加入此班',
            onSelect: () => {
              if (addStudentSheetCourse) openRoster(addStudentSheetCourse, 'add');
            },
          },
          {
            label: '跟班试听',
            onSelect: () => {
              if (addStudentSheetCourse) openRoster(addStudentSheetCourse, 'add', '试听');
            },
          },
        ]}
      />

      {/* 上课学员增减弹层 */}
      <BottomSheet
        stacked={detailCourse !== null}
        open={rosterEditor !== null && rosterMode === 'all'}
        onOpenChange={open => {
          if (!open) setRosterEditor(null);
        }}
        title={rosterMode === 'all' && rosterEditor ? `上课学员（已选 ${rosterDraft.length} 人）` : rosterTitle}
        footer={
          <SheetActions
            secondary={{ label: '取消', onClick: () => setRosterEditor(null) }}
            primary={{
              label: '确定',
              onClick: () => {
                if (rosterEditor) {
                  const { course } = rosterEditor;
                  setCourseStudentsMap(prev => {
                    const current = prev[course.id];
                    const before = current?.students ?? course.students;
                    const removed = [...new Set([...(current?.removed ?? []), ...before])].filter(name => !rosterDraft.includes(name));
                    const removedAt = { ...current?.removedAt };
                    const tags = { ...current?.tags };
                    const now = formatRemovedAt();
                    for (const name of removed) {
                      removedAt[name] ??= now;
                      delete tags[name];
                    }
                    for (const name of rosterDraft) delete removedAt[name];
                    return { ...prev, [course.id]: { students: rosterDraft, removed, removedAt, tags } };
                  });
                  showToast({ message: `已更新上课学员（${rosterDraft.length} 人）` });
                }
                setRosterEditor(null);
              },
            }}
          />
        }
      >
        <AppSearch label="搜索学员" placeholder="搜索学员姓名" preview={preview === true}>
          {renderRosterOptions}
        </AppSearch>
        {renderRosterOptions('')}
      </BottomSheet>
      <BottomSheet
        open={removedStudentsOpen && detailCourse !== null}
        onOpenChange={(open) => {
          setRemovedStudentsOpen(open);
          if (!open) setSelectedRemovedNames([]);
        }}
        title="已调出学员"
        stacked
        footer={
          removedStudents.length > 0 ? (
            <Button
              block
              disabled={selectedRemovedNames.length === 0}
              onClick={() => {
                if (!detailCourse || selectedRemovedNames.length === 0) return;
                const before = getCourseStudents(detailCourse);
                const nextStudents = [...before, ...selectedRemovedNames.filter(name => !before.includes(name))];
                setCourseStudentsMap(prev => {
                  const current = prev[detailCourse.id];
                  const removed = (current?.removed ?? []).filter(name => !selectedRemovedNames.includes(name));
                  const removedAt = { ...(current?.removedAt ?? {}) };
                  for (const name of selectedRemovedNames) delete removedAt[name];
                  return { ...prev, [detailCourse.id]: { students: nextStudents, removed, removedAt } };
                });
                showToast({ message: `已撤销调出 ${selectedRemovedNames.length} 位学员` });
                setSelectedRemovedNames([]);
                setRemovedStudentsOpen(false);
              }}
            >
              撤销调出
            </Button>
          ) : undefined
        }
      >
        {removedStudents.length > 0 && detailCourse ? (
          <div className="schedule-detail-removed-students" aria-label="已调出学员名单">
            <CellGroup variant="block">
              {toPickerStudents(removedStudents, detailCourse.campus).map(student => (
                <StudentPickerRow
                  key={student.id}
                  student={student}
                  multiple
                  selected={selectedRemovedNames.includes(student.name)}
                  subtitle={`调出时间：${removedAtMap[student.name] ?? ''}`}
                  onSelect={picked => setSelectedRemovedNames(prev =>
                    prev.includes(picked.name) ? prev.filter(name => name !== picked.name) : [...prev, picked.name]
                  )}
                />
              ))}
            </CellGroup>
          </div>
        ) : <p className="schedule-detail-empty">暂无已调出学员</p>}
      </BottomSheet>
    </AppPage>
  );
}
