import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { demoStudentProfileFields } from '../../../mocks/student-profile-fields';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ActionSheet } from '../../../components/ui/ActionSheet';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Dialog } from '../../../components/ui/Dialog';
import { FilterPage, FilterSheet } from '../../../components/ui/FilterPage';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { AppSearch } from './AppSearch';
import { SheetActions, SheetSelectionList } from '../../../components/ui/SheetContent';
import { FilterSection, FilterSectionChips, FilterSectionRow, FilterSectionRows } from '../../../components/ui/FilterSection';
import { Tag, type TagTone } from '../../../components/ui/Tag';
import { WheelPicker } from '../../../components/ui/WheelPicker';
import { useToast } from '../../../components/ui/useToast';
import { mockStudentPortraits } from '../../../mocks/student-avatars';
import { AppPage } from './AppPage';
import { BusinessDataAira } from './BusinessData';
import { RollCallPage, type RollCallCourse, type RollCallStatusTab } from './RollCallPage';
import { ScheduleDetailPage } from './ScheduleDetailPage';
import { ScheduleRollCallPage, type RollCallDraft, type RollCallLesson } from './ScheduleRollCallPage';
import { SlidePageStack } from './SlidePageStack';
import { canSetLessonTrial, hasLessonTrial, type StudentLessonMark, type StudentLessonTag } from './student-statuses';
import { StudentPickerPage } from './StudentPickerPage';
import { EnrollmentFlowPage } from './enrollment/EnrollmentFlowPage';
import { ScanStudentQrPage } from './ScanStudentQrPage';
import { ENROLLMENT_CAMPUSES, createSeedStudents, type EnrollmentStudent } from './enrollment/enrollment-model';
import { courseDurationMinutes, timeOverlaps, type CourseTimeSlot } from './course-time';
import { WeekPickerSheet } from './WeekPickerSheet';
import { ScheduleDisplaySheet, TimeRangeList } from './ScheduleDisplaySheet';
import { ScheduleColorSheet } from './ScheduleColorSheet';
import { defaultScheduleColorValue, scheduleCardColor, scheduleCardDetails, scheduleStatusTagProps, type ScheduleColorValue, type ScheduleOpeningStatus } from './schedule-color-model';
import { defaultBusyRanges, defaultWeekRanges, firstRangeConflict, weekSlotRemainingTime, type WeekLayout, type WeekRange } from './schedule-display-model';
import { RoomPickerPage, type RoomChoiceOption } from './RoomPickerPage';
import { scheduleRooms } from './schedule-rooms';
import { ScheduleFormPage } from './ScheduleFormPage';
import { TeacherPickerPage } from './TeacherPickerPage';
import { TempTransferPage } from './TempTransferPage';
import { formatLessonDate } from './temp-transfer-model';
import { getOrganizationTeachers } from './teacher-organization';
import { demoTeacherSchool } from '../../../mocks/teacher-organization';
import type { ScheduleBookings, ScheduleClass, ScheduleSubmission } from './schedule-form-model';
import type { ClassForm } from './class-choice-model';
import { parseIso, shiftDays, shiftMonths, getMonday, getWeekDays, getMonthGrid, formatMonthHeading, formatShortDate, weekdayHeaders } from './schedule-date';
import './schedule.css';

export type ScheduleScope = 'mine' | 'all' | 'teacher' | 'room' | 'rollcall';
type ViewMode = 'month' | 'week';
type CoursePhase = 'upcoming' | 'finished' | 'canceled';
type RosterMode = 'all' | 'add' | 'remove';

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
  /** 学管师：跟着班级走，不在排课表单里改。 */
  advisor: string;
  total: number;
  students: readonly string[];
  chargeUnit?: RollCallLesson['chargeUnit'];
  studentNotes?: Readonly<Record<string, string>>;
  chapterTitle?: string;
  content?: string;
  note?: string;
  photos?: readonly string[];
  courseware?: string;
  isMine: boolean;
} & (
  | { phase: 'finished'; attended: number; attendedStudents?: readonly string[]; absenceReasons?: RollCallDraft['absenceReasons']; chargeUnits?: RollCallDraft['chargeUnits']; chargeAllocations?: RollCallDraft['chargeAllocations'] }
  | { phase: 'upcoming' | 'canceled'; attended: 0 }
);

function getRecordedAttendance(course: ScheduleCourse) {
  if (course.phase !== 'finished') return [];
  // 老的模拟课节只记录人数，沿用详情按原始名单顺序分配的规则。
  return course.attendedStudents ?? course.students.slice(0, course.attended);
}

/** 日列表里的一行：排课，或者一条日程（只有「今日」才混进来）。 */
type DayEntry =
  | { kind: 'course'; start: string; course: ScheduleCourse }
  | { kind: 'event'; start: string; event: typeof todayDayEvent };

const scopeOptions: { value: ScheduleScope; label: string }[] = [
  { value: 'mine', label: '我的课表' },
  { value: 'all', label: '全部课表' },
  { value: 'teacher', label: '老师课表' },
  { value: 'room', label: '教室课表' },
  // 统一叫「上课点名」：工作台「点名」入口也直接落到这个场景，不再另开一套页面。
  { value: 'rollcall', label: '上课点名' },
];

/** 当前登录的老师。课表里「我的课」和「我在这节课里是什么角色」都按她判断。 */
const currentTeacherName = '李老师';

/** 我在一节课里的角色：任课老师 / 班主任 / 助教。一节课我可能同时占两个（任课老师兼班主任）。 */
type MyRole = '任课老师' | '班主任' | '助教';

const myRoleOptions: { value: MyRole | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: '任课老师', label: '任课老师' },
  { value: '班主任', label: '班主任' },
  { value: '助教', label: '助教' },
];

/** 这节课里我担任的角色。我的课表只装我参与过的课，所以这里至少有一项。 */
function myRolesIn(course: { instructor: string; head: string; assistants: readonly string[] }): MyRole[] {
  const roles: MyRole[] = [];
  if (course.instructor === currentTeacherName) roles.push('任课老师');
  if (course.head === currentTeacherName) roles.push('班主任');
  if (course.assistants.includes(currentTeacherName)) roles.push('助教');
  return roles;
}

const teacherPool = ['李老师', '王老师', '周老师', '陈老师'] as const;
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

type FilterFieldKey = 'campus' | 'room' | 'course' | 'className' | 'instructor' | 'student' | 'assistant' | 'head' | 'advisor';

// 下拉行没选时一律说「全部」：这些条件都是「不选就等于不限」，不该写成「请选择」让人以为必填。
const filterFieldMeta: Record<FilterFieldKey, { label: string; emptyText: string; unit: string }> = {
  campus: { label: '上课校区', emptyText: '全部', unit: '个' },
  room: { label: '教室', emptyText: '全部', unit: '间' },
  course: { label: '课程', emptyText: '全部', unit: '门' },
  className: { label: '班级', emptyText: '全部', unit: '个' },
  instructor: { label: '任课老师', emptyText: '全部', unit: '人' },
  student: { label: '上课学员', emptyText: '全部', unit: '人' },
  assistant: { label: '助教', emptyText: '全部', unit: '人' },
  head: { label: '班主任', emptyText: '全部', unit: '人' },
  advisor: { label: '学管师', emptyText: '全部', unit: '人' },
};

/**
 * 每个范围里哪几维不必再摆出来——那一维就是这一屏正在看的东西，再让人按它筛是同一件事做两遍。
 * 老师课表已经在看「选中的几位老师」，不用再按任课老师收窄；
 * 教室课表在看教室，教室和它所在的校区都不用再筛一次。
 */
const hiddenFilterKeys: Record<ScheduleScope, readonly FilterFieldKey[]> = {
  // 我的课表只装我参与的课，学管师不在「我」的角色里，不给这一维。
  mine: ['advisor'],
  all: [],
  // 老师课表除了任课老师，也要能按学管师筛（学管师跟班级走，不是「我在课里的角色」）。
  teacher: [],
  room: ['campus', 'room'],
  // 点名课表只列超时未点名的课次，没有筛选入口。
  rollcall: [],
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
  advisor: string[];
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
  advisor: [],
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

/** 课表演示数据的「今天」；首页「今日上课」按它从同一份课程里取数。 */
export const todayIso = '2026-11-25';

/**
 * 「今日」列表里混排的一条日程（演示数据），按开始时间落在第 4、5 节课之间。
 * 日程不属于排课，所以不计入「共 N 节课」，也不参与月份 / 状态的筛选。
 */
const todayDayEvent = {
  title: '公开课',
  instructor: '李老师',
  campus: '校区名称',
  start: '14:00',
  end: '15:00',
} as const;

const studentSamplePool = ['陈小宇', '周子涵', '林可', '刘悦', '陈嘉', '杨宁', '宋雨', '赵悦', '何沐', '许乐'] as const;
const extraStudentPool = [
  '张子轩', '李思琪', '王梓涵', '刘浩然', '黄诗涵', '周宇航', '吴若曦', '徐子墨', '孙语桐', '朱奕辰',
  '马欣怡', '胡俊熙', '郭雨泽', '林子琪', '何梓萱', '高铭轩', '罗语嫣', '郑博文', '谢依诺', '唐浩宇',
  '冯诗琪', '曹宇轩', '彭思远', '曾若涵', '肖一鸣', '田雨桐', '董子昂', '袁可欣', '潘泽宇', '邓安琪',
] as const;
// 这节演示课的六位带角标学员按拼音排在名单开头，复用已有头像与自定义字段样例。
const taggedDemoProfiles: Partial<Record<string, string>> = {
  安小宇: '陈小宇',
  白子涵: '周子涵',
  鲍可: '林可',
  毕悦: '刘悦',
  卞嘉: '陈嘉',
  卜宁: '杨宁',
};
const fortyStudentRoster = [...Object.keys(taggedDemoProfiles), ...studentSamplePool.slice(6), ...extraStudentPool];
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

/** 原型还没接班级管理：容量按在读人数给一个像样的上限，4 人一档、至少 10 人。 */
function classCapacity(enrolled: number) {
  return Math.max(10, Math.ceil((enrolled + 2) / 4) * 4);
}

// 首页「今日上课」与「我的课表」共用这一份样本数据；这里导出的是纯常量，不是组件。
// eslint-disable-next-line react-refresh/only-export-components
export const sampleCourses: readonly ScheduleCourse[] = [
  // 11-23 周一
  { id: 's-23-1', date: '2026-11-23', start: '09:00', end: '10:00', title: '少儿水彩 · A 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'], head: '周老师', advisor: '吴老师', phase: 'finished', attended: 6, total: 6, students: makeStudents(6, 0), isMine: true },
  { id: 's-23-2', date: '2026-11-23', start: '14:00', end: '15:30', title: '素描基础 · C 班', course: '素描基础', campus: '城东校区', room: '教室 03', instructor: '王老师', assistants: ['周老师', '陈老师'], head: '刘老师', advisor: '郑老师', phase: 'finished', attended: 8, total: 8, students: makeStudents(8, 2), isMine: false },
  // 11-24 周二
  // 李老师在这节课里是助教：我的课表也收「我参与过但不是主讲」的课，角色筛选靠它验。
  { id: 's-24-1', date: '2026-11-24', start: '10:00', end: '11:00', title: '阅读写作 · B 班', course: '阅读写作', campus: '城东校区', room: '教室 02', instructor: '周老师', assistants: ['李老师'], head: '周老师', advisor: '冯老师', phase: 'upcoming', attended: 0, total: 7, students: makeStudents(7, 1), isMine: true },
  { id: 's-24-2', date: '2026-11-24', start: '16:30', end: '17:30', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', advisor: '蒋老师', phase: 'finished', attended: 9, total: 9, students: makeStudents(9, 3), isMine: true },
  // 11-25 周三（今天，覆盖 已上课 / 未上课 / 已取消 三种排课状态）
  { id: 's-25-1', date: '2026-11-25', start: '08:30', end: '09:20', title: '少儿水彩 · A 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师', '陈老师'], head: '周老师', advisor: '吴老师', phase: 'finished', attended: 6, total: 6, students: makeStudents(6, 0), isMine: true },
  { id: 's-25-2', date: '2026-11-25', start: '09:40', end: '10:30', title: '阅读写作 · 青少年阅读理解与创意写作专项提升强化 B 班', course: '阅读写作', campus: '城东校区', room: '教室 02', instructor: '李老师', assistants: ['周老师', '王老师', '陈老师', '赵老师', '孙老师', '钱老师'], head: '刘老师', advisor: '冯老师', phase: 'upcoming', attended: 0, total: 40, students: fortyStudentRoster, isMine: true },
  // 线上课：在线课堂不占教室，列表和详情都在上课状态左边挂「线上课」文字标签（保存时也会把教室写成「在线课堂」）。
  { id: 's-25-3', date: '2026-11-25', start: '10:45', end: '11:40', title: '素描基础 · C 班', course: '素描基础', campus: '城东校区', room: '在线课堂', online: true, instructor: '李老师', assistants: ['王老师'], head: '周老师', advisor: '郑老师', phase: 'finished', attended: 5, total: 8, students: makeStudents(8, 1), isMine: true },
  // 13:00 这节李老师既是任课老师又是班主任，同一个角色筛选里任一都能命中。
  { id: 's-25-4', date: '2026-11-25', start: '13:00', end: '14:00', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '在线课堂', online: true, instructor: '李老师', assistants: ['周老师'], head: '李老师', advisor: '蒋老师', phase: 'upcoming', attended: 0, total: 9, students: makeStudents(9, 2), isMine: true },
  { id: 's-25-5', date: '2026-11-25', start: '14:30', end: '16:00', title: '语文提升班', course: '语文课', campus: '城东校区', room: '教室 02', instructor: '李老师', assistants: [], head: '周老师', advisor: '冯老师', phase: 'canceled', attended: 0, total: 8, students: makeStudents(8, 5), isMine: true },
  { id: 's-25-6', date: '2026-11-25', start: '16:30', end: '17:30', title: '钢琴启蒙 · B 班', course: '钢琴启蒙', campus: '城东校区', room: '教室 05', instructor: '陈老师', assistants: [], head: '刘老师', advisor: '沈老师', phase: 'canceled', attended: 0, total: 6, students: makeStudents(6, 3), isMine: false },
  { id: 's-25-7', date: '2026-11-25', start: '18:30', end: '19:30', title: '漫画创作 · A 班', course: '漫画创作', campus: '城东校区', room: '教室 03', instructor: '王老师', assistants: ['李老师', '陈老师'], head: '周老师', advisor: '蒋老师', phase: 'upcoming', attended: 0, total: 7, students: makeStudents(7, 2), isMine: false },
  // 11-26 周四
  { id: 's-26-1', date: '2026-11-26', start: '09:00', end: '10:30', title: '素描基础 · C 班', course: '素描基础', campus: '城东校区', room: '教室 03', instructor: '王老师', assistants: ['周老师'], head: '刘老师', advisor: '郑老师', phase: 'upcoming', attended: 0, total: 8, students: makeStudents(8, 1), isMine: false },
  { id: 's-26-2', date: '2026-11-26', start: '14:00', end: '15:00', title: '少儿水彩 · B 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'], head: '周老师', advisor: '吴老师', phase: 'upcoming', attended: 0, total: 6, students: makeStudents(6, 4), isMine: true },
  // 11-27 周五
  { id: 's-27-1', chargeUnit: '次', date: '2026-11-27', start: '15:00', end: '16:00', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', advisor: '蒋老师', phase: 'upcoming', attended: 0, total: 9, students: makeStudents(9, 0), isMine: true },
  { id: 's-27-2', date: '2026-11-27', start: '19:00', end: '20:00', title: '钢琴启蒙 · B 班', course: '钢琴启蒙', campus: '城东校区', room: '教室 05', instructor: '陈老师', assistants: [], head: '刘老师', advisor: '沈老师', phase: 'upcoming', attended: 0, total: 6, students: makeStudents(6, 2), isMine: false },
  // 11-28 周六
  { id: 's-28-1', date: '2026-11-28', start: '09:00', end: '10:30', title: '少儿水彩 · 周末班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'], head: '周老师', advisor: '吴老师', phase: 'upcoming', attended: 0, total: 10, students: makeStudents(10, 1), isMine: true },
  { id: 's-28-2', date: '2026-11-28', start: '10:45', end: '12:15', title: '钢琴启蒙 · B 班', course: '钢琴启蒙', campus: '城东校区', room: '教室 05', instructor: '陈老师', assistants: [], head: '刘老师', advisor: '沈老师', phase: 'upcoming', attended: 0, total: 6, students: makeStudents(6, 3), isMine: false },
  { id: 's-28-3', date: '2026-11-28', start: '14:00', end: '15:30', title: '阅读写作 · 周末班', course: '阅读写作', campus: '城东校区', room: '教室 02', instructor: '周老师', assistants: ['李老师'], head: '周老师', advisor: '冯老师', phase: 'upcoming', attended: 0, total: 10, students: makeStudents(10, 2), isMine: false },
  // 11-29 周日
  { id: 's-29-1', date: '2026-11-29', start: '10:00', end: '11:30', title: '创意手工 · 周末班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', advisor: '蒋老师', phase: 'upcoming', attended: 0, total: 8, students: makeStudents(8, 4), isMine: true },
  // 月内其他日期
  { id: 's-18-1', date: '2026-11-18', start: '14:00', end: '15:00', title: '少儿水彩 · A 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'], head: '周老师', advisor: '吴老师', phase: 'finished', attended: 6, total: 6, students: makeStudents(6, 1), isMine: true },
  { id: 's-20-1', date: '2026-11-20', start: '16:00', end: '17:00', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: ['周老师'], head: '刘老师', advisor: '蒋老师', phase: 'finished', attended: 9, total: 9, students: makeStudents(9, 2), isMine: true },
  { id: 's-30-1', date: '2026-11-30', start: '09:00', end: '10:00', title: '少儿水彩 · A 班', course: '少儿水彩', campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师', '陈老师'], head: '周老师', advisor: '吴老师', phase: 'finished', attended: 6, total: 6, students: makeStudents(6, 0), isMine: true },
  { id: 's-30-2', date: '2026-11-30', start: '10:30', end: '11:30', title: '阅读写作 · B 班', course: '阅读写作', campus: '城东校区', room: '教室 02', instructor: '李老师', assistants: ['周老师', '王老师', '陈老师'], head: '刘老师', advisor: '冯老师', phase: 'canceled', attended: 0, total: 7, students: makeStudents(7, 2), isMine: true },
  { id: 's-30-3', date: '2026-11-30', start: '14:00', end: '15:00', title: '创意手工 · A 班', course: '创意手工', campus: '城西校区', room: '教室 04', instructor: '李老师', assistants: [], head: '刘老师', advisor: '蒋老师', phase: 'upcoming', attended: 0, total: 9, students: makeStudents(9, 1), isMine: true },
];

/**
 * 演示用：11-24 阅读写作本来就有几位已调出的学员。
 * 何沐、王梓涵在这个时段另有别的班的课（调回来会冲突），陈小宇、宋语桐没有（空闲）——
 * 打开「已调出学员」就能同时看到两种状态，点「撤销调出」时撞课的会先被摆出来。
 */
type CourseRosterMap = Record<string, {
  students: string[];
  removed: string[];
  removedAt?: Record<string, string>;
  tags?: Record<string, StudentLessonMark>;
}>;

export type ScheduleData = {
  courses?: readonly ScheduleCourse[];
  roster?: CourseRosterMap;
  selectedDate?: string;
};

const initialCourseStudents: CourseRosterMap = {
  // 40 人大班：前六位有照片的学员各挂一种标签，六种一次看全。
  's-25-2': {
    students: [...fortyStudentRoster],
    removed: [],
    tags: {
      安小宇: '补课',
      白子涵: '请假',
      鲍可: '临调',
      毕悦: '临加',
      卞嘉: '试听',
      卜宁: '约课',
    },
  },
  's-24-1': {
    students: makeStudents(7, 1),
    removed: ['何沐', '王梓涵', '陈小宇', '宋语桐'],
    removedAt: {
      何沐: '2026-11-20 14:32',
      王梓涵: '2026-11-21 09:05',
      陈小宇: '2026-11-21 16:40',
      宋语桐: '2026-11-22 10:18',
    },
  },
};

/**
 * 别的班的排课：别的老师、别的班在这一周占了谁的时间。
 * 只用来给「加学员」的列表算忙闲，不画进课表——画进去就成了「我的课」。
 * 名单里既有 seed 学员（散在各校区，切「全部校区」时能看到），也有课表的样本学员
 * （它们会落在当前课校区，默认视图就有冲突可看）。
 */
const otherClassSessions: readonly (CourseTimeSlot & { students: readonly string[] })[] = [
  // 11-23 周一
  { date: '2026-11-23', start: '08:50', end: '10:20', students: ['宋雨', '赵悦', '王小米'] },
  { date: '2026-11-23', start: '13:40', end: '15:10', students: ['何沐', '林晓晴'] },
  { date: '2026-11-23', start: '16:40', end: '18:10', students: ['林可', '许子轩'] },
  // 11-24 周二
  // 这一天的 10:00 阅读写作是演示「检查冲突」的入口：这个时段故意排了 5 个别的班的学员，
  // 默认校区列表里就能一次看到五个「冲突」，勾上检查再确认能一次列全。
  // 名字要挑「还不在本班」的人：已经在班里的（刘悦、宋雨等）不会出现在加学员候选里，
  // 写进来只是占位看不出来。
  { date: '2026-11-24', start: '09:20', end: '10:50', students: ['何沐', '王梓涵', '张子轩'] },
  { date: '2026-11-24', start: '09:40', end: '11:10', students: ['许乐', '李思琪'] },
  { date: '2026-11-24', start: '14:10', end: '15:40', students: ['陈嘉', '李沐阳'] },
  { date: '2026-11-24', start: '16:40', end: '18:10', students: ['宋雨', '王欣然'] },
  // 11-25 周三（课最多的一天，每节课都对上一节别的班）
  { date: '2026-11-25', start: '08:20', end: '09:50', students: ['赵悦', '林可', '金子轩'] },
  { date: '2026-11-25', start: '09:30', end: '11:00', students: ['何沐', '杨宁', '林晓晴'] },
  { date: '2026-11-25', start: '10:45', end: '12:15', students: ['许乐', '陈嘉'] },
  { date: '2026-11-25', start: '13:10', end: '14:40', students: ['刘悦', '宋雨', '李沐阳'] },
  { date: '2026-11-25', start: '14:40', end: '16:10', students: ['赵悦', '王欣然'] },
  { date: '2026-11-25', start: '16:40', end: '18:10', students: ['何沐', '许子轩', '陈雨桐'] },
  { date: '2026-11-25', start: '18:40', end: '20:10', students: ['林可', '许乐'] },
  // 11-26 周四
  { date: '2026-11-26', start: '08:50', end: '10:20', students: ['杨宁', '郑家禾'] },
  { date: '2026-11-26', start: '14:10', end: '15:40', students: ['宋雨', '徐嘉宁', '陈雨桐'] },
  // 11-27 周五
  { date: '2026-11-27', start: '14:50', end: '16:20', students: ['赵悦', '沈一诺'] },
  { date: '2026-11-27', start: '18:50', end: '20:20', students: ['何沐', '陆星辰', '王小米'] },
  // 11-28 周六
  { date: '2026-11-28', start: '08:50', end: '10:20', students: ['林可', '韩沐辰'] },
  { date: '2026-11-28', start: '10:50', end: '12:20', students: ['刘悦', '宋语桐'] },
  { date: '2026-11-28', start: '14:10', end: '15:40', students: ['陈嘉', '金子轩', '李沐阳'] },
  // 11-29 周日
  { date: '2026-11-29', start: '09:50', end: '11:20', students: ['赵悦', '王欣然'] },
  { date: '2026-11-29', start: '14:00', end: '15:30', students: ['许乐', '赵梓萱'] },
  // 11-30 周一
  { date: '2026-11-30', start: '08:50', end: '10:20', students: ['刘悦', '郑家禾'] },
  { date: '2026-11-30', start: '14:10', end: '15:40', students: ['陈嘉', '徐嘉宁', '沈一诺'] },
];

const extraScheduleClasses: readonly ScheduleClass[] = [
  { title: '素描基础 · A 班', course: '素描基础', campus: '城东校区', students: makeStudents(8, 0), head: '刘老师', instructor: '王老师', assistants: ['周老师'] },
  // 列表第一条就挂两门课：选完班级马上能看到课程是可以切换的。
  // 任课老师与助教跟课表里这个班的默认配置一致（李老师 + 王老师、陈老师）。
  { title: '少儿水彩 · A 班', course: '少儿水彩', courses: ['少儿水彩', '水彩进阶'], campus: '城东校区', students: makeStudents(6, 0), head: '周老师', instructor: '李老师', assistants: ['王老师', '陈老师'] },
  // 这个班在课程管理里挂了两门课：新增排课选完班级后，课程行可以切换。
  { title: '语文提升 · B 班', course: '语文课', courses: ['语文课', '阅读写作'], campus: '城东校区', students: makeStudents(8, 2), head: '周老师', instructor: '李老师', assistants: [] },
  { title: '钢琴启蒙 · A 班', course: '钢琴启蒙', campus: '城东校区', students: makeStudents(6, 1), head: '刘老师', instructor: '陈老师', assistants: ['王老师'] },
  { title: '漫画创作 · B 班', course: '漫画创作', campus: '城东校区', students: makeStudents(7, 4), head: '周老师', instructor: '王老师', assistants: ['李老师'] },
  // 这三条专门覆盖班级弹层的筛选：补课班、试听班、结业班各一条。
  { title: '少儿水彩 · 补课班', course: '少儿水彩', campus: '城东校区', students: makeStudents(4, 2), head: '周老师', instructor: '李老师', assistants: [], type: '补课班级' },
  { title: '阅读写作 · 试听班', course: '阅读写作', campus: '城东校区', students: makeStudents(3, 5), head: '刘老师', instructor: '周老师', assistants: [], type: '试听班级' },
  { title: '素描基础 · 结业 A 班', course: '素描基础', campus: '城东校区', students: makeStudents(8, 3), head: '刘老师', instructor: '王老师', assistants: [], graduated: true },
];
// 班级的授课形式：正式环境随班级档案一起下来，这里按班级一个对一个标，没标的大班课都算集体班。
const classForms: Record<string, ClassForm> = {
  '钢琴启蒙 · A 班': '一对一',
  '钢琴启蒙 · B 班': '一对一',
  '少儿水彩 · 补课班': '一对一',
  '阅读写作 · 试听班': '一对一',
  '素描基础 · A 班': '一对多',
  '素描基础 · C 班': '一对多',
  '漫画创作 · A 班': '一对多',
  '漫画创作 · B 班': '一对多',
};
// 周课表演示用的班级开课状态。与单节课的点名状态独立。
const notStartedDemoClasses = new Set(['少儿水彩 · B 班', '少儿水彩 · 周末班', '阅读写作 · 周末班']);

function getDemoOpeningStatus(title: string): ScheduleOpeningStatus {
  return notStartedDemoClasses.has(title) ? 'not-started' : 'started';
}

// 班级列表要报「在读/容量」，课表数据里只有在读人数，容量和授课形式在这里补齐。
const scheduleClasses: readonly ScheduleClass[] = [...new Map([...sampleCourses, ...extraScheduleClasses]
  .map(course => {
    const declared = 'capacity' in course ? course.capacity : undefined;
    return [course.title, {
      ...course,
      capacity: declared || classCapacity(course.students.length),
      form: classForms[course.title] ?? '集体班',
    }] as const;
  })).values()];
// 临时调课的「调课班级」与排课表单的「选择上课班级」共用同一份班级明细。
const tempTransferClassOptions = scheduleClasses.map(item => ({
  title: item.title,
  course: item.course,
  campus: item.campus,
  teacher: item.instructor,
  students: { enrolled: item.students.length, capacity: item.capacity ?? 0 },
  type: item.type,
  form: item.form,
  graduated: item.graduated,
}));
const tempTransferInstructors = [...new Set(tempTransferClassOptions
  .map(item => item.teacher).filter((name): name is string => Boolean(name)))];

const scheduleAvailabilitySamples: readonly ScheduleBookings[] = [
  { date: todayIso, start: '09:30', end: '10:30', title: '手工体验班', campus: '城西校区', room: '教室 04', instructor: '何老师', assistants: [] },
  { date: todayIso, start: '11:00', end: '12:00', title: '创意手工公开课', campus: '城西校区', room: '教室 06', instructor: '谢文静', assistants: [] },
  { date: todayIso, start: '14:30', end: '15:30', title: '音乐体验班', campus: '城东校区', room: '教室 05', instructor: '吴老师', assistants: [] },
];

function formatSelectedDateLabel(iso: string) {
  const d = parseIso(iso);
  const weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;
  return `${iso} ${weekdayNames[d.getDay()]}${iso === todayIso ? ' · 今天' : ''}`;
}

/** 班级的学管师（演示数据）：排课表单不改学管师，新增 / 修改排课时按课程带出来。 */
const advisorByCourse: Record<string, string> = {
  少儿水彩: '吴老师',
  素描基础: '郑老师',
  阅读写作: '冯老师',
  创意手工: '蒋老师',
  语文课: '冯老师',
  钢琴启蒙: '沈老师',
  漫画创作: '蒋老师',
};

export function SchedulePage({
  preview,
  backLabel = '返回首页',
  onBack,
  onOpenAira,
  initialScope = 'mine',
  initialDetailCourseId,
  initialRollCallCourseId,
  initialRollCallTab = 'all',
  initialRollCallMineOnly = false,
  initialScheduleFormOpen = false,
  mockScheduleConflict = false,
  data,
  setData,
  nextScheduleId,
}: {
  preview?: boolean;
  backLabel?: string;
  onBack: () => void;
  onOpenAira: () => void;
  /** 从首页「待点名」进来时直接落在点名课表。 */
  initialScope?: ScheduleScope;
  /** 从首页「今日上课」点击课程卡片进来时，直接落到这一节课的排课详情页。 */
  initialDetailCourseId?: string;
  /** 从首页「今日上课」点名/修改点名进来时，直接落到这一节课的上课点名页。 */
  initialRollCallCourseId?: string;
  /** 进入「点名课表」时的状态页签：首页「待点名」进来默认「未点名」，从课表里切范围仍默认「全部」。 */
  initialRollCallTab?: RollCallStatusTab;
  initialRollCallMineOnly?: boolean;
  /** 工作台「排课」快捷进来：直接压开「新增排课」表单页（底下还是课表，返回回课表）。 */
  initialScheduleFormOpen?: boolean;
  /** 预览配置「默认弹出排课冲突」：排课表单进入时默认弹出冲突弹窗。 */
  mockScheduleConflict?: boolean;
  data: ScheduleData;
  setData: Dispatch<SetStateAction<ScheduleData>>;
  nextScheduleId: { current: number };
}) {
  const { showToast } = useToast();
  const { courses = sampleCourses, roster: courseStudentsMap = initialCourseStudents, selectedDate = todayIso } = data;
  function setCourses(update: (current: readonly ScheduleCourse[]) => readonly ScheduleCourse[]) {
    setData(current => ({ ...current, courses: update(current.courses ?? sampleCourses) }));
  }
  function setCourseStudentsMap(update: (current: CourseRosterMap) => CourseRosterMap) {
    setData(current => ({ ...current, roster: update(current.roster ?? initialCourseStudents) }));
  }
  const setSelectedDate = useCallback((next: SetStateAction<string>) => {
    setData(current => ({
      ...current,
      selectedDate: typeof next === 'function' ? next(current.selectedDate ?? todayIso) : next,
    }));
  }, [setData]);
  const [scheduleFormOpen, setScheduleFormOpen] = useState(initialScheduleFormOpen);
  // 周课表格子里的加号带出来的预填：那天、那个时段的剩余时间；从别处进新增排课时为 null。
  const [scheduleFormPrefill, setScheduleFormPrefill] = useState<{ date: string; time: [string, string] } | null>(null);
  function openScheduleForm(prefill?: { date: string; time: [string, string] }) {
    setScheduleFormPrefill(prefill ?? null);
    setScheduleFormOpen(true);
  }

  // 顶部范围切换（我的课表 / 全部课表 / 老师课表 / 教室课表 / 点名课表）
  const [rollCallMineOnly, setRollCallMineOnly] = useState(initialRollCallMineOnly);
  const [scope, setScope] = useState<ScheduleScope>(initialScope);
  const [skipScopeEnter, setSkipScopeEnter] = useState(false);
  // 点名课表的状态页签只在首次进入（首页「待点名」）用传入值；课表内切范围回点名课表时回到「全部」。
  const [rollCallInitialTab, setRollCallInitialTab] = useState<RollCallStatusTab>(initialRollCallTab);
  const [scopeOpen, setScopeOpen] = useState(false);
  const scopeButtonRef = useRef<HTMLButtonElement>(null);

  // 月视图 / 周视图（老师、教室课表固定周视图）
  const [preferredView, setPreferredView] = useState<ViewMode>('month');
  const isResourceScope = scope === 'teacher' || scope === 'room';
  const viewMode: ViewMode = isResourceScope ? 'week' : preferredView;

  // 月历折叠 / 展开
  const [monthFolded, setMonthFolded] = useState(true);

  // 老师 / 教室多选展示对象
  const [selectedTeachers, setSelectedTeachers] = useState<string[]>(['李老师', '王老师']);
  const [selectedRooms, setSelectedRooms] = useState<string[]>(['城东校区 · 教室 01', '城东校区 · 教室 02']);
  const [roomPickerOpen, setRoomPickerOpen] = useState(false);
  // 老师课表选人走全屏老师多选页，教室课表选教室复用业务组件的「选择教室」。
  const [teacherPickerOpen, setTeacherPickerOpen] = useState(false);
  // 选老师、加学员这类子页面会把课表整页顶掉（DOM 卸载），滚动位置跟着丢；
  // 这里顺手记一份，等课表回来时让 AppPage 还回去。
  const calendarScrollTop = useRef(0);
  const organizationTeachers = useMemo(() => getOrganizationTeachers(demoTeacherSchool), []);

  // 筛选条件
  const [filters, setFilters] = useState<ScheduleFilters>(emptyScheduleFilters);
  const [draftFilters, setDraftFilters] = useState<ScheduleFilters>(emptyScheduleFilters);
  // 我在课里担任的角色：只在「我的课表」的筛选里用，默认全部。
  const [myRole, setMyRole] = useState<MyRole | 'all'>('all');
  const [draftMyRole, setDraftMyRole] = useState<MyRole | 'all'>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [pickerField, setPickerField] = useState<FilterFieldKey | null>(null);
  const [pickerDraft, setPickerDraft] = useState<string[]>([]);
  const [filterSelectionOpen, setFilterSelectionOpen] = useState(false);
  const filterSelectedButton = useRef<HTMLButtonElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

  // 周视图时段 & 配色：显示方式、配色设置的草稿都在各自弹层里，这里只存已应用的值。
  const [weekLayout, setWeekLayout] = useState<WeekLayout>('period');
  const [weekRanges, setWeekRanges] = useState<WeekRange[]>(() => [...defaultWeekRanges]);
  const [colorSetting, setColorSetting] = useState<ScheduleColorValue>(defaultScheduleColorValue);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const colorButtonRef = useRef<HTMLButtonElement>(null);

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
  const [detailCourseId, setDetailCourseId] = useState<string | null>(initialDetailCourseId ?? null);
  const enteredFromHomeDetail = useRef(Boolean(initialDetailCourseId));
  const detailCourse = courses.find(course => course.id === detailCourseId) ?? null;
  // 头像气泡里的「临时调课」把这一页顶掉，选完一节课再回来。
  const [tempTransfer, setTempTransfer] = useState<{ studentName: string; courseId: string } | null>(null);
  const [editingCourse, setEditingCourse] = useState<ScheduleCourse | null>(null);
  // 日程详情：和排课详情同一套头与灰底，但没有学员名单、没有点名这一类操作。
  const [eventDetailOpen, setEventDetailOpen] = useState(false);
  // 选完学员之后才问「怎么加」：只这一节 / 进班 / 试听。人先选，标签后定。
  const [pendingAddStudents, setPendingAddStudents] = useState<{ course: ScheduleCourse; names: string[] } | null>(null);
  const [rosterEditor, setRosterEditor] = useState<{ course: ScheduleCourse; mode: RosterMode } | null>(null);
  const [rosterDraft, setRosterDraft] = useState<string[]>([]);
  // 添加学员页右上角「新增学员」：复用报名收费里的新增学员整页；保存后回到选人页并自动勾上新学员。
  const [rosterNewStudentOpen, setRosterNewStudentOpen] = useState(false);
  const [rosterNewStudents, setRosterNewStudents] = useState<EnrollmentStudent[]>([]);
  const [rosterAutoSelectId, setRosterAutoSelectId] = useState<string | null>(null);
  // 添加学员页右上角「扫码添加学员」：全屏取景页，压在选人页上面。
  const [rosterScanOpen, setRosterScanOpen] = useState(false);
  // 已调出学员也走整页选人：弹层里再叠一层冲突弹窗，看着像套娃，看不清谁在上面。
  const [removedEditor, setRemovedEditor] = useState<ScheduleCourse | null>(null);
  const [pendingUndoRemoval, setPendingUndoRemoval] = useState<{ course: ScheduleCourse; names: string[] } | null>(null);

  function formatRemovedAt(date = new Date()) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function getCourseStudents(course: ScheduleCourse) {
    return courseStudentsMap[course.id]?.students ?? [...course.students];
  }

  /** 把这些人调回本班：从 removed 里删掉，加回 students。 */
  function undoStudentRemoval(course: ScheduleCourse, names: readonly string[]) {
    if (!names.length) return;
    const before = getCourseStudents(course);
    const nextStudents = [...before, ...names.filter(name => !before.includes(name))];
    setCourseStudentsMap(prev => {
      const current = prev[course.id];
      const removed = (current?.removed ?? []).filter(name => !names.includes(name));
      const removedAt = { ...(current?.removedAt ?? {}) };
      for (const name of names) delete removedAt[name];
      return { ...prev, [course.id]: { students: nextStudents, removed, removedAt } };
    });
    showToast({ message: `已撤销调出 ${names.length} 位学员` });
  }

  function setStudentTrial(course: ScheduleCourse, name: string, trial: boolean) {
    const canChangeTrial = trial ? canSetLessonTrial : hasLessonTrial;
    if (!canChangeTrial(courseStudentsMap[course.id]?.tags?.[name])) return;
    setCourseStudentsMap(prev => {
      const current = prev[course.id];
      const mark = current?.tags?.[name];
      if (!canChangeTrial(mark)) return prev;
      const students = current?.students ?? [...course.students];
      const removed = current?.removed ?? [];
      const removedAt = current?.removedAt;
      const tags = { ...current?.tags };
      if (trial) tags[name] = mark === '临加' ? ['临加', '试听'] : '试听';
      else if (mark === '试听') delete tags[name];
      else tags[name] = '临加';
      return { ...prev, [course.id]: { students, removed, removedAt, tags } };
    });
    showToast({ message: trial ? `已将 ${name} 这节课设为试听` : `已取消 ${name} 这节课的试听` });
  }

  function openRoster(course: ScheduleCourse, mode: RosterMode) {
    setRosterDraft(getCourseStudents(course));
    setRosterNewStudentOpen(false);
    setRosterAutoSelectId(null);
    setRosterScanOpen(false);
    setRosterEditor({ course, mode });
  }

  /**
   * 落盘一次名单变更：加人（带可选标签）/ 移人。
   * 加人的标签是「怎么加」的答案，所以不在选人的时候定，等确认加入那一刻传进来。
   */
  function applyRosterChange(course: ScheduleCourse, mode: RosterMode, pickedNames: readonly string[], addTag?: StudentLessonTag) {
    const before = getCourseStudents(course);
    const addedNames = mode === 'add' ? pickedNames.filter(name => !before.includes(name)) : [];
    const nextStudents = mode === 'add'
      ? [...before, ...addedNames]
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
          if (addTag) tags[name] = addTag;
          else delete tags[name];
        }
      }
      return { ...prev, [course.id]: { students: nextStudents, removed, removedAt, tags } };
    });
    showToast({
      message: mode === 'add'
        ? `已加入 ${addedNames.length} 位学员（共 ${nextStudents.length} 人）`
        : `已调出 ${pickedNames.length} 位学员（共 ${nextStudents.length} 人）`,
    });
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
    const profileName = taggedDemoProfiles[name] ?? name;
    return scheduleStudentPortraits[profileName] ?? seedStudentsByName.get(profileName)?.avatar;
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
        avatar: getStudentPortrait(name),
        arrears: 0,
        wallet: 0,
        points: 0,
      };
    });
  }

  /**
   * 这些人在某节课那个时段的占用：别的课节 + 别的班占用。
   * `excludeCourseId` 就是正在看的那一节——不管是往里面加，还是把调出的人撤回来，
   * 这一节本身都不算「他已有别的课」，否则人人都是冲突。
   */
  function buildPersonSchedules(students: readonly EnrollmentStudent[], excludeCourseId: string) {
    const byName = new Map<string, CourseTimeSlot[]>();
    const push = (name: string, slot: CourseTimeSlot) => {
      const existing = byName.get(name);
      if (existing) existing.push(slot);
      else byName.set(name, [slot]);
    };
    for (const scheduled of courses) {
      if (scheduled.phase === 'canceled' || scheduled.id === excludeCourseId) continue;
      for (const name of getCourseStudents(scheduled)) push(name, scheduled);
    }
    // 别的班的课也算占用：同一时段他已经在上别的课，排进来就是冲突。
    for (const { students: occupied, ...slot } of otherClassSessions) {
      for (const name of occupied) push(name, slot);
    }
    const schedules = new Map<string, readonly CourseTimeSlot[]>();
    for (const student of students) {
      const scheduled = byName.get(student.name);
      if (scheduled) schedules.set(student.id, scheduled);
    }
    return schedules;
  }

  // 查老师忙闲模式
  const [busyOpen, setBusyOpen] = useState(false);
  // 带 courseId 时进这一节课的点名学员页；不带就还是原来那张点名课程列表。
  const [rollCall, setRollCall] = useState<{ date?: string; courseId?: string; draft?: RollCallDraft } | null>(
    initialRollCallCourseId ? { courseId: initialRollCallCourseId } : null,
  );
  // 首页直接落到点名页时，点名页返回应该回首页，而不是留在课表。
  const enteredFromHomeRollCall = useRef(Boolean(initialRollCallCourseId));
  // 从点名页去加学员时记一笔记：加完（或取消）回到这一节课的点名页，而不是回课表。
  const [rollCallReturn, setRollCallReturn] = useState<{ courseId: string; draft: RollCallDraft } | null>(null);
  const [busyDate, setBusyDate] = useState(todayIso);
  const [busyWeekPickerOpen, setBusyWeekPickerOpen] = useState(false);
  const [busyWeekPickerDraft, setBusyWeekPickerDraft] = useState(todayIso);
  const [busyRanges, setBusyRanges] = useState<WeekRange[]>(() => defaultBusyRanges.map(r => ({ ...r })));
  const [busyWeekdays, setBusyWeekdays] = useState<string[]>(['一', '二', '三', '四', '五', '六', '日']);
  const [busyTeachers, setBusyTeachers] = useState<string[]>([...teacherPool]);
  const [busyExpandedTeachers, setBusyExpandedTeachers] = useState<string[]>(['李老师']);
  const [busyFilterOpen, setBusyFilterOpen] = useState(false);
  const [busyDraftRanges, setBusyDraftRanges] = useState<WeekRange[]>(() => defaultBusyRanges.map(r => ({ ...r })));
  const [busyDraftWeekdays, setBusyDraftWeekdays] = useState<string[]>(['一', '二', '三', '四', '五', '六', '日']);
  const [busyDraftTeachers, setBusyDraftTeachers] = useState<string[]>([...teacherPool]);
  const [busyTeacherPickerOpen, setBusyTeacherPickerOpen] = useState(false);
  const [busyDetail, setBusyDetail] = useState<{
    teacher: string;
    date: string;
    slotLabel: string;
    slotStart: string;
    slotEnd: string;
    status: '忙' | '部分忙';
    matches: ScheduleCourse[];
  } | null>(null);

  const selectedScopeLabel = scopeOptions.find(opt => opt.value === scope)?.label ?? '我的课表';

  function selectScope(next: ScheduleScope) {
    setSkipScopeEnter(true);
    setScope(next);
    setRollCallMineOnly(false);
    if (next === 'rollcall') setRollCallInitialTab('all');
    // 换到看不见这些条件的范围时顺手清掉，别留下一个删不掉、又悄悄把列表筛空的条件。
    const hidden = hiddenFilterKeys[next];
    if (hidden.length) {
      const clear = (prev: ScheduleFilters) => (hidden.every(key => prev[key].length === 0)
        ? prev
        : { ...prev, ...Object.fromEntries(hidden.map(key => [key, []])) });
      setFilters(clear);
      setDraftFilters(clear);
    }
  }

  // 「我的课表」里只可能出现和我有关的课，筛选的候选也就只从这些课里取——
  // 摆出我永远上不到的课、碰不到的人，选了只会得到空列表。
  const filterSource = useMemo(
    () => (scope === 'mine' ? courses.filter(course => course.isMine) : courses),
    [courses, scope],
  );

  const filterFieldOptions = useMemo<Record<FilterFieldKey, string[]>>(() => {
    const uniq = (arr: string[]) => Array.from(new Set(arr.filter(Boolean)));
    // 我的课表下人员候选只从我的课里取：全校老师池子在这儿是噪音，摆出来的人我一个都碰不到。
    const extraTeachers = scope === 'mine' ? [] : [...teacherPool];
    return {
      campus: uniq(filterSource.map(c => c.campus)),
      room: uniq(filterSource.map(c => `${c.campus} · ${c.room}`)),
      course: uniq(filterSource.map(c => c.course)),
      className: uniq(filterSource.map(c => c.title)),
      instructor: uniq([...extraTeachers, ...filterSource.map(c => c.instructor)]),
      // 学员还是给全量：一个 40 人的大班会把这一维撑到几十项，反而不好挑。
      student: [...studentSamplePool],
      assistant: uniq([...extraTeachers, ...filterSource.flatMap(c => c.assistants)]),
      head: uniq(filterSource.map(c => c.head)),
      advisor: uniq(filterSource.map(c => c.advisor)),
    };
  }, [filterSource, scope]);

  const filteredCourses = useMemo(() => {
    return courses.filter(course => {
      // 校区这一维「我的课表」里也留着：老师可能同时在两个校区上课。
      // 候选只列我的课里出现过的校区，选不出我在不到的那个校区。
      if (filters.campus.length > 0 && !filters.campus.includes(course.campus)) return false;
      if (filters.room.length > 0 && !filters.room.includes(`${course.campus} · ${course.room}`)) return false;
      if (filters.course.length > 0 && !filters.course.includes(course.course)) return false;
      if (filters.className.length > 0 && !filters.className.includes(course.title)) return false;
      if (filters.instructor.length > 0 && !filters.instructor.includes(course.instructor)) return false;
      if (filters.student.length > 0 && !course.students.some(s => filters.student.includes(s))) return false;
      if (filters.assistant.length > 0 && !course.assistants.some(a => filters.assistant.includes(a))) return false;
      if (filters.head.length > 0 && !filters.head.includes(course.head)) return false;
      if (filters.advisor.length > 0 && !filters.advisor.includes(course.advisor)) return false;
      if (filters.attendance.length > 0 && !filters.attendance.includes(course.phase)) return false;
      if (filters.teachingMode.length > 0) {
        const mode = course.total <= 1 ? '一对一' : course.total <= 6 ? '1对多' : '集体班';
        if (!filters.teachingMode.includes(mode)) return false;
      }
      if (scope === 'mine' && !course.isMine) return false;
      // 我在这节课里兼任两个角色时，按任一角色都能筛到它。
      if (scope === 'mine' && myRole !== 'all' && !myRolesIn(course).includes(myRole)) return false;
      // 老师课表选的是全部老师，不一定是任课老师：任课、助教、班主任、学管师任一角色命中都算这位老师的课。
      if (scope === 'teacher' && !selectedTeachers.some(name => course.instructor === name || course.assistants.includes(name) || course.head === name || course.advisor === name)) return false;
      if (scope === 'room' && !selectedRooms.includes(`${course.campus} · ${course.room}`)) return false;
      return true;
    });
  }, [courses, scope, filters, selectedTeachers, selectedRooms, myRole]);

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
    if (editingCourse) {
      const slot = submission.slots[0];
      setCourses(current => current.map(item => item.id === editingCourse.id ? {
        ...item,
        ...slot,
        title: submission.group.title,
        course: submission.course,
        campus: submission.group.campus,
        room: submission.online ? '在线课堂' : submission.room,
        online: submission.online,
        instructor: submission.instructor,
        assistants: submission.assistants,
        head: submission.group.head,
        isMine: submission.instructor === currentTeacherName || submission.assistants.includes(currentTeacherName),
      } : item));
      setSelectedDate(slot.date);
      setEditingCourse(null);
      if (rollCallReturn) {
        setRollCall({ date: slot.date, ...rollCallReturn });
        setRollCallReturn(null);
      }
      showToast({ message: '已保存排课修改' });
      return;
    }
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
      advisor: advisorByCourse[submission.course] ?? '吴老师',
      students: submission.group.students,
      total: submission.group.students.length,
      phase: 'upcoming',
      attended: 0,
      isMine: submission.instructor === currentTeacherName || submission.assistants.includes(currentTeacherName),
    }));
    setCourses(current => [...current, ...added]);
    setSelectedDate(submission.slots[0].date);
    setScope('all');
    setFilters(emptyScheduleFilters);
    setScheduleFormOpen(false);
    setScheduleFormPrefill(null);
    showToast({ message: `已新增 ${added.length} 节课` });
  }

  function saveStudentNote(courseId: string, name: string, note: string) {
    setCourses(current => current.map(course => course.id === courseId && course.phase !== 'canceled'
      ? { ...course, studentNotes: { ...course.studentNotes, [name]: note } }
      : course));
  }

  function undoAttendance(course: ScheduleCourse) {
    if (course.phase !== 'finished') return;
    setCourses(current => current.map(item => {
      if (item.id !== course.id || item.phase !== 'finished') return item;
      const upcoming = { ...item, phase: 'upcoming' as const, attended: 0 as const };
      delete upcoming.attendedStudents;
      delete upcoming.absenceReasons;
      delete upcoming.chargeUnits;
      delete upcoming.chargeAllocations;
      return upcoming;
    }));
    showToast({ message: '已撤销上课，恢复为未点名' });
  }

  function getRollCallCourses(date: string): RollCallCourse[] {
    return courses.filter(course => course.date === date && course.phase !== 'canceled' && (!rollCallMineOnly || course.isMine))
      .sort((a, b) => a.start.localeCompare(b.start))
      .map(course => {
        const students = getCourseStudents(course);
        const recorded = getRecordedAttendance(course);
        const total = students.length;
        return {
          ...course,
          total,
          attended: students.filter(name => recorded.includes(name)).length,
          phase: course.phase === 'finished' ? 'finished' : 'upcoming',
          attendance: course.phase === 'finished' ? 'recorded' : 'pending',
          courseType: total <= 1 ? '一对一' : total <= 6 ? '一对多' : '集体班',
        };
      });
  }

  // 点名课表日历上要打点的日期：有课的日期（不算已取消），和点名课表的课次同源。
  function getRollCallMarkedDates(): string[] {
    return Array.from(new Set(courses.filter(course => course.phase !== 'canceled' && (!rollCallMineOnly || course.isMine)).map(course => course.date)));
  }

  // 取消不是删：这节课还留在课表里，只是整条转成「已取消」的灰。课表按月/周看，灰着的那节
  // 本身就是「这节没上成」的记录，删掉反而丢了信息。
  function cancelSchedule(course: ScheduleCourse) {
    if (course.phase !== 'upcoming') return;
    setCourses(current => current.map(item => item.id === course.id && item.phase === 'upcoming'
      ? { ...item, phase: 'canceled', attended: 0 }
      : item));
    // 收掉详情，让那节灰掉的课节直接露在列表里——这就是这次操作的结果。
    setDetailCourseId(null);
    showToast({ message: '已取消排课' });
  }

  // 删除就是真删，这节课从课表里消失，顺手把详情收掉——留在那儿看一节已经不在的课没意义。
  function deleteSchedule(course: ScheduleCourse) {
    setCourses(current => current.filter(item => item.id !== course.id));
    setDetailCourseId(null);
    showToast({ message: '已删除排课' });
    if (enteredFromHomeDetail.current) {
      enteredFromHomeDetail.current = false;
      onBack();
    }
  }

  const dayCourses = useMemo(
    () => filteredCourses.filter(c => c.date === selectedDate).sort((a, b) => a.start.localeCompare(b.start)),
    [filteredCourses, selectedDate],
  );

  // 日列表 = 当天排课 + （仅今日）一条日程，统一按开始时间排，谁在谁前面由时间说了算。
  const dayEntries = useMemo(() => {
    const entries: DayEntry[] = dayCourses.map(course => ({ kind: 'course', start: course.start, course }));
    if (selectedDate === todayIso) {
      entries.push({ kind: 'event', start: todayDayEvent.start, event: todayDayEvent });
    }
    return entries.sort((a, b) => a.start.localeCompare(b.start));
  }, [dayCourses, selectedDate]);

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
    filters.teachingMode.length +
    filters.attendance.length +
    // 角色是单选，选了具体角色算一条条件。
    (scope === 'mine' && myRole !== 'all' ? 1 : 0);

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
  }, [swipeAnim, monthFolded, setSelectedDate]);

  function openFilter() {
    setDraftFilters(filters);
    setDraftMyRole(myRole);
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
    return `已选 ${values.length} ${filterFieldMeta[key].unit}`;
  }

  // 老师课表里存的是姓名（表格按名字配对课程），老师选择页用的是 id，两头转一下。
  function teacherIdOf(name: string) {
    return organizationTeachers.find(teacher => teacher.name === name)?.id ?? name;
  }

  function openResourcePicker() {
    if (scope === 'teacher') setTeacherPickerOpen(true);
    else setRoomPickerOpen(true);
  }

  function toggleResourceItem(item: string) {
    if (scope === 'teacher') {
      setSelectedTeachers(prev => (prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]));
    } else if (scope === 'room') {
      setSelectedRooms(prev => (prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]));
    }
  }

  function optionsForCampuses(field: FilterFieldKey, campuses: readonly string[]) {
    if (!campuses.length || (field !== 'room' && field !== 'className')) return filterFieldOptions[field];

    return [...new Set(filterSource
      .filter(course => campuses.includes(course.campus))
      .map(course => field === 'room' ? `${course.campus} · ${course.room}` : course.title)
      .filter(Boolean))];
  }

  function renderFilterOptions(field: FilterFieldKey, keyword: string) {
    const options = optionsForCampuses(field, draftFilters.campus).filter(item => item.includes(keyword));
    return <>
      <SheetSelectionList multiple label={`${filterFieldMeta[field].label}选项`}
        options={[{ value: '__all__', label: '全部' }, ...options.map(item => ({ value: item, label: item }))]}
        value={pickerDraft.length ? pickerDraft : ['__all__']}
        onToggle={value => setPickerDraft(prev =>
          value === '__all__' ? [] : prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value]
        )} />
      {keyword && !options.length && <EmptyState className="app-search-empty" message="没有匹配的选项" />}
    </>;
  }

  function renderRosterOptions(keyword: string) {
    const options = rosterOptions.filter(name => name.includes(keyword));
    if (!options.length) return <EmptyState className="app-search-empty" message="没有匹配的学员" />;
    return <SheetSelectionList multiple label="上课学员名单"
      options={options.map(name => ({ value: name, label: name }))}
      value={rosterSelection}
      onToggle={name => setRosterDraft(prev => prev.includes(name) ? prev.filter(item => item !== name) : [...prev, name])} />;
  }

  const tempTransferLayer = tempTransfer ? (() => {
    const source = courses.find(item => item.id === tempTransfer.courseId);
    const studentName = tempTransfer.studentName;
    if (!source) { setTempTransfer(null); return null; }
    return <TempTransferPage preview={preview === true}
      studentName={studentName}
      course={source.course}
      currentClass={source.title}
      classOptions={tempTransferClassOptions}
      instructors={tempTransferInstructors}
      today={todayIso}
      sourceLabel={`${source.title} ${formatLessonDate(source.date, todayIso)} ${source.start}–${source.end}`}
      sourceClass={source.title}
      sourceTime={`${formatLessonDate(source.date, todayIso)} ${source.start}–${source.end}`}
      existingLessons={courses.filter(item => item.phase !== 'canceled' && item.id !== source.id && getCourseStudents(item).includes(studentName))
        .map(item => ({ title: item.title, date: item.date, start: item.start, end: item.end }))}
      onBack={() => setTempTransfer(null)}
      onConfirm={(lesson, checkConflict) => {
        setTempTransfer(null);
        showToast({ message: `已将 ${studentName} 临时调到 ${lesson.className} ${formatLessonDate(lesson.date, todayIso)} ${lesson.start}${checkConflict ? '（已检查上课冲突）' : ''}` });
      }} />;
  })() : null;

  const scheduleFormLayer = (scheduleFormOpen || editingCourse) ? (
    <ScheduleFormPage preview={preview === true}
      initialDate={editingCourse ? editingCourse.date : scheduleFormPrefill?.date ?? selectedDate} today={todayIso}
      mockConflict={mockScheduleConflict}
      initialLesson={editingCourse ?? undefined}
      initialTime={editingCourse ? undefined : scheduleFormPrefill?.time}
      classes={scheduleClasses} rooms={scheduleRooms}
      bookings={[...courses.filter(course => course.phase !== 'canceled' && course.id !== editingCourse?.id).map(course => ({ ...course, status: phaseLabel[course.phase] })), ...scheduleAvailabilitySamples]}
      onBack={() => {
        setScheduleFormOpen(false);
        setScheduleFormPrefill(null);
        setEditingCourse(null);
        if (rollCallReturn) {
          const target = courses.find(c => c.id === rollCallReturn.courseId);
          setRollCallReturn(null);
          if (target) setRollCall({ date: target.date, ...rollCallReturn });
        }
      }} onSave={saveSchedule} />
  ) : null;

  const teacherPicker = teacherPickerOpen && scope === 'teacher' && (
    // 老师课表选老师：复用老师多选页，只是不在这里分「主讲 / 助教」。
    <TeacherPickerPage school={demoTeacherSchool} preview={preview === true} multiple withRoles={false}
      selectedIds={selectedTeachers.map(teacherIdOf)}
      onBack={() => setTeacherPickerOpen(false)}
      onConfirm={ids => {
        setSelectedTeachers(ids.map(id => organizationTeachers.find(teacher => teacher.id === id)?.name ?? id));
        setTeacherPickerOpen(false);
      }} />
  );

  function renderRoomPicker() {
    if (!roomPickerOpen || scope !== 'room') return null;
    const roomOptions = new Map<string, RoomChoiceOption>();
    for (const { campus, room } of [...scheduleRooms, ...courses]) {
      if (!campus || !room) continue;
      const value = `${campus} · ${room}`;
      roomOptions.set(value, { value, label: room, campus });
    }
    return <RoomPickerPage preview={preview === true} rooms={[...roomOptions.values()]} values={selectedRooms}
      onBack={() => setRoomPickerOpen(false)}
      onSelect={values => {
        setSelectedRooms(values);
        setRoomPickerOpen(false);
      }} />;
  }

  const detailStudents = detailCourse ? getCourseStudents(detailCourse) : [];
  const presentStudents = new Set(detailCourse ? getRecordedAttendance(detailCourse) : []);
  const detailStudentTags = detailCourse ? courseStudentsMap[detailCourse.id]?.tags ?? {} : {};
  const visibleDetailStudents = [...detailStudents].sort((first, second) => (
    Number(Boolean(getStudentPortrait(second))) - Number(Boolean(getStudentPortrait(first)))
  ));

  const detailPage = detailCourse ? (
    <ScheduleDetailPage
      preview={preview === true}
      course={{
        id: detailCourse.id,
        title: detailCourse.title,
        phase: detailCourse.phase,
        phaseLabel: phaseLabel[detailCourse.phase],
        phaseTone: phaseTone[detailCourse.phase],
        date: detailCourse.date,
        dateLabel: formatSelectedDateLabel(detailCourse.date),
        start: detailCourse.start,
        end: detailCourse.end,
        campus: detailCourse.campus,
        room: detailCourse.room,
        online: detailCourse.online,
        chargeUnit: detailCourse.chargeUnit,
        instructor: detailCourse.instructor,
        head: detailCourse.head,
        assistants: detailCourse.assistants,
        chapterTitle: detailCourse.chapterTitle,
        content: detailCourse.content,
        note: detailCourse.note,
        photos: detailCourse.photos,
        courseware: detailCourse.courseware,
      }}
      students={visibleDetailStudents.map(name => {
        const studentTag = detailStudentTags[name];
        const phone = toPickerStudents([name], detailCourse.campus)[0]?.phone;
        const absenceCount = courses.filter(previous => previous.id !== detailCourse.id
          && previous.date <= detailCourse.date && previous.phase === 'finished'
          && getCourseStudents(previous).includes(name) && !getRecordedAttendance(previous).includes(name)).length;
        return {
          name,
          photo: getStudentPortrait(name),
          tag: studentTag,
          category: demoStudentProfileFields[taggedDemoProfiles[name] ?? name]?.category,
          phone,
          absenceCount,
          present: presentStudents.has(name),
          chargeUnits: (detailCourse.phase === 'finished' ? detailCourse.chargeUnits?.[name] : undefined) ?? (presentStudents.has(name) ? 1 : 0),
          note: detailCourse.studentNotes?.[name],
        };
      })}
      onClose={() => {
        if (enteredFromHomeDetail.current) {
          enteredFromHomeDetail.current = false;
          onBack();
        } else {
          setDetailCourseId(null);
        }
      }}
      onRollCall={() => {
        // 从排课详情进点名，返回时还得回到这一节的排课详情，别顺手把详情状态清掉。
        setRollCall({ date: detailCourse.date, courseId: detailCourse.id });
      }}
      onAddStudent={() => openRoster(detailCourse, 'add')}
      onRemoveStudent={() => openRoster(detailCourse, 'remove')}
      onViewRemovedStudents={() => setRemovedEditor(detailCourse)}
      onSaveLesson={patch => {
        setCourses(current => current.map(item => item.id === detailCourse.id ? {
          ...item,
          instructor: patch.instructor ?? item.instructor,
          assistants: [...patch.assistants],
          room: patch.room ?? item.room,
          date: patch.date,
          start: patch.start,
          end: patch.end,
          chapterTitle: patch.chapterTitle,
          content: patch.content,
          courseware: patch.courseware,
          note: patch.note,
          photos: [...patch.photos],
        } : item));
        if (patch.date !== detailCourse.date) {
          setDetailCourseId(null);
          setSelectedDate(patch.date);
        }
      }}
      onUndoAttendance={() => undoAttendance(detailCourse)}
      onCancelSchedule={() => cancelSchedule(detailCourse)}
      onDeleteSchedule={() => deleteSchedule(detailCourse)}
      onRemoveSingleStudent={name => applyRosterChange(detailCourse, 'remove', [name])}
      onSaveStudentNote={(name, note) => saveStudentNote(detailCourse.id, name, note)}
      onTempTransfer={name => setTempTransfer({ studentName: name, courseId: detailCourse.id })}
      onSetTrial={(name, trial) => setStudentTrial(detailCourse, name, trial)}
    />
  ) : null;


  function renderRosterPicker() {
    if (!rosterEditor || rosterEditor.mode === 'all') return null;
    const { course, mode } = rosterEditor;
    const courseCampusId = ENROLLMENT_CAMPUSES.find(c => c.label === course.campus)?.id ?? 'east';
    const currentNames = getCourseStudents(course);
    const addedNewNames = new Set(rosterNewStudents.map(s => s.name));
    const pickerStudents = mode === 'remove'
      ? toPickerStudents(currentNames, course.campus)
      : [
          // 刚在「新增学员」里新建的学员排最前，保存回来第一眼就能看到。
          ...rosterNewStudents.filter(s => !currentNames.includes(s.name)),
          ...seedStudents.filter(s => !currentNames.includes(s.name) && !addedNewNames.has(s.name)),
          ...toPickerStudents(
            studentSamplePool.filter(name => !currentNames.includes(name) && !seedStudentsByName.has(name) && !addedNewNames.has(name)),
            course.campus,
          ),
          // 候选不止课表里那十来个：演示数据里还有一批同班同学，不加进来「加学员」只有三行可选。
          ...toPickerStudents(
            extraStudentPool.filter(name => !currentNames.includes(name) && !seedStudentsByName.has(name) && !addedNewNames.has(name)),
            course.campus,
          ),
        ];
    const schedules = mode === 'add' ? buildPersonSchedules(pickerStudents, course.id) : new Map<string, readonly CourseTimeSlot[]>();
    return (
      <>
        <StudentPickerPage
          key={`${course.id}-${mode}`}
          preview={preview}
          title={rosterTitle}
          multiple
          showCampusFilter={mode === 'add'}
          defaultCampus={mode === 'add' ? courseCampusId : 'all'}
          students={pickerStudents}
          availability={mode === 'add' ? { slot: course, schedules } : undefined}
          checkConflicts={mode === 'add'}
          // 加人时点确定先不收起：就在这一页上面问「怎么加」，问完才回详情。
          confirmInPlace={mode === 'add'}
          // 添加学员页右上角：「扫码添加学员」图标 + 「新增学员」；新增学员走报名收费里那套新增学员整页。
          onScanAddStudent={mode === 'add' ? () => setRosterScanOpen(true) : undefined}
          onAddStudent={mode === 'add' ? () => setRosterNewStudentOpen(true) : undefined}
          autoSelectStudentId={mode === 'add' ? rosterAutoSelectId ?? undefined : undefined}
          onBack={() => setRosterEditor(null)}
          onConfirmMultiple={(picked) => {
            const pickedNames = picked.map(s => s.name);
            // 加人先撇下：这一页不收起，就地把「怎么加」问清楚，定了才回排课详情。
            if (mode === 'add') {
              if (!pickedNames.length) return;
              setPendingAddStudents({ course, names: pickedNames });
              return;
            }
            applyRosterChange(course, mode, pickedNames);
            setRosterEditor(null);
          }}
        />
        {/* 选完学员后压在选人页上问：这一批人只进这一节、进班，还是跟班试听。 */}
        {mode === 'add' && (
          <ActionSheet
            stacked
            open={pendingAddStudents !== null}
            onOpenChange={open => {
              if (!open) setPendingAddStudents(null);
            }}
            title="加入学员"
            description={pendingAddStudents
              ? `已选 ${pendingAddStudents.names.length} 位学员，选择加入方式`
              : undefined}
            actions={[
              {
                label: '仅加入这节课',
                onSelect: () => {
                  if (!pendingAddStudents) return;
                  applyRosterChange(pendingAddStudents.course, 'add', pendingAddStudents.names, '临加');
                  setRosterEditor(null);
                },
              },
              {
                label: '加入此班',
                onSelect: () => {
                  if (!pendingAddStudents) return;
                  applyRosterChange(pendingAddStudents.course, 'add', pendingAddStudents.names);
                  setRosterEditor(null);
                },
              },
              {
                label: '跟班试听',
                onSelect: () => {
                  if (!pendingAddStudents) return;
                  applyRosterChange(pendingAddStudents.course, 'add', pendingAddStudents.names, '试听');
                  setRosterEditor(null);
                },
              },
            ]}
          />
        )}
      </>
    );
  }

  // 添加学员页右上角「新增学员」：复用报名收费里的新增学员整页（表单 / AI识别 / 查重），压在选人页上面。
  function renderRosterNewStudentFlow() {
    if (!rosterNewStudentOpen || !rosterEditor || rosterEditor.mode !== 'add') return null;
    const courseCampusId = ENROLLMENT_CAMPUSES.find(c => c.label === rosterEditor.course.campus)?.id ?? 'east';
    return (
      <EnrollmentFlowPage
        key="roster-new-student"
        preview={preview}
        initialView="newStudent"
        initialCampus={courseCampusId}
        onBack={() => setRosterNewStudentOpen(false)}
        onNewStudentSaved={student => {
          // 收费流程里的新学员编号每次进入都会从同一个数开始，这里换成本页候选唯一的编号（按姓名）。
          const pickerStudent: EnrollmentStudent = { ...student, id: `schedule-new-${student.name}` };
          setRosterNewStudents(prev => (prev.some(s => s.id === pickerStudent.id) ? prev : [pickerStudent, ...prev]));
          setRosterAutoSelectId(pickerStudent.id);
          setRosterNewStudentOpen(false);
          showToast({ message: `已新增学员「${student.name}」` });
        }}
      />
    );
  }

  // 添加学员页右上角「扫码添加学员」：全屏取景页，返回回到选人页。
  function renderRosterScanQr() {
    if (!rosterScanOpen || !rosterEditor || rosterEditor.mode !== 'add') return null;
    const courseCampusLabel = rosterEditor.course.campus;
    const campusId = ENROLLMENT_CAMPUSES.find(c => c.label === courseCampusLabel)?.id ?? 'east';
    return (
      <ScanStudentQrPage
        key="roster-scan-qr"
        preview={preview}
        campus={courseCampusLabel}
        onBack={() => setRosterScanOpen(false)}
        onScanned={student => {
          // 扫到的学员按「新加进来的候选人」处理：排最前并勾上，返回选人页就能看到。
          const pickerStudent: EnrollmentStudent = {
            id: `schedule-scan-${student.code}`,
            name: student.name,
            phone: student.phone,
            campus: campusId,
            status: '在读',
            wallet: 0,
            points: 0,
            arrears: 0,
            code: student.code,
          };
          setRosterNewStudents(prev => (prev.some(s => s.id === pickerStudent.id) ? prev : [pickerStudent, ...prev]));
          setRosterAutoSelectId(pickerStudent.id);
        }}
      />
    );
  }

  let rollCallListLayer: ReactNode = null;
  let rollCallCourseLayer: ReactNode = null;
  if (rollCall) {
    const course = rollCall.courseId ? courses.find(c => c.id === rollCall.courseId) : null;
    if (course) {
      // 点名页名单与排课详情同源：连头像照片和「临加 / 试听」标记一起带过去。
      rollCallCourseLayer = <ScheduleRollCallPage preview={preview}
        isEditing={course.phase === 'finished'}
        initialDraft={rollCall.draft ?? {
          present: getRecordedAttendance(course),
          absenceReasons: course.phase === 'finished' ? course.absenceReasons : undefined,
          chargeUnits: course.phase === 'finished' ? course.chargeUnits : undefined,
          chargeAllocations: course.phase === 'finished' ? course.chargeAllocations : undefined,
        }}
        lesson={{
          id: course.id,
          title: course.title, course: course.course, chargeUnit: course.chargeUnit, date: course.date, start: course.start, end: course.end,
          campus: course.campus, room: course.room, instructor: course.instructor, head: course.head, assistants: course.assistants,
          chapterTitle: course.chapterTitle, content: course.content, note: course.note, photos: course.photos, courseware: course.courseware,
          students: toPickerStudents(getCourseStudents(course), course.campus)
            .map(({ name, phone }) => {
              return {
                name,
                tag: courseStudentsMap[course.id]?.tags?.[name],
                // 演示：模拟一位拍照打卡的学员，名字旁展示打卡标记。
                photoCheckin: (taggedDemoProfiles[name] ?? name) === '陈小宇',
                photo: getStudentPortrait(name),
                phone,
                note: course.studentNotes?.[name],
                ...demoStudentProfileFields[taggedDemoProfiles[name] ?? name],
                absenceCount: courses.filter(previous => previous.id !== course.id && previous.date <= course.date
                  && previous.phase === 'finished' && getCourseStudents(previous).includes(name)
                  && !getRecordedAttendance(previous).includes(name)).length,
              };
            })
            // 详情把有照片的排前面，点名页照抄这个顺序，两边一个个人对得上。
            .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo))),
        }}
        onBack={() => {
          if (enteredFromHomeRollCall.current && !rollCallReturn) {
            enteredFromHomeRollCall.current = false;
            onBack();
          } else setRollCall(null);
        }}
        onConfirm={({ present, absenceReasons, chargeUnits, chargeAllocations }) => {
          setCourses(current => current.map(item => item.id === course.id && item.phase !== 'canceled'
            ? { ...item, phase: 'finished', attended: present.length, attendedStudents: present, absenceReasons, chargeUnits, chargeAllocations }
            : item));
          if (enteredFromHomeRollCall.current) {
            enteredFromHomeRollCall.current = false;
            onBack();
          } else setRollCall(null);
        }}
        onRemoveStudent={name => applyRosterChange(course, 'remove', [name])}
        onSaveStudentNote={(name, note) => saveStudentNote(course.id, name, note)}
        onTempTransfer={name => setTempTransfer({ studentName: name, courseId: course.id })}
        onSetTrial={(name, trial) => setStudentTrial(course, name, trial)}
        onAddStudent={() => openRoster(course, 'add')}
        renderAddStudentOverlay={rosterEditor?.course.id === course.id && rosterEditor.mode === 'add' ? renderRosterPicker : undefined}
        onUpdateLesson={patch => {
          setCourses(current => current.map(item => item.id === course.id && item.phase !== 'canceled'
            ? {
                ...item,
                instructor: patch.instructor ?? item.instructor,
                assistants: [...patch.assistants],
                room: patch.room ?? item.room,
                date: patch.date,
                start: patch.start,
                end: patch.end,
                chapterTitle: patch.chapterTitle,
                content: patch.content,
                courseware: patch.courseware,
                note: patch.note,
                photos: [...patch.photos],
              }
            : item));
        }}
      />;
    } else {
      rollCallListLayer = <RollCallPage preview={preview} initialDate={rollCall.date} coursesOnDate={rollCall.date ? getRollCallCourses : undefined} markedDates={getRollCallMarkedDates()}
        onBack={() => setRollCall(null)} backLabel="返回课表" onOpenAira={onOpenAira}
        onOpenScheduleForm={() => openScheduleForm()}
        onOpenCourseRollCall={course => setRollCall({ courseId: course.id })}
        onOpenCourseDetail={course => setDetailCourseId(course.id)} />;
    }
  }

  // ── 已调出学员：和「添加学员」同一个整页，不再在弹层上再叠一层冲突弹窗 ──
  function renderRemovedPicker() {
    if (!removedEditor) return null;
    const course = removedEditor;
    const removedNames = courseStudentsMap[course.id]?.removed ?? [];
    const removedAt = courseStudentsMap[course.id]?.removedAt ?? {};
    const removedPickerStudents = toPickerStudents(removedNames, course.campus);
    // 这些人调回来会不会撞上别的课，正是撤销之前该知道的事；排除当前这一节，别自己跟自己冲突。
    const availability = { slot: course, schedules: buildPersonSchedules(removedPickerStudents, course.id) };
    return <>
      <StudentPickerPage
        title="已调出学员"
        preview={preview}
        multiple
        // 名单是固定的这一批人，不用搜索，也不用按校区 / 状态筛。
        showSearch={false}
        showFilters={false}
        students={removedPickerStudents}
        availability={availability}
        checkConflicts
        defaultCheckConflicts
        conflictCheckLabel="检查上课冲突"
        conflictDescription="这些学员在这个课节时段已排了别的课，调回来会撞课"
        confirmLabel="撤销调出"
        confirmInPlace
        emptyText="暂无已调出学员"
        hideFooterWhenEmpty
        rowSubtitle={student => `调出时间：${removedAt[student.name] ?? ''}`}
        onBack={() => { setPendingUndoRemoval(null); setRemovedEditor(null); }}
        onConfirmMultiple={picked => {
          if (!picked.length) {
            showToast({ message: '请先选中学员' });
            return;
          }
          setPendingUndoRemoval({ course, names: picked.map(student => student.name) });
        }}
      />
      {pendingUndoRemoval && (
        <Dialog
          open
          title="撤销调出"
          onOpenChange={open => { if (!open) setPendingUndoRemoval(null); }}
          actions={[
            { label: '取消' },
            {
              label: '确认撤销',
              onSelect: () => {
                undoStudentRemoval(pendingUndoRemoval.course, pendingUndoRemoval.names);
                setPendingUndoRemoval(null);
                setRemovedEditor(null);
              },
            },
          ]}
        >
          确认将选中的 {pendingUndoRemoval.names.length} 位学员调回本节课名单？
        </Dialog>
      )}
    </>;
  }

  // ── 查老师忙闲子页面 ──
  const busyPage = busyOpen ? (() => {
    const busyMonday = getMonday(busyDate);
    const busyDays = getWeekDays(busyDate).filter(day => busyWeekdays.includes(day.weekday));
    const busySunday = shiftDays(busyMonday, 6);
    const isCurrentBusyWeek = busyMonday === getMonday(todayIso);
    const busySlots = busyRanges;
    const busyDraftConflict = firstRangeConflict(busyDraftRanges);

    const openBusyFilter = () => {
      setBusyDraftRanges(busyRanges.map(range => ({ ...range })));
      setBusyDraftWeekdays([...busyWeekdays]);
      setBusyDraftTeachers([...busyTeachers]);
      setBusyFilterOpen(true);
    };

    const busyExtraCourses: ScheduleCourse[] = [
      {
        id: 'busy-extra-1',
        date: '2026-11-24',
        start: '08:00',
        end: '10:00',
        title: '少儿水彩 · 集训班',
        course: '少儿水彩',
        campus: '城东校区',
        room: '教室 01',
        instructor: '李老师',
        assistants: [],
        head: '周老师', advisor: '吴老师',
        phase: 'upcoming',
        attended: 0,
        total: 8,
        students: [],
        isMine: false,
      },
      {
        id: 'busy-extra-2',
        date: '2026-11-23',
        start: '08:00',
        end: '10:00',
        title: '素描基础 · 提高班',
        course: '素描基础',
        campus: '城东校区',
        room: '教室 03',
        instructor: '王老师',
        assistants: [],
        head: '刘老师', advisor: '吴老师',
        phase: 'upcoming',
        attended: 0,
        total: 8,
        students: [],
        isMine: false,
      },
      {
        id: 'busy-extra-3',
        date: '2026-11-24',
        start: '10:00',
        end: '14:00',
        title: '阅读写作 · 专题营',
        course: '阅读写作',
        campus: '城东校区',
        room: '教室 02',
        instructor: '陈老师',
        assistants: [],
        head: '周老师', advisor: '吴老师',
        phase: 'upcoming',
        attended: 0,
        total: 10,
        students: [],
        isMine: false,
      },
      {
        id: 'busy-extra-4',
        date: '2026-11-25',
        start: '08:00',
        end: '10:00',
        title: '创意美术 · 精品班',
        course: '创意美术',
        campus: '城西校区',
        room: '教室 04',
        instructor: '欧阳晓雪',
        assistants: ['司徒明月老师'],
        head: '刘老师', advisor: '吴老师',
        phase: 'upcoming',
        attended: 0,
        total: 8,
        students: [],
        isMine: false,
      },
    ];

    const busyCoursePool = [...courses, ...busyExtraCourses];

    const getTeacherDayMatches = (teacher: string, dateIso: string, start: string, end: string) =>
      busyCoursePool.filter(
        c =>
          c.phase !== 'canceled' &&
          c.date === dateIso &&
          (c.instructor === teacher || c.assistants.includes(teacher)) &&
          timeOverlaps(c.start, c.end, start, end),
      );

    const getSlotStatus = (matches: ScheduleCourse[], start: string, end: string): '闲' | '忙' | '部分忙' => {
      if (matches.length === 0) return '闲';
      return matches.some(c => c.start <= start && c.end >= end) ? '忙' : '部分忙';
    };

    // 忙闲详情的进度条：把该时段里被课程占用的区间按百分比画出来（灰色轨道 = 整个时段，橙色段 = 忙的部分）。
    const busyProgressSegments = (matches: ScheduleCourse[], start: string, end: string) => {
      const total = courseDurationMinutes(start, end) || 1;
      return matches.map(course => {
        const from = course.start <= start ? 0 : courseDurationMinutes(start, course.start);
        const to = course.end >= end ? total : courseDurationMinutes(start, course.end);
        return {
          left: Math.max(0, Math.min(100, (from / total) * 100)),
          width: Math.max(0, Math.min(100, ((to - from) / total) * 100)),
        };
      });
    };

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
            onClick={openBusyFilter}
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
            <EmptyState className="schedule-empty" message="请选择老师和时间范围"
              action={<Button variant="soft" size="sm" onClick={openBusyFilter}>去筛选</Button>} />
          ) : (
            <div className="schedule-week-scroll">
              <div
                className="schedule-busy-table"
                style={{
                  gridTemplateColumns: `88px repeat(${busyDays.length}, minmax(92px, 1fr))`,
                  minWidth: `${88 + busyDays.length * 92}px`,
                }}
              >
                <div className="schedule-week-head schedule-rail schedule-busy-corner">
                  老师时段
                </div>
                {busyDays.map(day => (
                  <div key={day.iso} className="schedule-week-head" data-today={day.iso === todayIso || undefined}>
                    <span>
                      周{day.weekday}
                      {day.iso === todayIso ? ' · 今' : ''}
                    </span>
                    <strong>{day.iso.slice(5).replace('-', '.')}</strong>
                  </div>
                ))}

                {busyTeachers.map(teacher => {
                  const isExpanded = busyExpandedTeachers.includes(teacher);
                  const toggleTeacherRow = () =>
                    setBusyExpandedTeachers(prev =>
                      prev.includes(teacher) ? prev.filter(t => t !== teacher) : [...prev, teacher],
                    );
                  return (
                    <Fragment key={teacher}>
                      <div className="schedule-busy-row">
                        <button
                          type="button"
                          className="schedule-rail schedule-busy-teacher"
                          aria-expanded={isExpanded}
                          onClick={toggleTeacherRow}
                        >
                          <span className="schedule-busy-teacher-name">{teacher}</span>
                          <Icon name={isExpanded ? 'up' : 'down'} size="xs" />
                        </button>
                        {busyDays.map(day => {
                          if (isExpanded) {
                            return (
                              <button
                                key={day.iso}
                                type="button"
                                className="schedule-busy-cell schedule-busy-cell-btn is-teacher-expanded"
                                aria-label={`收起 ${teacher} ${day.iso} 时段`}
                                onClick={toggleTeacherRow}
                              />
                            );
                          }
                          const slotStatuses = busySlots.map(slot => {
                            const matches = getTeacherDayMatches(teacher, day.iso, slot.start, slot.end);
                            return { slot, matches, status: getSlotStatus(matches, slot.start, slot.end) };
                          });
                          const busyCount = slotStatuses.filter(s => s.status === '忙').length;
                          const partialCount = slotStatuses.filter(s => s.status === '部分忙').length;
                          if (busyCount === 0 && partialCount === 0) {
                            return (
                              <button
                                key={day.iso}
                                type="button"
                                className="schedule-busy-cell schedule-busy-cell-btn"
                                aria-label={`${teacher} ${day.iso} 闲，展开时段`}
                                onClick={toggleTeacherRow}
                              >
                                <span className="schedule-busy-status" data-tone="free">
                                  闲
                                </span>
                              </button>
                            );
                          }
                          return (
                            <button
                              key={day.iso}
                              type="button"
                              className="schedule-busy-cell schedule-busy-cell-btn"
                              aria-label={`${teacher} ${day.iso} 忙 ${busyCount} 部分忙 ${partialCount}，展开时段`}
                              onClick={toggleTeacherRow}
                            >
                              <span className="schedule-busy-summary-line">忙: {busyCount}</span>
                              <span className="schedule-busy-summary-line">部分忙: {partialCount}</span>
                            </button>
                          );
                        })}
                      </div>

                      {isExpanded &&
                        busySlots.map(slot => (
                          <div key={`${teacher}-${slot.id}`} className="schedule-busy-row">
                            <div className="schedule-rail schedule-busy-slot-rail">
                              <span>{slot.start}</span>
                              <span>{slot.end}</span>
                            </div>
                            {busyDays.map(day => {
                              const matches = getTeacherDayMatches(teacher, day.iso, slot.start, slot.end);
                              const status = getSlotStatus(matches, slot.start, slot.end);
                              if (status === '闲') {
                                return (
                                  <div key={day.iso} className="schedule-busy-cell is-slot">
                                    <span className="schedule-busy-status" data-tone="free">
                                      闲
                                    </span>
                                  </div>
                                );
                              }
                              return (
                                <button
                                  key={day.iso}
                                  type="button"
                                  className="schedule-busy-cell schedule-busy-cell-btn is-slot"
                                  aria-label={`${teacher} ${day.iso} ${slot.start}–${slot.end} ${status}，查看详情`}
                                  onClick={() =>
                                    setBusyDetail({
                                      teacher,
                                      date: day.iso,
                                      slotLabel: `${slot.start}–${slot.end}`,
                                      slotStart: slot.start,
                                      slotEnd: slot.end,
                                      status,
                                      matches,
                                    })
                                  }
                                >
                                  <span className="schedule-busy-status" data-tone={status === '忙' ? 'busy' : 'partial'}>
                                    {status}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ))}
                    </Fragment>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <FilterSheet
          open={busyFilterOpen}
          onOpenChange={setBusyFilterOpen}
          title="筛选老师忙闲"
          error={busyDraftConflict ?? undefined}
          onReset={() => {
            setBusyDraftRanges([{ ...defaultBusyRanges[0] }]);
            setBusyDraftWeekdays(['一', '二', '三', '四', '五', '六', '日']);
            setBusyDraftTeachers([]);
          }}
          onConfirm={() => {
            if (busyDraftConflict || busyDraftWeekdays.length === 0) return;
            setBusyRanges(busyDraftRanges.map(range => ({ ...range })));
            setBusyWeekdays([...busyDraftWeekdays]);
            setBusyTeachers([...busyDraftTeachers]);
            setBusyFilterOpen(false);
          }}
        >
          <div className="sheet-filter-plain">
            <FilterSectionRows label="老师" flush>
              <FilterSectionRow
                label="选择老师"
                summary={busyDraftTeachers.length ? `已选 ${busyDraftTeachers.length} 人` : undefined}
                placeholder="请选择老师"
                singleLine
                onClick={() => setBusyTeacherPickerOpen(true)}
              />
            </FilterSectionRows>
            <FilterSectionChips
              label="星期选择"
              options={(['一', '二', '三', '四', '五', '六', '日'] as const).map(w => ({ value: w, label: `周${w}` }))}
              value={busyDraftWeekdays}
              onToggle={w => {
                const active = busyDraftWeekdays.includes(w);
                if (active && busyDraftWeekdays.length <= 1) return;
                setBusyDraftWeekdays(prev => (active ? prev.filter(x => x !== w) : [...prev, w]));
              }}
            />
            <section className="sheet-choice-section">
              <h3>查询时段</h3>
              <TimeRangeList ranges={busyDraftRanges} onChange={setBusyDraftRanges} showCancel={false} />
            </section>
          </div>
        </FilterSheet>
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
        <BottomSheet
          open={Boolean(busyDetail)}
          onOpenChange={open => {
            if (!open) setBusyDetail(null);
          }}
          title={busyDetail ? `${busyDetail.teacher} · 忙闲详情` : '忙闲详情'}
          footer={
            <SheetActions
              primary={{ label: '知道了', onClick: () => setBusyDetail(null) }}
            />
          }
        >
          {busyDetail && (
            <div className="schedule-busy-detail">
              <div className="schedule-busy-detail-meta">
                <span>
                  {formatSelectedDateLabel(busyDetail.date)} · {busyDetail.slotLabel}
                </span>
                <Tag size="sm" tone={busyDetail.status === '忙' ? 'danger' : 'warning'}>
                  {busyDetail.status}
                </Tag>
              </div>
              {/* 状态标签下面一行：时段进度条——灰色轨道是整个时段，被课程占用的区间按状态着色（忙用红色、部分忙用橙色），下方标出时间区间。 */}
              <div className="schedule-busy-detail-timeline" data-tone={busyDetail.status === '忙' ? 'busy' : 'partial'}>
                <span className="schedule-busy-progress" aria-hidden="true">
                  {busyProgressSegments(busyDetail.matches, busyDetail.slotStart, busyDetail.slotEnd).map((segment, index) => (
                    <span
                      key={index}
                      className="schedule-busy-progress-busy"
                      style={{ left: `${segment.left}%`, width: `${segment.width}%` }}
                    />
                  ))}
                </span>
                <div className="schedule-busy-detail-timeline-range">
                  <span>{busyDetail.slotStart}</span>
                  <span>{busyDetail.slotEnd}</span>
                </div>
              </div>
              <ul className="schedule-busy-detail-list">
                {busyDetail.matches.map(item => (
                  <li key={item.id} className="schedule-busy-detail-item">
                    {/* 沿用当天课表条目的排法：左边上下两行起止时间，右边一条竖色杠 + 班级名 / 任课·校区·教室。 */}
                    <span className="schedule-busy-detail-timing">
                      <time className="schedule-busy-detail-time" dateTime={item.start}>{item.start}</time>
                      <time className="schedule-busy-detail-end" dateTime={item.end}>{item.end}</time>
                    </span>
                    <span className="schedule-busy-detail-info">
                      <strong className="schedule-busy-detail-title">{item.title}</strong>
                      <span className="schedule-busy-detail-sub">
                        <span>{item.instructor === busyDetail.teacher ? '任课' : '助教'}</span>
                        <span className="schedule-busy-detail-sep" aria-hidden="true">·</span>
                        <span>{item.campus}</span>
                        <span className="schedule-busy-detail-sep" aria-hidden="true">·</span>
                        <span>{item.room}</span>
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </BottomSheet>
        {busyTeacherPickerOpen && (
          <div className="schedule-busy-picker-layer">
            <TeacherPickerPage
              school={demoTeacherSchool}
              preview={preview === true}
              multiple
              withRoles={false}
              selectedIds={busyDraftTeachers.map(teacherIdOf)}
              onBack={() => setBusyTeacherPickerOpen(false)}
              onConfirm={ids => {
                setBusyDraftTeachers(ids.map(id => organizationTeachers.find(teacher => teacher.id === id)?.name ?? id));
                setBusyTeacherPickerOpen(false);
              }}
            />
          </div>
        )}
      </AppPage>
    );
  })() : null;

  // ── 周视图渲染 ──
  const rangeSlots = weekRanges.map(range => ({ ...range, label: `${range.start}–${range.end}` }));
  const activeSlots = weekLayout === 'period' ? periodSlots : rangeSlots;
  const activeResources = scope === 'teacher' ? selectedTeachers : scope === 'room' ? selectedRooms : [''];

  function openLayoutSheet() {
    setLayoutOpen(true);
  }

  const scopeNavTitle = (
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
  );

  const scopeSheet = (
    <BottomSheet open={scopeOpen} onOpenChange={setScopeOpen} title="课表场景" finalFocus={scopeButtonRef}>
      <SheetSelectionList
        label="课表场景"
        options={scopeOptions}
        value={scope}
        onChange={value => {
          selectScope(value as ScheduleScope);
          setScopeOpen(false);
        }}
        onReselect={() => setScopeOpen(false)}
      />
    </BottomSheet>
  );

  // ── 点名课表：整页搬入「上课点名」（日期切换 + 状态切换 + 卡片列表 + 点名流程）──
  // 课程、学员数与课表同源（排除已取消的课和日程），详情与点名都复用课表的页面。
  const rollCallScopePage = scope === 'rollcall' ? (
    <RollCallPage
      preview={preview}
      skipEnter={skipScopeEnter}
      title={selectedScopeLabel}
      navTitle={scopeNavTitle}
      backLabel={backLabel}
      onBack={onBack}
      onOpenAira={onOpenAira}
      onOpenScheduleForm={() => openScheduleForm()}
      initialDate={selectedDate}
      initialTab={rollCallInitialTab}
      onDateChange={setSelectedDate}
      coursesOnDate={getRollCallCourses}
      markedDates={getRollCallMarkedDates()}
      dateBarLayout="schedule"
      className="schedule-page schedule-page--rollcall"
      onOpenCourseRollCall={(course, date) => setRollCall({ date, courseId: course.id })}
      onOpenCourseDetail={course => setDetailCourseId(course.id)}
      overlays={scopeSheet}
    />
  ) : null;

  const calendarPage = scope === 'rollcall' ? null : (
    <AppPage
      title={selectedScopeLabel}
      preview={preview}
      skipEnter={skipScopeEnter}
      backIcon="left"
      backLabel={backLabel}
      onBack={onBack}
      className="schedule-page schedule-page--calendar"
      scrollKey="schedule"
      scrollTopRef={calendarScrollTop}
      navTitle={scopeNavTitle}
      actions={
        <>
          <button
            type="button"
            className="app-page-icon-button"
            aria-label="快速排课"
            onClick={() => openScheduleForm()}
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
              <button ref={colorButtonRef} type="button" className="icon-button touch-target" aria-label="配色" aria-haspopup="dialog"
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
            {scope === 'mine' && myRole !== 'all' && (
              <button type="button" className="schedule-filter-chip" onClick={() => setMyRole('all')}>
                {myRole} ×
              </button>
            )}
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
            {(scope === 'mine' && myRole !== 'all') || filters.room.length > 0 || filters.className.length > 0 || filters.instructor.length > 0 || filters.student.length > 0 || filters.assistant.length > 0 || filters.head.length > 0 || filters.teachingMode.length > 0 ? (
              <button type="button" className="schedule-filter-chip" onClick={() => { setFilters(emptyScheduleFilters); setMyRole('all'); }}>
                清空筛选 ×
              </button>
            ) : null}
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
            {dayCourses.length > 0 && (
              <button type="button" className="schedule-day-add-btn" aria-label="添加排课" onClick={() => openScheduleForm()}>
                <Icon name="plus" size="base" />
              </button>
            )}
          </header>

          {dayCourses.length === 0 ? (
            /* 空状态里「+ 新增排课」直接排在提示下方（链接色），底部那条灰色「新增排课…」只在有课的日子出现。 */
            <EmptyState className="schedule-empty" message="当天暂无课程"
              action={<>
                <button type="button" className="schedule-empty-add" onClick={() => openScheduleForm()}>
                  <Icon name="plus" size="sm" />新增排课
                </button>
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
              </>} />
          ) : (
            <ul className="schedule-list">
              {dayEntries.map(entry => entry.kind === 'event' ? (
                /* 日程混在同一条时间轴上：和排课一样有时间、名称、副标题与类型标签，橙色标出它是日程。 */
                <li key="day-event" className="schedule-card schedule-card--event">
                  <button type="button" className="schedule-course-detail" onClick={() => setEventDetailOpen(true)}>
                    <span className="schedule-course-timing">
                      <time className="schedule-course-time" dateTime={entry.event.start}>{entry.event.start}</time>
                    </span>
                    <span className="schedule-course-info">
                      <strong className="schedule-course-name">{entry.event.title}</strong>
                      <span className="schedule-course-desc">{entry.event.instructor} · {entry.event.campus}</span>
                    </span>
                    <Tag size="sm" className="schedule-status-tag" tone="warning">日程</Tag>
                  </button>
                </li>
              ) : (
                (() => {
                  const course = entry.course;
                  const courseStudents = getCourseStudents(course);
                  const recorded = getRecordedAttendance(course);
                  const attendedCount = courseStudents.filter(name => recorded.includes(name)).length;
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
                            {isResourceScope
                              ? course.instructor
                              : scope === 'mine'
                                ? `${course.campus} · ${course.room}`
                                : `${course.instructor} · ${course.campus} · ${course.room}`}
                          </span>
                        </span>
                        {/* 右侧标签组：「线上课」文字标签紧挨在上课状态左边。 */}
                        <span className="schedule-course-tags">
                          {course.online && <Tag size="sm" tone="info" className="schedule-online-tag">线上课</Tag>}
                          <Tag size="sm" className="schedule-status-tag"
                            tone={phaseTone[course.phase]}>
                            {phaseLabel[course.phase]}
                          </Tag>
                        </span>
                      </button>
                      <button type="button" className="schedule-students-trigger"
                        aria-label={course.phase === 'finished'
                          ? `${course.title}，出勤 ${attendedCount}/${courseStudents.length} 人，进入点名`
                          : `${course.title}，共 ${courseStudents.length} 人，进入点名`}
                        onClick={() => {
                          if (course.phase === 'canceled') openRoster(course, 'all');
                          else setRollCall({ date: course.date, courseId: course.id });
                        }}
                      >
                        {course.phase === 'finished' ? `${attendedCount}/${courseStudents.length}` : `${courseStudents.length}人`}
                      </button>
                    </li>
                  );
                })()
              ))}
            </ul>
          )}
          {dayCourses.length > 0 && <button type="button" className="schedule-day-add-row" onClick={() => openScheduleForm()}>新增排课…</button>}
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
                        onSelect: openLayoutSheet,
                      },
                    ]}
                  />
                ) : (
                  <button
                    type="button"
                    className="schedule-slot-add-btn touch-target"
                    aria-label="编辑时段"
                    onClick={openLayoutSheet}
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
                  ? weekCourses.filter(c => (scope === 'teacher'
                    ? c.instructor === resource || c.assistants.includes(resource) || c.head === resource || c.advisor === resource
                    : `${c.campus} · ${c.room}` === resource))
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
                      // 日程和日列表共用同一条演示日程，只在「今日」这一列出现，按开始时间混排在课节卡里。
                      // 老师课表挂在任课老师那一行；教室课表没有对应教室，不显示。
                      const showEvent = day.iso === todayIso
                        && todayDayEvent.start >= slot.start && todayDayEvent.start < slot.end
                        && (scope === 'teacher' ? resource === todayDayEvent.instructor : scope !== 'room');
                      const cellEntries = [
                        ...cellCourses.map(course => ({ kind: 'course' as const, start: course.start, course })),
                        ...(showEvent ? [{ kind: 'event' as const, start: todayDayEvent.start, event: todayDayEvent }] : []),
                      ].sort((a, b) => a.start.localeCompare(b.start));
                      // 这一格还能排课的剩余时间：按「按时间范围」的默认窗口算（上午 08:00–12:00 等），
                      // 免得「按时段」的上午从 00:00 起算，把整段凌晨算成剩余时间。日程不算排课，不参与剩余时间。
                      const fillSlot = weekLayout === 'period'
                        ? (defaultWeekRanges.find(range => range.id === slot.id) ?? slot)
                        : slot;
                      const remaining = weekSlotRemainingTime(fillSlot, cellCourses);

                      return (
                        <div key={day.iso} className="schedule-week-cell" data-today={day.iso === todayIso || undefined}>
                          {cellEntries.map(entry => entry.kind === 'event' ? (
                            /* 日程卡：和日列表一样是警示橙竖杠 + 浅橙底，点开还是那张「日程详情」。 */
                            <button
                              key="day-event"
                              type="button"
                              className="schedule-week-event"
                              onClick={() => setEventDetailOpen(true)}
                            >
                              <b>{entry.event.start}–{entry.event.end}</b>
                              <strong>{entry.event.title}</strong>
                              <span className="schedule-week-detail">{entry.event.instructor}</span>
                              <span className="schedule-week-detail">{entry.event.campus}</span>
                              <Tag size="sm" className="schedule-week-status" tone="warning">日程</Tag>
                            </button>
                          ) : (
                            <button
                              key={entry.course.id}
                              type="button"
                              className="schedule-week-lesson"
                              {...scheduleCardColor({
                                ...entry.course,
                                teachingForm: classForms[entry.course.title] ?? '集体班',
                                openingStatus: getDemoOpeningStatus(entry.course.title),
                              }, colorSetting)}
                              data-phase={entry.course.phase}
                              onClick={() => setDetailCourseId(entry.course.id)}
                            >
                              <b>{entry.course.start}–{entry.course.end}</b>
                              {colorSetting.visibleInfo.includes('className') && <strong>{entry.course.title}</strong>}
                              {scheduleCardDetails({
                                ...entry.course,
                                students: getCourseStudents(entry.course),
                              }, colorSetting.visibleInfo).map(({ field, text }) => (
                                <span key={field} className="schedule-week-detail" data-field={field}>{text}</span>
                              ))}
                              <Tag size="sm" className="schedule-week-status" {...scheduleStatusTagProps(entry.course.phase, colorSetting)}>{phaseLabel[entry.course.phase]}</Tag>
                            </button>
                          ))}
                          {remaining && (
                            <button
                              type="button"
                              className="schedule-week-add"
                              aria-label={`在 ${day.iso} ${remaining[0]}–${remaining[1]} 新增排课`}
                              onClick={() => openScheduleForm({ date: day.iso, time: remaining })}
                            >
                              <Icon name="plus" size="sm" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ));
              })}
            </div>
          </div>
          {isResourceScope && activeResources.length === 0 ? (
            <EmptyState className="schedule-empty" message={`请选择要查看的${scope === 'teacher' ? '老师' : '教室'}`}
              action={<Button variant="soft" size="sm" onClick={openResourcePicker}>
                添加{scope === 'teacher' ? '老师' : '教室'}
              </Button>} />
          ) : (
            <p className="schedule-week-hint">左右滑动查看更多日期，点击课程卡片查看详情</p>
          )}
        </div>
      )}

      {/* 课表场景选择弹层 */}
      {scopeSheet}

      {/* 筛选条件：三组下拉 + 两组平铺，用复杂筛选那种整屏页。
          标题跟着课表范围走（我的课表筛选 / 全部课表筛选），一眼知道这轮筛的是哪一份。 */}
      <FilterPage
        open={filterOpen}
        onOpenChange={setFilterOpen}
        title={`${selectedScopeLabel}筛选`}
        preview={preview === true}
        finalFocus={filterButtonRef}
        onReset={() => {
          const next = emptyScheduleFilters();
          setDraftFilters(next);
          setFilters(next);
          // 角色也是这一份筛选条件的一部分，重置一并回到「全部」。
          setDraftMyRole('all');
          setMyRole('all');
        }}
        onConfirm={() => {
          setFilters(draftFilters);
          setMyRole(draftMyRole);
          setFilterOpen(false);
        }}
      >
        <div className="schedule-filter-drawer">
          {/* 我在课里担任的角色：只有「我的课表」有这一维。
              同一位老师可能在别的班当助教、当班主任，混在一屏里看不出轻重，先按角色分开看。
              单选，默认「全部」= 不按角色收窄。
              这一组不另起类标题——组标题已经把自己的名字说清了，再上面压一行小字是重复。 */}
          {scope === 'mine' && <div className="sheet-filter-card sheet-filter-card--choices">
            <FilterSectionChips
              label="我担任的角色"
              options={myRoleOptions}
              value={[draftMyRole]}
              onToggle={value => setDraftMyRole(value as MyRole | 'all')}
            />
          </div>}
          {(
            [
              { title: '上课地点', keys: ['campus', 'room'] as const },
              { title: '课程与班级', keys: ['course', 'className'] as const },
              // 任课老师 / 上课学员 / 助教 / 班主任 / 学管师：按当前范围里出现过的课取候选。
              { title: '人员', keys: ['instructor', 'student', 'assistant', 'head', 'advisor'] as const },
            ] as const
          ).map(group => {
            // 这个范围里不摆的条件先摘掉；整组都摘空了，连卡片一起不画。
            const keys = group.keys.filter(key => !hiddenFilterKeys[scope].includes(key));
            if (!keys.length) return null;
            return <FilterSection key={group.title} title={group.title}>
              <FilterSectionRows label={group.title}>
                {keys.map(key => (
                  <FilterSectionRow
                    key={key}
                    label={filterFieldMeta[key].label}
                    summary={draftFilters[key].length ? formatFieldSummary(key, draftFilters[key]) : ''}
                    placeholder={filterFieldMeta[key].emptyText}
                    onClick={() => {
                      setPickerDraft(draftFilters[key]);
                      setPickerField(key);
                    }}
                  />
                ))}
              </FilterSectionRows>
            </FilterSection>;
          })}
          {/* 平铺类：组标题 16、标签 14，就地多选，不用再开一层。 */}
          <FilterSection title="教学形式与上课状态" className="sheet-filter-card--choices">
            <FilterSectionChips
              label="教学形式"
              options={teachingModeOptions}
              value={draftFilters.teachingMode.length > 0 ? draftFilters.teachingMode : ['全部']}
              onToggle={value => toggleDraftArray('teachingMode', value)}
            />
            <FilterSectionChips
              label="上课状态"
              options={stateFilterOptions}
              value={draftFilters.attendance.length > 0 ? draftFilters.attendance : ['全部']}
              onToggle={value => toggleDraftArray('attendance', value)}
            />
          </FilterSection>
        </div>
      </FilterPage>

      {/* 筛选二级多选弹层 */}
      <BottomSheet
        open={pickerField !== null}
        onOpenChange={open => {
          if (!open) setPickerField(null);
        }}
        title={pickerField ? `选择${filterFieldMeta[pickerField].label}` : ''}
        footer={
          <SheetActions
            note={<button ref={filterSelectedButton} type="button" className="sheet-selected-trigger"
              disabled={!pickerDraft.length} aria-haspopup="dialog" aria-expanded={filterSelectionOpen}
              onClick={() => setFilterSelectionOpen(true)}>
              <span>已选 {pickerDraft.length} {pickerField ? filterFieldMeta[pickerField].unit : '项'}</span>
              <Icon name={filterSelectionOpen ? 'down' : 'up'} size="sm" />
            </button>}
            secondary={{ label: '取消', onClick: () => setPickerField(null) }}
            primary={{
              label: '确定',
              onClick: () => {
                if (pickerField) {
                  setDraftFilters(prev => {
                    if (pickerField !== 'campus') return { ...prev, [pickerField]: pickerDraft };
                    const roomOptions = optionsForCampuses('room', pickerDraft);
                    const classOptions = optionsForCampuses('className', pickerDraft);
                    return {
                      ...prev,
                      campus: pickerDraft,
                      room: prev.room.filter(room => roomOptions.includes(room)),
                      className: prev.className.filter(className => classOptions.includes(className)),
                    };
                  });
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
            {(pickerField === 'room' || pickerField === 'className') && (
              <p className="sheet-list-hint">所属校区：{draftFilters.campus.join('、') || '全部校区'}</p>
            )}
            {renderFilterOptions(pickerField, '')}
          </>
        )}
      </BottomSheet>

      <BottomSheet stacked open={filterSelectionOpen && pickerField !== null && pickerDraft.length > 0}
        onOpenChange={setFilterSelectionOpen}
        title={`已选${pickerField ? filterFieldMeta[pickerField].label : ''}`}
        finalFocus={pickerDraft.length ? filterSelectedButton : undefined}>
        {pickerDraft.length > 0 && (
          <div className="sheet-selection-list" role="group" aria-label="已选筛选项">
            {pickerDraft.map(item => (
              <div className="sheet-selection-option" key={item}>
                <span>{item}</span>
                <button type="button" className="student-picker-remove-btn touch-target" aria-label={`移除 ${item}`}
                  onClick={() => {
                    if (pickerDraft.length === 1) setFilterSelectionOpen(false);
                    setPickerDraft(values => values.filter(value => value !== item));
                  }}>
                  <Icon name="close-circle-fill" size="md" />
                </button>
              </div>
            ))}
          </div>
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

      {/* 课表显示方式：抽成业务组件，草稿与冲突判定都在组件内部，确定才写回周课表。 */}
      {layoutOpen && <ScheduleDisplaySheet
        value={{ layout: weekLayout, ranges: weekRanges }}
        onOpenChange={open => { if (!open) setLayoutOpen(false); }}
        onConfirm={next => {
          setWeekLayout(next.layout);
          setWeekRanges(next.ranges.map(range => ({ ...range })));
          setLayoutOpen(false);
        }}
      />}

      {colorOpen && <ScheduleColorSheet
        value={colorSetting}
        finalFocus={colorButtonRef}
        onOpenChange={open => { if (!open) setColorOpen(false); }}
        onConfirm={next => {
          setColorSetting(next);
          setColorOpen(false);
          showToast({ message: next.applyToOthers ? '已将设置应用到其他课表' : '已应用周课表设置' });
        }}
      />}

      {/* 日程详情：日程不是排课，所以没有学员名单、没有点名和排课操作，
          只交代「它是什么、什么时候、在哪个校区」。布局沿用排课详情那一套头和灰底。 */}
      <BottomSheet
        open={eventDetailOpen}
        onOpenChange={setEventDetailOpen}
        title="日程详情"
        className="schedule-detail-drawer schedule-event-detail"
      >
        <div className="schedule-detail-sheet">
          <div className="schedule-detail-head">
            <h3>{todayDayEvent.title}</h3>
            <Tag size="sm" tone="warning">日程</Tag>
            <p className="schedule-detail-time">
              {formatSelectedDateLabel(todayIso)} · {todayDayEvent.start}–{todayDayEvent.end}
            </p>
          </div>
          {/* 灰底就一行并排：图标 + 老师，图标 + 校区。日程没有教室，不拼「校区 · 教室」。 */}
          <div className="schedule-detail-meta schedule-detail-meta--static schedule-detail-meta--inline">
            <span className="schedule-detail-meta-row">
              <Icon name="user" size="sm" />
              <span>{todayDayEvent.instructor}</span>
            </span>
            <span className="schedule-detail-meta-row">
              <Icon name="location" size="sm" />
              <span>{todayDayEvent.campus}</span>
            </span>
          </div>
        </div>
      </BottomSheet>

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
    </AppPage>
  );
  const rootScheduleLayer = (initialRollCallCourseId || initialDetailCourseId)
    ? null
    : (rollCallScopePage ?? calendarPage);

  return <SlidePageStack pages={[
    rootScheduleLayer,
    busyPage,
    rollCallListLayer,
    detailPage,
    rollCallCourseLayer,
    scheduleFormLayer,
    tempTransferLayer,
    teacherPicker,
    renderRoomPicker(),
    renderRosterPicker(),
    renderRosterNewStudentFlow(),
    renderRosterScanQr(),
    renderRemovedPicker(),
  ]} />;
}
