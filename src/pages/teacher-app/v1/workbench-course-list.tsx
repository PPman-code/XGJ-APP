import { Button } from '../../../components/ui/Button';
import { Tag } from '../../../components/ui/Tag';
import { type AttendanceStatus } from './CourseAttendanceStatus';
import { courseDurationMinutes } from './course-time';
import { type WorkbenchCourse } from './workbench-courses';
import './home-page.css';
import './teacher-workbench.css';

const courseStatuses = { finished: '已上课', ongoing: '上课中', upcoming: '待上课' };
const attendanceLabels: Record<AttendanceStatus, string> = { recorded: '已点名', overdue: '超时未点名', pending: '未点名' };

export function WorkbenchCourseList({ items, onRollCall, showTimeline = true }: {
  items: readonly WorkbenchCourse[];
  onRollCall: () => void;
  showTimeline?: boolean;
}) {
  return <ul className="home-lessons workbench-course-list">
    {items.map(({ time, className, room, phase, attendance, attendanceCount, total }) => {
      const status = courseStatuses[phase];
      const [start, end] = time.split('–');
      return <li className="workbench-course" data-phase={showTimeline ? phase : undefined} data-attendance={attendance} key={`${time}-${className}`}>
        <div className="workbench-course-meta">
          {showTimeline && <span className="app-course-dot" aria-hidden="true" />}
          <div className="workbench-course-time"><strong>{time}</strong><Tag size="sm" tone="neutral">{courseDurationMinutes(start, end)}分钟</Tag>{showTimeline && <span className="sr-only">{status}</span>}</div>
        </div>
        <div className="workbench-course-body">
          {showTimeline && <span className="workbench-course-connector" aria-hidden="true" />}
          <div className="workbench-course-detail">
            <div>
              <div className="workbench-course-title-row">
                <p className="workbench-course-name">{className}</p>
                {showTimeline && (
                  <Tag size="sm" className="workbench-status-tag" tone={attendance === 'recorded' ? 'success' : attendance === 'overdue' ? 'danger' : 'warning'}>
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
              <Button variant="soft" size="sm" className="workbench-course-action touch-target" onClick={onRollCall}>点名</Button>
            </div>
          </div>
        </div>
      </li>;
    })}
  </ul>;
}
