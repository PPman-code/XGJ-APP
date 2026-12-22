import type { RefObject } from 'react';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Popover } from '../../../components/ui/Popover';
import { Tag } from '../../../components/ui/Tag';
import { type AttendanceStatus } from './CourseAttendanceStatus';
import { courseDurationMinutes, workbenchPreviewTime } from './course-time';
import { type WorkbenchCourse } from './workbench-courses';
import './home-page.css';
import './teacher-workbench.css';

const features = [
  ['收费', 'pink', 'home-enrollment'], ['课表', 'violet', 'home-timetable'],
  ['订单', 'orange', 'home-orders'],
] as const;
// 兜底样本：正常由 TeacherAppPage 传入「我的课表」当天的课程。
const fallbackCourses = [
  { time: '08:00–08:45', className: '少儿水彩 · A 班', room: '城东校区 · 教室 01', phase: 'finished', attendance: 'recorded', attendanceCount: 7, total: 10 },
  { time: '09:00–09:45', className: '阅读写作 · B 班', room: '城东校区 · 教室 02', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 10 },
  { time: '10:00–11:00', className: '素描基础 · C 班', room: '城东校区 · 教室 03', phase: 'ongoing', attendance: 'recorded', attendanceCount: 7, total: 10 },
  { time: '14:00–14:45', className: '创意手工 · A 班', room: '城西校区 · 教室 04', phase: 'upcoming', attendance: 'pending', attendanceCount: 0, total: 10 },
] as const;

const reportPreviews = ['运营日报', '校区报表', '招生转化', '课消收入'];
const workbenchDate = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
const courseStatuses = { finished: '已上课', ongoing: '上课中', upcoming: '待上课' };
// 状态标签和课表同一套说法：已点名 → 已上课（中性），其余（含超时未点名）→ 未上课（品牌色）。
const attendanceLabels: Record<AttendanceStatus, string> = { recorded: '已上课', overdue: '未上课', pending: '未上课' };
const attendanceTones: Record<AttendanceStatus, 'neutral' | 'brand'> = { recorded: 'neutral', overdue: 'brand', pending: 'brand' };

export function TeacherWorkbench({ onOpenEntry, onOpenCharge, onOpenSchedule, onOpenTodayCourses, onOpenMyRollCall, onOpenPendingRollCall, onOpenCourseDetail, onOpenCourseRollCall, courses = fallbackCourses, onOpenOrders, onOpenFollowUp, onOpenApproval, onOpenReport, reportRef, showReport }: {
  onOpenEntry: () => void; onOpenCharge: () => void; onOpenSchedule: () => void; onOpenTodayCourses: () => void; onOpenMyRollCall: () => void; onOpenPendingRollCall?: () => void; onOpenCourseDetail?: (course: WorkbenchCourse) => void; onOpenCourseRollCall: (course: WorkbenchCourse) => void; courses?: readonly WorkbenchCourse[]; onOpenOrders: () => void; onOpenFollowUp: () => void; onOpenApproval: () => void; onOpenReport: () => void; reportRef: RefObject<HTMLButtonElement | null>; showReport: boolean;
}) {
  const now = new Date();

  const assets = `${import.meta.env.BASE_URL}pages/teacher-app/v1/home/`;
  return <div className="home-page home-content teacher-workbench">
    <div className="workbench-intro" data-report-hidden={!showReport || undefined}>
      <header className="workbench-greeting">
        <div className="workbench-greeting-copy">
          <h2>Hi 上午好，李老师</h2>
          <p>{workbenchDate.format(now)}</p>
        </div>
      </header>
      <img className="workbench-portrait" src={`${assets}guanzai.png`} width="126" height="135" alt="" />
      {showReport && <section className="workbench-report" aria-label="经营数据专区">
        <img className="workbench-report-background" src={`${assets}report-card.svg`} alt="" />
        <h2><img className="workbench-report-title" src={`${assets}report-title.png`} width="115" height="22" alt="经营数据专区" /></h2>
        <div className="workbench-report-row">
          <div className="workbench-report-options" aria-hidden="true">
            <div className="workbench-report-track">
              {[0, 1].map(copy => <div className="workbench-report-tags" key={copy}>
                {reportPreviews.map(label => <span key={label}>{label}</span>)}
              </div>)}
            </div>
          </div>
          <Button ref={reportRef} className="workbench-report-view touch-target" variant="primary" onClick={onOpenReport} aria-label="查看经营数据专区">查看</Button>
        </div>
      </section>}
    </div>

    <WorkbenchTodoCard onOpenEntry={onOpenEntry} onOpenFollowUp={onOpenFollowUp} onOpenApproval={onOpenApproval} onOpenPendingRollCall={onOpenPendingRollCall} courses={courses} />

    <section className="home-card" aria-labelledby="workbench-features">
      <div className="home-card-heading">
        <h2 id="workbench-features">常用功能</h2>
        <Button className="workbench-heading-action" variant="text" onClick={onOpenEntry}>编辑<Icon name="right" size="base" /></Button>
      </div>
      <div className="home-grid">
        {features.map(([label, tone, icon]) => <button key={label} type="button" className="home-entry" onClick={label === '收费' ? onOpenCharge : label === '课表' ? onOpenSchedule : label === '订单' ? onOpenOrders : onOpenEntry}>
          <span className="workbench-feature-icon" data-tone={tone}><Icon name={icon} size="lg" /></span>
          <span>{label}</span>
        </button>)}
      </div>
    </section>

    <WorkbenchTodayCard onOpenSchedule={onOpenTodayCourses} onOpenEntry={onOpenEntry} onOpenMyRollCall={onOpenMyRollCall} onOpenCourseDetail={onOpenCourseDetail} onOpenCourseRollCall={onOpenCourseRollCall} courses={courses} />
  </div>;
}

export function WorkbenchTodoCard({ onOpenEntry, onOpenFollowUp, onOpenApproval, onOpenPendingRollCall = onOpenEntry, courses = fallbackCourses }: {
  onOpenEntry: () => void;
  courses?: readonly WorkbenchCourse[];
  onOpenFollowUp: () => void;
  onOpenApproval: () => void;
  onOpenPendingRollCall?: () => void;
}) {
  // 与「今日上课」同源：今天没点名的课节数。
  const needsAttendance = courses.filter(course => course.attendance !== 'recorded');
  const tasks = [
    ['待点名', needsAttendance.length, onOpenPendingRollCall, '今天，未点名的排课数。'],
    ['待审批', 1, onOpenApproval, '截至今天，未处理的审批单。'],
    ['待跟进', 4, onOpenFollowUp, '截至今天，未跟进的意向客户数。'],
    ['待点评', 3, onOpenEntry, '近三天，未点评的上课记录数。'],
  ] as const;

  return <section className="home-card" aria-labelledby="workbench-tasks">
    <div className="home-card-heading home-todo-heading">
      <h2 id="workbench-tasks">我的待办</h2>
      <Popover
        appearance="dark"
        placement="bottom"
        trigger={<Button className="workbench-todo-help" variant="text" aria-label="待办说明">
          <Icon name="question-circle" size="sm" />
        </Button>}
        content={<ul className="workbench-todo-definitions">
          {tasks.map(([label, , , description]) => <li key={label}><strong>{label}：</strong>{description}</li>)}
        </ul>}
      />
    </div>
    <div className="home-todos">
      {tasks.map(([label, count, onOpen]) => <button key={label} type="button" onClick={onOpen}>
        <strong>{count}</strong><span>{label}</span>
      </button>)}
    </div>
  </section>;
}

export function WorkbenchCourseSummary({ total, recorded }: { total: number; recorded: number }) {
  const pending = total - recorded;

  return <span className="v3-todo-stats-summary">
    <span className="v3-todo-stats-item">课程 <strong>{total}</strong></span>
    <span className="v3-todo-stats-sep" aria-hidden="true">·</span>
    <span className="v3-todo-stats-item">已点名 <strong>{recorded}</strong></span>
    <span className="v3-todo-stats-sep" aria-hidden="true">·</span>
    <span className="v3-todo-stats-item">待点名 <strong className={pending > 0 ? 'is-warning' : undefined}>{pending}</strong></span>
  </span>;
}

export function WorkbenchTodayCard({ onOpenEntry, onOpenMyRollCall, onOpenSchedule, onOpenCourseDetail, onOpenCourseRollCall, courses = fallbackCourses }: {
  onOpenEntry: () => void;
  onOpenMyRollCall: () => void;
  onOpenSchedule?: () => void;
  onOpenCourseDetail?: (course: WorkbenchCourse) => void;
  onOpenCourseRollCall?: (course: WorkbenchCourse) => void;
  courses?: readonly WorkbenchCourse[];
}) {
  return <section className="home-card" aria-labelledby="workbench-courses">
    <div className="home-card-heading">
      <h2 id="workbench-courses">今日上课</h2>
      <Button className="workbench-heading-action workbench-course-count" variant="text" onClick={onOpenSchedule ?? onOpenMyRollCall}>
        共 {courses.length} 节课
        <Icon name="right" size="base" />
      </Button>
    </div>
    <ul className="home-lessons workbench-course-list">
      {courses.map(course => {
        const { time, className, room, phase, attendance, attendanceCount, total } = course;
        const status = courseStatuses[phase];
        const [start, end] = time.split('–');
        const detailCourse: WorkbenchCourse = course;
        return <li className="workbench-course" data-phase={phase} data-attendance={attendance} key={time}>
          <div className="workbench-course-meta">
            <span className="app-course-dot" data-past={start < workbenchPreviewTime} aria-hidden="true" />
            <div className="workbench-course-time"><strong>{time}</strong><Tag size="sm" tone="neutral">{courseDurationMinutes(start, end)}分钟</Tag><span className="sr-only">{status}</span></div>
          </div>
          <div className="workbench-course-body">
            <span className="workbench-course-connector" aria-hidden="true" />
            <div
              className="workbench-course-detail"
              role={onOpenCourseDetail ? 'button' : undefined}
              tabIndex={onOpenCourseDetail ? 0 : undefined}
              onClick={onOpenCourseDetail ? () => onOpenCourseDetail(detailCourse) : undefined}
              onKeyDown={onOpenCourseDetail ? event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onOpenCourseDetail(detailCourse);
                }
              } : undefined}
            >
              <div>
                <div className="workbench-course-title-row">
                  <p className="workbench-course-name">{className}</p>
                  <Tag size="sm" className="workbench-status-tag" tone={attendanceTones[attendance]}>
                    {attendanceLabels[attendance]}
                  </Tag>
                </div>
                <p className="workbench-course-description">
                  <span>{room}</span>
                </p>
              </div>
              <div className="workbench-course-footer">
                <div className="workbench-course-attendance">
                  <span className="workbench-attendance-count">出勤：<strong>{attendanceCount}/{total}</strong></span>
                </div>
                {attendance === 'recorded' ? (
                  onOpenCourseDetail && <Icon name="right" size="sm" className="workbench-course-detail-arrow" />
                ) : (
                  <Button variant="primary" size="sm" className="workbench-course-action touch-target" onClick={event => {
                    event.stopPropagation();
                    if (onOpenCourseRollCall) onOpenCourseRollCall(detailCourse);
                    else onOpenEntry();
                  }}>
                    点名
                  </Button>
                )}
              </div>
            </div>
          </div>
        </li>;
      })}
    </ul>
  </section>;
}
