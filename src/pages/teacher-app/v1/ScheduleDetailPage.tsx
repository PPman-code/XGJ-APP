import { useEffect, useState } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { useToast } from '../../../components/ui/useToast';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { Tag, type TagTone } from '../../../components/ui/Tag';
import { AppPage } from './AppPage';
import { LessonMeta } from './LessonMeta';
import { RollCallLessonEditSheet, type RollCallLessonEditPatch } from './RollCallLessonEditSheet';
import { lessonDemoFill, readLessonDemoFill } from './lesson-meta-data';
import { StudentAvatarPopover } from './StudentAvatarPopover';
import { useSlidePageExit } from './useSlidePageExit';
import type { StudentLessonMark } from './student-statuses';
import { StudentLessonBadges } from './StudentLessonBadges';
import './schedule.css';

export type ScheduleDetailStudent = {
  name: string;
  photo?: string;
  tag?: StudentLessonMark;
  phone?: string;
  category?: string;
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
  date: string;
  dateLabel: string;
  start: string;
  end: string;
  campus: string;
  room: string;
  instructor: string;
  head?: string;
  assistants: readonly string[];
  /** 课程资料：点名页与详情页共用同一套「内容 / 备注 / 照片 / 课件」四行。 */
  chapterTitle?: string;
  content?: string;
  note?: string;
  photos?: readonly string[];
  courseware?: string;
};

export function ScheduleDetailPage({
  course,
  students,
  preview = false,
  onClose,
  onRollCall,
  onAddStudent,
  onRemoveStudent,
  onViewRemovedStudents,
  onSaveLesson,
  onUndoAttendance,
  onCancelSchedule,
  onDeleteSchedule,
  onRemoveSingleStudent,
  onSaveStudentNote,
  chargedCount = 0,
  trialCount = 0,
  onTempTransfer,
  onSetTrial,
}: {
  course: ScheduleDetailCourse | null;
  preview?: boolean;
  students: readonly ScheduleDetailStudent[];
  chargedCount?: number;
  trialCount?: number;
  onTempTransfer?: (name: string) => void;
  onSetTrial?: (name: string, trial: boolean) => void;
  onClose: () => void;
  onRollCall: () => void;
  onAddStudent?: () => void;
  onRemoveStudent?: () => void;
  onViewRemovedStudents?: () => void;
  /** 「修改排课」复用点名页那套编辑弹层，保存后由调用方把改动写回此课节。 */
  onSaveLesson?: (patch: RollCallLessonEditPatch) => void;
  onUndoAttendance?: (reason: string) => void;
  onCancelSchedule?: () => void;
  onDeleteSchedule?: () => void;
  onRemoveSingleStudent: (name: string) => void;
  onSaveStudentNote: (name: string, note: string) => void;
}) {
  const { showToast } = useToast();
  // 返回列表时原路滑出，动画结束再交给上层卸载。
  const { exiting, exit, complete } = useSlidePageExit();
  const [metaExpanded, setMetaExpanded] = useState(false);
  const [activeStudent, setActiveStudent] = useState<string | null>(null);
  const [removeStudent, setRemoveStudent] = useState<string | null>(null);
  const [undoConfirmOpen, setUndoConfirmOpen] = useState(false);
  const [undoReason, setUndoReason] = useState('');
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  // 「默认填入资料」开关打开时，详情页与点名页一样带出同一份演示资料。
  const [demoFill, setDemoFill] = useState(readLessonDemoFill);
  // 开关切换时同步控制详情页这块资料的显示 / 隐藏（点名页监听的是同一条消息）。
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'ssx-rollcall-demo-fill') setDemoFill(Boolean(event.data.value));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  const lessonMeta = demoFill
    ? {
        chapterTitle: course?.chapterTitle ?? lessonDemoFill.chapterTitle,
        content: course?.content ?? lessonDemoFill.content,
        note: course?.note ?? lessonDemoFill.note,
        photos: course?.photos?.length ? course.photos : lessonDemoFill.photos,
        courseware: course?.courseware ?? lessonDemoFill.courseware,
      }
    : {
        chapterTitle: course?.chapterTitle,
        content: course?.content,
        note: course?.note,
        photos: course?.photos,
        courseware: course?.courseware,
      };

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
    ? [
        ...viewRemovedStudentsAction,
        // 撤销上课收进「更多」菜单里（危险色），底部只保留「更多 + 修改点名」两个入口。
        ...(onUndoAttendance ? [{ key: 'undo', label: '撤销上课', icon: 'schedule-cancel' as const, danger: true, onSelect: () => { setUndoReason(''); setUndoConfirmOpen(true); } }] : []),
      ]
    : [
        ...(onAddStudent ? [{ key: 'add-student', label: '加入学员', icon: 'schedule-student-add' as const, onSelect: onAddStudent }] : []),
        ...(onRemoveStudent ? [{ key: 'remove-student', label: '移出学员', icon: 'schedule-student-remove' as const, onSelect: onRemoveStudent }] : []),
        ...viewRemovedStudentsAction,
        ...(onCancelSchedule ? [{ key: 'cancel', label: '取消排课', icon: 'schedule-cancel' as const, onSelect: onCancelSchedule }] : []),
        ...(onDeleteSchedule ? [{ key: 'delete', label: '删除排课', icon: 'a-delete-oneshanchu1' as const, danger: true, onSelect: onDeleteSchedule }] : []),
      ];

  // 底部操作栏沿用原来弹层页脚的三列文案按钮，只是挂到整页页面上。
  const pageFooter = course?.phase === 'canceled' ? (
    onDeleteSchedule ? (
      <div className="product-footer schedule-detail-footer">
        <div className="sheet-actions sheet-actions--single">
          <Button variant="text" tone="danger" icon="a-delete-oneshanchu1" onClick={onDeleteSchedule}>删除排课</Button>
        </div>
      </div>
    ) : undefined
  ) : course ? (
    <div className="product-footer schedule-detail-footer">
      <div className="sheet-actions schedule-detail-actions">
        {moreActions.length > 0 && (
          <PopoverMenu
            label="排课操作"
            placement="top-start"
            trigger={<Button variant="text" icon="more">更多</Button>}
            actions={moreActions}
          />
        )}
        {!hasRecordedAttendance && onSaveLesson && <Button variant="text" icon="schedule-edit" onClick={() => setEditSheetOpen(true)}>修改排课</Button>}
        <Button
          className={hasRecordedAttendance ? undefined : 'schedule-detail-rollcall-btn'}
          variant="text"
          icon="schedule-roll-call"
          onClick={onRollCall}
        >
          {hasRecordedAttendance ? '修改点名' : '点名'}
        </Button>
      </div>
    </div>
  ) : undefined;

  return (
    <>
      <AppPage
        title="排课详情"
        preview={preview}
        enterFromRight
        exiting={exiting}
        onExitComplete={complete}
        backIcon="left"
        backLabel="返回"
        onBack={() => exit(onClose)}
        className="schedule-page schedule-detail-page"
        scrollKey="schedule-detail"
        footer={pageFooter}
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
            <div className="schedule-detail-meta">
              <button
                type="button"
                className="schedule-detail-meta-toggle"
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
              <LessonMeta
                chapterTitle={lessonMeta.chapterTitle}
                content={lessonMeta.content}
                note={lessonMeta.note}
                photos={lessonMeta.photos}
                courseware={lessonMeta.courseware}
                preview={preview}
              />
            </div>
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
                        category: student.category,
                        absenceCount: student.absenceCount,
                        note: student.note,
                      }}
                      open={activeStudent === student.name}
                      onOpenChange={open => setActiveStudent(current => (open ? student.name : current === student.name ? null : current))}
                      locked={hasRecordedAttendance}
                      onSaveNote={hasRecordedAttendance ? note => onSaveStudentNote(student.name, note) : undefined}
                      onTempTransfer={() => onTempTransfer?.(student.name)}
                      onSetTrial={onSetTrial ? trial => onSetTrial(student.name, trial) : undefined}
                      noteDialogStacked
                      onRemove={() => setRemoveStudent(student.name)}
                      trigger={
                        <button type="button" className="schedule-detail-student-avatar" aria-label={`查看${student.name}的学员资料`}>
                          <Avatar name={student.name} identity={student.name} src={student.photo ? `${import.meta.env.BASE_URL}${student.photo.slice(1)}` : undefined} />
                          <StudentLessonBadges mark={student.tag} className="schedule-detail-student-tag" />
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
      </AppPage>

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
          className="schedule-undo-dialog"
          title="撤销上课"
          onOpenChange={open => { if (!open) { setUndoConfirmOpen(false); setUndoReason(''); } }}
          actions={[
            { label: '取消' },
            {
              label: '确认撤销',
              danger: true,
              closeOnSelect: false,
              onSelect: () => {
                const reason = undoReason.trim();
                if (!reason) {
                  showToast({ message: '请输入撤销原因' });
                  return;
                }
                setUndoConfirmOpen(false);
                onUndoAttendance(reason);
              },
            },
          ]}
        >
          <p className="schedule-undo-dialog-text">撤销后将回到未点名状态，确认继续吗？</p>
          <div className="schedule-undo-reason-wrap">
            <Input label="撤销原因" hideLabel multiline layout="external" className="schedule-undo-reason-input"
              placeholder="请输入撤销原因" maxLength={200}
              value={undoReason} onValueChange={next => setUndoReason(next.slice(0, 200))} />
            <div className="schedule-undo-reason-count">{undoReason.length}/200</div>
          </div>
        </Dialog>
      )}

      {course && editSheetOpen && onSaveLesson && (
        <RollCallLessonEditSheet
          open={editSheetOpen}
          onOpenChange={setEditSheetOpen}
          preview={preview}
          initialValue={{
            instructor: course.instructor,
            assistants: course.assistants,
            date: course.date,
            start: course.start,
            end: course.end,
            chapterTitle: lessonMeta.chapterTitle,
            content: lessonMeta.content ?? '',
            courseware: lessonMeta.courseware ?? '',
            photos: lessonMeta.photos ?? [],
            note: lessonMeta.note ?? '',
          }}
          onSave={patch => {
            onSaveLesson(patch);
            showToast({ message: '已保存修改' });
          }}
        />
      )}
    </>
  );
}
