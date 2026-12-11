import { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Dialog } from '../../../components/ui/Dialog';
import { useToast } from '../../../components/ui/useToast';
import { demoTeacherSchool } from '../../../mocks/teacher-organization';
import { AppPage } from './AppPage';
import { ClassChoiceSheet } from './ClassChoiceSheet';
import { courseOption } from './course-choice-model';
import { PersonAvailabilityStatus, type PersonPickerAvailability } from './PersonPickerAvailability';
import { ScheduleChoiceSheet } from './ScheduleChoiceSheet';
import { TeacherPickerPage } from './TeacherPickerPage';
import { getOrganizationTeachers } from './teacher-organization';
import { timeOverlaps, type CourseTimeSlot } from './course-time';
import { ScheduleRepeatSheet } from './ScheduleRepeatSheet';
import { ScheduleRepeatSummary } from './ScheduleRepeatSummary';
import { ScheduleTimeSheet, ScheduleTimeSummary } from './ScheduleTimeSheet';
import { emptyScheduleRepeat, describeScheduleRepeat, getScheduleDates, type ScheduleBookings, type ScheduleClass, type ScheduleRepeat, type ScheduleSubmission } from './schedule-form-model';
import './schedule-form.css';

function fieldValue(value: string | undefined, placeholder = '请选择') {
  return value ? <span className="schedule-form-selected-value">{value}</span> : placeholder;
}

type Field = 'group' | 'course' | 'instructor' | 'assistants' | 'repeat' | 'time' | 'room';
const teachers = getOrganizationTeachers(demoTeacherSchool);

export function ScheduleFormPage({ preview, initialDate, today, classes, rooms, bookings, onBack, onSave }: {
  preview: boolean;
  initialDate: string;
  today: string;
  classes: readonly ScheduleClass[];
  rooms: readonly { campus: string; room: string }[];
  bookings: readonly ScheduleBookings[];
  onBack: () => void;
  onSave: (submission: ScheduleSubmission) => void;
}) {
  const [field, setField] = useState<Field | null>(null);
  const [group, setGroup] = useState<ScheduleClass>();
  const [course, setCourse] = useState('');
  const [instructor, setInstructor] = useState('');
  const [assistants, setAssistants] = useState<string[]>([]);
  const [repeat, setRepeat] = useState<ScheduleRepeat>(() => ({
    ...emptyScheduleRepeat, rule: 'once', onceDate: initialDate,
  }));
  const [time, setTime] = useState<[string, string] | null>(null);
  const [room, setRoom] = useState('');
  const [online, setOnline] = useState(false);
  const [checkConflicts, setCheckConflicts] = useState(true);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [conflicts, setConflicts] = useState<CourseTimeSlot[]>([]);
  const { showToast } = useToast();
  const availableDates = getScheduleDates(repeat);
  const selectedTeacher = teachers.find(teacher => teacher.id === instructor);
  const assistantNames = teachers.filter(teacher => assistants.includes(teacher.id)).map(teacher => teacher.name);
  const filteredClasses = classes.filter(item => item.course === course);
  const roomOptions = rooms.filter(item => item.campus === group?.campus);
  const repeatEdited = repeat.rule !== 'once' || repeat.onceDate !== initialDate || repeat.skipHolidays;
  const edited = !!(group || course || instructor || assistants.length || repeatEdited
    || time || room || online || !checkConflicts);
  const repeatSummary = describeScheduleRepeat(repeat);

  function openField(next: Field) {
    if (next === 'group' && !course) {
      showToast({ message: '请先选择上课课程' });
      return;
    }
    if (next === 'room' && !group) {
      showToast({ message: '请先选择上课班级' });
      return;
    }
    setField(next);
  }

  function chooseOption(value: string) {
    if (field === 'group') {
      const next = filteredClasses.find(item => item.title === value);
      if (!next) return;
      if (next.campus !== group?.campus) setRoom('');
      setGroup(next);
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
      setCourse(value);
      if (course !== value) {
        setGroup(undefined);
        setRoom('');
      }
    } else {
      setRoom(value);
    }
    setField(null);
  }

  function buildSubmission(): ScheduleSubmission | null {
    if (!course) showToast({ message: '请选择上课课程' });
    else if (!group) showToast({ message: '请选择上课班级' });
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

  return <AppPage title="新增排课" preview={preview} className="schedule-form-page"
    backLabel="返回" onBack={() => edited ? setLeaveOpen(true) : onBack()}
    actions={<Button variant="text" onClick={save}>确定</Button>}>
    <div className="schedule-form-content">
      <CellGroup label="课程信息">
        <h2>课程信息</h2>
        <Cell label="上课课程" required value={fieldValue(course)} arrow onClick={() => openField('course')} />
        <Cell label="上课班级" required value={fieldValue(group?.title, course ? '请选择' : '请先选择课程')} arrow onClick={() => openField('group')} />
      </CellGroup>
      <CellGroup label="上课时间">
        <h2>上课时间</h2>
        <Cell label="上课时段" required value={time ? <ScheduleTimeSummary value={time} /> : '请选择'} arrow onClick={() => openField('time')} />
        <Cell label="重复规则" required value={repeatSummary ? <ScheduleRepeatSummary value={repeat} /> : '请选择'} arrow onClick={() => openField('repeat')} />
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

    {field === 'course' && <ScheduleChoiceSheet kind="course" title="选择上课课程"
      open onOpenChange={open => { if (!open) setField(null); }}
      options={[...new Set(classes.map(item => item.course))].map(courseOption)} value={course}
      onSelect={chooseOption} preview={preview} />}

    {field === 'group' && <ClassChoiceSheet title="选择上课班级"
      open onOpenChange={open => { if (!open) setField(null); }}
      classes={filteredClasses.map(item => ({ title: item.title, course: item.course, campus: item.campus, type: item.type, graduated: item.graduated }))}
      value={group?.title ?? ''}
      onSelect={chooseOption} preview={preview} />}

    {field === 'room' && group && <ScheduleChoiceSheet kind="room" title="选择上课教室"
      open onOpenChange={open => { if (!open) setField(null); }}
      campus={{ id: group.campus, label: group.campus }} showTimeHint={!time}
      options={availableRooms} value={room}
      onSelect={chooseOption} preview={preview} />}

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
