import { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Calendar } from '../../../components/ui/Calendar';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Dialog } from '../../../components/ui/Dialog';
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
import { timeOverlaps, type CourseTimeSlot } from './course-time';
import { ScheduleRepeatSheet } from './ScheduleRepeatSheet';
import { ScheduleRepeatSummary } from './ScheduleRepeatSummary';
import { ScheduleTimeSheet, ScheduleTimeSummary } from './ScheduleTimeSheet';
import { emptyScheduleRepeat, describeScheduleRepeat, getClassCourses, getScheduleDates, type ScheduleBookings, type ScheduleClass, type ScheduleRepeat, type ScheduleSubmission } from './schedule-form-model';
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

export function ScheduleFormPage({ preview, initialDate, today, initialLesson, initialTime, classes, rooms, bookings, onBack, onSave }: {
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
  const [conflicts, setConflicts] = useState<CourseTimeSlot[]>([]);
  const { showToast } = useToast();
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
    const submission = buildSubmission();
    if (!submission) return;
    const assignedTeachers = [submission.instructor, ...submission.assistants];
    const overlapping = checkConflicts ? submission.slots.filter(slot => bookings.some(booking =>
      booking.date === slot.date && timeOverlaps(booking.start, booking.end, slot.start, slot.end) &&
      (booking.title === submission.group.title ||
        (!booking.online && !submission.online && booking.campus === submission.group.campus && booking.room === submission.room) ||
        [booking.instructor, ...booking.assistants].some(name => assignedTeachers.includes(name))),
    )) : [];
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

  // 选班级是整屏页，和选老师一样把这一页顶掉；选中后带着班级回来。
  if (field === 'group') {
    return <ClassPickerPage title="选择上课班级" preview={preview}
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
      onBack={() => setField(null)} />;
  }

  if (field === 'instructor' || field === 'assistants') {
    const pickingAssistants = field === 'assistants';
    return <TeacherPickerPage school={demoTeacherSchool} preview={preview} multiple={pickingAssistants}
      availability={availability} showTimeHint={!time} selectedIds={pickingAssistants ? assistants : instructor ? [instructor] : []}
      onBack={() => setField(null)}
      onConfirm={ids => {
        setField(null);
        if (pickingAssistants) setAssistants(ids.filter(id => id !== instructor));
        else {
          setInstructor(ids[0]);
          setAssistants(current => current.filter(id => id !== ids[0]));
        }
      }} />;
  }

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

  return <AppPage title={isEditing ? '修改排课' : '新增排课'} preview={preview} className="schedule-form-page"
    backLabel="返回" onBack={() => edited ? setLeaveOpen(true) : onBack()}
    actions={<Button variant="ghost" className="schedule-form-confirm" onClick={save}>{isEditing ? '保存' : '确定'}</Button>}>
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
        {!online && <Cell label="上课教室" required value={fieldValue(room, group ? '请选择' : '请先选择班级')} arrow onClick={() => openField('room')} />}
        <Cell label="任课老师" required value={fieldValue(selectedTeacher?.name)} arrow onClick={() => openField('instructor')} />
        <Cell label="助教" value={fieldValue(assistantNames.length > 1 ? `已选 ${assistantNames.length} 人` : assistantNames[0])} arrow onClick={() => openField('assistants')} />
        <Cell label="设为在线课" control={<Checkbox variant="square" hideLabel label="设为在线课" checked={online}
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
      { label: '继续编辑' }, { label: '放弃编辑', danger: true, onSelect: onBack },
    ]}>退出后，本次填写的排课信息会清空。</Dialog>

    <Dialog open={conflicts.length > 0} onOpenChange={open => { if (!open) setConflicts([]); }} title="发现上课冲突" actions={[
      { label: '返回修改' }, { label: '仍然保存', onSelect: () => { const submission = buildSubmission(); if (submission) onSave(submission); } },
    ]}>
      <p>有 {conflicts.length} 节课与现有班级、教室或授课人员的时段重叠。</p>
      <p>{conflicts.slice(0, 3).map(slot => `${slot.date} ${slot.start}–${slot.end}`).join('、')}{conflicts.length > 3 ? '等' : ''}</p>
    </Dialog>
  </AppPage>;
}
