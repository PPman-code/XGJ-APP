import { useMemo, useState } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Dialog } from '../../../components/ui/Dialog';
import { Icon } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { RollCallAbsenceSheet } from './RollCallAbsenceSheet';
import { RollCallAllocationSheet, RollCallBalance, type RollCallAllocation, type RollCallPurchase } from './RollCallAllocationSheet';
import { StudentAvatarPopover } from './StudentAvatarPopover';
import { parseIso } from './schedule-date';
import './schedule-roll-call.css';

export type RollCallStudent = {
  name: string;
  /** 和排课详情头像上同一个标记：临加 / 试听。 */
  tag?: '临加' | '试听';
  photo?: string;
  phone?: string;
  category?: string;
  absenceCount: number;
};

export type RollCallLesson = {
  title: string;
  course: string;
  date: string;
  start: string;
  end: string;
  students: readonly RollCallStudent[];
};

export type RollCallDraft = {
  present: readonly string[];
  absenceReasons?: Readonly<Record<string, string>>;
  chargeUnits?: Readonly<Record<string, number>>;
  chargeAllocations?: Readonly<Record<string, RollCallAllocation>>;
};

/** 课时余额是演示数据，按名单顺序稳定分配一个欠 / 剩课时。 */
const demoBalances: readonly number[] = [-17, -14, -1, 19, -2, 1];
const demoAdditionalPurchases: Readonly<Record<string, { course: string; balance: number }>> = {
  周子涵: { course: '阅读写作', balance: 8 },
  林可: { course: '漫画创作', balance: 6.5 },
};
const demoLessonChargeUnits = 1;
const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' });

export function ScheduleRollCallPage({ lesson, initialDraft, isEditing, preview, onBack, onConfirm, onAddStudent, onRemoveStudent }: {
  lesson: RollCallLesson;
  initialDraft: RollCallDraft;
  isEditing: boolean;
  preview?: boolean;
  onBack: () => void;
  onConfirm: (draft: RollCallDraft) => void;
  onAddStudent: (draft: RollCallDraft) => void;
  onRemoveStudent: (name: string) => void;
}) {
  const { showToast } = useToast();
  // 名单直接来自排课详情，不在这里补人：两边必须一模一样。
  const students = useMemo(() => lesson.students.map((student, index) => ({
    ...student,
    balance: demoBalances[index % demoBalances.length],
  })), [lesson]);
  const [present, setPresent] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialDraft.present.map(name => [name, true])),
  );
  const [chargeUnits, setChargeUnits] = useState(initialDraft.chargeUnits ?? {});
  const [chargeAllocations, setChargeAllocations] = useState(initialDraft.chargeAllocations ?? {});
  const [allocationEditor, setAllocationEditor] = useState<{ name: string; purchases: RollCallPurchase[]; allocation: RollCallAllocation } | null>(null);
  const [activeStudent, setActiveStudent] = useState<string | null>(null);
  const [removeStudent, setRemoveStudent] = useState<string | null>(null);
  const [absenceSheetOpen, setAbsenceSheetOpen] = useState(false);
  const [notifyParents, setNotifyParents] = useState(false);
  const presentNames = students.filter(student => present[student.name]).map(student => student.name);
  const presentCount = presentNames.length;
  const absentStudents = students.filter(student => !present[student.name]);
  const chargedCount = students.filter(student => getChargeUnits(student.name) > 0).length;
  const presentChargedCount = students.filter(student => present[student.name] && getChargeUnits(student.name) > 0).length;
  const absentChargedCount = students.filter(student => !present[student.name] && getChargeUnits(student.name) > 0).length;
  const trialCount = students.filter(student => student.tag === '试听').length;
  const trialChargedCount = students.filter(student => student.tag === '试听' && getChargeUnits(student.name) > 0).length;
  const allSelected = students.length > 0 && presentCount === students.length;

  function getChargeUnits(name: string) {
    return chargeUnits[name] ?? (present[name] ? demoLessonChargeUnits : 0);
  }

  function submitRollCall(absenceReasons: Record<string, string> = {}) {
    showToast({ message: `已点名 ${presentCount} 人${notifyParents ? '，并通知家长' : ''}` });
    onConfirm({
      present: presentNames,
      absenceReasons,
      chargeUnits: Object.fromEntries(students
        .filter(({ name }) => Object.hasOwn(chargeUnits, name))
        .map(({ name }) => [name, chargeUnits[name]])),
      chargeAllocations: Object.fromEntries(students
        .filter(({ name }) => getChargeUnits(name) > 0 && Object.hasOwn(chargeAllocations, name))
        .map(({ name }) => [name, chargeAllocations[name]])),
    });
  }

  function selectAll(checked: boolean) {
    setPresent(Object.fromEntries(students.map(student => [student.name, checked])));
  }

  return (
    <AppPage
      title={lesson.title}
      preview={preview}
      enterFromRight
      backIcon="left"
      backLabel="返回课表"
      onBack={onBack}
      className="rollcall-page"
      scrollKey="schedule-roll-call"
      // 标题 + 下面一行小字提示，跟「选择老师」页的标题与时段提示同一套字号组合。
      navTitle={<div className="person-picker-nav-title">
        <strong className="app-page-title">{lesson.title}</strong>
        <p className="person-picker-availability-time">
          上课时间 <time dateTime={lesson.date}>{dateFormat.format(parseIso(lesson.date))}</time> {lesson.start}–{lesson.end}
        </p>
      </div>}
      footer={
        <div className="rollcall-footer product-footer product-footer--row">
          <div className="rollcall-notify">
            <Checkbox variant="square" className="rollcall-notify-check" label="通知家长"
              checked={notifyParents} onChange={setNotifyParents} />
            <button type="button" className="rollcall-notify-info" aria-label="通知家长说明"
              onClick={() => showToast({ message: '点名后向家长推送出勤结果' })}>
              <Icon name="info-circle" size="sm" />
            </button>
          </div>
          <div className="rollcall-footer-actions">
            <Button variant="soft" onClick={onBack}>取消</Button>
            <Button onClick={() => setAbsenceSheetOpen(true)}>{isEditing ? '提交点名' : '点名上课'}</Button>
          </div>
        </div>
      }
    >
      <div className="rollcall-stats">
        <Checkbox className="rollcall-select rollcall-select-all" variant="circle" hideLabel label="全选"
          checked={allSelected} indeterminate={presentCount > 0 && !allSelected}
          onChange={selectAll} />
        <span className="rollcall-stats-text">
          <span>出勤 {presentCount}/{students.length}</span>
          <span>计费 {chargedCount}</span>
          <span>试听 {trialCount}</span>
        </span>
        <span className="rollcall-stats-end">计费{presentCount === 0 && chargedCount === 0 && `（${demoLessonChargeUnits} 课时）`}</span>
      </div>
      <ul className="rollcall-list" aria-label="上课学员点名">
        {students.map(student => {
          const extra = demoAdditionalPurchases[student.name];
          const courses = [{ course: lesson.course, balance: student.balance }];
          if (extra && extra.course !== lesson.course) courses.push(extra);
          const total = getChargeUnits(student.name);
          const allocation = total > 0 ? chargeAllocations[student.name] ?? { [lesson.course]: total } : {};
          const allocatedCourses = courses.filter(item => Object.hasOwn(allocation, item.course));
          const courseSummary = allocatedCourses.length > 1
            ? `${allocatedCourses[0].course} 等 ${allocatedCourses.length} 个课程`
            : allocatedCourses[0]?.course ?? lesson.course;
          const openAllocation = () => setAllocationEditor({ name: student.name, purchases: courses, allocation });
          return <li key={student.name} className="rollcall-row" data-present={present[student.name] || undefined}>
            <Checkbox
              className="rollcall-select"
              variant="circle"
              hideLabel
              label={`${student.name} 出勤`}
              checked={Boolean(present[student.name])}
              onChange={checked => setPresent(current => ({ ...current, [student.name]: checked }))}
            />
            <StudentAvatarPopover
              student={student}
              open={activeStudent === student.name}
              onOpenChange={open => setActiveStudent(current => open ? student.name : current === student.name ? null : current)}
              locked={isEditing}
              onRemove={() => setRemoveStudent(student.name)}
              trigger={<button type="button" className="rollcall-avatar" aria-label={`查看${student.name}的学员资料`}>
                <Avatar name={student.name} identity={student.name}
                  src={student.photo ? `${import.meta.env.BASE_URL}${student.photo.slice(1)}` : undefined} />
                {student.tag && <span className="rollcall-avatar-tag">{student.tag}</span>}
              </button>}
            />
            <div className="rollcall-info">
              <strong className="rollcall-name">{student.name}</strong>
            </div>
            <button type="button" className="rollcall-charge" aria-label={`编辑${student.name}的计费课时`}
              aria-description={total > 0 ? `当前 ${total} 课时` : '当前不计费'}
              onClick={openAllocation}>
              <span className="rollcall-charge-main">
                <span>{total > 0 ? `${total} 课时` : '不计费'}</span>
                <Icon name="schedule-edit" size="sm" className="rollcall-charge-icon" />
              </span>
              {total > 0 && (courses.length <= 1 ? (
                <RollCallBalance balance={student.balance} />
              ) : (
                <span className="rollcall-course-hint">
                  <span className="rollcall-course-summary">{courseSummary}</span>
                </span>
              ))}
            </button>
          </li>;
        })}
        <li className="rollcall-add-row">
          <Button variant="text" block icon="plus" onClick={() => onAddStudent({ present: presentNames, absenceReasons: initialDraft.absenceReasons, chargeUnits, chargeAllocations })}>添加学员</Button>
        </li>
      </ul>
      {absenceSheetOpen && <RollCallAbsenceSheet
        students={absentStudents.map(({ name, photo }) => ({
          name, photo: photo ? `${import.meta.env.BASE_URL}${photo.slice(1)}` : undefined,
        }))}
        presentCount={presentCount}
        presentChargedCount={presentChargedCount}
        absentChargedCount={absentChargedCount}
        trialCount={trialCount}
        trialChargedCount={trialChargedCount}
        notifyParents={notifyParents}
        initialReasons={initialDraft.absenceReasons}
        onCancel={() => setAbsenceSheetOpen(false)}
        onConfirm={submitRollCall}
      />}
      {removeStudent && <Dialog open title="移除学员" onOpenChange={open => { if (!open) setRemoveStudent(null); }}
        actions={[
          { label: '取消' },
          { label: '移除', danger: true, onSelect: () => {
            setPresent(current => ({ ...current, [removeStudent]: false }));
            onRemoveStudent(removeStudent);
          } },
        ]}>
        将{removeStudent}从本节课名单移除？
      </Dialog>}
      {allocationEditor && <RollCallAllocationSheet
        name={allocationEditor.name} purchases={allocationEditor.purchases} allocation={allocationEditor.allocation}
        total={getChargeUnits(allocationEditor.name)}
        onClose={() => setAllocationEditor(null)}
        onConfirm={(total, allocation) => {
          setChargeUnits(current => ({ ...current, [allocationEditor.name]: total }));
          setChargeAllocations(current => ({ ...current, [allocationEditor.name]: allocation }));
          setAllocationEditor(null);
        }} />}
    </AppPage>
  );
}
