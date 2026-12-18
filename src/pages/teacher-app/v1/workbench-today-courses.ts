import { sampleCourses, todayIso, type ScheduleData } from './SchedulePage';
import { type WorkbenchCourse } from './workbench-courses';

/**
 * 首页「今日上课 / 今日课程」取数：和「我的课表」同一份 sampleCourses（含运行期改动），
 * 按课表当前选中日期、只取我参与且未取消的课次，所以标题、时间、出勤、人数与课表一一对应。
 */
export function getTodayWorkbenchCourses(data: ScheduleData = {}): WorkbenchCourse[] {
  const courses = data.courses ?? sampleCourses;
  const date = data.selectedDate ?? todayIso;
  return courses
    .filter(course => course.date === date && course.isMine && course.phase !== 'canceled')
    .map((course): WorkbenchCourse => ({
      id: course.id,
      time: `${course.start}–${course.end}`,
      className: course.title,
      room: `${course.campus} · ${course.room}`,
      phase: course.phase === 'finished' ? 'finished' : 'upcoming',
      attendance: course.phase === 'finished' ? 'recorded' : 'pending',
      attendanceCount: course.phase === 'finished' ? (course.attendedStudents?.length ?? course.attended) : 0,
      total: course.total,
    }));
}
