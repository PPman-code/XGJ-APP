import { SlidePageStack } from './SlidePageStack';
import { useSlidePageExit } from './useSlidePageExit';
import { useEffect, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Calendar } from '../../../components/ui/Calendar';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Checkbox } from '../../../components/ui/Checkbox';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Dialog } from '../../../components/ui/Dialog';
import { SheetActions } from '../../../components/ui/SheetContent';
import { Icon } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import { demoTeacherSchool } from '../../../mocks/teacher-organization';
import { AppPage } from './AppPage';
import { ClassPickerPage } from './ClassPickerPage';
import { ClassDetailLines } from './ClassDetailLines';
import { courseOption } from './course-choice-model';
import { PersonAvailabilityStatus, type PersonPickerAvailability } from './PersonPickerAvailability';
import { ScheduleChoiceSheet } from './ScheduleChoiceSheet';
import { TeacherPickerPage } from './TeacherPickerPage';
import { getOrganizationTeachers } from './teacher-organization';
import { type CourseTimeSlot } from './course-time';
import { ScheduleRepeatSheet } from './ScheduleRepeatSheet';
import { ScheduleRepeatSummary } from './ScheduleRepeatSummary';
import { ScheduleTimeSheet, ScheduleTimeSummary } from './ScheduleTimeSheet';
import { collectScheduleConflicts, emptyScheduleRepeat, describeScheduleRepeat, getClassCourses, getScheduleDates, type ScheduleBookings, type ScheduleClass, type ScheduleConflictCard, type ScheduleConflictReason, type ScheduleRepeat, type ScheduleSubmission } from './schedule-form-model';
import './schedule-form.css';

function fieldValue(value: string | undefined, placeholder = '请选择') {
  return value ? <span className="schedule-form-selected-value">{value}</span> : placeholder;
}

type Field = 'group' | 'course' | 'instructor' | 'assistants' | 'repeat' | 'date' | 'time' | 'room';
const teachers = getOrganizationTeachers(demoTeacherSchool);

export type ScheduleFormInitialLesson = {
  title: string;
  course: string;
  campus: string;
  room: string;
  online?: boolean;
  instructor: string;
  assistants: readonly string[];
  date: string;
  start: string;
  end: string;
};

// 右侧「页面配置」打开「默认弹出排课冲突」时，演示 3 条与当前排课冲突的数据：2 条已有排课 + 1 条日程（磨课）。
// 只展示这 3 条，不再按排课时间分组，也不带出当前表单里的时段。
function buildMockConflicts(date: string): ScheduleConflictCard[] {
  return [
    {
      kind: '排课', title: '少儿水彩 · A 班', date, start: '08:00', end: '10:00',
      campus: '城东校区', room: '教室 01', instructor: '李老师', assistants: ['王老师'],
      group: '少儿水彩 · A 班', course: '少儿水彩', status: '未上课',
      conflictFields: ['班级', '教室', '任课老师'],
    },
    {
      kind: '排课', title: '素描基础 · C 班', date, start: '08:00', end: '10:00',
      campus: '城东校区', room: '教室 02', instructor: '周老师', assistants: ['陈老师', '赵老师'],
      group: '素描基础 · C 班', course: '素描基础', status: '未上课',
      conflictFields: ['教室', '任课老师'],
    },
    {
      kind: '日程', title: '磨课', date, start: '08:00', end: '10:00',
      campus: '城东校区', instructor: '李老师',
      conflictFields: ['任课老师'],
    },
  ];
}

/** 冲突卡片里的一行：左边字段名、右边值；撞上的字段行尾标一个「冲突」。 */
function ConflictRow({ label, value, conflict = false }: { label: string; value?: string; conflict?: boolean }) {
  if (!value) return null;
  return (
    <div className={`schedule-conflict-row${conflict ? ' is-conflict' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {conflict && <em className="schedule-conflict-flag">冲突</em>}
    </div>
  );
}

/** 冲突卡片默认只露前 4 行（日期 / 时间 / 校区 / 教室或任课老师），其余点「展开」再看。 */
const CONFLICT_PREVIEW_ROWS = 4;

function hasConflict(card: ScheduleConflictCard, field: ScheduleConflictReason) {
  return card.conflictFields.includes(field);
}

/** 一张卡片要展示的全部字段行：排课卡按老系统字段铺开，日程卡只有日期 / 时间 / 校区 / 任课老师 / 冲突名称。 */
function conflictCardRows(card: ScheduleConflictCard): { label: string; value?: string; conflict?: boolean }[] {
  const shared = [
    { label: '日期', value: card.date },
    { label: '时间', value: `${card.start}–${card.end}` },
    { label: '校区', value: card.campus },
  ];
  const rows = card.kind === '排课'
    ? [
        ...shared,
        { label: '教室', value: card.room, conflict: hasConflict(card, '教室') },
        { label: '任课老师', value: card.instructor, conflict: hasConflict(card, '任课老师') },
        { label: '助教', value: card.assistants?.join('、'), conflict: hasConflict(card, '助教') },
        { label: '班级', value: card.group, conflict: hasConflict(card, '班级') },
        { label: '课程', value: card.course },
        { label: '状态', value: card.status },
      ]
    : [
        ...shared,
        { label: '任课老师', value: card.instructor, conflict: hasConflict(card, '任课老师') },
        { label: '冲突名称', value: card.title },
      ];
  return rows.filter(row => row.value);
}

export function ScheduleFormPage({ preview, initialDate, today, initialLesson, initialTime, classes, rooms, bookings, onBack, onSave, mockConflict = false }: {
  preview: boolean;
  initialDate: string;
  today: string;
  initialLesson?: ScheduleFormInitialLesson;
  /** 新增排课时的预填时段（周课表点某时段最下面的加号时，带出这个时段的剩余时间）。 */
  initialTime?: readonly [string, string];
  classes: readonly ScheduleClass[];
  rooms: readonly { campus: string; room: string }[];
  bookings: readonly ScheduleBookings[];
  onBack: () => void;
  onSave: (submission: ScheduleSubmission) => void;
  /** 预览配置「默认弹出排课冲突」：点「确定 / 保存」直接弹出冲突弹层，内容为 3 条模拟数据。 */
  mockConflict?: boolean;
}) {
  const isEditing = Boolean(initialLesson);
  const initialGroup = initialLesson
    ? (classes.find(item => item.title === initialLesson.title && item.course === initialLesson.course)
      ?? classes.find(item => item.title === initialLesson.title))
    : undefined;
  const initialInstructorId = initialLesson ? (teachers.find(t => t.name === initialLesson.instructor)?.id ?? '') : '';
  const initialAssistantIds = initialLesson
    ? teachers.filter(t => initialLesson.assistants.includes(t.name)).map(t => t.id)
    : [];
  const initialRoom = initialLesson && !initialLesson.online ? initialLesson.room : '';

  const [field, setField] = useState<Field | null>(null);
  const [group, setGroup] = useState<ScheduleClass | undefined>(initialGroup);
  const [course, setCourse] = useState(initialLesson?.course ?? '');
  const [instructor, setInstructor] = useState(initialInstructorId);
  const [assistants, setAssistants] = useState<string[]>(initialAssistantIds);
  const [repeat, setRepeat] = useState<ScheduleRepeat>(() => ({
    ...emptyScheduleRepeat, rule: 'once', onceDate: initialLesson?.date ?? initialDate,
  }));
  const [draftDate, setDraftDate] = useState(initialLesson?.date ?? initialDate);
  const [time, setTime] = useState<[string, string] | null>(
    initialLesson
      ? [initialLesson.start, initialLesson.end]
      : initialTime ? [initialTime[0], initialTime[1]] : null,
  );
  const [room, setRoom] = useState(initialRoom);
  const [online, setOnline] = useState(Boolean(initialLesson?.online));
  const [checkConflicts, setCheckConflicts] = useState(true);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [conflicts, setConflicts] = useState<ScheduleConflictCard[]>([]);
  const [mockConflictOpen, setMockConflictOpen] = useState(false);
  // 冲突卡片默认只展示前 4 行字段，点「展开」后按卡片记住展开状态。
  const [expandedConflictCards, setExpandedConflictCards] = useState<string[]>([]);
  const { showToast } = useToast();
  useEffect(() => {
    // 排课表单挂到页面上时通知工作区右侧显示「排课 v1」配置；返回课表后收起。
    if (window.parent === window) return;
    window.parent.postMessage({ type: 'ssx-schedule-form-context', active: true }, window.location.origin);
    return () => {
      window.parent.postMessage({ type: 'ssx-schedule-form-context', active: false }, window.location.origin);
    };
  }, []);

  const mockConflicts: ScheduleConflictCard[] = mockConflict && mockConflictOpen ? buildMockConflicts(initialLesson?.date ?? initialDate) : [];
  const shownConflicts = conflicts.length ? conflicts : mockConflicts;
  const closeConflicts = () => {
    setConflicts([]);
    setMockConflictOpen(false);
    setExpandedConflictCards([]);
  };
  const availableDates = getScheduleDates(repeat);
  const selectedTeacher = teachers.find(teacher => teacher.id === instructor);
  const assistantNames = teachers.filter(teacher => assistants.includes(teacher.id)).map(teacher => teacher.name);
  // 课程由班级带出来：这个班在课程管理里只挂一门就没什么可选的，挂了多门才给切。
  const linkedCourses = group ? getClassCourses(classes, group.title) : [];
  const canSwitchCourse = linkedCourses.length > 1;
  const roomOptions = rooms.filter(item => item.campus === group?.campus);
  const repeatEdited = repeat.rule !== 'once'
    || repeat.onceDate !== (initialLesson?.date ?? initialDate)
    || repeat.skipHolidays;
  const edited = isEditing
    ? (
        group?.title !== initialGroup?.title
        || course !== (initialLesson?.course ?? '')
        || instructor !== initialInstructorId
        || assistants.join(',') !== initialAssistantIds.join(',')
        || repeatEdited
        || time?.[0] !== initialLesson?.start
        || time?.[1] !== initialLesson?.end
        || room !== initialRoom
        || online !== Boolean(initialLesson?.online)
        || !checkConflicts
      )
    : !!(group || course || instructor || assistants.length || repeatEdited
      || time?.[0] !== initialTime?.[0] || time?.[1] !== initialTime?.[1]
      || room || online || !checkConflicts);
  const repeatSummary = describeScheduleRepeat(repeat);

  function openField(next: Field) {
    // 班级是第一个要定的：课程、校区、任课老师都跟着它来。
    if (next === 'group' && isEditing) return;
    if (next === 'course' && !canSwitchCourse) return;
    if (next === 'room' && !group) {
      showToast({ message: '请先选择上课班级' });
      return;
    }
    setField(next);
  }

  function chooseOption(value: string) {
    if (field === 'group') {
      const next = classes.find(item => item.title === value);
      if (!next) return;
      if (next.campus !== group?.campus) setRoom('');
      setGroup(next);
      // 课程跟着班级走：换班级就重新带出这个班自己的课程。
      setCourse(next.course);
      if (next.instructor) {
        const nextInstructorId = teachers.find(t => t.name === next.instructor)?.id ?? '';
        if (nextInstructorId) {
          setInstructor(nextInstructorId);
          if (next.assistants) {
            setAssistants(
              teachers
                .filter(t => next.assistants?.includes(t.name) && t.id !== nextInstructorId)
                .map(t => t.id),
            );
          }
        }
      } else if (next.assistants) {
        setAssistants(teachers.filter(t => next.assistants?.includes(t.name)).map(t => t.id));
      }
    } else if (field === 'course') {
      // 只有挂了多门课程才切得到这里：班级不动，教室也不受影响。
      setCourse(value);
    } else {
      setRoom(value);
    }
    setField(null);
  }

  function buildSubmission(): ScheduleSubmission | null {
    if (!group) showToast({ message: '请选择上课班级' });
    else if (!course) showToast({ message: '请选择上课课程' });
    else if (!time) showToast({ message: '请选择上课时段' });
    else if (!repeatSummary) showToast({ message: '请设置重复规则' });
    else if (!availableDates.length) showToast({ message: '所选条件下没有可排课日期' });
    else if (!online && !room) showToast({ message: '请选择上课教室' });
    else if (!selectedTeacher) showToast({ message: '请选择任课老师' });
    else {
      return {
        group, course, instructor: selectedTeacher.name, assistants: assistantNames, room, online,
        slots: availableDates.map(date => ({ date, start: time[0], end: time[1] })),
      };
    }
    return null;
  }

  function save() {
    // 预览配置「默认弹出排课冲突」开启时，点「确定 / 保存」直接弹模拟冲突，不先拦表单校验。
    if (mockConflict) {
      setMockConflictOpen(true);
      return;
    }
    const submission = buildSubmission();
    if (!submission) return;
    const overlapping = checkConflicts ? collectScheduleConflicts(submission, submission.slots, bookings) : [];
    if (overlapping.length) setConflicts(overlapping);
    else onSave(submission);
  }

  const slot = time && availableDates.length ? { date: availableDates[0], start: time[0], end: time[1] } : undefined;
  const dates = slot ? new Set(availableDates) : undefined;
  let availability: PersonPickerAvailability | undefined;
  if (slot && (field === 'instructor' || field === 'assistants')) {
    const schedules = new Map<string, readonly CourseTimeSlot[]>();
    for (const teacher of teachers) {
      const assigned = bookings.filter(item => item.instructor === teacher.name || item.assistants.includes(teacher.name));
      if (assigned.length) schedules.set(teacher.id, assigned);
    }
    availability = { slot, dates, schedules };
  }

  const { exiting, exit, complete } = useSlidePageExit();
  const classPicker = field === 'group' && (
    <ClassPickerPage title="选择上课班级" preview={preview}
      classes={classes.map(item => ({
        title: item.title,
        course: item.course,
        campus: item.campus,
        // 班级只有一个老师——任课老师；助教是排课表单里的临时安排，不进班级行。
        teacher: item.instructor,
        // 在读人数取班级自己的名单，容量没设上限时按 0 传，列表只报人数。
        students: { enrolled: item.students.length, capacity: item.capacity ?? 0 },
        type: item.type,
        form: item.form,
        graduated: item.graduated,
      }))}
      value={group?.title ?? ''}
      onSelect={chooseOption}
      onBack={() => setField(null)} />
  );

  const pickingAssistants = field === 'assistants';
  const teacherPicker = (field === 'instructor' || pickingAssistants) && (
    <TeacherPickerPage school={demoTeacherSchool} preview={preview} multiple={pickingAssistants}
      availability={availability} showTimeHint={!time} selectedIds={pickingAssistants ? assistants : instructor ? [instructor] : []}
      onBack={() => setField(null)}
      onConfirm={ids => {
        setField(null);
        if (pickingAssistants) setAssistants(ids.filter(id => id !== instructor));
        else {
          setInstructor(ids[0]);
          setAssistants(current => current.filter(id => id !== ids[0]));
        }
      }} />
  );

  let roomAvailability: PersonPickerAvailability | undefined;
  if (field === 'room' && slot) {
    const schedules = new Map<string, readonly CourseTimeSlot[]>();
    for (const item of roomOptions) {
      const occupied = bookings.filter(booking => !booking.online && booking.campus === item.campus && booking.room === item.room);
      if (occupied.length) schedules.set(`${item.campus}::${item.room}`, occupied);
    }
    roomAvailability = { slot, dates, schedules };
  }
  const availableRooms = roomOptions.map(item => ({
    value: item.room,
    campus: item.campus,
    trailing: roomAvailability ? <PersonAvailabilityStatus availability={roomAvailability} identity={`${item.campus}::${item.room}`} /> : undefined,
  }));

  const formPage = <AppPage title={isEditing ? '修改排课' : '新增排课'} preview={preview} className="schedule-form-page"
    backLabel="返回" exiting={exiting} onExitComplete={complete}
    onBack={() => edited ? setLeaveOpen(true) : exit(onBack)}
    actions={<Button variant="ghost" className="schedule-form-confirm" onClick={() => save()}>{isEditing ? '保存' : '确定'}</Button>}>
    <div className="schedule-form-content" data-editing={isEditing || undefined}>
      <CellGroup label="课程信息">
        <h2>课程信息</h2>
        {/* 默认只让人选班级；选完班级，下面用一块底色把班级的基本信息和课程一起交代清楚。 */}
        <Cell label="上课班级" required value={isEditing ? initialLesson?.title : fieldValue(group?.title)}
          disabled={isEditing} arrow={!isEditing} onClick={() => openField('group')} />
        {group && <div className="schedule-form-class-card">
          {/* 明细排布和「选择班级」列表行一致：任课老师与校区一行，课程与人数一行。 */}
          <ClassDetailLines
            teacher={group.instructor}
            campus={group.campus}
            course={course}
            enrolled={group.students.length}
            capacity={group.capacity}
            onSwitchCourse={canSwitchCourse ? () => openField('course') : undefined}
            courseExpanded={field === 'course'}
          />
        </div>}
      </CellGroup>
      <CellGroup label="上课时间">
        <h2>上课时间</h2>
        {isEditing && (
          <Cell label="上课日期" required value={fieldValue(repeat.onceDate)} arrow onClick={() => { setDraftDate(repeat.onceDate); openField('date'); }} />
        )}
        <Cell label="上课时段" required value={time ? <ScheduleTimeSummary value={time} /> : '请选择'} arrow onClick={() => openField('time')} />
        {!isEditing && (
          <Cell label="重复规则" required value={repeatSummary ? <ScheduleRepeatSummary value={repeat} /> : '请选择'} arrow onClick={() => openField('repeat')} />
        )}
      </CellGroup>
      <CellGroup label="其他">
        <h2>其他</h2>
        {/* 线上课不占教室，教室行仍展示但不打必填星，也不拦保存。 */}
        <Cell label="上课教室" required={!online} value={fieldValue(room, group ? '请选择' : '请先选择班级')} arrow onClick={() => openField('room')} />
        <Cell label="任课老师" required value={fieldValue(selectedTeacher?.name)} arrow onClick={() => openField('instructor')} />
        <Cell label="助教" value={fieldValue(assistantNames.length > 1 ? `已选 ${assistantNames.length} 人` : assistantNames[0])} arrow onClick={() => openField('assistants')} />
        <Cell label="设为线上课" control={<Checkbox variant="square" hideLabel label="设为线上课" checked={online}
          onChange={value => setOnline(value)} />} />
        <Cell label="检查上课冲突" control={<Checkbox variant="square" hideLabel label="检查上课冲突" checked={checkConflicts} onChange={setCheckConflicts} />} />
      </CellGroup>
    </div>

    {field === 'course' && <ScheduleChoiceSheet kind="course" title="切换课程" compact
      open onOpenChange={open => { if (!open) setField(null); }}
      options={linkedCourses.map(courseOption)} value={course}
      onSelect={chooseOption} preview={preview} />}

    {field === 'room' && group && <ScheduleChoiceSheet kind="room" title="选择上课教室"
      open onOpenChange={open => { if (!open) setField(null); }}
      campus={{ id: group.campus, label: group.campus }} availability={roomAvailability} showTimeHint={!time}
      options={availableRooms} value={room}
      onSelect={chooseOption} preview={preview} />}

    {field === 'date' && <Calendar open onOpenChange={open => { if (!open) setField(null); }}
      title="选择上课日期" value={draftDate} onChange={setDraftDate}
      onConfirm={() => {
        setRepeat(current => ({ ...current, rule: 'once', onceDate: draftDate }));
        setField(null);
      }}
      minDate="2026-01-01" maxDate="2026-12-31" today={today} />}

    {field === 'repeat' && <ScheduleRepeatSheet value={repeat} initialDate={initialDate} today={today}
      onOpenChange={open => { if (!open) setField(null); }}
      onConfirm={value => { setRepeat(value); setField(null); }} />}

    {field === 'time' && <ScheduleTimeSheet value={time}
      onOpenChange={open => { if (!open) setField(null); }}
      onConfirm={value => { setTime(value); setField(null); }} />}

    <Dialog open={leaveOpen} onOpenChange={setLeaveOpen} title="放弃排课修改？" actions={[
      { label: '继续编辑' }, { label: '放弃编辑', danger: true, onSelect: () => exit(onBack) },
    ]}>退出后，本次填写的排课信息会清空。</Dialog>

    {/* 冲突用底部弹层展示：每条冲突一张卡片（排课 / 日程），默认只露前 4 行、可展开看全部，冲突字段行尾标「冲突」；底部只留一个「返回修改」。 */}
    <BottomSheet
      open={shownConflicts.length > 0}
      onOpenChange={open => { if (!open) closeConflicts(); }}
      title="发现上课冲突"
      footer={<SheetActions primary={{ label: '返回修改', onClick: closeConflicts }} />}
    >
      <div className="schedule-conflict">
        <p className="schedule-conflict-lead">
          <Icon name="exclamation-circle-fill" size="sm" className="schedule-conflict-lead-icon" />
          <span>系统中已有 <strong className="schedule-conflict-count">{shownConflicts.length}</strong> 条数据与当前排课存在冲突</span>
        </p>
        <ul className="schedule-conflict-list">
          {shownConflicts.map(card => {
            const key = `${card.kind}-${card.title}-${card.date}-${card.start}`;
            const rows = conflictCardRows(card);
            const expanded = expandedConflictCards.includes(key);
            const visibleRows = expanded ? rows : rows.slice(0, CONFLICT_PREVIEW_ROWS);
            const hasMore = rows.length > CONFLICT_PREVIEW_ROWS;
            return (
              <li className="schedule-conflict-card" data-kind={card.kind} key={key}>
                <div className="schedule-conflict-card-head">
                  <strong>{card.title}</strong>
                  <span className="schedule-conflict-kind">{card.kind}</span>
                </div>
                <dl className="schedule-conflict-rows">
                  {visibleRows.map(row => <ConflictRow key={row.label} label={row.label} value={row.value} conflict={row.conflict} />)}
                </dl>
                {hasMore && (
                  <button
                    type="button"
                    className="schedule-conflict-toggle"
                    aria-expanded={expanded}
                    onClick={() => setExpandedConflictCards(current => expanded ? current.filter(item => item !== key) : [...current, key])}
                  >
                    <span>{expanded ? '收起' : '展开'}</span>
                    <Icon name={expanded ? 'up' : 'down'} size="sm" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </BottomSheet>
  </AppPage>;

  return <SlidePageStack pages={[formPage, classPicker, teacherPicker]} />;
}
