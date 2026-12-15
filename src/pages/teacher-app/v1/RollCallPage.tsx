import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Calendar } from '../../../components/ui/Calendar';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Icon } from '../../../components/ui/Icon';
import { ListEnd } from '../../../components/ui/ListEnd';
import { SheetActions, SheetChoiceGroup, SheetSelectionList } from '../../../components/ui/SheetContent';
import { Tabs, type TabItem } from '../../../components/ui/Tabs';
import { Tag, type TagTone } from '../../../components/ui/Tag';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { BusinessDataAira } from './BusinessData';
import { type AttendanceStatus } from './CourseAttendanceStatus';
import { courseDurationMinutes } from './course-time';
import { createSeedStudents, ENROLLMENT_CAMPUSES } from './enrollment/enrollment-model';
import { ScheduleDetailSheet } from './ScheduleDetailSheet';
import { ScheduleRollCallPage, type RollCallDraft, type RollCallLesson, type RollCallStudent } from './ScheduleRollCallPage';
import { StudentPickerPage } from './StudentPickerPage';
import './roll-call.css';

type CoursePhase = 'upcoming' | 'ongoing' | 'finished';
type StatusTab = 'all' | 'unrecorded' | 'recorded';
type CourseType = '集体班' | '一对一' | '一对多';

export type RollCallCourse = {
  id: string;
  start: string;
  end: string;
  title: string;
  courseType: CourseType;
  campus: string;
  room: string;
  instructor: string;
  head: string;
  assistants: readonly string[];
  attended: number;
  total: number;
  phase: CoursePhase;
  attendance: AttendanceStatus;
  chargeUnit?: RollCallLesson['chargeUnit'];
};

const phaseLabel: Record<CoursePhase, string> = { upcoming: '未上课', ongoing: '上课中', finished: '已上课' };
const phaseTone: Record<CoursePhase, TagTone> = { upcoming: 'info', ongoing: 'warning', finished: 'neutral' };
const attendanceLabel: Record<AttendanceStatus, string> = { recorded: '已点名', overdue: '超时未点名', pending: '未点名' };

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

function formatDateHeading(iso: string) {
  const date = parseDate(iso);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}/${d} ${weekdayNames[date.getDay()]}`;
}

const extraStudentNames = ['宋雨', '赵悦', '何沐', '王磊', '徐畅', '张悦', '陈宇', '林夕'] as const;

export function RollCallPage({ preview, initialTeachers = [], initialDate = defaultDate, coursesOnDate, backLabel = '返回首页', onBack, onOpenAira, onOpenCourseRollCall, onOpenCourseDetail }: {
  preview?: boolean;
  initialTeachers?: readonly string[];
  initialDate?: string;
  coursesOnDate?: (date: string) => readonly RollCallCourse[];
  backLabel?: string;
  onBack: () => void;
  onOpenAira: () => void;
  onOpenCourseRollCall?: (course: RollCallCourse, date: string) => void;
  onOpenCourseDetail?: (course: RollCallCourse, date: string) => void;
}) {
  const [params] = useSearchParams();
  const actionVariant = params.get('theme') === 'dark' ? 'primary' : 'soft';
  const { showToast } = useToast();
  const seedStudents = useMemo(() => createSeedStudents(), []);
  const seedStudentsByName = useMemo(() => new Map(seedStudents.map(s => [s.name, s])), [seedStudents]);
  const [date, setDate] = useState(initialDate);
  const [draftDate, setDraftDate] = useState(initialDate);
  const [tab, setTab] = useState<StatusTab>('all');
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
  const [courseAddedStudents, setCourseAddedStudents] = useState<Record<string, string[]>>({});
  const [courseRemovedStudents, setCourseRemovedStudents] = useState<Record<string, string[]>>({});
  const [courseStudentNotes, setCourseStudentNotes] = useState<Record<string, Record<string, string>>>({});
  const dateButtonRef = useRef<HTMLButtonElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

  const courseKey = (courseId: string, courseDate = date) => `${courseDate}:${courseId}`;
  function saveStudentNote(courseId: string, name: string, note: string) {
    const key = courseKey(courseId);
    setCourseStudentNotes(current => ({ ...current, [key]: { ...current[key], [name]: note } }));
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
      const allNames = [...baseNames.filter(name => !removed.has(name)), ...added.filter(name => !baseNames.includes(name) && !removed.has(name))];
      return allNames
        .map(name => {
          const matched = seedStudentsByName.get(name);
          return {
            name,
            tag: addedSet.has(name) ? ('临加' as const) : undefined,
            photo: matched?.avatar,
            phone: matched?.phone,
            note: courseStudentNotes[key]?.[name],
            absenceCount: 0,
          };
        })
        .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
    };
  }, [courseAddedStudents, courseRemovedStudents, courseStudentNotes, date, seedStudents, seedStudentsByName]);

  const dayCourses = useMemo(() => {
    const base = coursesOnDate?.(date) ?? (date === defaultDate ? sampleCourses : sampleCourses.slice(0, 4).map((item, idx) => (
      idx === 0 ? { ...item, phase: 'finished' as const, attendance: 'recorded' as const, attended: item.total } :
      idx === 1 ? { ...item, phase: 'finished' as const, attendance: 'overdue' as const } : item
    )));
    return base
      .map(item => {
        const key = `${date}:${item.id}`;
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
  }, [courseAddedStudents, courseDrafts, courseRemovedStudents, coursesOnDate, date, selectedTeachers, selectedTypes]);

  const unrecordedCount = dayCourses.filter(item => item.attendance !== 'recorded').length;
  const recordedCount = dayCourses.filter(item => item.attendance === 'recorded').length;
  const visibleCourses = tab === 'all' ? dayCourses
    : tab === 'unrecorded' ? dayCourses.filter(item => item.attendance !== 'recorded')
    : dayCourses.filter(item => item.attendance === 'recorded');

  const tabItems: readonly TabItem<StatusTab>[] = [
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

  if (detailAdd) {
    const { course, draft } = detailAdd;
    return renderAddStudentPicker(course, (added = []) => {
      setDetailAdd(null);
      setActiveRollCall({ course, draft: { ...draft, present: [...new Set([...draft.present, ...added])] } });
    });
  }

  if (activeRollCall) {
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
        students,
      }}
      onBack={() => setActiveRollCall(null)}
      onConfirm={nextDraft => {
        setCourseDrafts(prev => ({ ...prev, [courseKey(course.id)]: nextDraft }));
        setActiveRollCall(null);
      }}
      onRemoveStudent={name => {
        const key = courseKey(course.id);
        setCourseRemovedStudents(prev => ({
          ...prev,
          [key]: [...(prev[key] ?? []), name],
        }));
      }}
      onSaveStudentNote={(name, note) => saveStudentNote(course.id, name, note)}
      onAddStudent={() => setAddingStudent(true)}
      renderAddStudentOverlay={addingStudent ? markPresent => renderAddStudentPicker(course, added => {
        if (added) markPresent(added);
        setAddingStudent(false);
      }) : undefined}
    />;
  }

  return <AppPage title="上课点名" preview={preview} backIcon="left" backLabel={backLabel} onBack={onBack}
    scrollKey="roll-call"
    actions={<>
      <button type="button" className="app-page-icon-button" aria-label="快速排课"
        onClick={() => showToast({ message: '快速排课暂未接入' })}>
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
      <div className="roll-call-date-bar">
        <button type="button" className="icon-button touch-target roll-call-date-arrow" aria-label="前一天" onClick={() => setDate(d => shiftIsoDate(d, -1))}>
          <Icon name="left" size="sm" />
        </button>
        <Button ref={dateButtonRef} variant="text" className="roll-call-date-trigger" aria-haspopup="dialog" aria-expanded={dateOpen} onClick={() => { setDraftDate(date); setDateOpen(true); }}>
          <span>{formatDateHeading(date)}</span>
          <Icon name="down" size="xs" />
        </Button>
        <div className="roll-call-tools">
          {date !== defaultDate && (
            <Button variant="soft" size="sm" className="roll-call-today-btn touch-target" aria-label="回到今天" onClick={() => setDate(defaultDate)}>今</Button>
          )}
          <button type="button" className="icon-button touch-target roll-call-date-arrow" aria-label="后一天" onClick={() => setDate(d => shiftIsoDate(d, 1))}>
            <Icon name="right" size="sm" />
          </button>
        </div>
      </div>
      <Tabs className="roll-call-tabs" label="课程状态" size="secondary" items={tabItems} value={tab} onValueChange={setTab} />
    </div>

    <div id="roll-call-panel" role="tabpanel" className="roll-call-list-wrap">
      {visibleCourses.length === 0 ? <div className="roll-call-empty">
        <EmptyStateIllustration className="roll-call-empty-image" />
        <p>当前条件下暂无课程</p>
        {hasActiveFilter && <Button variant="soft" size="sm" onClick={resetAllFilters}>重置筛选</Button>}
      </div> : <>
        <ul className="roll-call-list" aria-label="上课点名课程列表">
          {visibleCourses.map(course => <li key={course.id} className="roll-call-card" data-phase={course.phase} data-attendance={course.attendance}>
            <div className="roll-call-course-meta">
              <span className="app-course-dot" aria-hidden="true" />
              <div className="roll-call-course-time">
                <strong>{course.start}–{course.end}</strong>
                <Tag size="sm" tone="neutral">{courseDurationMinutes(course.start, course.end)}分钟</Tag>
                <span className="sr-only">{phaseLabel[course.phase]}</span>
              </div>
            </div>
            <div className="roll-call-course-body">
              <span className="roll-call-course-connector" aria-hidden="true" />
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
                <div className="roll-call-course-info">
                  <div className="roll-call-course-title-row">
                    <p className="roll-call-course-name">{course.title}</p>
                    <Tag
                      size="sm"
                      className="roll-call-status-tag"
                      tone={
                        course.attendance === 'recorded'
                          ? 'success'
                          : course.attendance === 'overdue'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {attendanceLabel[course.attendance]}
                    </Tag>
                  </div>
                  <p className="roll-call-course-desc">
                    {course.campus} · {course.room} · {course.instructor}
                  </p>
                  <p className="roll-call-course-desc">
                    班主任：{course.head || '-'} · 助教：{formatAssistants(course.assistants)}
                  </p>
                </div>
                <div className="roll-call-card-footer">
                  <div className="roll-call-card-attendance">
                    <span className="roll-call-attendance-count">出勤：<strong>{course.attended}/{course.total}</strong></span>
                  </div>
                  <div className="roll-call-card-actions" onClick={e => e.stopPropagation()}>
                    <button type="button" className="icon-button touch-target roll-call-qr-btn" aria-label={`${course.title} 点名二维码`}
                      onClick={() => showToast({ message: '点名二维码暂未接入' })}>
                      <Icon name="qrcode" size="md" />
                    </button>
                    <Button variant={actionVariant} size="sm" className="roll-call-action-btn"
                      onClick={() => {
                        if (onOpenCourseRollCall) onOpenCourseRollCall(course, date);
                        else setActiveRollCall({ course, draft: courseDrafts[courseKey(course.id)] });
                      }}>
                      {course.attendance === 'recorded' ? '修改点名' : '点名'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </li>)}
        </ul>
        <ListEnd />
      </>}
    </div>

    <Calendar open={dateOpen} onOpenChange={setDateOpen} title="选择上课日期" value={draftDate} onChange={setDraftDate}
      onConfirm={() => setDate(draftDate)} minDate="2026-01-01" maxDate="2026-12-31" today={defaultDate} />

    <BottomSheet open={filterOpen} onOpenChange={setFilterOpen} title="筛选条件" finalFocus={filterButtonRef}
      footer={<SheetActions secondary={{ label: '重置', onClick: () => { resetAllFilters(); setFilterOpen(false); } }}
        primary={{ label: '确定', onClick: () => { setSelectedTeachers(draftTeachers); setSelectedTypes(draftTypes); setFilterOpen(false); } }} />}>
      <div className="roll-call-filter-body">
        <div className="roll-call-filter-cells">
          <CellGroup label="任课老师筛选">
            <Cell
              label="任课老师"
              value={draftTeachers.length > 1 ? `已选 ${draftTeachers.length} 位老师` : draftTeachers[0] || '全部'}
              arrow
              onClick={() => {
                setTeacherPickerDraft(draftTeachers);
                setTeacherPickerOpen(true);
              }}
            />
          </CellGroup>
        </div>
        <SheetChoiceGroup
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
    </BottomSheet>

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

    {!onOpenCourseDetail && (() => {
      const detailCourse = dayCourses.find(c => c.id === detailCourseId) ?? null;
      const detailStudents = detailCourse ? getCourseStudents(detailCourse, date) : [];
      const savedDraft = detailCourse ? courseDrafts[courseKey(detailCourse.id)] : undefined;
      const presentSet = new Set(
        savedDraft
          ? savedDraft.present
          : detailCourse?.attendance === 'recorded'
            ? detailStudents.slice(0, detailCourse.attended).map(s => s.name)
            : [],
      );
      return (
        <ScheduleDetailSheet
          course={detailCourse ? {
            id: detailCourse.id,
            title: detailCourse.title,
            phase: detailCourse.attendance === 'recorded' ? 'finished' : detailCourse.phase,
            phaseLabel: phaseLabel[detailCourse.attendance === 'recorded' ? 'finished' : detailCourse.phase],
            phaseTone: phaseTone[detailCourse.attendance === 'recorded' ? 'finished' : detailCourse.phase],
            dateLabel: formatDateHeading(date),
            start: detailCourse.start,
            end: detailCourse.end,
            campus: detailCourse.campus,
            room: detailCourse.room,
            instructor: detailCourse.instructor,
            head: detailCourse.head,
            assistants: detailCourse.assistants,
          } : null}
          students={detailStudents.map(s => ({
            ...s,
            present: presentSet.has(s.name),
          }))}
          onClose={() => setDetailCourseId(null)}
          onRollCall={() => {
            if (!detailCourse) return;
            setDetailCourseId(null);
            if (onOpenCourseRollCall) onOpenCourseRollCall(detailCourse, date);
            else setActiveRollCall({ course: detailCourse, draft: courseDrafts[courseKey(detailCourse.id)] });
          }}
          onAddStudent={() => {
            if (!detailCourse) return;
            setDetailCourseId(null);
            setDetailAdd({
              course: detailCourse,
              draft: courseDrafts[courseKey(detailCourse.id)] ?? {
                present: detailCourse.attendance === 'recorded' ? detailStudents.slice(0, detailCourse.attended).map(s => s.name) : [],
              },
            });
          }}
          onEditSchedule={() => showToast({ message: '修改排课暂未接入' })}
          onSaveStudentNote={(name, note) => detailCourse && saveStudentNote(detailCourse.id, name, note)}
          onRemoveSingleStudent={name => {
            if (!detailCourse) return;
            const key = courseKey(detailCourse.id);
            setCourseRemovedStudents(prev => ({
              ...prev,
              [key]: [...(prev[key] ?? []), name],
            }));
          }}
        />
      );
    })()}
  </AppPage>;
}
