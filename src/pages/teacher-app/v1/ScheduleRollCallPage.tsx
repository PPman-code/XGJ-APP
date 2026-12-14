import { useMemo, useState } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Icon } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { parseIso } from './schedule-date';
import './schedule-roll-call.css';

export type RollCallStudent = {
  name: string;
  /** 和排课详情头像上同一个标记：临加 / 试听。 */
  tag?: '临加' | '试听';
  photo?: string;
};

export type RollCallLesson = {
  title: string;
  date: string;
  start: string;
  end: string;
  students: readonly RollCallStudent[];
};

/** 课时余额是演示数据，按名单顺序稳定分配一个欠 / 剩课时。 */
const demoBalances = ['欠17.0课时', '欠14.0课时', '欠1.0课时', '剩19.0课时', '欠2.0课时', '剩1.0课时'] as const;
const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' });

export function ScheduleRollCallPage({ lesson, preview, onBack, onConfirm, onAddStudent }: {
  lesson: RollCallLesson;
  preview?: boolean;
  onBack: () => void;
  onConfirm?: () => void;
  onAddStudent: () => void;
}) {
  const { showToast } = useToast();
  // 名单直接来自排课详情，不在这里补人：两边必须一模一样。
  const students = useMemo(() => lesson.students.map((student, index) => ({
    ...student,
    balance: demoBalances[index % demoBalances.length],
  })), [lesson]);
  // 默认一个都不勾：点名时自己把到了的人勾上。
  const [present, setPresent] = useState<Record<string, boolean>>({});
  const [notifyParents, setNotifyParents] = useState(false);
  const presentCount = students.filter(student => present[student.name]).length;
  // 计费跟着出勤走（不再单独摆课时勾选），试听看名单里的「试听」头像标记。
  const trialCount = students.filter(student => student.tag === '试听').length;
  const allSelected = students.length > 0 && presentCount === students.length;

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
            <Button variant="soft" onClick={() => { showToast({ message: '已取消本次上课' }); onBack(); }}>取消上课</Button>
            <Button onClick={() => {
              showToast({ message: `已点名 ${presentCount} 人${notifyParents ? '，并通知家长' : ''}` });
              (onConfirm ?? onBack)();
            }}>点名上课</Button>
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
          <span>计费 {presentCount}</span>
          <span>试听 {trialCount}</span>
        </span>
        <span className="rollcall-stats-end">课消</span>
      </div>
      <ul className="rollcall-list" aria-label="上课学员点名">
        {students.map(student => (
          <li key={student.name} className="rollcall-row" data-present={present[student.name] || undefined}>
            <Checkbox
              className="rollcall-select"
              variant="circle"
              hideLabel
              label={`${student.name} 出勤`}
              checked={Boolean(present[student.name])}
              onChange={checked => setPresent(current => ({ ...current, [student.name]: checked }))}
            />
            <span className="rollcall-avatar">
              <Avatar name={student.name} identity={student.name}
                src={student.photo ? `${import.meta.env.BASE_URL}${student.photo.slice(1)}` : undefined} />
              {student.tag && <span className="rollcall-avatar-tag">{student.tag}</span>}
            </span>
            <div className="rollcall-info">
              <strong className="rollcall-name">{student.name}</strong>
            </div>
            <button type="button" className="rollcall-balance"
              onClick={() => showToast({ message: `${student.name}：${student.balance}` })}>
              {student.balance}<Icon name="right" size="sm" />
            </button>
          </li>
        ))}
        <li className="rollcall-add-row">
          <Button variant="text" icon="plus" onClick={onAddStudent}>添加学员</Button>
        </li>
      </ul>
    </AppPage>
  );
}
