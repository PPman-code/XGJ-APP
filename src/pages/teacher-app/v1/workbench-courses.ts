import { type AttendanceStatus } from './CourseAttendanceStatus';

export type WorkbenchCourse = {
  /** 对应「我的课表」的排课 id；存在时首页点名按钮直接打开这节课的点名页。 */
  id?: string;
  time: string;
  className: string;
  room: string;
  phase: 'finished' | 'ongoing' | 'upcoming';
  attendance: AttendanceStatus;
  attendanceCount: number;
  total: number;
};

// Fixed Figma samples deliberately show several states at once, independent of device time.
export const workbenchCourses: readonly WorkbenchCourse[] = [
  { time: '08:00–08:45', className: '少儿水彩 · A 班', room: '城东校区 · 教室 01', phase: 'finished', attendance: 'recorded', attendanceCount: 7, total: 10 },
  { time: '09:00–09:45', className: '小学高段阅读理解与创意写作提升课程 · 周二晚间 B 班', room: '城东校区 · 教室 02', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 10 },
  { time: '10:00–11:00', className: '素描基础 · C 班', room: '城东校区 · 教室 03', phase: 'ongoing', attendance: 'recorded', attendanceCount: 7, total: 10 },
  { time: '14:00–14:45', className: '创意手工 · A 班', room: '城西校区 · 教室 04', phase: 'upcoming', attendance: 'pending', attendanceCount: 0, total: 10 },
  { time: '16:00–16:45', className: '硬笔书法 · B 班', room: '城西校区 · 教室 05', phase: 'upcoming', attendance: 'pending', attendanceCount: 0, total: 10 },
];

const courseHistory: readonly { daysAgo: number; courses: readonly WorkbenchCourse[] }[] = [
  { daysAgo: 0, courses: workbenchCourses },
  { daysAgo: 1, courses: [
    { time: '10:30–11:30', className: '低年级趣味数学思维与逻辑推理训练课程 · 周一启蒙班', room: '城东校区 · 教室 02', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 12 },
    { time: '16:00–16:45', className: '钢琴启蒙 · B 班', room: '城西校区 · 教室 05', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 8 },
  ] },
  { daysAgo: 3, courses: [
    { time: '14:00–15:00', className: '创意美术 · 提高班', room: '城西校区 · 教室 04', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 14 },
  ] },
];
/** 首页「我的待办 → 待点名」的分组数据。 */
export const overdueCourseGroups = courseHistory
  .map(group => ({ ...group, courses: group.courses.filter(course => course.attendance === 'overdue') }))
  .filter(group => group.courses.length > 0);
export const overdueCount = overdueCourseGroups.reduce((total, group) => total + group.courses.length, 0);

export const workbenchDate = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
