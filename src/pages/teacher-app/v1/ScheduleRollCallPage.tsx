import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { CaseImagePreview } from '../../../components/CaseImagePreview';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Dialog } from '../../../components/ui/Dialog';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { Search } from '../../../components/ui/Search';
import { SheetActions } from '../../../components/ui/SheetContent';
import { Stepper } from '../../../components/ui/Stepper';
import { Tag } from '../../../components/ui/Tag';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { RollCallAbsenceSheet } from './RollCallAbsenceSheet';
import { RollCallAllocationSheet, RollCallBalance, type RollCallAllocation, type RollCallChargeUnit, type RollCallPurchase } from './RollCallAllocationSheet';
import { RollCallLessonEditSheet, type RollCallLessonEditPatch } from './RollCallLessonEditSheet';
import { StudentAvatarPopover } from './StudentAvatarPopover';
import type { StudentLessonTag } from './student-statuses';
import { parseIso } from './schedule-date';
import './schedule-roll-call.css';

export type RollCallStudent = {
  name: string;
  /** 和排课详情头像上同一个标记：临加 / 试听。 */
  tag?: StudentLessonTag;
  photo?: string;
  phone?: string;
  category?: string;
  labels?: readonly string[];
  absenceCount: number;
  note?: string;
};

export type RollCallLesson = {
  title: string;
  course: string;
  chargeUnit?: RollCallChargeUnit;
  date: string;
  start: string;
  end: string;
  campus?: string;
  room?: string;
  instructor?: string;
  head?: string;
  assistants?: readonly string[];
  content?: string;
  courseware?: string;
  photos?: readonly string[];
  note?: string;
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
const demoDailyExpiries: readonly string[] = ['2026-12-31', '2026-12-15', '2027-01-20', '2026-11-30', '2027-03-01', '2026-12-20'];
const demoAdditionalPurchases: Readonly<Record<string, RollCallPurchase>> = {
  周子涵: { id: '阅读写作#1', course: '阅读写作', relation: '关联课程', balance: 8, validUntil: '2026-12-31', receiptNo: '00008821', spec: '标准价' },
  林可: { id: '漫画创作#1', course: '漫画创作', relation: '关联课程', balance: 6.5, validUntil: '2026-12-31', receiptNo: '00008825', spec: '标准价' },
};
const demoFallbackPurchases: readonly RollCallPurchase[] = [
  { id: '素描基础#1', course: '素描基础', relation: '关联课程', balance: 8, validUntil: '2026-12-31', receiptNo: '00008819', spec: '标准价' },
  { id: '漫画创作#1', course: '漫画创作', relation: '关联课程', balance: 6.5, validUntil: '2026-12-31', receiptNo: '00008825', spec: '标准价' },
];
const demoOtherCoursePurchase: RollCallPurchase = {
  id: '19秋精英班鱼香1+#1',
  course: '19秋精英班鱼香1+',
  relation: '其他课程',
  balance: 1977,
  validUntil: '',
  receiptNo: '00009054',
  spec: '标准价',
};
const demoLessonChargeUnits = 1;
const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' });
const studentNameOrder = new Intl.Collator('zh-Hans-CN');
type StudentSortKey = 'name' | 'present' | 'charge' | 'trial';
const sortOptions: readonly { key: StudentSortKey; label: string }[] = [
  { key: 'name', label: '按姓名排序' },
  { key: 'present', label: '按出勤排序' },
  { key: 'charge', label: '按计费排序' },
  { key: 'trial', label: '按试听排序' },
];

const getFileExt = (name: string) => {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index + 1).trim().toLowerCase() : '';
};

const getCoursewareIcon = (ext: string): IconName => {
  if (ext === 'ppt' || ext === 'pptx') return 'ppt';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'doc' || ext === 'docx') return 'word';
  if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') return 'excel';
  if (ext === 'txt') return 'txt';
  if (ext === 'mp4' || ext === 'mov' || ext === 'avi' || ext === 'webm') return 'shipin1';
  if (ext === 'mp3' || ext === 'wav' || ext === 'm4a' || ext === 'aac') return 'yuyin';
  if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp' || ext === 'gif') return 'tupian1';
  return 'wenjian1';
};

/** 页面配置开关打开时默认填入的演示资料：第 4 章 6 个课件 + 6 张照片（末张模拟拍照点名）。 */
const demoFillChapterTitle = '04 风景写生与光影层次';
const demoFillCoursewares: readonly string[] = [
  '第4章-风景写生构图.pptx',
  '光影层次示范视频.mp4',
  '写生练习单.pdf',
  '色彩参考图1.png',
  '色彩参考图2.jpg',
  '课后作业说明.pdf',
];
const demoFillLesson = {
  content: '学习户外风景取景构图、明暗交界线处理及冷暖光影层次表现。',
  note: '04 风景写生与光影层次：①风景写生构图 ②光影层次示范 ③写生练习单 ④色彩参考图1 ⑤色彩参考图2 ⑥课后作业说明，请按章节顺序完成预习与课后练习。',
  courseware: demoFillCoursewares.join('、'),
  photos: [1, 2, 3, 4, 5, 6].map(index => `${import.meta.env.BASE_URL}mock/students/avatar-0${index}.png`),
};

export function ScheduleRollCallPage({ lesson, initialDraft, isEditing, preview, onBack, onConfirm, onAddStudent, renderAddStudentOverlay, onRemoveStudent, onUpdateLesson, onSaveStudentNote, onTempTransfer, onSetTrial }: {
  lesson: RollCallLesson;
  initialDraft: RollCallDraft;
  isEditing: boolean;
  preview?: boolean;
  onBack: () => void;
  onConfirm: (draft: RollCallDraft) => void;
  onAddStudent: () => void;
  renderAddStudentOverlay?: (markPresent: (names: readonly string[]) => void) => ReactNode;
  onRemoveStudent: (name: string) => void;
  onEditSchedule?: (draft: RollCallDraft) => void;
  onUpdateLesson?: (patch: RollCallLessonEditPatch) => void;
  onSaveStudentNote: (name: string, note: string) => void;
  onTempTransfer?: (name: string) => void;
  onSetTrial?: (name: string) => void;
}) {
  const { showToast } = useToast();
  const chargeUnit = lesson.chargeUnit ?? '课时';
  const chargeLabel = chargeUnit === '次' ? '计费次数' : '计费课时';
  const [lessonPatch, setLessonPatch] = useState<RollCallLessonEditPatch | null>(null);
  const [demoFill, setDemoFill] = useState(() => {
    if (typeof window === 'undefined') return false;
    const query = window.location.hash.split('?')[1] ?? window.location.search.slice(1);
    return new URLSearchParams(query).get('demoFill') === '1';
  });
  // 编辑过就以编辑结果为准；没编辑过且配置开关打开时用演示资料填充这四项。
  const activeLesson = lessonPatch
    ? { ...lesson, ...lessonPatch }
    : demoFill ? { ...lesson, ...demoFillLesson } : lesson;
  const coursewareFiles = activeLesson.courseware
    ? activeLesson.courseware.split('、').map(item => item.trim()).filter(Boolean)
    : [];
  // 「内容」回显按章节在前、内容在后的顺序拼，不直接只显示内容。
  const metaChapterTitle = lessonPatch?.chapterTitle ?? (demoFill ? demoFillChapterTitle : undefined);
  const metaContent = [metaChapterTitle, activeLesson.content?.trim()].filter(Boolean).join(' · ');
  const lessonPhotos = activeLesson.photos ?? [];
  const visiblePhotoCount = lessonPhotos.length > 3 ? 2 : 3;
  const visibleCoursewareCount = coursewareFiles.length > 3 ? 2 : 3;
  // 名单直接来自排课详情，不在这里补人：两边必须一模一样。
  const students = useMemo(() => lesson.students.map((student, index) => ({
    ...student,
    balance: demoBalances[index % demoBalances.length],
    dailyExpiry: demoDailyExpiries[index % demoDailyExpiries.length],
  })), [lesson]);
  const firstTwoNames = useMemo(() => new Set(students.map(({ name }) => name)
    .sort(studentNameOrder.compare).slice(0, 2)), [students]);
  const [present, setPresent] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialDraft.present.map(name => [name, true])),
  );
  const [chargeUnits, setChargeUnits] = useState(initialDraft.chargeUnits ?? {});
  const [chargeAllocations, setChargeAllocations] = useState(initialDraft.chargeAllocations ?? {});
  const [allocationEditor, setAllocationEditor] = useState<{ name: string; purchases: RollCallPurchase[]; allocation: RollCallAllocation } | null>(null);
  const [activeStudent, setActiveStudent] = useState<string | null>(null);
  const [removeStudent, setRemoveStudent] = useState<string | null>(null);
  const [absenceSheetOpen, setAbsenceSheetOpen] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [metaPreview, setMetaPreview] = useState<{ title: string; chapter?: string; text: string } | null>(null);
  const [coursewareSheetOpen, setCoursewareSheetOpen] = useState(false);
  const [photoPreviewIndex, setPhotoPreviewIndex] = useState<number | null>(null);
  const [batchChargeOpen, setBatchChargeOpen] = useState(false);
  const [batchUnitsText, setBatchUnitsText] = useState(String(demoLessonChargeUnits));
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const moreActionsRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const addStudentTrigger = useRef<HTMLButtonElement | null>(null);
  const addStudentOpen = Boolean(renderAddStudentOverlay);
  useLayoutEffect(() => {
    if (!addStudentOpen && addStudentTrigger.current) {
      addStudentTrigger.current.focus({ preventScroll: true });
      addStudentTrigger.current = null;
    }
  }, [addStudentOpen]);
  const [sortKey, setSortKey] = useState<StudentSortKey>('name');
  const [sortDescending, setSortDescending] = useState(false);
  const [dynamicCharge, setDynamicCharge] = useState(() => {
    if (typeof window === 'undefined') return false;
    const query = window.location.hash.split('?')[1] ?? window.location.search.slice(1);
    return new URLSearchParams(query).get('dynamicCharge') === '1';
  });
  const [dailyCharge, setDailyCharge] = useState(() => {
    if (typeof window === 'undefined') return false;
    const query = window.location.hash.split('?')[1] ?? window.location.search.slice(1);
    return new URLSearchParams(query).get('dailyCharge') === '1';
  });
  const [showStudentTags, setShowStudentTags] = useState(() => {
    if (typeof window === 'undefined') return true;
    const query = window.location.hash.split('?')[1] ?? window.location.search.slice(1);
    return new URLSearchParams(query).get('studentTags') !== '0';
  });
  useEffect(() => {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'ssx-rollcall-context', active: true }, window.location.origin);
    }
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'ssx-rollcall-dynamic-charge') {
        setDynamicCharge(Boolean(event.data.value));
      }
      if (event.data?.type === 'ssx-rollcall-daily-charge') {
        setDailyCharge(Boolean(event.data.value));
      }
      if (event.data?.type === 'ssx-rollcall-student-tags') {
        setShowStudentTags(Boolean(event.data.value));
      }
      if (event.data?.type === 'ssx-rollcall-demo-fill') {
        setDemoFill(Boolean(event.data.value));
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      if (window.parent !== window) {
        window.parent.postMessage({ type: 'ssx-rollcall-context', active: false }, window.location.origin);
      }
    };
  }, []);
  const [notifyParents, setNotifyParents] = useState(false);
  const sortedStudents = useMemo(() => {
    const copy = [...students];
    const dir = sortDescending ? -1 : 1;
    if (sortKey === 'name') {
      return copy.sort((a, b) => studentNameOrder.compare(a.name, b.name) * dir);
    }
    if (sortKey === 'charge') {
      return copy.sort((a, b) => {
        const aUnits = chargeUnits[a.name] ?? (present[a.name] ? demoLessonChargeUnits : 0);
        const bUnits = chargeUnits[b.name] ?? (present[b.name] ? demoLessonChargeUnits : 0);
        return (aUnits - bUnits) * dir;
      });
    }
    if (sortKey === 'trial') {
      return copy.sort((a, b) => (Number(a.tag === '试听') - Number(b.tag === '试听')) * dir);
    }
    return copy.sort((a, b) => (Number(Boolean(present[a.name])) - Number(Boolean(present[b.name]))) * dir);
  }, [chargeUnits, present, sortDescending, sortKey, students]);
  const presentNames = students.filter(student => present[student.name]).map(student => student.name);
  const presentCount = presentNames.length;
  const absentStudents = students.filter(student => !present[student.name]);
  const presentChargedCount = students.filter(student => present[student.name] && getChargeUnits(student.name) > 0).length;
  const absentChargedStudents = dailyCharge ? [] : students.filter(student => !present[student.name] && getChargeUnits(student.name) > 0);
  const presentUnchargedStudents = dailyCharge ? [] : students.filter(student => present[student.name] && getChargeUnits(student.name) === 0);
  const absentChargedCount = absentChargedStudents.length;
  const trialCount = students.filter(student => student.tag === '试听').length;
  const trialChargedCount = students.filter(student => student.tag === '试听' && getChargeUnits(student.name) > 0).length;
  const allSelected = students.length > 0 && presentCount === students.length;
  const chargedCount = students.filter(student => getChargeUnits(student.name) > 0).length;
  const allCharged = students.length > 0 && chargedCount === students.length;

  function toggleAllCharge() {
    const nextUnits = allCharged ? 0 : demoLessonChargeUnits;
    setChargeUnits(Object.fromEntries(students.map(student => [student.name, nextUnits])));
  }

  function confirmBatchCharge() {
    const nextUnits = Number(batchUnitsText);
    if (!batchUnitsText.trim() || !Number.isFinite(nextUnits) || nextUnits < 0) {
      showToast({ message: `请输入有效的${chargeLabel}` });
      return;
    }
    setChargeUnits(Object.fromEntries(students.map(student => [student.name, nextUnits])));
    setChargeAllocations({});
    setBatchChargeOpen(false);
    showToast({ message: nextUnits > 0 ? `已批量设置全部学员为 ${nextUnits} ${chargeUnit}` : '已批量设为不计费' });
  }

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
    setChargeUnits(Object.fromEntries(students.map(student => [student.name, checked ? demoLessonChargeUnits : 0])));
  }

  function openAddStudent(event: MouseEvent<HTMLButtonElement>) {
    addStudentTrigger.current = event.currentTarget;
    onAddStudent();
  }

  const page = (
    <AppPage
      title={lesson.title}
      preview={preview}
      enterFromRight
      backIcon="left"
      backLabel="返回课表"
      onBack={onBack}
      solidNavOnScroll
      className="rollcall-page"
      scrollKey="schedule-roll-call"
      // 标题 + 下面一行小字提示，跟「选择老师」页的标题与时段提示同一套字号组合。
      navTitle={<div className="person-picker-nav-title">
        <strong className="app-page-title">{activeLesson.title}</strong>
        <p className="person-picker-availability-time">
          上课时间 <time dateTime={activeLesson.date}>{dateFormat.format(parseIso(activeLesson.date))}</time> {activeLesson.start}–{activeLesson.end}
        </p>
      </div>}
      actions={
        <>
          <button type="button" className="app-page-icon-button" aria-label="添加学员"
            onClick={openAddStudent}>
            <Icon name="plus-circle" />
          </button>
          <PopoverMenu
            label="点名更多操作"
            placement="bottom-end"
            trigger={
              <button ref={moreActionsRef} type="button" className="app-page-icon-button" aria-label="更多操作">
                <Icon name="more" />
              </button>
            }
            actions={[
              {
                key: 'photo-checkin',
                label: '拍照打卡',
                icon: 'camera',
                onSelect: () => showToast({ message: '拍照打卡暂未接入' }),
              },
              {
                key: 'edit-schedule',
                label: '编辑',
                icon: 'schedule-edit',
                onSelect: () => setEditSheetOpen(true),
              },
              {
                key: 'sort-students',
                label: '学员排序',
                icon: 'list-sort',
                onSelect: () => setSortSheetOpen(true),
              },
            ]}
          />
        </>
      }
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
            <Button onClick={() => setAbsenceSheetOpen(true)}>{isEditing ? '提交点名' : '点名上课'}</Button>
          </div>
        </div>
      }
    >
      <div className="rollcall-lesson-info" role="region" aria-label="排课信息">
        {activeLesson.instructor && (
          <span className="rollcall-lesson-info-row">
            <Icon name="user" size="sm" />
            <span>
              {[activeLesson.instructor, ...(activeLesson.assistants ?? [])].filter(Boolean).join(' · ')}
            </span>
          </span>
        )}
        <div className="rollcall-lesson-meta">
          <div className="rollcall-lesson-meta-row">
            <span className="rollcall-lesson-meta-label">内容：</span>
            {metaContent ? (
              <button
                type="button"
                className="rollcall-lesson-meta-btn"
                onClick={() => setMetaPreview({
                  title: '上课内容',
                  chapter: metaChapterTitle,
                  text: activeLesson.content?.trim() ?? '',
                })}
              >
                <span className="rollcall-lesson-meta-value">{metaContent}</span>
              </button>
            ) : (
              <span className="rollcall-lesson-meta-value" data-empty>暂无内容</span>
            )}
          </div>
          <div className="rollcall-lesson-meta-row">
            <span className="rollcall-lesson-meta-label">备注：</span>
            {activeLesson.note?.trim() ? (
              <button
                type="button"
                className="rollcall-lesson-meta-btn"
                onClick={() => setMetaPreview({ title: '备注', text: activeLesson.note!.trim() })}
              >
                <span className="rollcall-lesson-meta-value">{activeLesson.note.trim()}</span>
              </button>
            ) : (
              <span className="rollcall-lesson-meta-value" data-empty>暂无备注</span>
            )}
          </div>
          <div className="rollcall-lesson-meta-row">
            <span className="rollcall-lesson-meta-label">照片：</span>
            {lessonPhotos.length ? (
              <div className="rollcall-lesson-meta-photos">
                {lessonPhotos.slice(0, visiblePhotoCount).map((src, index) => (
                  <button
                    key={`${src}-${index}`}
                    type="button"
                    className="rollcall-lesson-meta-photo-btn"
                    aria-label={`预览第 ${index + 1} 张上课照片`}
                    onClick={() => setPhotoPreviewIndex(index)}
                  >
                    <img src={src} alt={`上课照片 ${index + 1}`} />
                  </button>
                ))}
                {lessonPhotos.length > visiblePhotoCount && (
                  <button
                    type="button"
                    className="rollcall-lesson-meta-more"
                    aria-label="预览更多上课照片"
                    onClick={() => setPhotoPreviewIndex(visiblePhotoCount)}
                  >
                    +{lessonPhotos.length - visiblePhotoCount}
                  </button>
                )}
              </div>
            ) : (
              <span className="rollcall-lesson-meta-value" data-empty>暂无照片</span>
            )}
          </div>
          <div className="rollcall-lesson-meta-row">
            <span className="rollcall-lesson-meta-label">课件：</span>
            {coursewareFiles.length > 0 ? (
              <div className="rollcall-lesson-meta-files">
                {coursewareFiles.slice(0, visibleCoursewareCount).map((file, index) => {
                  const ext = getFileExt(file);
                  return (
                    <button
                      key={`${file}-${index}`}
                      type="button"
                      className="rollcall-lesson-meta-file-btn"
                      title={file}
                      aria-label={file}
                      onClick={() => setCoursewareSheetOpen(true)}
                    >
                      <Icon name={getCoursewareIcon(ext)} className="rollcall-lesson-meta-file-icon" />
                    </button>
                  );
                })}
                {coursewareFiles.length > visibleCoursewareCount && (
                  <button
                    type="button"
                    className="rollcall-lesson-meta-more"
                    aria-label="查看全部课件"
                    onClick={() => setCoursewareSheetOpen(true)}
                  >
                    +{coursewareFiles.length - visibleCoursewareCount}
                  </button>
                )}
              </div>
            ) : (
              <span className="rollcall-lesson-meta-value" data-empty>暂无课件</span>
            )}
          </div>
        </div>
      </div>
      <div className="rollcall-list-sticky">
        <header className={`rollcall-list-header${searching ? ' is-searching' : ''}`}>
          {searching ? (
            <Search
              value={searchQuery}
              onValueChange={setSearchQuery}
              label="搜索学员"
              placeholder="搜索姓名、手机号"
              inputRef={searchInputRef}
              actionsPlacement="outside"
              actions={
                <Button
                  variant="text"
                  onClick={() => {
                    setSearchQuery('');
                    setSearching(false);
                  }}
                >
                  取消
                </Button>
              }
            />
          ) : (
            <>
              <div className="rollcall-list-heading">
                <h2>学员列表</h2>
              </div>
              <div className="rollcall-list-actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label="搜索学员"
                  onClick={() => {
                    setSearching(true);
                    requestAnimationFrame(() => searchInputRef.current?.focus());
                  }}
                >
                  <Icon name="search" />
                </button>
              </div>
            </>
          )}
        </header>
        <div className="rollcall-stats">
          <Checkbox className="rollcall-select rollcall-select-all" variant="circle" hideLabel label="全选"
            checked={allSelected} indeterminate={presentCount > 0 && !allSelected}
            onChange={selectAll} />
          <span className="rollcall-stats-text">
            <span>出勤 {presentCount}/{students.length}</span>
          </span>
          {!dailyCharge && (
            <span className={`rollcall-stats-end${dynamicCharge ? ' is-dynamic' : ''}`}>
              {!dynamicCharge && (
                <Checkbox
                  className="rollcall-select-charge"
                  variant="circle"
                  hideLabel
                  label="全选计费"
                  checked={allCharged}
                  indeterminate={chargedCount > 0 && !allCharged}
                  onChange={toggleAllCharge}
                />
              )}
              {dynamicCharge ? (
                <button
                  type="button"
                  className="rollcall-stats-batch-btn"
                  aria-label={`批量设置${chargeLabel}`}
                  onClick={() => {
                    setBatchUnitsText(String(demoLessonChargeUnits));
                    setBatchChargeOpen(true);
                  }}
                >
                  <span>计费</span>
                  <Icon name="schedule-edit" size="sm" className="rollcall-charge-icon" />
                </button>
              ) : (
                <span>计费</span>
              )}
            </span>
          )}
        </div>
      </div>
      <ul className="rollcall-list" aria-label="上课学员点名">
        {(() => {
          const trimmedQuery = searchQuery.trim();
          const visibleStudents = trimmedQuery
            ? sortedStudents.filter(student => student.name.includes(trimmedQuery) || student.phone?.includes(trimmedQuery))
            : sortedStudents;
          if (trimmedQuery && visibleStudents.length === 0) {
            return (
              <li className="rollcall-search-empty" role="status">
                <EmptyStateIllustration />
                <span>未找到匹配的学员</span>
              </li>
            );
          }
          return visibleStudents.map(student => {
          const preferredPurchase = demoAdditionalPurchases[student.name];
          const extra = preferredPurchase && preferredPurchase.course !== lesson.course
            ? preferredPurchase
            : firstTwoNames.has(student.name) ? demoFallbackPurchases.find(item => item.course !== lesson.course) : undefined;
          const primaryKey = `${lesson.course}#1`;
          const courses: RollCallPurchase[] = [{
            id: primaryKey,
            course: lesson.course,
            relation: '上课课程',
            balance: student.balance,
            validUntil: '2027-06-30',
            receiptNo: '00009054',
            spec: '标准价',
          }];
          if (extra) {
            courses.push({
              id: `${lesson.course}#2`,
              course: lesson.course,
              relation: '上课课程',
              balance: 12,
              expiredCount: 1,
              validUntil: '2027-12-31',
              receiptNo: '00009102',
              spec: '活动价',
            });
            courses.push(extra);
            courses.push(demoOtherCoursePurchase);
          }
          const savedAllocation = chargeAllocations[student.name];
          // 名单变动后仍能回显此前分配过的示例订单。
          for (const key of Object.keys(savedAllocation ?? {})) {
            if (!courses.some(item => (item.id ?? item.course) === key)) {
              const fallback = demoFallbackPurchases.find(item => (item.id ?? item.course) === key);
              courses.push(fallback ?? { id: key, course: key.split('#')[0], relation: '关联课程', balance: student.balance });
            }
          }
          const total = getChargeUnits(student.name);
          const allocation = total > 0 ? savedAllocation ?? { [primaryKey]: total } : {};
          const allocatedCourses = courses.filter(item => Object.hasOwn(allocation, item.id ?? item.course));
          const uniqueCourseNames = Array.from(new Set(allocatedCourses.map(item => item.course)));
          const courseSummary = uniqueCourseNames.length > 1
            ? `${uniqueCourseNames[0]} 等 ${uniqueCourseNames.length} 个课程`
            : uniqueCourseNames[0] ?? lesson.course;
          const openAllocation = () => setAllocationEditor({ name: student.name, purchases: courses, allocation });
          const metaItems: { key: string; text: string; isCategory?: boolean }[] = [];
          if (showStudentTags) {
            if (student.category) metaItems.push({ key: `cat-${student.category}`, text: student.category, isCategory: true });
            for (const label of student.labels ?? []) metaItems.push({ key: `lbl-${label}`, text: label });
          }
          const metaOverflow = metaItems.length > 3 ? metaItems.length - 2 : 0;
          const visibleMeta = metaOverflow > 0 ? metaItems.slice(0, 2) : metaItems;
          const hasStudentTags = visibleMeta.length > 0;
          const note = student.note && <span className="schedule-student-note" title={student.note}>{student.note}</span>;
          return <li key={student.name} className="rollcall-row" data-student-name={student.name} data-present={present[student.name] || undefined}>
            <Checkbox
              className="rollcall-select"
              variant="circle"
              hideLabel
              label={`${student.name} 出勤`}
              checked={Boolean(present[student.name])}
              onChange={checked => {
                setPresent(current => ({ ...current, [student.name]: checked }));
                setChargeUnits(current => ({ ...current, [student.name]: checked ? demoLessonChargeUnits : 0 }));
              }}
            />
            <StudentAvatarPopover
              student={student}
              open={activeStudent === student.name}
              onOpenChange={open => setActiveStudent(current => open ? student.name : current === student.name ? null : current)}
              locked={isEditing}
              onSaveNote={note => onSaveStudentNote(student.name, note)}
              onTempTransfer={() => onTempTransfer?.(student.name)}
              onSetTrial={onSetTrial ? () => onSetTrial(student.name) : undefined}
              onRemove={() => setRemoveStudent(student.name)}
              trigger={<button type="button" className="rollcall-avatar" aria-label={`查看${student.name}的学员资料`}>
                <Avatar name={student.name} identity={student.name}
                  src={student.photo ? `${import.meta.env.BASE_URL}${student.photo.slice(1)}` : undefined} />
                {student.tag && <span className="rollcall-avatar-tag" data-tag={student.tag}>{student.tag}</span>}
              </button>}
            />
            <div className="rollcall-content">
              <div className="rollcall-student-info">
                <strong className="rollcall-name">{student.name}</strong>
                {hasStudentTags && (
                  <div className="rollcall-student-meta-tags">
                    {visibleMeta.map(item => (
                      <Tag key={item.key} size="sm" tone={item.isCategory ? 'brand' : 'neutral'}>
                        {item.text}
                      </Tag>
                    ))}
                    {metaOverflow > 0 && <Tag size="sm" tone="neutral">+{metaOverflow}</Tag>}
                  </div>
                )}
                {note}
                {dailyCharge && present[student.name] && (
                  <span className="rollcall-daily-expiry">有效期至 {student.dailyExpiry}</span>
                )}
              </div>
              {!dailyCharge && (
                <div className={`rollcall-billing${dynamicCharge ? '' : ' is-fixed'}`}>
                  {dynamicCharge ? (
                    <button
                      type="button"
                      className="rollcall-charge rollcall-charge-main"
                      aria-label={`编辑${student.name}的${chargeLabel}`}
                      aria-description={total > 0 ? `当前 ${total} ${chargeUnit}` : '当前不计费'}
                      onClick={openAllocation}
                    >
                      <span>{total > 0 ? `${total} ${chargeUnit}` : '不计费'}</span>
                      <Icon name="schedule-edit" size="sm" className="rollcall-charge-icon" />
                    </button>
                  ) : courses.length > 1 ? (
                    <div className="rollcall-charge-toggle">
                      <Checkbox
                        variant="circle"
                        hideLabel
                        label={`${student.name} 计费`}
                        checked={total > 0}
                        onChange={checked => setChargeUnits(current => ({
                          ...current,
                          [student.name]: checked ? demoLessonChargeUnits : 0,
                        }))}
                      />
                      <button
                        type="button"
                        className="rollcall-charge-fixed-btn"
                        aria-label={`编辑${student.name}的${chargeLabel}`}
                        onClick={openAllocation}
                      >
                        <span className="rollcall-charge-fixed-text" data-unchecked={total === 0 || undefined}>
                          {total > 0 ? total : demoLessonChargeUnits} {chargeUnit}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <label className="rollcall-charge-toggle">
                      <Checkbox
                        variant="circle"
                        hideLabel
                        label={`${student.name} 计费`}
                        checked={total > 0}
                        onChange={checked => setChargeUnits(current => ({
                          ...current,
                          [student.name]: checked ? demoLessonChargeUnits : 0,
                        }))}
                      />
                      <span className="rollcall-charge-fixed-text" data-unchecked={total === 0 || undefined}>
                        {total > 0 ? total : demoLessonChargeUnits} {chargeUnit}
                      </span>
                    </label>
                  )}
                  {total > 0 && (
                    <div className="rollcall-billing-summary">
                      {courses.length <= 1 ? (
                        <RollCallBalance balance={student.balance} unit={chargeUnit} />
                      ) : (
                        <button
                          type="button"
                          className="rollcall-course-btn"
                          aria-label={`选择${student.name}的课消课程`}
                          onClick={openAllocation}
                        >
                          <span className="rollcall-course-summary">{courseSummary}</span>
                          {!dynamicCharge && <Icon name="schedule-edit" size="xs" className="rollcall-charge-icon" />}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </li>;
        });
        })()}
        <li className="rollcall-add-row">
          <Button variant="text" block icon="plus" onClick={openAddStudent}>添加学员</Button>
        </li>
      </ul>
      {absenceSheetOpen && <RollCallAbsenceSheet
        students={absentStudents.map(({ name, photo }) => ({
          name, photo: photo ? `${import.meta.env.BASE_URL}${photo.slice(1)}` : undefined,
        }))}
        presentCount={presentCount}
        presentChargedCount={presentChargedCount}
        absentChargedCount={absentChargedCount}
        absentChargedStudents={absentChargedStudents.map(({ name, photo }) => ({
          name,
          photo: photo ? `${import.meta.env.BASE_URL}${photo.slice(1)}` : undefined,
          chargeUnits: getChargeUnits(name),
        }))}
        presentUnchargedStudents={presentUnchargedStudents.map(({ name, photo }) => ({
          name,
          photo: photo ? `${import.meta.env.BASE_URL}${photo.slice(1)}` : undefined,
        }))}
        trialCount={trialCount}
        trialChargedCount={trialChargedCount}
        notifyParents={notifyParents}
        initialReasons={initialDraft.absenceReasons}
        onCancel={() => setAbsenceSheetOpen(false)}
        onConfirm={submitRollCall}
      />}
      {metaPreview && (
        <Dialog
          open
          title={metaPreview.title}
          onOpenChange={open => { if (!open) setMetaPreview(null); }}
          actions={[{ label: '我知道了' }]}
        >
          {metaPreview.chapter && <p className="rollcall-meta-dialog-chapter">{metaPreview.chapter}</p>}
          {metaPreview.text && <p className="rollcall-meta-dialog-text">{metaPreview.text}</p>}
        </Dialog>
      )}
      <BottomSheet
        open={coursewareSheetOpen}
        onOpenChange={setCoursewareSheetOpen}
        title={`上课课件（${coursewareFiles.length}）`}
        className="rollcall-courseware-sheet"
      >
        <CellGroup flush>
          {coursewareFiles.map((file, index) => (
            <Cell
              key={`${file}-${index}`}
              label={file}
              leading={<Icon name={getCoursewareIcon(getFileExt(file))} className="rollcall-courseware-sheet-icon" />}
              arrow
              onClick={() => showToast({ message: '课件暂未接入' })}
            />
          ))}
        </CellGroup>
      </BottomSheet>
      {removeStudent && <Dialog open title="移出学员" onOpenChange={open => { if (!open) setRemoveStudent(null); }}
        actions={[
          { label: '取消' },
          { label: '移出', danger: true, onSelect: () => {
            setPresent(current => ({ ...current, [removeStudent]: false }));
            onRemoveStudent(removeStudent);
          } },
        ]}>
        将{removeStudent}移出本节课名单？
      </Dialog>}
      {allocationEditor && <RollCallAllocationSheet
        name={allocationEditor.name} purchases={allocationEditor.purchases} allocation={allocationEditor.allocation}
        total={getChargeUnits(allocationEditor.name)}
        dynamicCharge={dynamicCharge}
        defaultChargeUnits={demoLessonChargeUnits}
        unit={chargeUnit}
        onClose={() => setAllocationEditor(null)}
        onConfirm={(total, allocation) => {
          setChargeUnits(current => ({ ...current, [allocationEditor.name]: total }));
          setChargeAllocations(current => ({ ...current, [allocationEditor.name]: allocation }));
          setAllocationEditor(null);
        }} />}
      <BottomSheet
        open={batchChargeOpen}
        mode="editor"
        className="rollcall-allocation-sheet"
        title={`批量设置${chargeLabel}`}
        onOpenChange={setBatchChargeOpen}
        footer={<SheetActions secondary={{ label: '取消', onClick: () => setBatchChargeOpen(false) }} primary={{ label: '确定', onClick: confirmBatchCharge }} />}
      >
        <Stepper label={chargeLabel} layout="horizontal" unit={chargeUnit} value={batchUnitsText} onValueChange={setBatchUnitsText} />
      </BottomSheet>
      <BottomSheet
        open={sortSheetOpen}
        onOpenChange={setSortSheetOpen}
        title="排序方式"
        finalFocus={moreActionsRef}
      >
        <div className="student-sort-options">
          {sortOptions.map(option => {
            const active = sortKey === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const nextDescending = active ? !sortDescending : option.key !== 'name';
                  setSortKey(option.key);
                  setSortDescending(nextDescending);
                  setSortSheetOpen(false);
                  showToast({ message: nextDescending ? '已按降序排列' : '已按升序排列' });
                }}
              >
                <span>
                  {option.label}
                  {active && <Icon name={sortDescending ? 'arrow-down' : 'arrow-up'} size="sm" />}
                </span>
                {active && <Icon name="check" size="sm" />}
              </button>
            );
          })}
        </div>
        <p className="student-sort-hint">再次点击已选项切换升序 / 降序</p>
      </BottomSheet>
      {editSheetOpen && (
        <RollCallLessonEditSheet
          open={editSheetOpen}
          onOpenChange={setEditSheetOpen}
          preview={preview}
          initialValue={{
            instructor: activeLesson.instructor,
            assistants: activeLesson.assistants ?? [],
            date: activeLesson.date,
            start: activeLesson.start,
            end: activeLesson.end,
            chapterTitle: lessonPatch?.chapterTitle ?? (demoFill ? demoFillChapterTitle : undefined),
            content: activeLesson.content ?? '',
            courseware: activeLesson.courseware ?? '',
            photos: activeLesson.photos ?? [],
            note: activeLesson.note ?? '',
          }}
          onSave={patch => {
            setLessonPatch(patch);
            onUpdateLesson?.(patch);
            showToast({ message: '已保存修改' });
          }}
        />
      )}
    </AppPage>
  );

  return (
    <div className="rollcall-page-stack">
      <div inert={addStudentOpen}>{page}</div>
      {renderAddStudentOverlay && <div className="rollcall-add-overlay">
        {renderAddStudentOverlay(names => {
          setPresent(current => ({ ...current, ...Object.fromEntries(names.map(name => [name, true])) }));
        })}
      </div>}
      {photoPreviewIndex !== null && activeLesson.photos?.length ? (
        <div style={{ position: 'fixed', inset: 0, zIndex: 'calc(var(--z-index-overlay) - 1)' }}>
          <CaseImagePreview
            preview={preview}
            photos={activeLesson.photos}
            initialIndex={photoPreviewIndex}
            title="照片预览"
            deletable={false}
            onBack={() => setPhotoPreviewIndex(null)}
          />
        </div>
      ) : null}
    </div>
  );
}
