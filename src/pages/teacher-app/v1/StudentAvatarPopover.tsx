import { useState, type ReactElement } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { Dialog } from '../../../components/ui/Dialog';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { Popover } from '../../../components/ui/Popover';
import { Tag } from '../../../components/ui/Tag';
import { useToast } from '../../../components/ui/useToast';
import { canSetLessonTrial, hasLessonTrial, type StudentLessonMark } from './student-statuses';
import './schedule-roll-call.css';
import './rollcall-lesson-edit.css';

export interface StudentAvatarPopoverStudent {
  name: string;
  tag?: StudentLessonMark;
  photo?: string;
  phone?: string;
  category?: string;
  labels?: readonly string[];
  absenceCount: number;
  note?: string;
}

export interface StudentAvatarPopoverInactiveInfo {
  status: '已停课' | '已流失';
  pausedAt?: string;
  note?: string;
  churnReason?: string;
}

export function StudentAvatarPopover({
  student,
  open,
  onOpenChange,
  trigger,
  locked = false,
  inactive = false,
  inactiveInfo,
  onRemove,
  onSaveNote,
  onTempTransfer,
  onSetTrial,
  noteDialogStacked,
}: {
  student: StudentAvatarPopoverStudent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactElement;
  locked?: boolean;
  inactive?: boolean;
  inactiveInfo?: StudentAvatarPopoverInactiveInfo;
  onRemove: () => void;
  onSaveNote?: (note: string) => void;
  onTempTransfer?: () => void;
  onSetTrial?: (trial: boolean) => void;
  noteDialogStacked?: boolean;
}) {
  const { showToast } = useToast();
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const avatarSrc = student.photo ? `${import.meta.env.BASE_URL}${student.photo.slice(1)}` : undefined;

  const isTrial = hasLessonTrial(student.tag);
  const actions: [label: string, icon: IconName, onSelect: () => void, danger?: boolean][] = inactive
    ? []
    : [
      ['拨打电话', 'phone', () => showToast({ message: student.phone ? '当前为模拟号码，暂不拨打' : '暂无手机号' })],
    ];
  if (!inactive) {
    if (onSaveNote) {
      actions.push([student.note ? '编辑备注' : '添加备注', 'message', () => setNoteDraft(student.note ?? '')]);
    }
    if (!locked) {
      actions.push(
        ['临时调课', 'swap', () => onTempTransfer ? onTempTransfer() : showToast({ message: '临时调课暂未接入' })],
      );
      if (canSetLessonTrial(student.tag)) {
        actions.push(['这节课设为试听', 'headphone-fill', () => onSetTrial ? onSetTrial(true) : showToast({ message: '设为试听暂未接入' })]);
      }
      if (isTrial && onSetTrial) {
        actions.push(['取消试听', 'headphone-fill', () => onSetTrial(false)]);
      }
      actions.push(['移出', 'minus-circle-fill', onRemove, true]);
    }
  }

  return <>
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
          {(student.labels?.length ?? 0) > 0 && (
            <div className="rollcall-student-labels" aria-label="学员标签">
              {student.labels!.map(label => (
                <Tag key={label} size="sm" tone="neutral">{label}</Tag>
              ))}
            </div>
          )}
          {inactiveInfo ? (
            <dl className="rollcall-student-inactive-meta">
              {inactiveInfo.status === '已停课' ? (
                <>
                  <div><dt>停课时间：</dt><dd>{inactiveInfo.pausedAt ?? '—'}</dd></div>
                  <div><dt>备注：</dt><dd>{inactiveInfo.note ?? '—'}</dd></div>
                </>
              ) : (
                <div><dt>流失原因：</dt><dd>{inactiveInfo.churnReason ?? '—'}</dd></div>
              )}
            </dl>
          ) : (
            <dl className="rollcall-student-metrics">
              <div><dt>学员类别</dt><dd>{student.category ?? '—'}</dd></div>
              <div><dt>缺勤统计</dt><dd>{student.absenceCount}次</dd></div>
            </dl>
          )}
        </header>
        {actions.length > 0 && (
          <div className="rollcall-student-actions">
            {actions.map(([label, icon, onSelect, danger]) => (
              <button key={label} type="button" data-danger={danger} onClick={() => { onOpenChange(false); onSelect(); }}>
                <Icon name={icon} size="md" data-active={icon === 'headphone-fill' && isTrial || undefined} />{label}
              </button>
            ))}
          </div>
        )}
      </>}
    />
    {noteDraft !== null && onSaveNote && (
      <Dialog open stacked={noteDialogStacked} title={`${student.name}的上课备注`}
        onOpenChange={open => { if (!open) setNoteDraft(null); }}
        actions={[
          { label: '取消' },
          { label: '保存', onSelect: () => {
            const note = noteDraft.trim();
            if (note === (student.note ?? '')) return;
            onSaveNote(note);
            showToast({ message: note ? '已保存备注' : '已清空备注' });
          } },
        ]}>
        {/* 备注输入和「修改排课 → 备注」同款：灰底输入块、默认三行文字高度（3 × 24px）、字数计数落在色块内右下角，最多 100 字。 */}
        <div className="rollcall-content-input-wrap">
          <Input label="备注" hideLabel multiline layout="external"
            className="rollcall-content-textarea"
            placeholder="请输入本节课备注" maxLength={100}
            value={noteDraft} onValueChange={next => setNoteDraft(next.slice(0, 100))} />
          <div className="rollcall-content-count">{noteDraft.length}/100</div>
        </div>
      </Dialog>
    )}
  </>;
}
