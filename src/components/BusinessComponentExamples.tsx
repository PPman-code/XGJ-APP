import { useEffect, useState } from 'react';
import { CampusPickerSheet } from '../pages/teacher-app/v1/CampusPickerSheet';
import { ClassChoiceSheet, type ClassChoiceOption } from '../pages/teacher-app/v1/ClassChoiceSheet';
import { ScheduleChoiceSheet } from '../pages/teacher-app/v1/ScheduleChoiceSheet';
import { courseOption } from '../pages/teacher-app/v1/course-choice-model';
import { ScheduleRepeatSheet } from '../pages/teacher-app/v1/ScheduleRepeatSheet';
import { ScheduleTimeSheet, ScheduleTimeSummary } from '../pages/teacher-app/v1/ScheduleTimeSheet';
import { emptyScheduleRepeat, getScheduleDates } from '../pages/teacher-app/v1/schedule-form-model';
import { ScheduleRepeatSummary } from '../pages/teacher-app/v1/ScheduleRepeatSummary';
import { useToast } from './ui/useToast';
import { StudentPickerPage } from '../pages/teacher-app/v1/StudentPickerPage';
import { TeacherPickerPage, type TeacherRoleMap } from '../pages/teacher-app/v1/TeacherPickerPage';
import { getOrganizationTeachers } from '../pages/teacher-app/v1/teacher-organization';
import { WeekPickerSheet } from '../pages/teacher-app/v1/WeekPickerSheet';
import { PersonAvailabilityStatus, type PersonPickerAvailability } from '../pages/teacher-app/v1/PersonPickerAvailability';
import { createSeedStudents, type EnrollmentStudent } from '../pages/teacher-app/v1/enrollment/enrollment-model';
import { HUNAN_CAMPUS_OPTIONS } from '../mocks/campuses';
import { getMonday, shiftDays, toIso } from '../pages/teacher-app/v1/schedule-date';
import { demoTeacherSchool } from '../mocks/teacher-organization';
import { dateRangeLabel, type DateRange } from '../lib/date-range';
import { Cell, CellGroup } from './ui/Cell';
import { DateRangePickerSheet } from './ui/DateRangePickerSheet';

const DEMO_STUDENTS = createSeedStudents();

/** 业务组件的设计进度：done = 🟢 已完成，wip = 🔴 仍在修改。改状态只动这张表。 */
const COMPONENT_STATUS = {
  选择校区: 'done',
  选择课程: 'done',
  选择班级: 'done',
  选择教室: 'done',
  '选择教室（多选）': 'done',
  选择学员: 'done',
  '选择学员（多选）': 'done',
  选择老师: 'done',
  '选择老师（多选）': 'done',
  选择一周: 'done',
  选择日期区间: 'done',
  重复规则: 'done',
  上课时段: 'done',
} as const satisfies Record<string, 'done' | 'wip'>;

/** 标记只是进度提示，用 aria-hidden 让它不进入读屏的可访问名。 */
function ComponentStatus({ label }: { label: keyof typeof COMPONENT_STATUS }) {
  const done = COMPONENT_STATUS[label] === 'done';
  return <span className="business-component-status" aria-hidden="true" title={done ? '已完成' : '进行中'}>{done ? '🟢' : '🔴'}</span>;
}

const demoCourses = ['少儿水彩', '素描基础', '阅读写作', '语文课', '钢琴启蒙', '漫画创作', '创意手工'];
const demoRooms = [
  { value: '美术1教室', campus: 'east' },
  { value: '美术2教室', campus: 'east' },
  { value: '阅览室', campus: 'east' },
  { value: '钢琴室', campus: 'south' },
  { value: '手工坊', campus: 'west' },
  { value: '综合教室A', campus: 'north' },
  { value: '综合教室B', campus: 'north' },
] as const;
// 班级模拟数据：覆盖每个课程与各个校区，并带上班级类型与结业状态，用来演示筛选。
const demoClasses: readonly ClassChoiceOption[] = [
  { title: '少儿水彩 · A 班', course: '少儿水彩', campus: 'east', type: '常规班级' },
  { title: '少儿水彩 · B 班', course: '少儿水彩', campus: 'west', type: '常规班级' },
  { title: '少儿水彩 · 启蒙班', course: '少儿水彩', campus: 'east', type: '试听班级' },
  { title: '素描基础 · A 班', course: '素描基础', campus: 'east', type: '常规班级' },
  { title: '素描基础 · C 班', course: '素描基础', campus: 'east', type: '常规班级' },
  { title: '素描基础 · 冲刺班', course: '素描基础', campus: 'center', type: '补课班级' },
  { title: '素描基础 · 结业 A 班', course: '素描基础', campus: 'east', type: '常规班级', graduated: true },
  { title: '阅读写作 · B 班', course: '阅读写作', campus: 'east', type: '常规班级' },
  { title: '阅读写作 · 提升班', course: '阅读写作', campus: 'binjiang', type: '补课班级' },
  { title: '语文提升 · B 班', course: '语文课', campus: 'east', type: '常规班级' },
  { title: '语文提升 · 试听班', course: '语文课', campus: 'east', type: '试听班级' },
  { title: '创意手工 · A 班', course: '创意手工', campus: 'north', type: '常规班级' },
  { title: '创意手工 · 周末班', course: '创意手工', campus: 'north', type: '常规班级' },
  { title: '创意手工 · 结业班', course: '创意手工', campus: 'north', type: '常规班级', graduated: true },
  { title: '钢琴启蒙 · A 班', course: '钢琴启蒙', campus: 'south', type: '常规班级' },
  { title: '钢琴启蒙 · 补课班', course: '钢琴启蒙', campus: 'south', type: '补课班级' },
  { title: '漫画创作 · A 班', course: '漫画创作', campus: 'west', type: '常规班级' },
  { title: '漫画创作 · 试听班', course: '漫画创作', campus: 'west', type: '试听班级' },
];
const demoTeachers = getOrganizationTeachers(demoTeacherSchool);
const availabilitySlot = { date: '2026-12-09', start: '14:00', end: '15:00' };
const overlappingLesson = { date: availabilitySlot.date, start: '14:30', end: '15:30' };
const followingLesson = { date: availabilitySlot.date, start: '15:00', end: '16:00' };
const demoAvailability: PersonPickerAvailability = {
  slot: availabilitySlot,
  schedules: new Map([
    ['teacher-zhou', [followingLesson]],
    ['teacher-he', [overlappingLesson]],
    ['teacher-xie', [followingLesson]],
    ['teacher-yang', [overlappingLesson]],
    ['u1', [overlappingLesson]],
    ['u2', [followingLesson]],
    ['u4', []],
    ['美术1教室', [followingLesson]],
    ['美术2教室', [overlappingLesson]],
    ['阅览室', [followingLesson]],
    ['钢琴室', [followingLesson]],
    ['手工坊', [overlappingLesson]],
    ['综合教室A', [followingLesson]],
    ['综合教室B', [overlappingLesson]],
  ]),
};

function demoCampusLabel(id: string) {
  return HUNAN_CAMPUS_OPTIONS.find(campus => campus.id === id)?.label;
}

export function BusinessComponentExamples({ preview, only, initialAvailability = true, initialCampusLocation = true }: { preview: boolean; only?: 'campus' | 'student'; initialAvailability?: boolean; initialCampusLocation?: boolean }) {
  const [picker, setPicker] = useState<'student' | 'students' | 'teacher' | 'teachers' | null>(null);
  const [showAvailability, setShowAvailability] = useState(initialAvailability);
  const [showCampusLocation, setShowCampusLocation] = useState(initialCampusLocation);
  const [sheet, setSheet] = useState<'campus' | 'course' | 'class' | 'room' | 'rooms' | 'week' | 'repeat' | 'time' | 'dateRange' | null>(null);
  useEffect(() => {
    // 右侧「页面配置」按这个上下文决定显示哪个开关：校区弹层给「显示地区定位」，
    // 教室弹层和老师/学员弹层给「显示闲忙」。
    const context = sheet === 'campus' ? 'campus' : sheet === 'room' ? 'room' : picker;
    window.parent.postMessage({ type: 'ssx-business-picker-context', picker: context }, window.location.origin);
  }, [picker, sheet]);
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'ssx-business-availability') {
        setShowAvailability(Boolean(event.data.value));
      } else if (event.data?.type === 'ssx-business-campus-location') {
        setShowCampusLocation(Boolean(event.data.value));
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  const [selected, setSelected] = useState<EnrollmentStudent>(DEMO_STUDENTS[0]);
  const [selectedMultiple, setSelectedMultiple] = useState<EnrollmentStudent[]>(() => DEMO_STUDENTS.slice(0, 2));
  const [campusId, setCampusId] = useState<string>(HUNAN_CAMPUS_OPTIONS[0].id);
  const [courseName, setCourseName] = useState<string>('');
  const [className, setClassName] = useState<string>('');
  const [roomName, setRoomName] = useState<string>('');
  const [roomNames, setRoomNames] = useState<string[]>(['美术1教室', '钢琴室']);
  const classCampus = demoClasses.find(item => item.title === className)?.campus;
  const [teacherIds, setTeacherIds] = useState<string[]>([]);
  const [teacherRoles, setTeacherRoles] = useState<TeacherRoleMap>({});
  // 角色是跟着 id 一起回传的，这里顺手露一眼，确认调用方真的拿到了。
  const roleSummary = Object.keys(teacherRoles).length ? ` · ${[...new Set(Object.values(teacherRoles))].join('/')}` : '';
  const [teacherId, setTeacherId] = useState<string>();
  const [today] = useState(() => toIso(new Date()));
  const [week, setWeek] = useState(today);
  const [weekDraft, setWeekDraft] = useState(week);
  const [dateRange, setDateRange] = useState<DateRange>(['', '']);
  const [repeat, setRepeat] = useState(emptyScheduleRepeat);
  const [time, setTime] = useState<[string, string] | null>(null);
  const { showToast } = useToast();
  const pickedDates = getScheduleDates(repeat);
  const scheduleAvailability = time && pickedDates.length ? {
    slot: { date: pickedDates[0], start: time[0], end: time[1] },
    dates: new Set(pickedDates),
    schedules: demoAvailability.schedules,
  } : !time && repeat === emptyScheduleRepeat ? demoAvailability : undefined;
  const weekStart = getMonday(week);
  const closePicker = () => setPicker(null);
  const closeSheet = () => setSheet(null);

  if (picker) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 'calc(var(--z-index-overlay) - 1)' }}>
        {picker === 'teacher' || picker === 'teachers' ? <TeacherPickerPage
          preview={preview}
          school={demoTeacherSchool}
          availability={showAvailability ? scheduleAvailability : undefined}
          showTimeHint={showAvailability && !scheduleAvailability && !time}
          multiple={picker === 'teachers'}
          selectedIds={picker === 'teachers' ? teacherIds : teacherId ? [teacherId] : []}
          onConfirm={(ids, roles) => {
            if (picker === 'teachers') { setTeacherIds(ids); setTeacherRoles(roles); }
            else setTeacherId(ids[0]);
            closePicker();
          }}
          onBack={closePicker}
        /> : <StudentPickerPage
          preview={preview}
          multiple={picker === 'students'}
          students={DEMO_STUDENTS}
          availability={showAvailability ? demoAvailability : undefined}
          campuses={HUNAN_CAMPUS_OPTIONS}
          selectedStudentId={selected.id}
          selectedStudentIds={selectedMultiple.map(item => item.id)}
          onSelect={student => { setSelected(student); closePicker(); }}
          onConfirmMultiple={students => { setSelectedMultiple(students); closePicker(); }}
          onBack={closePicker}
        />}
      </div>
    );
  }

  return (
    <div className="demo-section">
      <CellGroup label="业务选择">
        {only !== 'student' && <Cell leading={<ComponentStatus label="选择校区" />} label="选择校区" value={demoCampusLabel(campusId)} arrow onClick={() => setSheet('campus')} />}
        {!only && <>
          <Cell leading={<ComponentStatus label="选择课程" />} label="选择课程" value={courseName || '请选择'} arrow onClick={() => setSheet('course')} />
          <Cell leading={<ComponentStatus label="选择班级" />} label="选择班级" value={className || '请选择'} arrow onClick={() => setSheet('class')} />
          <Cell leading={<ComponentStatus label="选择教室" />} label="选择教室" required value={roomName || (classCampus ? '请选择' : '请先选择班级')} arrow onClick={() => {
            if (classCampus) setSheet('room');
            else showToast({ message: '请先选择上课班级' });
          }} />
          {/* 多选不挑校区：跨校区一起看，底部「已选 N 间」可以点开查看。 */}
          <Cell leading={<ComponentStatus label="选择教室（多选）" />} label="选择教室（多选）" value={roomNames.length ? `已选 ${roomNames.length} 间` : '请选择'} arrow onClick={() => setSheet('rooms')} />
        </>}
        {only !== 'campus' && <>
          <Cell leading={<ComponentStatus label="选择学员" />} label="选择学员" value={`${selected.name} · ${demoCampusLabel(selected.campus)}`} arrow onClick={() => setPicker('student')} />
          <Cell leading={<ComponentStatus label="选择学员（多选）" />} label="选择学员（多选）" value={selectedMultiple.length ? `已选 ${selectedMultiple.length} 人` : '请选择'} arrow onClick={() => setPicker('students')} />
        </>}
        {!only && <>
          <Cell leading={<ComponentStatus label="选择老师" />} label="选择老师" value={demoTeachers.find(teacher => teacher.id === teacherId)?.name ?? '请选择'} arrow onClick={() => setPicker('teacher')} />
          <Cell leading={<ComponentStatus label="选择老师（多选）" />} label="选择老师（多选）" value={teacherIds.length ? `已选 ${teacherIds.length} 人${roleSummary}` : '请选择'} arrow onClick={() => setPicker('teachers')} />
          <Cell leading={<ComponentStatus label="选择一周" />} label="选择一周" value={`${weekStart} 至 ${shiftDays(weekStart, 6)}`} arrow onClick={() => {
            setWeekDraft(week);
            setSheet('week');
          }} />
          <Cell leading={<ComponentStatus label="选择日期区间" />} label="选择日期区间" value={dateRangeLabel(dateRange)} arrow onClick={() => setSheet('dateRange')} />
          <Cell leading={<ComponentStatus label="重复规则" />} label="重复规则" value={<ScheduleRepeatSummary value={repeat} />} arrow onClick={() => setSheet('repeat')} />
          <Cell leading={<ComponentStatus label="上课时段" />} label="上课时段" value={time ? <ScheduleTimeSummary value={time} /> : '请选择'} arrow onClick={() => setSheet('time')} />
        </>}
      </CellGroup>
      <CampusPickerSheet
        options={HUNAN_CAMPUS_OPTIONS}
        open={sheet === 'campus'}
        onOpenChange={open => { if (!open) closeSheet(); }}
        currentCampus={campusId}
        showLocation={showCampusLocation}
        onSelect={setCampusId}
        preview={preview}
      />
      {!only && <>
        {sheet === 'course' && <ScheduleChoiceSheet kind="course" title="选择课程"
          open onOpenChange={open => { if (!open) closeSheet(); }}
          options={demoCourses.map(courseOption)} value={courseName} preview={preview}
          onSelect={next => {
            // 换课程后，已选班级若不属于这门课就清掉，避免留下课程和班级对不上的组合。
            if (next !== courseName && demoClasses.find(item => item.title === className)?.course !== next) {
              setClassName('');
              setRoomName('');
            }
            setCourseName(next);
          }} />}
        {sheet === 'class' && <ClassChoiceSheet
          title="选择班级"
          classes={demoClasses}
          value={className}
          open
          onOpenChange={open => { if (!open) closeSheet(); }}
          onSelect={next => {
            const picked = demoClasses.find(item => item.title === next);
            // 班级自带课程与校区：选中后回填课程，校区变了就清空教室。
            if (picked) {
              if (picked.campus !== classCampus) setRoomName('');
              if (picked.course && picked.course !== courseName) setCourseName(picked.course);
            }
            setClassName(next);
          }}
          preview={preview}
        />}
        {sheet === 'room' && classCampus && <ScheduleChoiceSheet kind="room"
          title="选择教室"
          showTimeHint={showAvailability && !scheduleAvailability && !time}
          options={demoRooms.map(room => ({
            ...room,
            trailing: showAvailability && scheduleAvailability ? <PersonAvailabilityStatus availability={scheduleAvailability} identity={room.value} /> : undefined,
          }))}
          value={roomName}
          open
          onOpenChange={open => { if (!open) closeSheet(); }}
          onSelect={setRoomName}
          campus={{ id: classCampus, label: demoCampusLabel(classCampus) ?? classCampus }}
        />}
        {sheet === 'rooms' && <ScheduleChoiceSheet kind="room"
          title="选择教室"
          open
          onOpenChange={open => { if (!open) closeSheet(); }}
          options={demoRooms.map(room => ({ ...room }))}
          multiple
          values={roomNames}
          onToggle={room => setRoomNames(previous => previous.includes(room)
            ? previous.filter(item => item !== room)
            : [...previous, room])}
          preview={preview}
        />}
        <WeekPickerSheet
          title="选择一周"
          open={sheet === 'week'}
          onOpenChange={open => { if (!open) closeSheet(); }}
          today={today}
          draft={weekDraft}
          onDraftChange={setWeekDraft}
          onConfirm={() => { setWeek(weekDraft); closeSheet(); }}
        />
        {sheet === 'repeat' && <ScheduleRepeatSheet value={repeat} initialDate={today} today={today}
          onOpenChange={open => { if (!open) closeSheet(); }}
          onConfirm={value => { setRepeat(value); closeSheet(); }} />}
        {sheet === 'time' && <ScheduleTimeSheet value={time}
          onOpenChange={open => { if (!open) closeSheet(); }}
          onConfirm={value => { setTime(value); closeSheet(); }} />}
        <DateRangePickerSheet
          open={sheet === 'dateRange'}
          onOpenChange={open => { if (!open) closeSheet(); }}
          title="选择日期区间"
          today={today}
          value={dateRange}
          onConfirm={setDateRange}
        />
      </>}
    </div>
  );
}
