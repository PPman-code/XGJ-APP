import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Calendar } from '../../../components/ui/Calendar';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Dialog } from '../../../components/ui/Dialog';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { SheetActions, SheetSelectionList } from '../../../components/ui/SheetContent';
import { useToast } from '../../../components/ui/useToast';
import { demoTeacherSchool } from '../../../mocks/teacher-organization';
import { getOrganizationTeachers } from './teacher-organization';
import { ScheduleTimeSheet, ScheduleTimeSummary } from './ScheduleTimeSheet';
import { ScheduleChoiceSheet } from './ScheduleChoiceSheet';
import { scheduleRooms } from './schedule-rooms';
import { TeacherPickerPage } from './TeacherPickerPage';
import './rollcall-lesson-edit.css';

export type RollCallLessonEditPatch = {
  instructor?: string;
  assistants: readonly string[];
  room?: string;
  date: string;
  start: string;
  end: string;
  chapterTitle?: string;
  content: string;
  courseware?: string;
  photos: readonly string[];
  note: string;
};

const MAX_PHOTOS = 9;
/** 演示：拍照点名产生的照片，缩略图底部要带「拍照点名」标签。 */
const rollCallPhotoSources = new Set([
  `${import.meta.env.BASE_URL}mock/students/avatar-06.png`,
]);
type DemoCourseChapter = {
  id: string;
  title: string;
  content: string;
  coursewares?: readonly string[];
};
const demoCourseChapters: readonly DemoCourseChapter[] = [
  {
    id: 'ch-1',
    title: '01 色彩感知与三原色',
    content: '认识红黄蓝三原色，完成三原色混合与冷暖色调对比练习。',
    coursewares: ['第1章-色彩感知与三原色.pptx', '三原色调色示范视频.mp4', '课堂色彩练习单.pdf'],
  },
  {
    id: 'ch-2',
    title: '02 干湿画法与晕染',
    content: '练习水彩湿画法晕染、干画法叠色及画面水分控制技巧。',
    coursewares: ['第2章-干湿画法示范课件.pdf'],
  },
  {
    id: 'ch-3',
    title: '03 综合主题创作',
    content: '围绕自然风景主题进行构图起稿与综合水彩上色实践。',
  },
  {
    id: 'ch-4',
    title: '04 风景写生与光影层次',
    content: '学习户外风景取景构图、明暗交界线处理及冷暖光影层次表现。',
    coursewares: [
      '第4章-风景写生构图.pptx',
      '光影层次示范视频.mp4',
      '写生练习单.pdf',
      '色彩参考图1.png',
      '色彩参考图2.jpg',
      '课后作业说明.pdf',
    ],
  },
];
const allTeachers = getOrganizationTeachers(demoTeacherSchool);
const teacherIdOf = (name?: string) => allTeachers.find(item => item.name === name)?.id ?? name ?? '';
const teacherNameOf = (id: string) => allTeachers.find(item => item.id === id)?.name ?? id;

export function RollCallLessonEditSheet({
  open,
  onOpenChange,
  initialValue,
  preview,
  campus,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialValue: RollCallLessonEditPatch;
  preview?: boolean;
  /** 课节所在校区：上课教室只列这个校区的教室。 */
  campus?: string;
  onSave: (patch: RollCallLessonEditPatch) => void;
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [instructorId, setInstructorId] = useState(() => teacherIdOf(initialValue.instructor));
  const [assistantIds, setAssistantIds] = useState<string[]>(
    () => initialValue.assistants.map(teacherIdOf).filter(Boolean),
  );
  // 在线课的教室固定是「在线课堂」，不占教室，不给换。
  const [room, setRoom] = useState(initialValue.room ?? '');
  const isOnlineRoom = room === '在线课堂';
  const [date, setDate] = useState(initialValue.date);
  const [draftDate, setDraftDate] = useState(initialValue.date);
  const [time, setTime] = useState<[string, string]>([initialValue.start, initialValue.end]);
  const [content, setContent] = useState(initialValue.content);
  const [courseware, setCourseware] = useState(initialValue.courseware ?? '');
  const [chapterId, setChapterId] = useState(
    () => demoCourseChapters.find(item => item.title === initialValue.chapterTitle)?.id ?? '',
  );
  const [coursewares, setCoursewares] = useState<string[]>(() =>
    initialValue.courseware ? initialValue.courseware.split('、').filter(Boolean) : [],
  );
  const [draftChapterId, setDraftChapterId] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftCoursewares, setDraftCoursewares] = useState<string[]>([]);
  const [chaptersExpanded, setChaptersExpanded] = useState(true);
  const [photos, setPhotos] = useState<string[]>(() => [...initialValue.photos]);
  const [note, setNote] = useState(initialValue.note);
  const [subPicker, setSubPicker] = useState<'instructor' | 'assistants' | 'room' | 'date' | 'time' | 'content' | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);

  const selectedChapter = demoCourseChapters.find(item => item.id === chapterId);

  function openContentSheet() {
    setDraftChapterId(chapterId);
    setDraftContent(content);
    setDraftCoursewares(coursewares);
    setChaptersExpanded(true);
    setSubPicker('content');
  }

  const instructorName = instructorId ? teacherNameOf(instructorId) : (initialValue.instructor ?? '');
  const assistantNames = assistantIds.map(teacherNameOf);

  const dirty = instructorName !== (initialValue.instructor ?? '')
    || assistantNames.join(',') !== initialValue.assistants.join(',')
    || room !== (initialValue.room ?? '')
    || date !== initialValue.date
    || time[0] !== initialValue.start
    || time[1] !== initialValue.end
    || content !== initialValue.content
    || courseware !== (initialValue.courseware ?? '')
    || (selectedChapter?.title ?? '') !== (initialValue.chapterTitle ?? '')
    || photos.join(',') !== initialValue.photos.join(',')
    || note !== initialValue.note;

  function handleSave() {
    onSave({
      instructor: instructorName || undefined,
      assistants: assistantNames,
      room: room || undefined,
      date,
      start: time[0],
      end: time[1],
      chapterTitle: selectedChapter?.title,
      content: content.trim(),
      courseware: courseware.trim(),
      photos,
      note: note.trim(),
    });
    onOpenChange(false);
  }

  function handleAddFiles(files: FileList | null) {
    if (!files?.length) return;
    const remain = MAX_PHOTOS - photos.length;
    if (remain <= 0) {
      showToast({ message: `最多上传 ${MAX_PHOTOS} 张照片` });
      return;
    }
    const next = Array.from(files).slice(0, remain).map(file => URL.createObjectURL(file));
    setPhotos(current => [...current, ...next]);
  }

  return <>
    {/* stacked 只给全屏选老师页用（下方有 CSS 把它降到老师页下面）；日期 / 时段 / 教室这些子弹层
        靠自己的 stacked 遮罩压在编辑弹层之上，父层不能挂 stacked，否则父层视口会盖住子层遮罩。 */}
    <BottomSheet
      open={open}
      onOpenChange={next => { if (!next && !subPicker) onOpenChange(false); }}
      onCloseRequest={dirty ? () => { if (!subPicker) setDiscardOpen(true); } : undefined}
      title="修改排课"
      mode="editor"
      className="rollcall-lesson-edit-sheet"
      stacked={subPicker === 'instructor' || subPicker === 'assistants'}
      footer={<SheetActions
        secondary={{ label: '取消', onClick: () => (dirty ? setDiscardOpen(true) : onOpenChange(false)) }}
        primary={{ label: '保存', onClick: handleSave }}
      />}
    >
      <div className="rollcall-lesson-edit-body">
        <CellGroup variant="block">
          <Cell
            label="任课老师"
            value={instructorName || <span className="rollcall-lesson-edit-placeholder">请选择</span>}
            arrow
            onClick={() => setSubPicker('instructor')}
          />
          <Cell
            label="助教"
            value={assistantNames.length > 1
              ? `已选 ${assistantNames.length} 人`
              : assistantNames[0] || <span className="rollcall-lesson-edit-placeholder">请选择</span>}
            arrow
            onClick={() => setSubPicker('assistants')}
          />
          {isOnlineRoom ? (
            <Cell label="上课教室" value={room} />
          ) : (
            <Cell
              label="上课教室"
              value={room || <span className="rollcall-lesson-edit-placeholder">请选择</span>}
              arrow
              onClick={() => setSubPicker('room')}
            />
          )}
          <Cell
            label="上课日期"
            value={date}
            arrow
            onClick={() => { setDraftDate(date); setSubPicker('date'); }}
          />
          <Cell
            label="上课时段"
            value={<ScheduleTimeSummary value={time} />}
            arrow
            onClick={() => setSubPicker('time')}
          />
        </CellGroup>

        <CellGroup variant="block">
          <Cell
            label="上课内容"
            arrow
            onClick={openContentSheet}
            value={
              selectedChapter || content.trim() || coursewares.length > 0 ? (
                <span className="rollcall-content-summary">
                  <span className="rollcall-content-summary-title">
                    {selectedChapter?.title || content.trim() || `${coursewares.length} 个课件`}
                  </span>
                  {(selectedChapter && content.trim()) || coursewares.length > 0 ? (
                    <span className="rollcall-content-summary-detail">
                      {selectedChapter && content.trim() && (
                        <span className="rollcall-content-summary-line">{content.trim()}</span>
                      )}
                      {coursewares.length > 0 && (
                        <span className="rollcall-content-summary-line">{coursewares.length} 个课件</span>
                      )}
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="rollcall-lesson-edit-placeholder">请选择</span>
              )
            }
          />
          <div className="rollcall-lesson-edit-photos field-divider">
            <div className="rollcall-lesson-edit-photos-head">
              <span className="rollcall-lesson-edit-photos-label">
                上课照片
                <span className="rollcall-lesson-edit-photos-count">{photos.length}/{MAX_PHOTOS}</span>
              </span>
            </div>
            <div className="rollcall-lesson-edit-photo-grid">
              {photos.map((src, index) => (
                <div key={`${src}-${index}`} className="rollcall-lesson-edit-photo-item">
                  <img src={src} alt={`上课照片 ${index + 1}`} />
                  {rollCallPhotoSources.has(src) && (
                    <span className="rollcall-lesson-edit-photo-tag">拍照点名</span>
                  )}
                  <button
                    type="button"
                    className="rollcall-lesson-edit-photo-remove touch-target"
                    aria-label={`删除第 ${index + 1} 张照片`}
                    onClick={() => setPhotos(current => current.filter((_, i) => i !== index))}
                  >
                    <Icon name="close-circle-fill" size="base" />
                  </button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <button
                  type="button"
                  className="rollcall-lesson-edit-photo-add"
                  aria-label="上传上课照片"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Icon name="plus" size="md" />
                  <span>添加照片</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={event => {
                  handleAddFiles(event.target.files);
                  event.currentTarget.value = '';
                }}
              />
            </div>
          </div>
          <div className="rollcall-content-section rollcall-lesson-edit-note-section field-divider">
            <span className="rollcall-content-section-title">备注</span>
            <div className="rollcall-content-input-wrap">
              <Input
                layout="external"
                multiline
                hideLabel
                className="rollcall-content-textarea"
                label="备注"
                placeholder="请输入备注"
                maxLength={100}
                value={note}
                onValueChange={next => setNote(next.slice(0, 100))}
              />
              <div className="rollcall-content-count">{note.length}/100</div>
            </div>
          </div>
        </CellGroup>
      </div>
    </BottomSheet>

    {subPicker === 'date' && (
      <Calendar
        stacked
        open
        onOpenChange={next => { if (!next) setSubPicker(null); }}
        title="选择上课日期"
        confirmOnSelect
        value={draftDate}
        onChange={next => { setDraftDate(next); setDate(next); }}
        onConfirm={() => { setDate(draftDate); setSubPicker(null); }}
        minDate="2026-01-01"
        maxDate="2026-12-31"
        today={initialValue.date}
      />
    )}

    {subPicker === 'time' && (
      <ScheduleTimeSheet
        stacked
        value={time}
        onOpenChange={next => { if (!next) setSubPicker(null); }}
        onConfirm={next => { setTime(next); setSubPicker(null); }}
      />
    )}

    {subPicker === 'room' && (
      <ScheduleChoiceSheet
        stacked
        kind="room"
        open
        title="选择上课教室"
        campus={campus ? { id: campus, label: campus } : undefined}
        options={scheduleRooms.map(item => ({ value: item.room, campus: item.campus }))}
        value={room}
        onOpenChange={next => { if (!next) setSubPicker(null); }}
        onSelect={value => { setRoom(value); setSubPicker(null); }}
      />
    )}

    {subPicker === 'content' && (
      <BottomSheet
        open
        stacked
        stackLevel={2}
        mode="editor"
        className="rollcall-content-sheet"
        title="上课内容"
        onOpenChange={next => { if (!next) setSubPicker(null); }}
        footer={
          <SheetActions
            secondary={{ label: '取消', onClick: () => setSubPicker(null) }}
            primary={{
              label: '确定',
              onClick: () => {
                setChapterId(draftChapterId);
                setContent(draftContent);
                setCoursewares(draftCoursewares);
                setCourseware(draftCoursewares.join('、'));
                setSubPicker(null);
              },
            }}
          />
        }
      >
        <div className="rollcall-content-sheet-body">
          <div className="rollcall-content-section">
            <button
              type="button"
              className="rollcall-content-section-toggle"
              aria-expanded={chaptersExpanded}
              onClick={() => setChaptersExpanded(current => !current)}
            >
              <span className="rollcall-content-section-title">章节</span>
              <Icon name={chaptersExpanded ? 'up' : 'down'} size="sm" />
            </button>
            {chaptersExpanded && (
              <SheetSelectionList
                label="章节"
                value={draftChapterId}
                options={[
                  { value: '', label: '空' },
                  ...demoCourseChapters.map(item => ({
                    value: item.id,
                    label: item.title,
                    description: item.coursewares?.length ? `含 ${item.coursewares.length} 个课件` : '无课件',
                  })),
                ]}
                onChange={id => {
                  const chapter = demoCourseChapters.find(item => item.id === id);
                  setDraftChapterId(id);
                  if (chapter) {
                    setDraftContent(chapter.content.slice(0, 2000));
                    setDraftCoursewares([...(chapter.coursewares ?? [])]);
                  } else {
                    setDraftContent('');
                    setDraftCoursewares([]);
                  }
                }}
              />
            )}
          </div>
          <div className="rollcall-content-section">
            <span className="rollcall-content-section-title">内容</span>
            <div className="rollcall-content-input-wrap">
              <Input
                layout="external"
                multiline
                hideLabel
                className="rollcall-content-textarea"
                label="内容"
                placeholder="请输入上课内容"
                maxLength={2000}
                value={draftContent}
                onValueChange={next => setDraftContent(next.slice(0, 2000))}
              />
              <div className="rollcall-content-count">{draftContent.length}/2000</div>
            </div>
          </div>
        </div>
      </BottomSheet>
    )}

    {(subPicker === 'instructor' || subPicker === 'assistants') && createPortal(
      <div className="rollcall-lesson-edit-picker-layer">
        <TeacherPickerPage
          school={demoTeacherSchool}
          preview={Boolean(preview)}
          multiple={subPicker === 'assistants'}
          withRoles={false}
          selectedIds={subPicker === 'assistants' ? assistantIds : instructorId ? [instructorId] : []}
          onBack={() => setSubPicker(null)}
          onConfirm={ids => {
            if (subPicker === 'assistants') {
              setAssistantIds(ids.filter(id => id !== instructorId));
            } else {
              const nextInstructor = ids[0] ?? '';
              setInstructorId(nextInstructor);
              setAssistantIds(current => current.filter(id => id !== nextInstructor));
            }
            setSubPicker(null);
          }}
        />
      </div>,
      document.body,
    )}

    <Dialog
      stacked
      open={discardOpen}
      onOpenChange={setDiscardOpen}
      title="放弃本次修改？"
      actions={[
        { label: '继续编辑' },
        { label: '放弃修改', danger: true, onSelect: () => { setDiscardOpen(false); onOpenChange(false); } },
      ]}
    >
      关闭后，本次编辑的内容不会保存。
    </Dialog>
  </>;
}
