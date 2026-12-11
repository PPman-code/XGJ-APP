import { Icon } from '../../../components/ui/Icon';
import './class-detail.css';

/** 班级的几项明细：谁带、在哪个校区、上什么课、多少人。选择班级的列表行和排课表单里的班级卡片共用。 */
export type ClassDetail = {
  /** 任课老师，一个班就一位。 */
  teacher?: string;
  /** 校区显示名。 */
  campus?: string;
  course?: string;
  /** 在读人数与容量：有容量时显示「3/20」，没设上限只报「9 人」。 */
  enrolled?: number;
  capacity?: number;
};

/**
 * 班级明细，固定两行：第一行所属课程（书本图标）与人数，人数右对齐落在行尾；
 * 第二行任课老师、校区各带图标并排（中间不用点号）。
 * 传了 `onSwitchCourse` 课程名就变成可点的下拉，右侧多一个箭头；颜色与不可切换时一致，只靠箭头区分。
 */
export function ClassDetailLines({
  teacher, campus, course, enrolled, capacity, onSwitchCourse, courseExpanded = false,
}: ClassDetail & { onSwitchCourse?: () => void; courseExpanded?: boolean }) {
  const count = enrolled == null
    ? ''
    : capacity && capacity > 0 ? `${enrolled}/${capacity}` : `${enrolled} 人`;
  return <>
    {(course || count) && <span className="class-detail-foot">
      {course && (onSwitchCourse
        ? <button
          type="button"
          className="class-detail-course"
          data-switchable="true"
          aria-label={`切换课程：当前 ${course}`}
          aria-haspopup="dialog"
          aria-expanded={courseExpanded}
          onClick={onSwitchCourse}
        >
          <Icon name="course-book" size="sm" />
          <span>{course}</span>
          <Icon name="down" size="sm" />
        </button>
        : <span className="class-detail-course">
          <Icon name="course-book" size="sm" />
          <span>{course}</span>
        </span>)}
      {count && <span className="class-detail-count">{count}</span>}
    </span>}
    {(teacher || campus) && <span className="class-detail-meta">
      {teacher && <span className="class-detail-item"><Icon name="user" size="sm" /><span>{teacher}</span></span>}
      {campus && <span className="class-detail-item"><Icon name="location" size="sm" /><span>{campus}</span></span>}
    </span>}
  </>;
}
