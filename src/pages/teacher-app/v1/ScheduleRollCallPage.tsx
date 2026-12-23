import { Cell } from '../../../components/ui/Cell';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Dialog } from '../../../components/ui/Dialog';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Icon } from '../../../components/ui/Icon';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { Search } from '../../../components/ui/Search';
import { SheetActions } from '../../../components/ui/SheetContent';
import { Stepper } from '../../../components/ui/Stepper';
import { Tag } from '../../../components/ui/Tag';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { RollCallAbsenceSheet } from './RollCallAbsenceSheet';
import { RollCallAllocationSheet, RollCallBalance, type RollCallAllocation, type RollCallChargeUnit, type RollCallPurchase } from './RollCallAllocationSheet';
import { LessonMeta } from './LessonMeta';
import { lessonDemoFill, readLessonDemoFill } from './lesson-meta-data';
import { RollCallLessonEditSheet, type RollCallLessonEditPatch } from './RollCallLessonEditSheet';
import { StudentAvatarPopover } from './StudentAvatarPopover';
import { useSlidePageExit } from './useSlidePageExit';
import { hasLessonTrial, type StudentLessonMark } from './student-statuses';
import { StudentLessonBadges } from './StudentLessonBadges';
import { parseIso } from './schedule-date';
import { resolveRollcallVersion } from './rollcall-version';
import './schedule-roll-call.css';

export type RollCallStudent = {
  name: string;
  /** 和排课详情头像上同一个标记：临加 / 试听。 */
  tag?: StudentLessonMark;
  /** 拍照打卡加入的学员，名字旁展示品牌色拍照打卡标记。 */
  photoCheckin?: boolean;
  photo?: string;
  phone?: string;
  category?: string;
  labels?: readonly string[];
  absenceCount: number;
  note?: string;
};

export type RollCallLesson = {
  /** 课节 id：40 人大班的课消订单演示数据按它单独开关。 */
  id?: string;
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
  chapterTitle?: string;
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
/** 非手动分配（自动分配课消）时，第一名学员模拟有 1 课时因结转/退费/转费申请被冻结，剩余数量已排除这部分。 */
const demoFrozenByStudent: Readonly<Record<string, number>> = { 安小宇: 1 };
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
/** 40 人大班（11-25 09:40 阅读写作）的课节 id：这一节的订单数据走 demoBigClassOrders 这套模拟。 */
const demoBigClassLessonId = 's-25-2';
/**
 * 40 人大班（阅读写作）的课消订单演示数据，每种情况安排一位学员：
 * - 试听 1 人（卞嘉，头像角标「试听」）没有课消订单：手动分配时行内显示「无课消收据」，自动分配时显示「剩 0.0」，都可点开计费弹层，弹层里提示「无可课消收据」；
 * - 欠费 3 人：鲍可有 2 个订单、两个都欠费；许乐、张子轩各只有 1 个订单、欠费；
 * - 多订单 2 人：白子涵、宋雨，各有「上课课程 / 关联课程 / 其他课程」三种订单；
 * - 余额为 0 的 1 人：曹宇轩，1 个「上课课程」订单、剩 0.0；
 * - 其余 33 人都是 1 个「上课课程」订单，剩余数量按名单序号错开、各不相同（见 demoBigClassRemaining）。
 */
const demoBigClassOrders: Readonly<Record<string, readonly RollCallPurchase[]>> = {
  鲍可: [
    { id: '阅读写作#1', course: '阅读写作', relation: '上课课程', balance: -3, validUntil: '2027-06-30', receiptNo: '00009054', spec: '标准价' },
    { id: '阅读写作#2', course: '阅读写作', relation: '上课课程', balance: -2.5, expiredCount: 1, validUntil: '2026-12-31', receiptNo: '00009102', spec: '活动价' },
  ],
  许乐: [
    { id: '阅读写作#1', course: '阅读写作', relation: '上课课程', balance: -4, validUntil: '2027-06-30', receiptNo: '00009060', spec: '标准价' },
  ],
  张子轩: [
    { id: '阅读写作#1', course: '阅读写作', relation: '上课课程', balance: -1.5, validUntil: '2027-06-30', receiptNo: '00009061', spec: '标准价' },
  ],
  白子涵: [
    { id: '阅读写作#1', course: '阅读写作', relation: '上课课程', balance: 19, validUntil: '2027-06-30', receiptNo: '00009054', spec: '标准价' },
    // 同一班级的学员可能持有不同校区的收据：这张是城西校区开的收据（没标的按本节课校区显示）。
    { id: '素描基础#1', course: '素描基础', relation: '关联课程', balance: 8, validUntil: '2026-12-31', receiptNo: '00008819', spec: '标准价', campus: '城西校区' },
    // 课程名故意很长：演示弹层里课程名过长时单行省略（右侧「其他课程」标签仍完整显示）。
    { id: '19秋精英班鱼香1+#1', course: '19秋精英班鱼香1+ 青少年阅读理解与创意写作专项提升强化课程', relation: '其他课程', balance: 1977, validUntil: '', receiptNo: '00009103', spec: '标准价' },
  ],
  宋雨: [
    { id: '阅读写作#1', course: '阅读写作', relation: '上课课程', balance: 12, validUntil: '2027-06-30', receiptNo: '00009070', spec: '标准价' },
    { id: '漫画创作#1', course: '漫画创作', relation: '关联课程', balance: 6.5, validUntil: '2026-12-31', receiptNo: '00008825', spec: '标准价', campus: '城西校区' },
    { id: '19秋精英班鱼香1+#1', course: '19秋精英班鱼香1+', relation: '其他课程', balance: 1977, validUntil: '', receiptNo: '00009110', spec: '标准价' },
  ],
  // 剩 0：有订单但余额刚好用完（行内显示「剩 0.0」，不是欠费）。
  曹宇轩: [
    { id: '阅读写作#1', course: '阅读写作', relation: '上课课程', balance: 0, validUntil: '2027-06-30', receiptNo: '00009054', spec: '标准价' },
  ],
};
function allocateRollCallByOrder(purchases: readonly RollCallPurchase[], total: number): RollCallAllocation {
  const first = purchases[0];
  if (!first || total <= 0) return {};

  const allocation: Record<string, number> = {};
  let remaining = total;
  for (const purchase of purchases) {
    if (remaining <= 0) break;
    const units = Math.min(remaining, Math.max(0, purchase.balance));
    if (units <= 0) continue;
    allocation[purchase.id ?? purchase.course] = units;
    remaining = Number((remaining - units).toFixed(10));
  }
  // 正余额全部用完后，仍需扣减的部分记在首个订单上。
  if (remaining > 0) {
    const key = first.id ?? first.course;
    allocation[key] = Number(((allocation[key] ?? 0) + remaining).toFixed(10));
  }
  return allocation;
}

/** 其余只有一个订单的学员：剩余数量按名单序号错开、1~40 之间互不重复（7 与 40 互质）；曹宇轩单独设为剩 0。 */
function demoBigClassRemaining(index: number) {
  return 1 + ((index * 7) % 40);
}
const demoLessonChargeUnits = 1;
const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' });
const studentNameOrder = new Intl.Collator('zh-Hans-CN');
type StudentSortKey = 'name' | 'present' | 'charge' | 'trial';
const sortOptions: readonly { key: StudentSortKey; label: string }[] = [
  { key: 'name', label: '按姓名排序' },
  { key: 'present', label: '按出勤排序' },
  { key: 'charge', label: '按课消排序' },
  { key: 'trial', label: '按试听排序' },
];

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
  onUpdateLesson?: (patch: RollCallLessonEditPatch) => void;
  onSaveStudentNote: (name: string, note: string) => void;
  onTempTransfer?: (name: string) => void;
  onSetTrial?: (name: string, trial: boolean) => void;
}) {
  const { showToast } = useToast();
  const [params] = useSearchParams();
  const manualAllocation = params.get('manualAllocation') !== '0';
  const rollCallEmpty = params.get('rollCallEmpty') === '1';
  const [previewDynamicCharge, setPreviewDynamicCharge] = useState<boolean>();
  const dynamicCharge = previewDynamicCharge ?? (params.get('dynamicCharge') === '1');
  // 点名版本：v1 是原来的固定课消勾选（圆形勾）；v2 换成带边框的课消勾选单元格（表头只把圆形勾换成 18px 纯勾）。右侧页面配置里切换。
  const chargeCheckStyle = resolveRollcallVersion(params.get('rollcallVersion')) === 'v2';
  // 返回 / 提交点名时先原路滑出，动画结束再让上层把这一页卸掉。
  const { exiting, exit, complete } = useSlidePageExit();
  const chargeUnit = lesson.chargeUnit ?? '课时';
  // 行内与弹层里的文案统一叫「课消」，单位（课时 / 次）跟在数值后面显示。
  const chargeLabel = '课消';
  const [lessonPatch, setLessonPatch] = useState<RollCallLessonEditPatch | null>(null);
  const [demoFill, setDemoFill] = useState(readLessonDemoFill);
  // 编辑过就以编辑结果为准；没编辑过且配置开关打开时用演示资料填充这四项。
  const activeLesson = lessonPatch
    ? { ...lesson, ...lessonPatch }
    : demoFill ? { ...lesson, content: lessonDemoFill.content, note: lessonDemoFill.note, courseware: lessonDemoFill.courseware, photos: lessonDemoFill.photos } : lesson;
  const metaChapterTitle = lessonPatch?.chapterTitle ?? (demoFill ? lessonDemoFill.chapterTitle : undefined);
  // 点名页这块课程资料：没有资料时整块不显示（不显示四个「-」占位）；排课详情页仍保留空状态显示。
  const hasLessonMeta = Boolean(
    metaChapterTitle || activeLesson.content?.trim() || activeLesson.note?.trim()
    || activeLesson.photos?.length || activeLesson.courseware?.trim(),
  );
  const [prevRollCallEmpty, setPrevRollCallEmpty] = useState(rollCallEmpty);
  const [emptyBaselineNames, setEmptyBaselineNames] = useState<ReadonlySet<string> | null>(() =>
    rollCallEmpty ? new Set(lesson.students.map(student => student.name)) : null,
  );
  if (rollCallEmpty !== prevRollCallEmpty) {
    setPrevRollCallEmpty(rollCallEmpty);
    setEmptyBaselineNames(rollCallEmpty ? new Set(lesson.students.map(student => student.name)) : null);
  }
  // 名单直接来自排课详情，不在这里补人：两边必须一模一样；开启空状态时仅隐藏开启前的原有学员，允许后续新加学员正常显示。
  const students = useMemo(() => {
    const source = emptyBaselineNames
      ? lesson.students.filter(student => !emptyBaselineNames.has(student.name))
      : lesson.students;
    return source.map((student, index) => ({
      ...student,
      balance: demoBalances[index % demoBalances.length],
      dailyExpiry: demoDailyExpiries[index % demoDailyExpiries.length],
    }));
  }, [emptyBaselineNames, lesson]);
  const firstTwoNames = useMemo(() => new Set(students.map(({ name }) => name)
    .sort(studentNameOrder.compare).slice(0, 2)), [students]);
  const studentIndexByName = useMemo(() => new Map(students.map((student, index) => [student.name, index])), [students]);
  const [present, setPresent] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialDraft.present.map(name => [name, true])),
  );
  // 演示：40 人大班的白子涵默认已设置两门课程课消（各 0.5 课时），行内默认显示「2 课程」。
  const defaultChargeAllocations = useCallback((): Record<string, RollCallAllocation> => (
    lesson.id === demoBigClassLessonId
      ? { 白子涵: { '阅读写作#1': 0.5, '素描基础#1': 0.5 } }
      : {}
  ), [lesson.id]);
  const [chargeUnits, setChargeUnits] = useState(initialDraft.chargeUnits ?? {});
  const [chargeAllocations, setChargeAllocations] = useState<Record<string, RollCallAllocation>>(() =>
    initialDraft.chargeAllocations ?? defaultChargeAllocations());
  const [allocationEditor, setAllocationEditor] = useState<{ name: string; purchases: RollCallPurchase[]; allocation: RollCallAllocation; editCharge?: boolean } | null>(null);
  const allocationMode = manualAllocation ? 'allocation' : allocationEditor?.editCharge ? 'amount' : 'orders';
  const [activeStudent, setActiveStudent] = useState<string | null>(null);
  const [removeStudent, setRemoveStudent] = useState<string | null>(null);
  const [absenceSheetOpen, setAbsenceSheetOpen] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [batchChargeOpen, setBatchChargeOpen] = useState(false);
  const [batchUnitsText, setBatchUnitsText] = useState(String(demoLessonChargeUnits));
  // 动态课消里批量设置过计费数量后记下这个值：之后再勾选 / 取消出勤不再改计费，保留批量结果。
  const [batchChargeUnits, setBatchChargeUnits] = useState<number | null>(null);
  // 在右侧单独给学员设过课消的名单（固定课消点课消勾选 / 点右侧计费区、动态课消在弹层里改课时）：
  // 右边设置的权重最高，之后左侧出勤勾选 / 取消、左侧全选出勤都不再覆盖右侧设好的课消。
  const [manualChargeNames, setManualChargeNames] = useState<Record<string, boolean>>({});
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
      if (event.data?.type === 'ssx-rollcall-dynamic-charge' && typeof event.data.value === 'boolean') {
        setPreviewDynamicCharge(event.data.value);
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
  // 关闭动态课消回到固定课消时，把动态模式下设过（含批量设置）的计费数量恢复为固定默认：
  // 出勤按 1 课时、缺勤不计费，同时清掉动态模式里的订单分配。
  const previousDynamicCharge = useRef(dynamicCharge);
  useEffect(() => {
    const previous = previousDynamicCharge.current;
    previousDynamicCharge.current = dynamicCharge;
    if (!previous || dynamicCharge) return;
    setChargeUnits(Object.fromEntries(students
      .filter(student => present[student.name])
      .map(student => [student.name, demoLessonChargeUnits])));
    setBatchChargeUnits(null);
    setManualChargeNames({});
    setChargeAllocations(defaultChargeAllocations());
  }, [defaultChargeAllocations, dynamicCharge, present, students]);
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
      return copy.sort((a, b) => (Number(hasLessonTrial(a.tag)) - Number(hasLessonTrial(b.tag))) * dir);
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
  const allSelected = students.length > 0 && presentCount === students.length;
  const chargedCount = students.filter(student => getChargeUnits(student.name) > 0).length;
  const allCharged = students.length > 0 && chargedCount === students.length;

  function toggleAllCharge() {
    const nextUnits = allCharged ? 0 : demoLessonChargeUnits;
    setChargeUnits(Object.fromEntries(students.map(student => [student.name, nextUnits])));
    // 表头全选课消本身就是批量把课消设统一值，清掉逐个设置过的记录。
    setManualChargeNames({});
    setBatchChargeUnits(null);
  }

  function confirmBatchCharge() {
    const nextUnits = Number(batchUnitsText);
    if (!batchUnitsText.trim() || !Number.isFinite(nextUnits) || nextUnits < 0) {
      showToast({ message: `请输入有效的${chargeLabel}` });
      return;
    }
    setChargeUnits(Object.fromEntries(students.map(student => [student.name, nextUnits])));
    setChargeAllocations({});
    setManualChargeNames({});
    setBatchChargeUnits(nextUnits);
    setBatchChargeOpen(false);
    showToast({ message: nextUnits > 0 ? `已批量设置全部学员为 ${nextUnits} ${chargeUnit}` : '已批量设为不课消' });
  }

  function getChargeUnits(name: string) {
    return chargeUnits[name] ?? (present[name] ? demoLessonChargeUnits : 0);
  }

  function getStudentPurchases(student: typeof students[number]): RollCallPurchase[] {
    if (hasLessonTrial(student.tag)) return [];
    const bigClass = lesson.id === demoBigClassLessonId;
    const preferredPurchase = demoAdditionalPurchases[student.name];
    const extra = preferredPurchase && preferredPurchase.course !== lesson.course
      ? preferredPurchase
      : firstTwoNames.has(student.name) ? demoFallbackPurchases.find(item => item.course !== lesson.course) : undefined;
    const primaryKey = `${lesson.course}#1`;
    // 试听学员没有课消订单：不伪造订单，计费弹层里走「无可课消收据」提示。
    const primaryPurchase: RollCallPurchase = {
      id: primaryKey,
      course: lesson.course,
      relation: '上课课程',
      // 40 人大班：其余单订单学员的剩余数量按名单序号各不相同，不再用 demoBalances 的旧值。
      balance: bigClass ? demoBigClassRemaining(studentIndexByName.get(student.name) ?? 0) : student.balance,
      validUntil: '2027-06-30',
      receiptNo: '00009054',
      spec: '标准价',
    };
    // 40 人大班走 demoBigClassOrders（欠费 / 多订单 / 单订单各就各位）；其他班级仍是原来的演示订单逻辑。
    const courses = bigClass ? [...(demoBigClassOrders[student.name] ?? [primaryPurchase])] : [primaryPurchase];
    if (!bigClass && extra) {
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
    return courses;
  }

  function submitRollCall(absenceReasons: Record<string, string> = {}) {
    showToast({ message: `已点名 ${presentCount} 人${notifyParents ? '，并通知家长' : ''}` });
    setAbsenceSheetOpen(false);
    const allocations = students.flatMap(student => {
      const total = getChargeUnits(student.name);
      if (total <= 0) return [];
      const allocation = manualAllocation
        ? chargeAllocations[student.name]
        : dailyCharge ? undefined : allocateRollCallByOrder(getStudentPurchases(student), total);
      return allocation && Object.keys(allocation).length > 0 ? [[student.name, allocation] as const] : [];
    });
    const draft: RollCallDraft = {
      present: presentNames,
      absenceReasons,
      chargeUnits: Object.fromEntries(students
        .filter(({ name }) => Object.hasOwn(chargeUnits, name))
        .map(({ name }) => [name, chargeUnits[name]])),
      chargeAllocations: Object.fromEntries(allocations),
    };
    // 先滑出再交给上层收起，别让页面瞬间消失。
    exit(() => onConfirm(draft));
  }

  function selectAll(checked: boolean) {
    setPresent(Object.fromEntries(students.map(student => [student.name, checked])));
    // 批量设置过计费数量时，全选出勤 / 取消全选也不覆盖已批量设好的计费；
    // 在右侧单独设过课消的学员同样保留右侧的值（右边设置的权重最高）。
    if (batchChargeUnits === null) {
      setChargeUnits(current => Object.fromEntries(students.map(student => [
        student.name,
        manualChargeNames[student.name]
          ? current[student.name] ?? (present[student.name] ? demoLessonChargeUnits : 0)
          : checked ? demoLessonChargeUnits : 0,
      ])));
    }
  }

  function toggleStudentPresent(name: string, checked: boolean) {
    setPresent(current => ({ ...current, [name]: checked }));
    // 批量设置过计费数量后，勾选 / 取消出勤不再把该学员的计费改回默认值；
    // 在右侧单独设过课消的学员也保留右侧设的值。
    if (batchChargeUnits === null && !manualChargeNames[name]) {
      setChargeUnits(current => ({ ...current, [name]: checked ? demoLessonChargeUnits : 0 }));
    }
  }

  // 右侧改了某个学员的课消：记下这个学员，之后左侧出勤勾选 / 取消、全选出勤都不再覆盖。
  function markManualCharge(name: string) {
    setManualChargeNames(current => current[name] ? current : { ...current, [name]: true });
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
      exiting={exiting}
      onExitComplete={complete}
      backIcon="left"
      backLabel="返回课表"
      onBack={() => exit(onBack)}
      solidNavOnScroll
      className={`rollcall-page${chargeCheckStyle ? ' is-charge-check' : ''}`}
      scrollKey="schedule-roll-call"
      // 标题 + 下面一行小字提示，跟「选择老师」页的标题与时段提示同一套字号组合。
      navTitle={<div className="person-picker-nav-title">
        <strong className="app-page-title">{activeLesson.title}</strong>
        <p className="person-picker-availability-time">
          <time dateTime={activeLesson.date}>{dateFormat.format(parseIso(activeLesson.date))}</time> {activeLesson.start}–{activeLesson.end}
        </p>
      </div>}
      actions={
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
              key: 'edit-schedule',
              label: '修改排课',
              icon: 'schedule-edit',
              onSelect: () => setEditSheetOpen(true),
            },
            {
              key: 'photo-checkin',
              label: '拍照点名',
              icon: 'photo-checkin-line',
              onSelect: () => showToast({ message: '拍照点名暂未接入' }),
            },
            {
              key: 'sort-students',
              label: '学员排序',
              icon: 'list-sort',
              onSelect: () => setSortSheetOpen(true),
            },
          ]}
        />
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
            <Button onClick={() => setAbsenceSheetOpen(true)}>{isEditing ? '提交点名' : `点名上课（${presentCount}）`}</Button>
          </div>
        </div>
      }
    >
      <div className="rollcall-lesson-info" role="region" aria-label="排课信息">
        {activeLesson.instructor && (
          <span className="rollcall-lesson-info-row">
            <Icon name="user" size="sm" />
            <span>
              {/* 老师行和排课详情一致：不标角色，按「任课 → 助教 → 班主任」顺序用「、」连起来列姓名。 */}
              {[...new Set([activeLesson.instructor, ...(activeLesson.assistants ?? []), activeLesson.head].filter(Boolean))].join('、')}
            </span>
          </span>
        )}
        {hasLessonMeta && <LessonMeta
          chapterTitle={metaChapterTitle}
          content={activeLesson.content}
          note={activeLesson.note}
          photos={activeLesson.photos}
          courseware={activeLesson.courseware}
          preview={preview}
        />}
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
                {/* 学员列表标题右侧的拍照点名入口：24px 高的浅底小按钮，带相机图标。 */}
                <Button
                  variant="soft"
                  size="sm"
                  icon="photo-checkin-fill"
                  className="rollcall-photo-checkin-btn"
                  onClick={() => showToast({ message: '拍照点名暂未接入' })}
                >
                  拍照点名
                </Button>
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
                <button type="button" className="app-page-icon-button" aria-label="添加学员"
                  onClick={openAddStudent}>
                  <Icon name="plus-circle" />
                </button>
              </div>
            </>
          )}
        </header>
        {students.length > 0 && <div className="rollcall-stats">
          <Checkbox className="rollcall-select rollcall-select-all" variant="circle" hideLabel label="全选"
            checked={allSelected}
            onChange={selectAll} />
          <span className="rollcall-stats-text">
            {/* 只看出勤人数：计费 / 试听统计不再放到统计条里。 */}
            <span>出勤 {presentCount}/{students.length}</span>
          </span>
          {!dailyCharge && (
            <span className={`rollcall-stats-end${dynamicCharge ? ' is-dynamic' : ''}`}>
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
                  <span>课消</span>
                  <Icon name="schedule-edit" size="sm" className="rollcall-charge-icon" />
                </button>
              ) : (
                /* 固定课消：表头「课消」和全选勾是同一个勾选控件的整体，点文字或点勾都能切换全选。
                   表头不做行内那种带边框单元格：点名 v2 下只把 20px 圆形勾换成 18px 纯勾。 */
                <Checkbox
                  className={`rollcall-select-charge is-head${chargeCheckStyle ? ' is-check-head' : ''}`}
                  variant={chargeCheckStyle ? 'check' : 'circle'}
                  placement="right"
                  label="课消"
                  ariaLabel="全选课消"
                  checked={allCharged}
                  onChange={toggleAllCharge}
                />
              )}
            </span>
          )}
        </div>}
      </div>
      <ul className="rollcall-list" aria-label="上课学员点名">
        {(() => {
          const trimmedQuery = searchQuery.trim();
          const visibleStudents = trimmedQuery
            ? sortedStudents.filter(student => student.name.includes(trimmedQuery) || student.phone?.includes(trimmedQuery))
            : sortedStudents;
          if (visibleStudents.length === 0) {
            return (
              <EmptyState
                as="li"
                className="rollcall-search-empty"
                message={trimmedQuery ? '未找到匹配的学员' : '暂无上课学员'}
                action={!trimmedQuery && (
                  <button type="button" className="rollcall-empty-add" onClick={openAddStudent}>
                    <Icon name="plus" size="sm" />添加学员
                  </button>
                )}
              />
            );
          }
          return visibleStudents.map(student => {
          const courses = getStudentPurchases(student);
          const primaryKey = `${lesson.course}#1`;
          const savedAllocation = chargeAllocations[student.name];
          // 名单变动后仍能回显此前分配过的示例订单。
          for (const key of manualAllocation && courses.length > 0 ? Object.keys(savedAllocation ?? {}) : []) {
            if (!courses.some(item => (item.id ?? item.course) === key)) {
              const fallback = demoFallbackPurchases.find(item => (item.id ?? item.course) === key);
              courses.push(fallback ?? { id: key, course: key.split('#')[0], relation: '关联课程', balance: student.balance });
            }
          }
          const total = getChargeUnits(student.name);
          // 已设置过课消分配时，不管计费课时多少（含取消勾选归 0）都保留原分配，课消课程数不跟着勾选变化；
          // 没设置过时按默认：计费 > 0 分给首个订单，否则不预分配。
          const savedAllocationCount = courses.filter(item => Object.hasOwn(savedAllocation ?? {}, item.id ?? item.course)).length;
          const allocation = courses.length > 0
            ? savedAllocationCount > 0 ? savedAllocation! : total > 0 ? { [primaryKey]: total } : {}
            : {};
          // 行内提示按课消分配方式统一：
          // 自动分配（关闭「手动分配课消订单」）只显示欠或剩余（多个订单合计，无订单即剩 0），有「关联课程」订单时带「跨」标签；
          // 手动分配显示「课消 n 课程」（n 为已分配课消的订单数，默认 1），没有订单时显示「无课消收据」，不显示「跨」标签。
          const courseCount = savedAllocationCount > 0 ? savedAllocationCount : 1;
          // 「跨」只代表关联课程订单（弹层里对应「关联课程」标签），上课课程 / 其他课程不算跨课程。
          const hasCrossCourseOrders = !manualAllocation && courses.some(item => item.relation === '关联课程');
          const totalBalance = courses.reduce((sum, item) => sum + item.balance, 0);
          // 非手动分配课消：剩余数量已排除结转/退费/转费申请冻结数量；操作区窄不放气泡，行内仅用警示图标，点击后的明细顶部说明。
          const frozenUnits = manualAllocation || lesson.id !== demoBigClassLessonId ? 0 : demoFrozenByStudent[student.name] ?? 0;
          const frozenNotice = frozenUnits > 0 ? `已排除结转/退费/转费申请冻结数量(${frozenUnits}${chargeUnit})` : '';
          const openAllocation = (editCharge = false) => setAllocationEditor({ name: student.name, purchases: courses, allocation, editCharge });
          const metaItems: { key: string; text: string; isCategory?: boolean }[] = [];
          if (showStudentTags) {
            if (student.category) metaItems.push({ key: `cat-${student.category}`, text: student.category, isCategory: true });
            for (const label of student.labels ?? []) metaItems.push({ key: `lbl-${label}`, text: label });
          }
          const metaOverflow = metaItems.length > 3 ? metaItems.length - 2 : 0;
          const visibleMeta = metaOverflow > 0 ? metaItems.slice(0, 2) : metaItems;
          const hasStudentTags = visibleMeta.length > 0;
          const note = student.note && <span className="schedule-student-note" title={student.note}>{student.note}</span>;
          // 课消摘要（剩 x / 欠 x 或「n 课程」，含「跨」标签与右侧箭头）：固定 / 动态课消都放在右侧计费列、
          // 课消勾选（或编辑）单元格下面，靠右对齐；左侧信息区只放姓名 / 标签 / 备注。
          const billingSummary = (
            <div className="rollcall-billing-summary">
              <button
                type="button"
                className="rollcall-course-btn"
                aria-label={manualAllocation ? `选择${student.name}的课消课程` : `查看${student.name}的课消订单`}
                aria-description={[hasCrossCourseOrders ? '含跨课程订单' : '', frozenNotice].filter(Boolean).join('；') || undefined}
                // 动态课消时行内「计费课时」入口与这里的订单摘要共用同一个计费弹层（都能改计费课时并查看订单）。
                onClick={() => openAllocation(dynamicCharge)}
              >
                {manualAllocation ? (
                  courses.length > 0 ? (
                    <span className="rollcall-course-summary">{courseCount} 课程</span>
                  ) : (
                    <span className="rollcall-no-order">无课消收据</span>
                  )
                ) : (
                  <>
                    <RollCallBalance balance={totalBalance} unit={chargeUnit} showUnit={false} />
                    {frozenUnits > 0 && <Icon name="exclamation-circle-fill" size="sm" className="rollcall-frozen-hint" />}
                  </>
                )}
                {hasCrossCourseOrders && <Tag className="rollcall-cross-course-tag" size="sm" tone="warning">跨</Tag>}
                {/* 动态课消时上方计费入口带编辑图标、与这里是同一个弹层，v1 不再重复展示向右箭头；
                    点名 v2 上方改成带边框的单元格后，这里的「剩 x / 欠 x」摘要保留向右箭头（和固定课消的摘要一致）。 */}
                {(!dynamicCharge || chargeCheckStyle) && <Icon name="right" size="xs" className="rollcall-charge-icon" />}
              </button>
            </div>
          );
          return <li
            key={student.name}
            className="rollcall-row"
            data-student-name={student.name}
            data-present={present[student.name] || undefined}
            // 出勤勾选的点击热区扩展到整行左侧布局：点在姓名、标签、备注、头像旁空白等没有自身事件的元素上也切换出勤；
            // 头像（打开学员资料）、计费区（计费勾选 / 订单摘要）等自带操作的控件保持原行为。
            onClick={event => {
              if ((event.target as Element).closest('button, a, input, select, textarea, label, [role="button"], [role="checkbox"], [role="link"], [role="switch"], [role="textbox"], .rollcall-billing')) return;
              toggleStudentPresent(student.name, !present[student.name]);
            }}
          >
            <Checkbox
              className="rollcall-select"
              variant="circle"
              hideLabel
              label={`${student.name} 出勤`}
              checked={Boolean(present[student.name])}
              onChange={checked => toggleStudentPresent(student.name, checked)}
            />
            <StudentAvatarPopover
              student={student}
              open={activeStudent === student.name}
              onOpenChange={open => setActiveStudent(current => open ? student.name : current === student.name ? null : current)}
              locked={isEditing}
              onSaveNote={note => onSaveStudentNote(student.name, note)}
              onTempTransfer={() => onTempTransfer?.(student.name)}
              onSetTrial={onSetTrial ? trial => onSetTrial(student.name, trial) : undefined}
              onRemove={() => setRemoveStudent(student.name)}
              trigger={<button type="button" className="rollcall-avatar" aria-label={`查看${student.name}的学员资料`}>
                <Avatar name={student.name} identity={student.name}
                  src={student.photo ? `${import.meta.env.BASE_URL}${student.photo.slice(1)}` : undefined} />
                <StudentLessonBadges mark={student.tag} className="rollcall-avatar-tag" />
              </button>}
            />
            <div className="rollcall-content">
              <div className="rollcall-student-info">
                <div className="rollcall-name-row">
                  <strong className="rollcall-name">{student.name}</strong>
                  {student.photoCheckin && (
                    <Icon name="photo-checkin" size="base" className="rollcall-photo-checkin-mark" label="拍照打卡" />
                  )}
                </div>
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
                {dailyCharge && (
                  <span className="rollcall-daily-expiry">有效期至 {student.dailyExpiry}</span>
                )}
              </div>
              {!dailyCharge && (
                <div
                  className={`rollcall-billing${dynamicCharge ? '' : ' is-fixed'}`}
                  // 固定课消：整个右侧计费区块都是计费勾选的热区（勾选单元格上方 / 左侧空白也能点），
                  // 下方课程 / 订单摘要（含摘要下面的空白区域）仍只打开计费弹层、不切换计费勾选。
                  // 点名 v2 动态课消：编辑单元格上下方的空白同样打开计费弹层（等同点编辑单元格）。
                  onClick={dynamicCharge && !chargeCheckStyle ? undefined : event => {
                    const target = event.target as Element;
                    if (target.closest('button, .ssx-checkbox')) return;
                    if (target.closest('.rollcall-billing-summary')) { openAllocation(dynamicCharge); return; }
                    if (dynamicCharge) { openAllocation(true); return; }
                    markManualCharge(student.name);
                    setChargeUnits(current => ({
                      ...current,
                      [student.name]: total > 0 ? 0 : demoLessonChargeUnits,
                    }));
                  }}
                >
                  {dynamicCharge && !manualAllocation && !chargeCheckStyle ? (
                    /* 动态课消 + 自动分配（点名 v1）：计费课时与下方剩余数量本来就是同一个弹层，合成一整块按钮作为点击区域。
                       点名 v2 走下面分开的编辑单元格 + 摘要，摘要仍在单元格下方。 */
                    <button
                      type="button"
                      className="rollcall-charge rollcall-billing-trigger"
                      aria-label={`编辑${student.name}的${chargeLabel}`}
                      aria-description={total > 0 ? `当前 ${total} ${chargeUnit}` : '当前不课消'}
                      onClick={() => openAllocation(true)}
                    >
                      <span className="rollcall-charge-main">
                        <span>{total > 0 ? `${total} ${chargeUnit}` : '不课消'}</span>
                        <span className="rollcall-charge-edit"><Icon name="schedule-edit" size="sm" className="rollcall-charge-icon" /></span>
                      </span>
                      {/* 合并按钮里不能嵌套摘要按钮，这里仍用纯展示的摘要（剩余 / 欠数量 + 跨标签）。 */}
                      <span className="rollcall-billing-summary">
                        <RollCallBalance balance={totalBalance} unit={chargeUnit} showUnit={false} />
                        {frozenUnits > 0 && <Icon name="exclamation-circle-fill" size="sm" className="rollcall-frozen-hint" />}
                        {hasCrossCourseOrders && <Tag className="rollcall-cross-course-tag" size="sm" tone="warning">跨</Tag>}
                      </span>
                    </button>
                  ) : <>
                    {dynamicCharge ? (
                      <button
                        type="button"
                        className={`rollcall-charge rollcall-charge-main${chargeCheckStyle ? ' is-edit-cell' : ''}`}
                        data-charged={total > 0 ? '' : undefined}
                        aria-label={`编辑${student.name}的${chargeLabel}`}
                        aria-description={total > 0 ? `当前 ${total} ${chargeUnit}` : '当前不课消'}
                        onClick={() => openAllocation(true)}
                      >
                        <span>{total > 0 ? `${total} ${chargeUnit}` : '不课消'}</span>
                        <span className="rollcall-charge-edit"><Icon name="schedule-edit" size="sm" className="rollcall-charge-icon" /></span>
                      </button>
                    ) : (
                      /* 固定课时：默认行内右边只保留圆形勾选框，不再显示「1 课时」文字；勾选即按固定课时计费。
                         点名 v2 下改成带边框的单元格：左边文字（未勾选「不课消」、勾选后「1 课时」）、竖线、右边 16px 纯勾。 */
                      chargeCheckStyle ? (
                        <Checkbox
                          className="rollcall-row-charge is-check"
                          variant="check"
                          placement="right"
                          label={total > 0 ? `${demoLessonChargeUnits} ${chargeUnit}` : '不课消'}
                          ariaLabel={`${student.name} 课消`}
                          checked={total > 0}
                          onChange={checked => {
                            markManualCharge(student.name);
                            setChargeUnits(current => ({
                              ...current,
                              [student.name]: checked ? demoLessonChargeUnits : 0,
                            }));
                          }}
                        />
                      ) : (
                        <Checkbox
                          className="rollcall-row-charge"
                          variant="circle"
                          hideLabel
                          label={`${student.name} 课消`}
                          checked={total > 0}
                          onChange={checked => {
                            markManualCharge(student.name);
                            setChargeUnits(current => ({
                              ...current,
                              [student.name]: checked ? demoLessonChargeUnits : 0,
                            }));
                          }}
                        />
                      )
                    )}
                    {billingSummary}
                  </>}
                </div>
              )}
            </div>
          </li>;
        });
        })()}
        {students.length > 0 && (
          <li className="rollcall-add-row">
            <Button variant="text" block icon="plus" onClick={openAddStudent}>添加学员</Button>
          </li>
        )}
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
        notifyParents={notifyParents}
        initialReasons={initialDraft.absenceReasons}
        onCancel={() => setAbsenceSheetOpen(false)}
        onConfirm={submitRollCall}
      />}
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
        key={allocationMode}
        mode={allocationMode}
        name={allocationEditor.name} purchases={allocationEditor.purchases}         allocation={allocationEditor.allocation}
        campus={lesson.campus}
        total={getChargeUnits(allocationEditor.name)}
        dynamicCharge={dynamicCharge}
        defaultChargeUnits={demoLessonChargeUnits}
        unit={chargeUnit}
        excludedFrozen={manualAllocation || lesson.id !== demoBigClassLessonId ? 0 : demoFrozenByStudent[allocationEditor.name] ?? 0}
        onClose={() => setAllocationEditor(null)}
        onConfirm={(total, allocation) => {
          if (allocationMode === 'orders') return;
          setChargeUnits(current => ({ ...current, [allocationEditor.name]: total }));
          // 在右侧弹层改过课时的学员记下来：之后左侧出勤勾选 / 取消、全选出勤都不覆盖这里的课时。
          markManualCharge(allocationEditor.name);
          if (allocationMode === 'allocation' || total !== getChargeUnits(allocationEditor.name)) {
            setChargeAllocations(current => ({ ...current, [allocationEditor.name]: allocation }));
          }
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
        <Cell label={chargeLabel} control={<>
          <Stepper label={chargeLabel} value={batchUnitsText} onValueChange={setBatchUnitsText} />
          <span className="rollcall-stepper-unit">{chargeUnit}</span>
        </>} />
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
          campus={activeLesson.campus}
          initialValue={{
            instructor: activeLesson.instructor,
            assistants: activeLesson.assistants ?? [],
            room: activeLesson.room,
            date: activeLesson.date,
            start: activeLesson.start,
            end: activeLesson.end,
            chapterTitle: lessonPatch?.chapterTitle ?? (demoFill ? lessonDemoFill.chapterTitle : undefined),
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
          setEmptyBaselineNames(current => {
            if (!current) return current;
            const next = new Set(current);
            names.forEach(name => next.delete(name));
            return next;
          });
        })}
      </div>}
    </div>
  );
}
