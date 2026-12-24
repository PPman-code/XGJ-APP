import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { demoStudentProfileFields } from '../../../mocks/student-profile-fields';
import { EmptyState } from '../../../components/ui/EmptyState';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Calendar } from '../../../components/ui/Calendar';
import { FilterSheet } from '../../../components/ui/FilterPage';
import { FilterSectionChips, FilterSectionRow, FilterSectionRows } from '../../../components/ui/FilterSection';
import { Icon } from '../../../components/ui/Icon';
import { ListEnd } from '../../../components/ui/ListEnd';
import { SheetActions, SheetSelectionList } from '../../../components/ui/SheetContent';
import { Tabs, type TabItem } from '../../../components/ui/Tabs';
import { Tag } from '../../../components/ui/Tag';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { BusinessDataAira } from './BusinessData';
import { type AttendanceStatus } from './CourseAttendanceStatus';
import { courseDurationMinutes } from './course-time';
import { createSeedStudents, ENROLLMENT_CAMPUSES } from './enrollment/enrollment-model';
import { ScheduleDetailPage } from './ScheduleDetailPage';
import { ScheduleRollCallPage, type RollCallDraft, type RollCallLesson, type RollCallStudent } from './ScheduleRollCallPage';
import { StudentPickerPage } from './StudentPickerPage';
import { SlidePageStack } from './SlidePageStack';
import type { StudentLessonMark } from './student-statuses';
import './roll-call.css';

type CoursePhase = 'upcoming' | 'ongoing' | 'finished';
/** 点名课表的状态筛选：全部 / 未点名 / 已点名。首页「待点名」进来默认「未点名」。 */
export type RollCallStatusTab = 'all' | 'unrecorded' | 'recorded';
type CourseType = '集体班' | '一对一' | '一对多';

export type RollCallCourse = {
  id: string;
  start: string;
  end: string;
  title: string;
  courseType: CourseType;
  campus: string;
  room: string;
  online?: boolean;
  instructor: string;
  head: string;
  assistants: readonly string[];
  attended: number;
  total: number;
  phase: CoursePhase;
  attendance: AttendanceStatus;
  chargeUnit?: RollCallLesson['chargeUnit'];
  chapterTitle?: string;
  content?: string;
  note?: string;
  photos?: readonly string[];
  courseware?: string;
};

function lessonStatus(attendance: AttendanceStatus) {
  return attendance === 'recorded'
    ? { label: '已上课', tone: 'neutral' } as const
    : { label: '未上课', tone: 'brand' } as const;
}

const defaultDate = '2026-11-25';
const weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;

function formatAssistants(list: readonly string[], maxShow = 2) {
  if (list.length === 0) return '-';
  if (list.length <= maxShow) return list.join('、');
  return `${list.slice(0, maxShow).join('、')} 等${list.length}人`;
}

const sampleCourses: readonly RollCallCourse[] = [
  { id: 'c1', start: '08:30', end: '09:20', title: '少儿水彩 · A 班', courseType: '集体班', campus: '城东校区', room: '教室 01', instructor: '李老师', head: '周老师', assistants: ['王老师', '陈老师'], attended: 6, total: 6, phase: 'finished', attendance: 'recorded' },
  { id: 'c2', start: '09:40', end: '10:30', title: '阅读写作 · B 班', courseType: '集体班', campus: '城东校区', room: '教室 02', instructor: '王老师', head: '刘老师', assistants: ['周老师', '王老师', '陈老师'], attended: 0, total: 7, phase: 'finished', attendance: 'overdue' },
  { id: 'c3', start: '10:45', end: '11:40', title: '素描基础 · 1对3', courseType: '一对多', campus: '城东校区', room: '教室 03', instructor: '李老师', head: '周老师', assistants: ['王老师'], attended: 2, total: 3, phase: 'ongoing', attendance: 'recorded' },
  { id: 'c4', start: '13:00', end: '14:00', title: '创意手工 · A 班', courseType: '集体班', campus: '城西校区', room: '教室 04', instructor: '周老师', head: '刘老师', assistants: ['周老师'], attended: 0, total: 9, phase: 'ongoing', attendance: 'pending' },
  { id: 'c5', start: '14:00', end: '15:30', title: '语文提升 · 1对1', courseType: '一对一', campus: '城东校区', room: '教室 02', instructor: '李老师', head: '周老师', assistants: [], attended: 0, total: 1, phase: 'upcoming', attendance: 'pending' },
  { id: 'c6', chargeUnit: '次', start: '15:30', end: '16:30', title: '钢琴启蒙 · 1对1', courseType: '一对一', campus: '城东校区', room: '教室 05', instructor: '陈老师', head: '刘老师', assistants: [], attended: 1, total: 1, phase: 'finished', attendance: 'recorded' },
];

const teacherOptions = [
  { value: '__all__', label: '全部' },
  { value: '李老师', label: '李老师' },
  { value: '王老师', label: '王老师' },
  { value: '周老师', label: '周老师' },
  { value: '陈老师', label: '陈老师' },
];

const allCourseTypes: readonly CourseType[] = ['集体班', '一对一', '一对多'];
const courseTypeOptions = allCourseTypes.map(value => ({ value, label: value }));

function parseDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatIsoDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftIsoDate(iso: string, delta: number) {
  const date = parseDate(iso);
  date.setDate(date.getDate() + delta);
  return formatIsoDate(date);
}

function formatDateHeading(iso: string, separator = '/') {
  const date = parseDate(iso);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}${separator}${d} ${weekdayNames[date.getDay()]}`;
}

const extraStudentNames = ['宋雨', '赵悦', '何沐', '王磊', '徐畅', '张悦', '陈宇', '林夕'] as const;

export function RollCallPage({ preview, skipEnter = false, initialTeachers = [], initialDate = defaultDate, initialTab = 'all', onDateChange, coursesOnDate, markedDates, backLabel = '返回首页', onBack, onOpenAira, onOpenScheduleForm, onOpenCourseRollCall, onOpenCourseDetail, title = '上课点名', navTitle, dateBarLayout = 'stepper', scrollKey = 'roll-call', scrollTopRef, className, overlays, mockEmpty = false }: {
  preview?: boolean;
  skipEnter?: boolean;
  initialTeachers?: readonly string[];
  initialDate?: string;
  /** 状态筛选的初始页签，默认「全部」。 */
  initialTab?: RollCallStatusTab;
  onDateChange?: (date: string) => void;
  coursesOnDate?: (date: string) => readonly RollCallCourse[];
  /** 有课的日期（ISO）：日期选择日历上用品牌色圆点标出来。 */
  markedDates?: readonly string[];
  backLabel?: string;
  onBack: () => void;
  onOpenAira: () => void;
  onOpenScheduleForm?: (date: string) => void;
  onOpenCourseRollCall?: (course: RollCallCourse, date: string) => void;
  onOpenCourseDetail?: (course: RollCallCourse, date: string) => void;
  /** 嵌入课表「点名课表」场景时改标题与壳子配置。 */
  title?: string;
  navTitle?: ReactNode;
  dateBarLayout?: 'stepper' | 'schedule';
  scrollKey?: string;
  scrollTopRef?: { current: number };
  className?: string;
  /** 由宿主追加的弹层（如课表场景切换弹层）。 */
  overlays?: ReactNode;
  /** 预览开关：强制展示空状态。 */
  mockEmpty?: boolean;
}) {
  useEffect(() => {
    if (!preview || window.parent === window) return;
    window.parent.postMessage({ type: 'ssx-rollcall-list-context', active: true }, window.location.origin);
    return () => {
      window.parent.postMessage({ type: 'ssx-rollcall-list-context', active: false }, window.location.origin);
    };
  }, [preview]);
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const effectiveMockEmpty = mockEmpty || searchParams.get('rollCallEmpty') === '1';
  const seedStudents = useMemo(() => createSeedStudents(), []);
  const seedStudentsByName = useMemo(() => new Map(seedStudents.map(s => [s.name, s])), [seedStudents]);
  const [date, setLocalDate] = useState(initialDate);
  const [draftDate, setDraftDate] = useState(initialDate);
  const [tab, setTab] = useState<RollCallStatusTab>(initialTab);
  const [selectedTeachers, setSelectedTeachers] = useState<string[]>(() => [...initialTeachers]);
  const [draftTeachers, setDraftTeachers] = useState<string[]>(() => [...initialTeachers]);
  const [teacherPickerDraft, setTeacherPickerDraft] = useState<string[]>([]);
  const [teacherPickerOpen, setTeacherPickerOpen] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<CourseType[]>([...allCourseTypes]);
  const [draftTypes, setDraftTypes] = useState<CourseType[]>([...allCourseTypes]);
  const [dateOpen, setDateOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [detailCourseId, setDetailCourseId] = useState<string | null>(null);
  const [activeRollCall, setActiveRollCall] = useState<{ course: RollCallCourse; draft?: RollCallDraft } | null>(null);
  const [addingStudent, setAddingStudent] = useState(false);
  const [detailAdd, setDetailAdd] = useState<{ course: RollCallCourse; draft: RollCallDraft } | null>(null);
  const [courseDrafts, setCourseDrafts] = useState<Record<string, RollCallDraft>>({});
  // 排课详情 / 点名页里「修改排课」保存后的改动：没有上层课表状态时先记在这里。
  const [courseEdits, setCourseEdits] = useState<Record<string, Partial<RollCallCourse>>>({});
  const [courseAddedStudents, setCourseAddedStudents] = useState<Record<string, string[]>>({});
  const [courseTrialStudents, setCourseTrialStudents] = useState<Record<string, string[]>>({});
  const [courseRemovedStudents, setCourseRemovedStudents] = useState<Record<string, string[]>>({});
  const [courseStudentNotes, setCourseStudentNotes] = useState<Record<string, Record<string, string>>>({});
  const dateButtonRef = useRef<HTMLButtonElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

  function setDate(next: string) {
    setLocalDate(next);
    onDateChange?.(next);
  }

  const courseKey = (courseId: string, courseDate = date) => `${courseDate}:${courseId}`;
  function saveStudentNote(courseId: string, name: string, note: string) {
    const key = courseKey(courseId);
    setCourseStudentNotes(current => ({ ...current, [key]: { ...current[key], [name]: note } }));
  }

  function setStudentTrial(courseId: string, name: string, trial: boolean) {
    updateStudentTrial(courseId, name, trial);
    showToast({ message: trial ? `已将 ${name} 这节课设为试听` : `已取消 ${name} 这节课的试听` });
  }

  function updateStudentTrial(courseId: string, name: string, trial: boolean) {
    const key = courseKey(courseId);
    setCourseTrialStudents(current => {
      const trials = current[key] ?? [];
      if (trials.includes(name) === trial) return current;
      return { ...current, [key]: trial ? [...trials, name] : trials.filter(student => student !== name) };
    });
  }

  function removeStudent(courseId: string, name: string) {
    const key = courseKey(courseId);
    setCourseRemovedStudents(current => ({ ...current, [key]: [...(current[key] ?? []), name] }));
    updateStudentTrial(courseId, name, false);
  }

  const getCourseStudents = useMemo(() => {
    return (course: RollCallCourse, courseDate = date): RollCallStudent[] => {
      const key = `${courseDate}:${course.id}`;
      const removed = new Set(courseRemovedStudents[key] ?? []);
      const added = courseAddedStudents[key] ?? [];
      const baseNames: string[] = [];
      for (const s of seedStudents) {
        if (baseNames.length >= course.total) break;
        baseNames.push(s.name);
      }
      for (const extra of extraStudentNames) {
        if (baseNames.length >= course.total) break;
        if (!baseNames.includes(extra)) baseNames.push(extra);
      }
      const addedSet = new Set(added);
      const trialSet = new Set(courseTrialStudents[key]);
      const allNames = [...baseNames.filter(name => !removed.has(name)), ...added.filter(name => !baseNames.includes(name) && !removed.has(name))];
      return allNames
        .map(name => {
          const matched = seedStudentsByName.get(name);
          let tag: StudentLessonMark | undefined;
          if (trialSet.has(name)) tag = addedSet.has(name) ? ['临加', '试听'] : '试听';
          else if (addedSet.has(name)) tag = '临加';
          return {
            name,
            ...demoStudentProfileFields[name],
            tag,
            // 演示：模拟一位拍照打卡的学员，名字旁展示打卡标记。
            photoCheckin: name === '陈小宇',
            photo: matched?.avatar,
            phone: matched?.phone,
            note: courseStudentNotes[key]?.[name],
            absenceCount: 0,
          };
        })
        .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
    };
  }, [courseAddedStudents, courseRemovedStudents, courseStudentNotes, courseTrialStudents, date, seedStudents, seedStudentsByName]);

  const dayCourses = useMemo(() => {
    if (effectiveMockEmpty) return [];
    const base = coursesOnDate?.(date) ?? (date === defaultDate ? sampleCourses : sampleCourses.slice(0, 4).map((item, idx) => (
      idx === 0 ? { ...item, phase: 'finished' as const, attendance: 'recorded' as const, attended: item.total } :
      idx === 1 ? { ...item, phase: 'finished' as const, attendance: 'overdue' as const } : item
    )));
    return base
      .map(item => {
        const key = `${date}:${item.id}`;
        const edited = courseEdits[item.id];
        if (edited) item = { ...item, ...edited };
        const draft = courseDrafts[key];
        const removedCount = (courseRemovedStudents[key] ?? []).length;
        const addedCount = (courseAddedStudents[key] ?? []).length;
        const total = Math.max(0, item.total - removedCount + addedCount);
        if (!draft) return total === item.total ? item : { ...item, total };
        return {
          ...item,
          total,
          attended: draft.present.length,
          phase: 'finished' as const,
          attendance: 'recorded' as const,
        };
      })
      .filter(item => {
        if (selectedTeachers.length > 0 && !selectedTeachers.includes(item.instructor)) return false;
        if (selectedTypes.length > 0 && !selectedTypes.includes(item.courseType)) return false;
        return true;
      });
  }, [courseAddedStudents, courseDrafts, courseEdits, courseRemovedStudents, coursesOnDate, date, effectiveMockEmpty, selectedTeachers, selectedTypes]);

  const unrecordedCount = dayCourses.filter(item => item.attendance !== 'recorded').length;
  const recordedCount = dayCourses.filter(item => item.attendance === 'recorded').length;
  const visibleCourses = tab === 'all' ? dayCourses
    : tab === 'unrecorded' ? dayCourses.filter(item => item.attendance !== 'recorded')
    : dayCourses.filter(item => item.attendance === 'recorded');

  const tabItems: readonly TabItem<RollCallStatusTab>[] = [
    { value: 'all', label: `全部 ${dayCourses.length}`, id: 'roll-call-tab-all', panelId: 'roll-call-panel' },
    { value: 'unrecorded', label: `未点名 ${unrecordedCount}`, id: 'roll-call-tab-unrecorded', panelId: 'roll-call-panel' },
    { value: 'recorded', label: `已点名 ${recordedCount}`, id: 'roll-call-tab-recorded', panelId: 'roll-call-panel' },
  ];

  const hasActiveFilter = selectedTeachers.length > 0 || selectedTypes.length < allCourseTypes.length;

  function openFilter() {
    setDraftTeachers(selectedTeachers);
    setDraftTypes(selectedTypes);
    setFilterOpen(true);
  }

  function resetAllFilters() {
    setSelectedTeachers([]);
    setSelectedTypes([...allCourseTypes]);
  }

  function renderAddStudentPicker(course: RollCallCourse, finish: (names?: readonly string[]) => void) {
    const currentStudents = getCourseStudents(course, date);
    const currentNames = new Set(currentStudents.map(s => s.name));
    const campusId = ENROLLMENT_CAMPUSES.find(c => c.label === course.campus)?.id ?? 'east';
    const pickerStudents = seedStudents.filter(s => !currentNames.has(s.name));
    return <StudentPickerPage
      preview={preview}
      title="添加学员"
      multiple
      students={pickerStudents}
      defaultCampus={campusId}
      confirmLabel="确定"
      onSelect={() => {}}
      onConfirmMultiple={selected => {
        const key = courseKey(course.id);
        const addedNames = selected.map(s => s.name);
        setCourseAddedStudents(prev => ({
          ...prev,
          [key]: [...(prev[key] ?? []), ...addedNames.filter(n => !(prev[key] ?? []).includes(n))],
        }));
        setCourseRemovedStudents(prev => ({
          ...prev,
          [key]: (prev[key] ?? []).filter(n => !addedNames.includes(n)),
        }));
        finish(addedNames);
      }}
      onBack={() => finish()}
    />;
  }

  const usesScheduleDateBar = dateBarLayout === 'schedule';
  const dateTrigger = <Button ref={dateButtonRef} variant="text"
    className={usesScheduleDateBar ? 'schedule-period-trigger' : 'roll-call-date-trigger'}
    aria-haspopup="dialog" aria-expanded={dateOpen} onClick={() => { setDraftDate(date); setDateOpen(true); }}>
    <span>{formatDateHeading(date, usesScheduleDateBar ? '-' : '/')}</span>
  </Button>;

  // 点名课表列表页：下面详情 / 点名页都叠在它上面，返回时它一直在原地不动。
  const listPage = <AppPage title={title} preview={preview} skipEnter={skipEnter} backIcon="left" backLabel={backLabel} onBack={onBack}
    navTitle={navTitle}
    scrollKey={scrollKey}
    scrollTopRef={scrollTopRef}
    className={className}
    actions={<>
      <button type="button" className="app-page-icon-button" aria-label="快速排课"
        onClick={() => (onOpenScheduleForm ? onOpenScheduleForm(date) : showToast({ message: '快速排课暂未接入' }))}>
        <Icon name="plus-circle" />
      </button>
      <button ref={filterButtonRef} type="button" className="app-page-icon-button roll-call-filter-btn"
        data-active={hasActiveFilter || undefined} aria-label="筛选上课点名" aria-haspopup="dialog" onClick={openFilter}>
        <Icon name="list-filter" />
        {hasActiveFilter && <span className="roll-call-active-dot" />}
      </button>
    </>}
    footer={<BusinessDataAira onOpen={onOpenAira} />}>
    <div className="roll-call-sticky">
      <div className="roll-call-date-bar roll-call-date-bar--stepper">
        <div className="roll-call-date-group">
          <button type="button" className="icon-button touch-target roll-call-date-arrow" aria-label="前一天" onClick={() => setDate(shiftIsoDate(date, -1))}>
            <Icon name="left" size="sm" />
          </button>
          {dateTrigger}
          <button type="button" className="icon-button touch-target roll-call-date-arrow" aria-label="后一天" onClick={() => setDate(shiftIsoDate(date, 1))}>
            <Icon name="right" size="sm" />
          </button>
        </div>
        <div className="roll-call-tools">
          {date !== defaultDate && (
            <Button variant="soft" size="sm"
              className={`${usesScheduleDateBar ? 'schedule-today-btn' : 'roll-call-today-btn'} touch-target`}
              aria-label="回到今天" onClick={() => {
                setDate(defaultDate);
                dateButtonRef.current?.focus();
              }}>今</Button>
          )}
        </div>
      </div>
      <Tabs className="roll-call-tabs" label="课程状态" size="secondary" items={tabItems} value={tab} onValueChange={setTab} />
    </div>

    <div id="roll-call-panel" role="tabpanel" className="roll-call-list-wrap">
      {visibleCourses.length === 0 ? <EmptyState className="roll-call-empty" message="当前条件下暂无课程"
        action={hasActiveFilter && <Button variant="soft" size="sm" onClick={resetAllFilters}>重置筛选</Button>} /> : <>
        <ul className="roll-call-list" aria-label="上课点名课程列表">
          {visibleCourses.map(course => <li key={course.id} className="roll-call-card" data-phase={course.phase} data-attendance={course.attendance}>
            <div
              className="roll-call-course-detail"
              role="button"
              tabIndex={0}
              onClick={() => {
                if (onOpenCourseDetail) onOpenCourseDetail(course, date);
                else setDetailCourseId(course.id);
              }}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  if (onOpenCourseDetail) onOpenCourseDetail(course, date);
                  else setDetailCourseId(course.id);
                }
              }}
            >
              <span className="roll-call-course-timing">
                <time className="roll-call-course-start" dateTime={course.start}>{course.start}</time>
                <time className="roll-call-course-end" dateTime={course.end}>{course.end}</time>
              </span>
              <div className="roll-call-course-main">
                <div className="roll-call-course-info">
                  <p className="roll-call-course-name">{course.title}</p>
                  <Tag size="sm" className="roll-call-status-tag" tone={lessonStatus(course.attendance).tone}>
                    {lessonStatus(course.attendance).label}
                  </Tag>
                  <p className="roll-call-course-desc">
                    <Icon name="location" size="sm" />
                    <span>{course.campus} · {course.room}</span>
                  </p>
                  <p className="roll-call-course-desc">
                    <Icon name="user" size="sm" />
                    <span>
                      {[course.instructor, course.head, course.assistants.length > 0 ? formatAssistants(course.assistants) : ''].filter(Boolean).join(' · ') || '-'}
                    </span>
                  </p>
                  {/* 未点名项（有点名按钮）的时长放到页脚按钮左侧，出勤计数挪到校区行右侧。 */}
                  {course.attendance === 'recorded' && (
                    <p className="roll-call-course-duration">
                      <span>{courseDurationMinutes(course.start, course.end)} 分钟</span>
                    </p>
                  )}
                  <span className="roll-call-recorded-count">{course.attended}/{course.total}</span>
                </div>
                {course.attendance !== 'recorded' && (
                  <div className="roll-call-card-footer">
                    <p className="roll-call-course-duration">
                      <span>{courseDurationMinutes(course.start, course.end)} 分钟</span>
                    </p>
                    <div className="roll-call-card-actions" onClick={e => e.stopPropagation()}>
                      {/* 二维码与「修改点名」用中性描边按钮（白底灰框），「点名」保持主色实色按钮；
                          点名 / 修改点名共用宽度样式，状态切换时按钮不跳宽。 */}
                      <Button variant="secondary" size="sm" iconOnly icon="qrcode" className="roll-call-qr-btn"
                        aria-label={`${course.title} 点名二维码`}
                        onClick={() => showToast({ message: '点名二维码暂未接入' })} />
                      <Button variant="primary" size="sm" className="roll-call-action-btn"
                        onClick={() => {
                          if (onOpenCourseRollCall) onOpenCourseRollCall(course, date);
                          else setActiveRollCall({ course, draft: courseDrafts[courseKey(course.id)] });
                        }}>
                        点名
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </li>)}
        </ul>
        <ListEnd />
      </>}
    </div>

    <Calendar open={dateOpen} onOpenChange={setDateOpen} title="选择上课日期"
      value={usesScheduleDateBar ? date : draftDate}
      onChange={usesScheduleDateBar ? setDate : setDraftDate}
      confirmOnSelect={usesScheduleDateBar}
      markedDates={markedDates}
      onConfirm={() => setDate(draftDate)} minDate="2026-01-01" maxDate="2026-12-31" today={defaultDate} />

    <FilterSheet open={filterOpen} onOpenChange={setFilterOpen} title="筛选条件" finalFocus={filterButtonRef}
      onReset={() => { resetAllFilters(); setFilterOpen(false); }}
      onConfirm={() => { setSelectedTeachers(draftTeachers); setSelectedTypes(draftTypes); setFilterOpen(false); }}>
      <div className="sheet-filter-plain roll-call-filter-body">
        <FilterSectionRows label="任课老师筛选" flush>
          <FilterSectionRow
            label="任课老师"
            summary={draftTeachers.length > 1 ? `已选 ${draftTeachers.length} 位老师` : draftTeachers[0]}
            placeholder="全部"
            onClick={() => {
              setTeacherPickerDraft(draftTeachers);
              setTeacherPickerOpen(true);
            }}
          />
        </FilterSectionRows>
        <FilterSectionChips
          label="课程类型"
          options={courseTypeOptions}
          value={draftTypes}
          onToggle={value => {
            const type = value as CourseType;
            setDraftTypes(prev => {
              if (prev.includes(type)) {
                return prev.length > 1 ? prev.filter(item => item !== type) : prev;
              }
              return [...prev, type];
            });
          }}
        />
      </div>
    </FilterSheet>

    <BottomSheet
      open={teacherPickerOpen}
      onOpenChange={setTeacherPickerOpen}
      title="选择任课老师"
      footer={
        <SheetActions
          secondary={{ label: '取消', onClick: () => setTeacherPickerOpen(false) }}
          primary={{
            label: '确定',
            onClick: () => {
              setDraftTeachers(teacherPickerDraft);
              setTeacherPickerOpen(false);
            },
          }}
        />
      }
    >
      <SheetSelectionList
        multiple
        label="任课老师选项"
        options={teacherOptions}
        value={teacherPickerDraft.length > 0 ? teacherPickerDraft : ['__all__']}
        onToggle={value =>
          setTeacherPickerDraft(prev =>
            value === '__all__' ? [] : prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value],
          )
        }
      />
    </BottomSheet>

    {overlays}
  </AppPage>;

  const rollCallPage = activeRollCall ? (() => {
    const { course, draft } = activeRollCall;
    const students = getCourseStudents(course, date);
    const savedDraft = courseDrafts[courseKey(course.id)];
    const initialDraft: RollCallDraft = draft ?? savedDraft ?? {
      present: course.attendance === 'recorded' ? students.slice(0, course.attended).map(s => s.name) : [],
    };
    return <ScheduleRollCallPage
      preview={preview}
      isEditing={course.attendance === 'recorded'}
      initialDraft={initialDraft}
      lesson={{
        title: course.title,
        course: course.title.split(' · ')[0] || course.title,
        chargeUnit: course.chargeUnit,
        date,
        start: course.start,
        end: course.end,
        campus: course.campus,
        room: course.room,
        instructor: course.instructor,
        head: course.head,
        assistants: course.assistants,
        chapterTitle: course.chapterTitle,
        content: course.content,
        note: course.note,
        photos: course.photos,
        courseware: course.courseware,
        students,
      }}
      onUpdateLesson={patch => {
        setCourseEdits(current => ({
          ...current,
          [course.id]: {
            ...current[course.id],
            instructor: patch.instructor,
            assistants: [...patch.assistants],
            room: patch.room ?? course.room,
            date: patch.date,
            start: patch.start,
            end: patch.end,
            chapterTitle: patch.chapterTitle,
            content: patch.content,
            courseware: patch.courseware,
            note: patch.note,
            photos: [...patch.photos],
          },
        }));
      }}
      onBack={() => setActiveRollCall(null)}
      onConfirm={nextDraft => {
        setCourseDrafts(prev => ({ ...prev, [courseKey(course.id)]: nextDraft }));
        setActiveRollCall(null);
      }}
      onRemoveStudent={name => removeStudent(course.id, name)}
      onSetTrial={(name, trial) => setStudentTrial(course.id, name, trial)}
      onSaveStudentNote={(name, note) => saveStudentNote(course.id, name, note)}
      onAddStudent={() => setAddingStudent(true)}
      renderAddStudentOverlay={addingStudent ? markPresent => renderAddStudentPicker(course, added => {
        if (added) markPresent(added);
        setAddingStudent(false);
      }) : undefined}
    />;
  })() : null;

  // 排课详情整页：从点名页点课卡片进入，返回时回到点名页。
  // 点名页从详情上方滑入时详情留在底下不动，返回时点名层卸掉，详情也不重新播放进入动画。
  const standaloneDetailPage = (() => {
    if (onOpenCourseDetail) return null;
    const detailCourse = dayCourses.find(c => c.id === detailCourseId) ?? null;
    if (detailCourse) {
      const detailStudents = getCourseStudents(detailCourse, date);
      const savedDraft = courseDrafts[courseKey(detailCourse.id)];
      const presentSet = new Set(
        savedDraft
          ? savedDraft.present
          : detailCourse.attendance === 'recorded'
            ? detailStudents.slice(0, detailCourse.attended).map(s => s.name)
            : [],
      );
      return (
        <ScheduleDetailPage
          preview={preview}
          course={{
            id: detailCourse.id,
            title: detailCourse.title,
            phase: detailCourse.attendance === 'recorded' ? 'finished' : detailCourse.phase === 'ongoing' ? 'ongoing' : 'upcoming',
            phaseLabel: lessonStatus(detailCourse.attendance).label,
            phaseTone: lessonStatus(detailCourse.attendance).tone,
            date,
            dateLabel: formatDateHeading(date),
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
          students={detailStudents.map(s => ({
            ...s,
            present: presentSet.has(s.name),
            chargeUnits: savedDraft?.chargeUnits?.[s.name] ?? (presentSet.has(s.name) ? 1 : 0),
          }))}
          onClose={() => setDetailCourseId(null)}
          onRollCall={() => {
            // 返回时要回到这一节的排课详情，别把详情状态清掉。
            if (onOpenCourseRollCall) onOpenCourseRollCall(detailCourse, date);
            else setActiveRollCall({ course: detailCourse, draft: courseDrafts[courseKey(detailCourse.id)] });
          }}
          onAddStudent={() => {
            setDetailCourseId(null);
            setDetailAdd({
              course: detailCourse,
              draft: courseDrafts[courseKey(detailCourse.id)] ?? {
                present: detailCourse.attendance === 'recorded' ? detailStudents.slice(0, detailCourse.attended).map(s => s.name) : [],
              },
            });
          }}
          onSaveLesson={patch => {
            setCourseEdits(current => ({
              ...current,
              [detailCourse.id]: {
                ...current[detailCourse.id],
                instructor: patch.instructor,
                assistants: [...patch.assistants],
                room: patch.room ?? detailCourse.room,
                date: patch.date,
                start: patch.start,
                end: patch.end,
                chapterTitle: patch.chapterTitle,
                content: patch.content,
                courseware: patch.courseware,
                note: patch.note,
                photos: [...patch.photos],
              },
            }));
            if (patch.date !== date) {
              setDetailCourseId(null);
              setDate(patch.date);
            }
          }}
          onSaveStudentNote={(name, note) => saveStudentNote(detailCourse.id, name, note)}
          onRemoveSingleStudent={name => removeStudent(detailCourse.id, name)}
          onSetTrial={(name, trial) => setStudentTrial(detailCourse.id, name, trial)}
        />
      );
    }
    return null;
  })();

  if (detailAdd) {
    const { course, draft } = detailAdd;
    const picker = renderAddStudentPicker(course, (added = []) => {
      setDetailAdd(null);
      setActiveRollCall({ course, draft: { ...draft, present: [...new Set([...draft.present, ...added])] } });
    });
    return <SlidePageStack pages={[listPage, standaloneDetailPage, picker]} />;
  }

  if (standaloneDetailPage || rollCallPage) {
    return <SlidePageStack pages={[listPage, standaloneDetailPage, rollCallPage]} />;
  }

  return listPage;

}
