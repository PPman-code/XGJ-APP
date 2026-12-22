import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';
import { type AttendanceStatus } from './CourseAttendanceStatus';
import { courseDurationMinutes, workbenchPreviewTime } from './course-time';
import { type WorkbenchCourse } from './workbench-courses';
import './home-page.css';
import './teacher-workbench.css';

const courseStatuses = { finished: '已上课', ongoing: '上课中', upcoming: '待上课' };
// 状态标签和课表同一套说法：已点名 → 已上课（中性），其余（含超时未点名）→ 未上课（品牌色）。
const attendanceLabels: Record<AttendanceStatus, string> = { recorded: '已上课', overdue: '未上课', pending: '未上课' };
const attendanceTones: Record<AttendanceStatus, 'neutral' | 'brand'> = { recorded: 'neutral', overdue: 'brand', pending: 'brand' };

export function WorkbenchCourseList({ items, onRollCall, onOpenCourse, showTimeline = true }: {
  items: readonly WorkbenchCourse[];
  onRollCall: (course: WorkbenchCourse) => void;
  onOpenCourse?: (course: WorkbenchCourse) => void;
  showTimeline?: boolean;
}) {
  return <ul className="home-lessons workbench-course-list">
    {items.map(course => {
      const { time, className, room, phase, attendance, attendanceCount, total } = course;
      const status = courseStatuses[phase];
      const [start, end] = time.split('–');
      return <li className="workbench-course" data-phase={showTimeline ? phase : undefined} data-attendance={attendance} key={`${time}-${className}`}>
        <div className="workbench-course-meta">
          {showTimeline && <span className="app-course-dot" data-past={start < workbenchPreviewTime} aria-hidden="true" />}
          <div className="workbench-course-time"><strong>{time}</strong><Tag size="sm" tone="neutral">{courseDurationMinutes(start, end)}分钟</Tag>{showTimeline && <span className="sr-only">{status}</span>}</div>
        </div>
        <div className="workbench-course-body">
          {showTimeline && <span className="workbench-course-connector" aria-hidden="true" />}
          <div
            className="workbench-course-detail"
            role={onOpenCourse ? 'button' : undefined}
            tabIndex={onOpenCourse ? 0 : undefined}
            onClick={onOpenCourse ? () => onOpenCourse(course) : undefined}
            onKeyDown={onOpenCourse ? event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onOpenCourse(course);
              }
            } : undefined}
          >
            <div>
              <div className="workbench-course-title-row">
                <p className="workbench-course-name">{className}</p>
                {showTimeline && (
                  <Tag size="sm" className="workbench-status-tag" tone={attendanceTones[attendance]}>
                    {attendanceLabels[attendance]}
                  </Tag>
                )}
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
                onOpenCourse && <Icon name="right" size="sm" className="workbench-course-detail-arrow" />
              ) : (
                <Button variant="primary" size="sm" className="workbench-course-action touch-target" onClick={event => {
                  event.stopPropagation();
                  onRollCall(course);
                }}>
                  点名
                </Button>
              )}
            </div>
          </div>
        </div>
      </li>;
    })}
  </ul>;
}
