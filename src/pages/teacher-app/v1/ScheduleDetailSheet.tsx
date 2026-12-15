import { useRef, useState } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { Icon } from '../../../components/ui/Icon';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { Tag, type TagTone } from '../../../components/ui/Tag';
import { AbsenceReasonSheet } from './AbsenceReasonSheet';
import { StudentAvatarPopover } from './StudentAvatarPopover';
import type { StudentLessonTag } from './student-statuses';
import './schedule.css';

export type ScheduleDetailStudent = {
  name: string;
  photo?: string;
  tag?: StudentLessonTag;
  phone?: string;
  absenceCount: number;
  present: boolean;
  note?: string;
};

export type ScheduleDetailCourse = {
  id: string;
  title: string;
  phase: 'upcoming' | 'ongoing' | 'finished' | 'canceled';
  phaseLabel: string;
  phaseTone: TagTone;
  dateLabel: string;
  start: string;
  end: string;
  campus: string;
  room: string;
  instructor: string;
  head?: string;
  assistants: readonly string[];
};

export function ScheduleDetailSheet({
  course,
  students,
  onClose,
  onRollCall,
  onAddStudent,
  onRemoveStudent,
  onViewRemovedStudents,
  onEditSchedule,
  onUndoAttendance,
  onCancelSchedule,
  onDeleteSchedule,
  onRemoveSingleStudent,
  onSaveStudentNote,
  absenceReasons,
  onSaveAbsenceReason,
  chargedCount = 0,
  trialCount = 0,
  onTempTransfer,
  onSetTrial,
}: {
  course: ScheduleDetailCourse | null;
  students: readonly ScheduleDetailStudent[];
  absenceReasons?: Readonly<Record<string, string>>;
  onSaveAbsenceReason?: (name: string, reason: string) => void;
  chargedCount?: number;
  trialCount?: number;
  onTempTransfer?: (name: string) => void;
  onSetTrial?: (name: string) => void;
  onClose: () => void;
  onRollCall: () => void;
  onAddStudent?: () => void;
  onRemoveStudent?: () => void;
  onViewRemovedStudents?: () => void;
  onEditSchedule?: () => void;
  onUndoAttendance?: () => void;
  onCancelSchedule?: () => void;
  onDeleteSchedule?: () => void;
  onRemoveSingleStudent: (name: string) => void;
  onSaveStudentNote: (name: string, note: string) => void;
}) {
  const [metaExpanded, setMetaExpanded] = useState(false);
  const [activeStudent, setActiveStudent] = useState<string | null>(null);
  const [removeStudent, setRemoveStudent] = useState<string | null>(null);
  const [undoConfirmOpen, setUndoConfirmOpen] = useState(false);
  const [pickingReasonFor, setPickingReasonFor] = useState<string | null>(null);
  const reasonTrigger = useRef<HTMLButtonElement>(null);

  const hasRecordedAttendance = course?.phase === 'finished';
  const presentStudentCount = students.filter(s => s.present).length;

  const viewRemovedStudentsAction = onViewRemovedStudents
    ? [{
        key: 'removed-students',
        label: '已调出学员',
        icon: 'schedule-student-removed' as const,
        onSelect: onViewRemovedStudents,
      }]
    : [];

  const moreActions = hasRecordedAttendance
    ? viewRemovedStudentsAction
    : [
        ...(onAddStudent ? [{ key: 'add-student', label: '加入学员', icon: 'schedule-student-add' as const, onSelect: onAddStudent }] : []),
        ...(onRemoveStudent ? [{ key: 'remove-student', label: '移出学员', icon: 'schedule-student-remove' as const, onSelect: onRemoveStudent }] : []),
        ...viewRemovedStudentsAction,
        ...(onCancelSchedule ? [{ key: 'cancel', label: '取消排课', icon: 'schedule-cancel' as const, onSelect: onCancelSchedule }] : []),
        ...(onDeleteSchedule ? [{ key: 'delete', label: '删除排课', icon: 'a-delete-oneshanchu1' as const, danger: true, onSelect: onDeleteSchedule }] : []),
      ];

  return (
    <>
      <BottomSheet
        open={course !== null}
        onOpenChange={open => {
          if (!open) {
            onClose();
            setMetaExpanded(false);
            setActiveStudent(null);
            setUndoConfirmOpen(false);
            setPickingReasonFor(null);
          }
        }}
        title="排课详情"
        className="schedule-detail-drawer"
        footer={
          course?.phase === 'canceled' ? (
            onDeleteSchedule ? (
              <div className="sheet-actions sheet-actions--single">
                <Button variant="text" tone="danger" icon="a-delete-oneshanchu1" onClick={onDeleteSchedule}>删除排课</Button>
              </div>
            ) : undefined
          ) : course ? (
            <div className="sheet-actions schedule-detail-actions">
              {moreActions.length > 0 && (
                <PopoverMenu
                  label="排课操作"
                  placement="top-start"
                  trigger={<Button variant="text" icon="more">更多</Button>}
                  actions={moreActions}
                />
              )}
              {hasRecordedAttendance
                ? (onUndoAttendance && <Button variant="text" tone="danger" icon="schedule-cancel" onClick={() => setUndoConfirmOpen(true)}>撤销上课</Button>)
                : (onEditSchedule && <Button variant="text" icon="schedule-edit" onClick={onEditSchedule}>修改排课</Button>)}
              <Button
                className={hasRecordedAttendance ? undefined : 'schedule-detail-rollcall-btn'}
                variant="text"
                icon="schedule-roll-call"
                onClick={onRollCall}
              >
                {hasRecordedAttendance ? '修改点名' : '点名'}
              </Button>
            </div>
          ) : undefined
        }
      >
        {course && (
          <div className="schedule-detail-sheet">
            <div className="schedule-detail-head">
              <h3>{course.title}</h3>
              <Tag size="sm" tone={course.phaseTone}>
                {course.phaseLabel}
              </Tag>
              <p className="schedule-detail-time">
                {course.dateLabel} · {course.start}–{course.end}
              </p>
            </div>
            <button
              type="button"
              className="schedule-detail-meta"
              aria-expanded={metaExpanded}
              onClick={() => setMetaExpanded(prev => !prev)}
            >
              <span className="schedule-detail-meta-row">
                <Icon name="location" size="sm" />
                <span>{course.campus} · {course.room}</span>
              </span>
              <span className="schedule-detail-meta-row">
                <Icon name="user" size="sm" />
                <span>
                  {[
                    `任课 ${course.instructor}`,
                    `班主任 ${course.head || '—'}`,
                    `助教 ${course.assistants.join('、') || '—'}`,
                  ].join(' · ')}
                </span>
              </span>
            </button>
            <div className="schedule-detail-students">
              <h4>{hasRecordedAttendance
                ? `出勤 ${presentStudentCount}/${students.length} · 计费 ${chargedCount} · 试听 ${trialCount}`
                : `上课学员（${students.length} 人）`}</h4>
              {students.length === 0 && <p className="schedule-detail-empty">暂无上课学员</p>}
              <ul className={hasRecordedAttendance ? 'schedule-detail-student-list' : 'schedule-detail-student-grid'} aria-label="上课学员名单">
                {students.map((student, i) => (
                  <li key={`${student.name}-${i}`} className="schedule-detail-student">
                    <StudentAvatarPopover
                      student={{
                        name: student.name,
                        tag: student.tag,
                        photo: student.photo,
                        phone: student.phone,
                        category: student.tag === '试听' ? '试听' : undefined,
                        absenceCount: student.absenceCount,
                        note: student.note,
                      }}
                      open={activeStudent === student.name}
                      onOpenChange={open => setActiveStudent(current => (open ? student.name : current === student.name ? null : current))}
                      locked={hasRecordedAttendance}
                      onSaveNote={hasRecordedAttendance ? note => onSaveStudentNote(student.name, note) : undefined}
                      onTempTransfer={() => onTempTransfer?.(student.name)}
                      onSetTrial={onSetTrial ? () => onSetTrial(student.name) : undefined}
                      noteDialogStacked
                      onRemove={() => setRemoveStudent(student.name)}
                      trigger={
                        <button type="button" className="schedule-detail-student-avatar" aria-label={`查看${student.name}的学员资料`}>
                          <Avatar name={student.name} identity={student.name} src={student.photo ? `${import.meta.env.BASE_URL}${student.photo.slice(1)}` : undefined} />
                          {student.tag && <span className="schedule-detail-student-tag" data-tag={student.tag}>{student.tag}</span>}
                        </button>
                      }
                    />
                    <div className="schedule-detail-student-info">
                      <span className="schedule-detail-student-name">{student.name}</span>
                      {student.note && <span className="schedule-student-note" title={student.note}>{student.note}</span>}
                    </div>
                    {hasRecordedAttendance && (
                      <div className="schedule-detail-attendance">
                        <span className="schedule-detail-attendance-status" data-tone={student.present ? 'success' : 'danger'}>
                          <Icon name={student.present ? 'check-circle-fill' : 'exclamation-polygon-fill'} size="sm" />
                          {student.present ? '出勤' : '缺勤'}
                        </span>
                        {!student.present && (
                          <button
                            type="button"
                            className="schedule-detail-absence-reason"
                            aria-label={`${student.name}的缺勤原因`}
                            aria-haspopup="dialog"
                            data-selected={Boolean(absenceReasons?.[student.name]) || undefined}
                            onClick={event => {
                              reasonTrigger.current = event.currentTarget;
                              setPickingReasonFor(student.name);
                            }}
                          >
                            {absenceReasons?.[student.name] ?? '缺勤原因'}<Icon name="down" size="xs" />
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
                {course.phase !== 'canceled' && !hasRecordedAttendance && (
                  <>
                    {onAddStudent && (
                      <li role="none" className="schedule-detail-student">
                        <Button
                          className="schedule-detail-roster-action"
                          variant="ghost"
                          iconOnly
                          icon="schedule-student-add"
                          aria-label="添加学员"
                          onClick={onAddStudent}
                        />
                      </li>
                    )}
                    {onRemoveStudent && (
                      <li role="none" className="schedule-detail-student">
                        <Button
                          className="schedule-detail-roster-action"
                          variant="ghost"
                          iconOnly
                          icon="schedule-student-remove"
                          aria-label="移出学员"
                          onClick={onRemoveStudent}
                        />
                      </li>
                    )}
                  </>
                )}
              </ul>
            </div>
          </div>
        )}
      </BottomSheet>

      {course && removeStudent && (
        <Dialog
          open
          stacked
          title="移出学员"
          onOpenChange={open => { if (!open) setRemoveStudent(null); }}
          actions={[
            { label: '取消' },
            {
              label: '移出',
              danger: true,
              onSelect: () => {
                onRemoveSingleStudent(removeStudent);
                setRemoveStudent(null);
              },
            },
          ]}
        >
          将{removeStudent}移出本节课名单？
        </Dialog>
      )}

      {course && undoConfirmOpen && onUndoAttendance && (
        <Dialog
          open
          stacked
          title="撤销上课"
          onOpenChange={open => { if (!open) setUndoConfirmOpen(false); }}
          actions={[
            { label: '取消' },
            {
              label: '确认撤销',
              danger: true,
              onSelect: () => {
                setUndoConfirmOpen(false);
                onUndoAttendance();
              },
            },
          ]}
        >
          撤销后将回到未点名状态，确认继续吗？
        </Dialog>
      )}

      {course && pickingReasonFor && (
        <AbsenceReasonSheet name={pickingReasonFor} value={absenceReasons?.[pickingReasonFor]}
          finalFocus={reasonTrigger}
          onSelect={reason => {
            onSaveAbsenceReason?.(pickingReasonFor, reason);
            setPickingReasonFor(null);
          }}
          onClose={() => setPickingReasonFor(null)} />
      )}
    </>
  );
}
