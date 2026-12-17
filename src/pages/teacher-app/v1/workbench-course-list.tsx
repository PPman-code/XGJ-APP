import { Button } from '../../../components/ui/Button';
import { Tag } from '../../../components/ui/Tag';
import { type AttendanceStatus } from './CourseAttendanceStatus';
import { courseDurationMinutes } from './course-time';
import { type WorkbenchCourse } from './workbench-courses';
import './home-page.css';
import './teacher-workbench.css';

const courseStatuses = { finished: '已上课', ongoing: '上课中', upcoming: '待上课' };
// 状态标签和课表同一套说法：已点名 → 已上课（中性），其余（含超时未点名）→ 未上课（品牌色）。
const attendanceLabels: Record<AttendanceStatus, string> = { recorded: '已上课', overdue: '未上课', pending: '未上课' };
const attendanceTones: Record<AttendanceStatus, 'neutral' | 'brand'> = { recorded: 'neutral', overdue: 'brand', pending: 'brand' };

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
              {/* 按钮和点名课表卡片一致：未上课是品牌实色「点名」，已上课（已点名）是中性描边「修改点名」。 */}
              <Button variant={attendance === 'recorded' ? 'secondary' : 'primary'} size="sm" className="workbench-course-action touch-target" onClick={onRollCall}>
                {attendance === 'recorded' ? '修改点名' : '点名'}
              </Button>
            </div>
          </div>
        </div>
      </li>;
    })}
  </ul>;
}
