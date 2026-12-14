import type { ReactElement } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { Popover } from '../../../components/ui/Popover';
import { useToast } from '../../../components/ui/useToast';
import './schedule-roll-call.css';

export interface StudentAvatarPopoverStudent {
  name: string;
  photo?: string;
  phone?: string;
  category?: string;
  absenceCount: number;
}

export function StudentAvatarPopover({
  student,
  open,
  onOpenChange,
  trigger,
  locked = false,
  onRemove,
}: {
  student: StudentAvatarPopoverStudent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactElement;
  locked?: boolean;
  onRemove: () => void;
}) {
  const { showToast } = useToast();
  const avatarSrc = student.photo ? `${import.meta.env.BASE_URL}${student.photo.slice(1)}` : undefined;

  const actions: [string, IconName, () => void][] = [
    ['拨打电话', 'phone', () => showToast({ message: student.phone ? '当前为模拟号码，暂不拨打' : '暂无手机号' })],
    ['添加备注', 'schedule-edit', () => showToast({ message: '添加备注暂未接入' })],
    ['临时调课', 'swap', () => {
      if (locked) showToast({ message: '请先撤销上课，再临时调课' });
      else showToast({ message: '临时调课暂未接入' });
    }],
    ['移除学员', 'minus-circle-fill', () => {
      if (locked) showToast({ message: '请先撤销上课，再移除学员' });
      else onRemove();
    }],
  ];

  return (
    <Popover
      appearance="dark"
      placement="bottom-start"
      className="rollcall-student-popover"
      label={`${student.name}的学员资料`}
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      content={<>
        <header className="rollcall-student-profile">
          <button
            type="button"
            className="rollcall-student-profile-link"
            onClick={() => {
              onOpenChange(false);
              showToast({ message: '学员详情暂未接入' });
            }}
          >
            <Avatar name={student.name} identity={student.name} src={avatarSrc} />
            <span className="rollcall-student-profile-name">
              <strong>{student.name}</strong>
              <span>{student.phone?.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1 $2 $3') ?? '—'}</span>
            </span>
            <Icon name="right" size="sm" />
          </button>
          <dl className="rollcall-student-metrics">
            <div><dt>学员类别</dt><dd>{student.category ?? '—'}</dd></div>
            <div><dt>缺勤统计</dt><dd>{student.absenceCount} 次</dd></div>
            <div><dt>可延期</dt><dd>—</dd></div>
          </dl>
        </header>
        <div className="rollcall-student-actions">
          {actions.map(([label, icon, onSelect]) => (
            <button key={label} type="button" onClick={() => { onOpenChange(false); onSelect(); }}>
              <Icon name={icon} size="md" />{label}
            </button>
          ))}
        </div>
      </>}
    />
  );
}
