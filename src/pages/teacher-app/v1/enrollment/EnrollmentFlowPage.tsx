import { SlidePageStack } from '../SlidePageStack';
import { useSlidePageExit } from '../useSlidePageExit';
import { Stepper } from '../../../../components/ui/Stepper';
import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { BottomSheet } from '../../../../components/ui/BottomSheet';
import { Button } from '../../../../components/ui/Button';
import { Cell, CellGroup } from '../../../../components/ui/Cell';
import { Checkbox } from '../../../../components/ui/Checkbox';
import { Dialog } from '../../../../components/ui/Dialog';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Icon } from '../../../../components/ui/Icon';
import { Input } from '../../../../components/ui/Input';
import { PopoverMenu } from '../../../../components/ui/PopoverMenu';
import { Radio, RadioGroup } from '../../../../components/ui/Radio';
import { Tabs } from '../../../../components/ui/Tabs';
import { Tag } from '../../../../components/ui/Tag';
import { Toggle } from '../../../../components/ui/Toggle';
import { useToast } from '../../../../components/ui/useToast';
import { Avatar } from '../../../../components/ui/Avatar';
import { AppPage } from '../AppPage';
import { AppSearch } from '../AppSearch';
import { ClassDetailLines } from '../ClassDetailLines';
import { StudentPickerPage } from '../StudentPickerPage';
import {
  CHARGE_TYPES,
  ENROLLMENT_CATALOGUE,
  RECEIPT_TAGS,
  buildCartItemFromEntry,
  buildPackageItems,
  buildTemplateItems,
  calcAllocationStatus,
  calcBaseCents,
  calcItemCents,
  calcOrderTotals,
  calcProjectLedger,
  calcReceiptSplitDefault,
  campusLabel,
  couponFixturesForStudent,
  createSeedStudents,
  discountLabel,
  formatCents,
  formatMoney,
  giftUnit,
  isCouponEligible,
  pointsAvailableCents,
  pricingSummary,
  toCents,
  todayDateString,
  tomorrowDateString,
  validateItemOffer,
  validateNextPaymentDate,
  validateReceiptSplit,
  validityLabel,
  type CatalogueEntry,
  type EnrollmentCampusId,
  type EnrollmentCartItem,
  type EnrollmentOrder,
  type EnrollmentProjectKind,
  type EnrollmentStudent,
  type ItemDiscount,
  type ShippingAddress,
} from './enrollment-model';
import { KIND_ICON_MAP } from './enrollment-kind-icon';
import {
  AccountsPickerSheet,
  CampusAllocationSheet,
  CampusPickerSheet,
  CouponPickerSheet,
  ItemEditorSheet,
  OfferSheet,
  OwnerAllocationSheet,
  PickerFilterSheet,
  ProjectKindSheet,
  type PickerFilterValues,
  ReceiptSplitSheet,
  WalletDeductionDialog,
} from './EnrollmentModals';
import {
  DuplicateStudentsView,
  NewStudentFormView,
  OcrEntrySheet,
  OcrReviewView,
} from './NewStudentFlow';
import {
  OCR_FIELD_LABELS,
  clearNewStudentDraft,
  createEmptyNewStudent,
  createEmptyOcrSession,
  findDuplicateStudents,
  hasNewStudentContent,
  readNewStudentDraft,
  stripAccountSuffix,
  writeNewStudentDraft,
  type NewStudentDraftState,
  type NewStudentPendingDraft,
  type OcrFieldKey,
  type OcrFileItem,
  type OcrSessionState,
} from './new-student-model';
import './enrollment.css';

type EnrollmentView =
  | 'edit'
  | 'students'
  | 'newStudent'
  | 'duplicateStudents'
  | 'ocrUpload'
  | 'ocrReview'
  | 'picker'
  | 'settle'
  | 'address'
  | 'pay'
  | 'waiting'
  | 'pushed'
  | 'result'
  | 'orderDetail'
  | 'receipt'
  | 'contract'
  | 'contractSign';

/** 项目右侧的价格（收费模板没有价格；班级行的明细里已有人数，不显示价格）。 */
function pickerEntryPrice(entry: CatalogueEntry): string {
  if (entry.type === '收费模板' || entry.type === '班级') return '';
  if (entry.count) return `人数 ${entry.count}`;
  return `¥${formatMoney(entry.price)}/${entry.unit}`;
}

/** 列表行与已选清单里每项的第二行：课程显示「类型 · 所属校区」，其它类型显示类别。 */
function pickerEntryMeta(entry: CatalogueEntry): string {
  const campus = campusLabel(entry.campus || 'east');
  if (entry.type === '课程') return [entry.courseKind ?? entry.category, campus].filter(Boolean).join(' · ');
  if (entry.type === '物品') return entry.category;
  if (entry.type === '套餐') return entry.detail ?? '';
  if (entry.type === '收费模板') {
    return (entry.components ?? [])
      .map((c) => ENROLLMENT_CATALOGUE.find((e) => e.id === c.id)?.name)
      .filter(Boolean)
      .join('; ');
  }
  return `${entry.category} · ${campus}`;
}

export function EnrollmentFlowPage({
  preview,
  onBack,
  onOpenOrders,
  initialStudent,
  initialView = 'edit',
  initialCampus,
  onNewStudentSaved,
}: {
  preview?: boolean;
  onBack: () => void;
  onOpenOrders?: () => void;
  initialStudent?: EnrollmentStudent;
  /** 直接从哪个视图开始：课表「添加学员」页点新增学员时直接进「新增学员」，不经过报名收费。 */
  initialView?: 'edit' | 'newStudent';
  /** 新增学员表单的默认报名校区（课表添加学员时默认这节课的校区）。 */
  initialCampus?: EnrollmentCampusId;
  /** 外部接管保存结果（如课表把新学员加进候选并勾选）；传了就不再进入报名收费页。 */
  onNewStudentSaved?: (student: EnrollmentStudent) => void;
}) {
  const { showToast, closeToast } = useToast();
  const standaloneNewStudent = initialView === 'newStudent';

  const [activeView, setView] = useState<EnrollmentView>(initialView);
  const [newStudentReturn, setNewStudentReturn] = useState<'edit' | 'students'>(standaloneNewStudent ? 'edit' : 'students');
  const isNewStudentSubView =
    activeView === 'newStudent' ||
    activeView === 'duplicateStudents' ||
    activeView === 'ocrUpload' ||
    activeView === 'ocrReview';
  const showNewStudentOverlay = isNewStudentSubView;
  const showNewStudentSubOverlay = activeView === 'duplicateStudents' || activeView === 'ocrReview';
  const showStudentPicker = activeView === 'students' || (isNewStudentSubView && newStudentReturn === 'students');
  const view = showStudentPicker || showNewStudentOverlay ? 'edit' : activeView;
  const { exiting, exit, complete } = useSlidePageExit();
  const { exiting: subOverlayExiting, exit: exitSubOverlay, complete: completeSubOverlay } = useSlidePageExit();
  const defaultCampus = initialStudent?.campus ?? initialCampus ?? 'east';
  const [campus, setCampus] = useState<EnrollmentCampusId>(defaultCampus);
  const [students, setStudents] = useState<EnrollmentStudent[]>(() => createSeedStudents(defaultCampus)
    .map(item => item.id === initialStudent?.id ? initialStudent : item));
  const [student, setStudent] = useState<EnrollmentStudent | null>(initialStudent ?? null);
  const [items, setItems] = useState<EnrollmentCartItem[]>([]);
  const itemsCardRef = useRef<HTMLElement>(null);
  const itemsHeaderAnchor = useRef<HTMLSpanElement>(null);
  const hasItems = items.length > 0;

  useEffect(() => {
    const card = itemsCardRef.current;
    const anchor = itemsHeaderAnchor.current;
    const viewport = card?.closest('.product-scroll');
    if (!card || !anchor || !viewport) return;

    const observer = new IntersectionObserver(([entry]) => {
      card.toggleAttribute('data-head-stuck', Boolean(entry?.rootBounds && entry.boundingClientRect.bottom <= entry.rootBounds.top));
    }, { root: viewport });
    observer.observe(anchor);
    return () => observer.disconnect();
  }, [view, hasItems]);

  const [walletMode, setWalletMode] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositType, setDepositType] = useState<'预存-新增' | '预存-续存'>('预存-新增');

  const [campusSheetOpen, setCampusSheetOpen] = useState(false);
  const [pendingCampus, setPendingCampus] = useState<EnrollmentCampusId | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editorBatch, setEditorBatch] = useState<{ ids: string[]; index: number } | null>(null);
  const [quickOfferItemId, setQuickOfferItemId] = useState<string | null>(null);
  const [removeConfirmId, setRemoveConfirmId] = useState<string | null>(null);

  const [intentStudentConfirm, setIntentStudentConfirm] = useState<EnrollmentStudent | null>(null);
  const [newStudent, setNewStudent] = useState<NewStudentDraftState>(() => createEmptyNewStudent());
  const studentFormRef = useRef<HTMLDivElement>(null);

  function promptStudentField(field: 'name' | 'phone' | 'account', message: string) {
    const input = studentFormRef.current?.querySelector<HTMLInputElement>(`input[name="${field}"]`);
    input?.focus();
    input?.scrollIntoView({ block: 'nearest' });
    showToast({ message });
  }
  const [pendingNewDraft, setPendingNewDraft] = useState<NewStudentPendingDraft | null>(
    () => (standaloneNewStudent ? readNewStudentDraft() : null),
  );
  const [duplicateMatches, setDuplicateMatches] = useState<EnrollmentStudent[]>([]);
  const [duplicateSignature, setDuplicateSignature] = useState('');
  const [acknowledgedDuplicates, setAcknowledgedDuplicates] = useState<string[]>([]);
  const [duplicateAlertOpen, setDuplicateAlertOpen] = useState(false);
  const [duplicateSaveErrorOpen, setDuplicateSaveErrorOpen] = useState(false);
  const [ocrSession, setOcrSession] = useState<OcrSessionState | null>(null);
  const [ocrEntryOpen, setOcrEntryOpen] = useState(false);

  const [pickerKind, setPickerKind] = useState<EnrollmentProjectKind>('课程');
  const [pickerFilters, setPickerFilters] = useState<PickerFilterValues>({});
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  // 点击「收费项目 / 添加收费项目」先进项目类型弹窗选择要选哪类项目；选完再进选择项目页。
  const [entryKindSheetOpen, setEntryKindSheetOpen] = useState(false);
  // 顶部导航标题（当前类型 + 下拉箭头）点开的项目类型弹窗，切换收费类型。
  const [kindSheetOpen, setKindSheetOpen] = useState(false);
  const kindSheetButton = useRef<HTMLButtonElement>(null);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  // 底栏「已选 N 项」点开的已选清单弹层，参考业务组件「选择学员（多选）」。
  const [pickedSheetOpen, setPickedSheetOpen] = useState(false);
  const pickedSheetButton = useRef<HTMLButtonElement>(null);
  // 选储值卡 / 收费模板（或从它们换选其它项目）会清空前面已选时的确认提示。
  const [clearPicksConfirm, setClearPicksConfirm] = useState<{ nextIds: string[]; message: string } | null>(null);

  const [orderDiscount, setOrderDiscount] = useState<ItemDiscount>({ mode: 'none', value: 0, gift: 0 });
  const [orderOfferOpen, setOrderOfferOpen] = useState(false);
  const [couponId, setCouponId] = useState('');
  const [couponSheetOpen, setCouponSheetOpen] = useState(false);
  const [pointsEnabled, setPointsEnabled] = useState(false);
  const [roundingEnabled, setRoundingEnabled] = useState(false);
  const [allocationIds, setAllocationIds] = useState<string[] | null>(null);
  const [allocationDialogOpen, setAllocationDialogOpen] = useState(false);
  const [owners, setOwners] = useState<string[]>([]);
  const [ownerRoles, setOwnerRoles] = useState<Record<string, string>>({});
  const [ownerRatios, setOwnerRatios] = useState<Record<string, number>>({});
  const [ownerSheetOpen, setOwnerSheetOpen] = useState(false);
  const [performanceCampuses, setPerformanceCampuses] = useState<EnrollmentCampusId[]>(['east']);
  const [performanceSplits, setPerformanceSplits] = useState<Record<string, number>>({ east: 100 });
  const [campusAllocSheetOpen, setCampusAllocSheetOpen] = useState(false);
  const [receiptTag, setReceiptTag] = useState<string>('线下录入');
  const [receiptTagDialogOpen, setReceiptTagDialogOpen] = useState(false);
  const [addresses, setAddresses] = useState<ShippingAddress[]>([
    { id: 'address-demo', studentId: 'u1', name: '陈小宇', phone: '13800002051', address: '示例省市 · 示例街道 1 号', isDefault: true },
  ]);
  const [selectedAddress, setSelectedAddress] = useState<ShippingAddress | null>(null);
  const [addressDraft, setAddressDraft] = useState({ name: '', phone: '', address: '', isDefault: false });
  const [publicNote, setPublicNote] = useState('');
  const [privateNote, setPrivateNote] = useState('');
  const [editingNoteKey, setEditingNoteKey] = useState<'publicNote' | 'privateNote' | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const [orders, setOrders] = useState<EnrollmentOrder[]>([]);
  const [currentOrderId, setCurrentOrderId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'二维码' | '登记' | '推送'>('登记');
  const [walletAllocations, setWalletAllocations] = useState<Record<string, number>>({});
  const [walletAmountYuan, setWalletAmountYuan] = useState(0);
  const [walletDialogOpen, setWalletDialogOpen] = useState(false);
  const [campusWalletLedger, setCampusWalletLedger] = useState<Record<string, Record<EnrollmentCampusId, number>>>({
    u1: { east: 2887500, south: 126000, west: 0 },
    u2: { east: 320000, south: 68000, west: 0 },
  });
  const [paymentAccounts, setPaymentAccounts] = useState<Array<{ name: string; amount: string }>>([
    { name: '现金', amount: '' },
  ]);
  const [accountsSheetOpen, setAccountsSheetOpen] = useState(false);
  const [nextPaymentDate, setNextPaymentDate] = useState('');
  const [paymentProjectSplit, setPaymentProjectSplit] = useState<{ manual: boolean; amounts: Record<string, number> } | null>(null);
  const [splitSheetOpen, setSplitSheetOpen] = useState(false);
  const [confirmRegOpen, setConfirmRegOpen] = useState(false);
  const [waitExitConfirmOpen, setWaitExitConfirmOpen] = useState(false);

  const [qrDataUrl, setQrDataUrl] = useState('');
  const [receiptFormat, setReceiptFormat] = useState<'A4' | '小票'>('A4');
  const [receiptZoom, setReceiptZoom] = useState(false);
  const [returnFromDetail, setReturnFromDetail] = useState<EnrollmentView>('result');
  const [returnFromSub, setReturnFromSub] = useState<EnrollmentView>('result');

  const signCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasInkRef = useRef(false);
  const nextIdRef = useRef(1);

  const currentOrder = orders.find((o) => o.id === currentOrderId) ?? null;

  const totals = calcOrderTotals({
    walletMode,
    depositAmount,
    items,
    orderDiscount,
    student,
    couponId,
    pointsEnabled,
    roundingEnabled,
  });

  useEffect(() => {
    let cancelled = false;
    if (view !== 'waiting' && view !== 'result' && view !== 'pushed') return;
    const text = `xgj-prototype-only:${view}:${currentOrderId || 'demo'}`;
    QRCode.toDataURL(text, { width: 220, margin: 2, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [view, currentOrderId]);

  const receiptImageUrl = useMemo(() => {
    if (view !== 'receipt' || !currentOrder) return '';
    const ticket = receiptFormat === '小票';
    const payment = currentOrder.payments.at(-1) ?? { amount: currentOrder.paid, wallet: 0, accounts: [] };
    const canvas = document.createElement('canvas');
    canvas.width = ticket ? 620 : 1200;
    canvas.height = ticket ? 920 + currentOrder.items.length * 90 : 760 + currentOrder.items.length * 46;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#222222';
    const left = ticket ? 36 : 56;
    const right = canvas.width - left;
    let y = 60;
    ctx.textAlign = 'center';
    ctx.font = `600 ${ticket ? 28 : 32}px sans-serif`;
    ctx.fillText('校管家标准收费收据', canvas.width / 2, y);
    y += 44;
    ctx.textAlign = 'left';
    ctx.font = '20px sans-serif';
    const pair = (label: string, val: string) => {
      ctx.textAlign = 'left';
      ctx.fillText(label, left, y);
      ctx.textAlign = 'right';
      ctx.fillText(val, right, y);
      y += 34;
    };
    pair(`学员：${currentOrder.student.name}`, `NO. ${currentOrder.receipts.at(-1) || currentOrder.id}`);
    pair(`收费校区：${campusLabel(currentOrder.campus)}`, `日期：${todayDateString()}`);
    ctx.strokeStyle = '#666666';
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    y += 30;
    for (const item of currentOrder.items) {
      pair(`${item.name} × ${item.qty}${item.unit}`, `¥${formatCents(calcItemCents(item))}`);
    }
    if (currentOrder.wallet) {
      pair('电子钱包预存', `¥${formatCents(currentOrder.total)}`);
    }
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    y += 30;
    pair('订单应收合计', `¥${formatCents(currentOrder.total)}`);
    pair('本次实收金额', `¥${formatCents(payment.amount)}`);
    pair('累计已收 / 剩余待收', `¥${formatCents(currentOrder.paid)} / ¥${formatCents(currentOrder.total - currentOrder.paid)}`);
    y += 12;
    ctx.textAlign = 'left';
    ctx.fillText('原型示例 · 不作为真实收费凭据', left, y);
    return canvas.toDataURL('image/png');
  }, [view, receiptFormat, currentOrder]);

  function resetDraft() {
    setItems([]);
    setWalletMode(false);
    setDepositAmount('');
    setOrderDiscount({ mode: 'none', value: 0, gift: 0 });
    setCouponId('');
    setPointsEnabled(false);
    setRoundingEnabled(false);
    setAllocationIds(null);
    setOwners([]);
    setOwnerRoles({});
    setOwnerRatios({});
    setPerformanceCampuses([campus]);
    setPerformanceSplits({ [campus]: 100 });
    setPublicNote('');
    setPrivateNote('');
    setPhotos([]);
    setSelectedAddress(null);
  }

  function handleCampusSwitch(next: EnrollmentCampusId) {
    if (next === campus) return;
    if (!student && !items.length) {
      setCampus(next);
      setPerformanceCampuses([next]);
      setPerformanceSplits({ [next]: 100 });
      return;
    }
    setPendingCampus(next);
  }

  function validateEditStep(): string {
    if (!student) return '请先选择学员。';
    if (!walletMode && !items.length) return '请先添加收费项目。';
    for (const x of items) {
      const err = validateItemOffer(x, x.discount);
      if (err) return err;
    }
    return '';
  }

  function saveOrderAndGo(intent: 'pay' | 'push') {
    const err = validateEditStep();
    if (err) {
      showToast({ message: err });
      return;
    }
    if (walletMode && (!Number.isFinite(Number(depositAmount)) || toCents(depositAmount) <= 0)) {
      showToast({ message: '请输入大于0的预存金额。' });
      return;
    }
    if (totals.total <= 0) {
      showToast({ message: '当前演示请保留大于0的应收金额。' });
      return;
    }
    const seq = nextIdRef.current++;
    const id = `${todayDateString().slice(2).replaceAll('-', '')}102000${String(orders.length + seq).padStart(5, '0')}`;
    const newOrder: EnrollmentOrder = {
      id,
      student: { ...student! },
      campus,
      wallet: walletMode,
      items: structuredClone(items),
      total: totals.total,
      totals,
      roundingEnabled,
      paid: 0,
      receipts: [],
      payments: [],
      owners: [...owners],
      ownerMode: 'ratio',
      ownerRoles: { ...ownerRoles },
      ownerAmounts: {},
      ownerRatios: { ...ownerRatios },
      performance: [...performanceCampuses],
      performanceSplits: { ...performanceSplits },
      couponId,
      publicNote,
      privateNote,
      photos: [...photos],
      receiptTag,
      shippingAddress: selectedAddress ? { ...selectedAddress } : null,
      allocationIds: allocationIds ? [...allocationIds] : null,
      nextPaymentDate: '',
      pushStatus: intent === 'push' ? '已模拟推送' : '未推送',
      createdAt: `${todayDateString()} ${new Date().toTimeString().slice(0, 5)}`,
      creator: '李老师',
    };
    setOrders((prev) => [newOrder, ...prev]);
    setCurrentOrderId(id);
    setPaymentAmount((totals.total / 100).toFixed(2));
    setWalletAllocations({});
    setWalletAmountYuan(0);
    setPaymentAccounts([{ name: '现金', amount: (totals.total / 100).toFixed(2) }]);
    setPaymentProjectSplit(null);
    setNextPaymentDate('');
    setPaymentMethod(intent === 'push' ? '推送' : '登记');
    setView(intent === 'push' ? 'pushed' : 'pay');
  }

  function validateCurrentPayment(): string {
    if (!currentOrder) return '未找到订单。';
    const amountCents = toCents(paymentAmount);
    const walletCents = toCents(walletAmountYuan);
    const remain = currentOrder.total - currentOrder.paid;
    if (!Number.isFinite(Number(paymentAmount)) || amountCents <= 0 || amountCents > remain) {
      return '本次交费金额须大于0，且不超过剩余待收金额。';
    }
    if (walletCents < 0 || walletCents > amountCents || (currentOrder.wallet && walletCents > 0)) {
      return '请检查电子钱包冲减金额。';
    }
    if (paymentMethod === '登记' && amountCents > walletCents) {
      if (!paymentAccounts.length) return '请选择收款账户，并填写金额。';
      const sum = paymentAccounts.reduce((s, a) => s + toCents(a.amount), 0);
      if (sum !== amountCents - walletCents) {
        return '各账户收款合计与另需收取金额不一致。';
      }
    }
    if (!currentOrder.wallet && amountCents < remain) {
      if (!validateNextPaymentDate(nextPaymentDate)) {
        return '下次交费日期只能选择今天之后的日期，请重新设置。';
      }
      const splitValues = paymentProjectSplit?.manual
        ? calcProjectLedger(currentOrder).map((r) => paymentProjectSplit.amounts[r.id] ?? 0)
        : calcReceiptSplitDefault(currentOrder, amountCents);
      const splitErr = validateReceiptSplit(currentOrder, splitValues, amountCents);
      if (splitErr) return splitErr;
    }
    return '';
  }

  function finishPayment() {
    if (!currentOrder) return;
    const err = validateCurrentPayment();
    if (err) {
      showToast({ message: err });
      return;
    }
    const amountCents = toCents(paymentAmount);
    const walletCents = toCents(walletAmountYuan);
    const accounts =
      paymentMethod === '登记' && amountCents > walletCents
        ? paymentAccounts.map((a) => ({ name: a.name, amount: toCents(a.amount) }))
        : amountCents > walletCents
          ? [{ name: paymentMethod === '二维码' ? '二维码收款' : '家长线上支付', amount: amountCents - walletCents }]
          : [];

    const ledgerRows = calcProjectLedger(currentOrder);
    const splitAmounts = paymentProjectSplit?.manual
      ? ledgerRows.map((r) => paymentProjectSplit.amounts[r.id] ?? 0)
      : calcReceiptSplitDefault(currentOrder, amountCents);
    const updatedLedger = ledgerRows.map((r, i) => ({ ...r, paid: r.paid + splitAmounts[i] }));

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== currentOrder.id) return o;
        const nextPaid = o.paid + amountCents;
        return {
          ...o,
          paid: nextPaid,
          receipts: [...o.receipts, `R-${o.id}-${o.receipts.length + 1}`],
          nextPaymentDate: nextPaid < o.total ? nextPaymentDate : '',
          projectReceivables: updatedLedger,
          payments: [
            ...o.payments,
            {
              amount: amountCents,
              wallet: walletCents,
              walletCampuses: { ...walletAllocations },
              accounts,
              date: `${todayDateString()} ${new Date().toTimeString().slice(0, 5)}`,
              projectAllocations: updatedLedger.map((r, i) => ({
                id: r.id,
                name: r.name,
                amount: splitAmounts[i],
                remaining: r.due - r.paid,
              })),
              allocationMode: paymentProjectSplit?.manual ? 'manual' : 'default',
              nextPaymentDate,
            },
          ],
        };
      }),
    );

    if (currentOrder.wallet) {
      setCampusWalletLedger((prev) => {
        const stuMap = prev[currentOrder.student.id] ?? { east: 0, south: 0, west: 0 };
        return {
          ...prev,
          [currentOrder.student.id]: { ...stuMap, [currentOrder.campus]: (stuMap[currentOrder.campus] || 0) + amountCents },
        };
      });
    } else if (walletCents > 0) {
      setCampusWalletLedger((prev) => {
        const stuMap = { ...(prev[currentOrder.student.id] ?? { east: 0, south: 0, west: 0 }) };
        for (const [cId, val] of Object.entries(walletAllocations)) {
          const cid = cId as EnrollmentCampusId;
          stuMap[cid] = Math.max(0, (stuMap[cid] || 0) - toCents(val));
        }
        return { ...prev, [currentOrder.student.id]: stuMap };
      });
    }

    setView('result');
  }

  /** 点击「收费项目」先弹出项目类型弹窗选要选哪一类，选完进入项目选择页（页内可再通过顶部标题下拉切换 / 混选）。 */
  function openPicker() {
    if (!student) {
      showToast({ message: '请先选择收费学员。' });
      return;
    }
    setPickerFilters({});
    setPickedIds([]);
    setPickedSheetOpen(false);
    setKindSheetOpen(false);
    setEntryKindSheetOpen(true);
  }

  /** 在入口的项目类型弹窗里选好类型：带上该类型进入选择项目页。 */
  function selectEntryKind(kind: EnrollmentProjectKind) {
    setEntryKindSheetOpen(false);
    setPickerKind(kind);
    setView('picker');
  }

  /**
   * 切换收费项目类型（来自顶部标题下拉的项目类型弹窗）：类型之间不互斥，
   * 已选项目跨类型保留（课程 / 班级 / 物品 / 套餐可同时选），最后一起确定；只清掉当前类型的筛选。
   */
  function selectPickerKind(kind: EnrollmentProjectKind) {
    if (kind === pickerKind) return;
    setPickerKind(kind);
    setPickerFilters({});
    setPickedSheetOpen(false);
  }

  /** 储值卡和收费模板只能单独购买，选中会清空前面的已选；其它类型（课程 / 班级 / 物品 / 套餐）叠加。 */
  const isSoloKind = (kind: EnrollmentProjectKind | undefined) => kind === '储值卡' || kind === '收费模板';

  /**
   * 多选规则：课程 / 班级 / 物品可同时选，套餐是课物班储的组合、和它们叠加；
   * 储值卡、收费模板单独购买——选中会清空前面的已选，先选了它们再选其它项目也会清空它们，两种清空都先弹提示确认。
   */
  function togglePicked(id: string) {
    const entry = ENROLLMENT_CATALOGUE.find((x) => x.id === id);
    if (!entry) return;
    // 再点一次已选项只是取消，不涉及清空，直接处理。
    if (pickedIds.includes(id)) {
      setPickedIds(pickedIds.filter((x) => x !== id));
      return;
    }
    const others = pickedIds.filter((x) => x !== id);
    const kindOf = (cartId: string) => ENROLLMENT_CATALOGUE.find((e) => e.id === cartId)?.type;
    if (isSoloKind(entry.type)) {
      if (others.length) {
        setClearPicksConfirm({
          nextIds: [id],
          message: `${entry.type}需单独购买，选择后会清空前面已选的 ${others.length} 项项目。`,
        });
        return;
      }
      setPickedIds([id]);
      return;
    }
    const soloPicked = others.find((x) => isSoloKind(kindOf(x)));
    if (soloPicked) {
      const soloType = kindOf(soloPicked)!;
      setClearPicksConfirm({
        nextIds: [id],
        message: `${soloType}需单独购买，选择其它项目会清空已选的${soloType}。`,
      });
      return;
    }
    setPickedIds((prev) => [...prev.filter((x) => x !== id), id]);
  }

  /** 在已选清单弹层里移除一项；删空后关闭弹层。 */
  function removePicked(id: string) {
    if (pickedIds.length === 1 && pickedIds[0] === id) setPickedSheetOpen(false);
    setPickedIds((prev) => prev.filter((x) => x !== id));
  }

  function handleAddPickedItems() {
    if (!pickedIds.length) {
      showToast({ message: '请先选择至少一个项目。' });
      return;
    }
    setPickedSheetOpen(false);
    const newItems: EnrollmentCartItem[] = [];
    let hasSolo = false;
    for (const id of pickedIds) {
      const entry = ENROLLMENT_CATALOGUE.find((x) => x.id === id);
      if (!entry) continue;
      if (entry.type === '套餐') {
        const batch = buildPackageItems(entry, nextIdRef.current);
        nextIdRef.current += batch.length + 2;
        newItems.push(...batch);
      } else if (entry.type === '收费模板') {
        hasSolo = true;
        const batch = buildTemplateItems(entry, nextIdRef.current);
        nextIdRef.current += batch.length + 2;
        newItems.push(...batch);
      } else {
        if (entry.type === '储值卡') hasSolo = true;
        newItems.push(buildCartItemFromEntry(entry, nextIdRef.current++));
      }
    }
    // 课程 / 班级 / 物品 / 套餐叠加：追加到已有项目后面；储值卡 / 收费模板单独购买：直接覆盖前面的选择
    // （整单里已有储值卡 / 收费模板时，新选的其它项目也要覆盖它们，不能同单）。
    const orderHasSolo = items.some((x) => x.type === '储值卡' || Boolean(x.templateId));
    setItems((prev) => (hasSolo || orderHasSolo ? newItems : [...prev, ...newItems]));
    setWalletMode(false);
    if (newItems.length) {
      setEditorBatch({ ids: newItems.map((x) => x.id), index: 0 });
      setEditingItemId(newItems[0].id);
    }
    setView('edit');
  }

  useEffect(() => {
    if (!['newStudent', 'duplicateStudents', 'ocrUpload', 'ocrReview'].includes(activeView) || pendingNewDraft) return;
    const timer = window.setTimeout(() => {
      if (hasNewStudentContent(newStudent)) {
        writeNewStudentDraft({ newStudent, campus, savedAt: Date.now() });
      } else {
        clearNewStudentDraft();
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [activeView, newStudent, campus, pendingNewDraft]);

  /** 退出新增学员子流程：课表直接进来的整页交还调用方，收费流程里回到上一层（选择学员 / 报名收费）。 */
  function leaveNewStudentFlow() {
    if (standaloneNewStudent) {
      onBack();
      return;
    }
    setView(newStudentReturn);
  }

  function openNewStudentFlow(returnTo: 'edit' | 'students') {
    setNewStudentReturn(returnTo);
    setNewStudent(createEmptyNewStudent());
    setAcknowledgedDuplicates([]);
    setDuplicateMatches([]);
    setDuplicateSignature('');
    setPendingNewDraft(readNewStudentDraft());
    setView('newStudent');
  }

  function handleCheckDuplicate(field: 'name' | 'phone', draftOverride?: NewStudentDraftState) {
    if (activeView !== 'newStudent') return;
    const draft = draftOverride ?? newStudent;
    const value = draft[field].trim();
    if (!value || (field === 'phone' && !/^1\d{10}$/.test(value))) return;
    const signature = `${field}|${value}`;
    if (acknowledgedDuplicates.includes(signature)) return;
    const matches = findDuplicateStudents(students, draft, field);
    if (!matches.length) return;
    setDuplicateMatches(matches);
    setDuplicateSignature(signature);
    setDuplicateAlertOpen(true);
  }

  function handleRecognizeFiles(files: OcrFileItem[]) {
    if (!files.length) return;
    const hasId = files.some((f) => f.kind === 'id');
    const hasDoc = files.some((f) => f.kind !== 'id');
    showToast({ type: 'loading', message: `正在识别 ${files.length} 张图片…` });

    window.setTimeout(() => {
      const values: Partial<Record<OcrFieldKey, string>> = hasId
        ? {
            name: '林晓禾',
            gender: '女',
            idNumber: '000000200308160024',
            birthday: '2003-08-16',
            address: '示例市青禾区学苑路18号',
          }
        : {
            name: '陈子墨',
            phone: '13800001022',
            gender: '男',
            school: '育才小学',
          };
      if (hasId && hasDoc) {
        values.phone = '13800001022';
        values.school = '育才小学';
      }
      const rows = (Object.entries(values) as Array<[OcrFieldKey, string]>).map(([key, original]) => {
        const previous = newStudent[key] || '';
        return {
          key,
          original,
          value: key === 'school' ? '' : original,
          needsMatch: key === 'school',
          selected: key !== 'school',
          previous,
          merge: previous ? ('keep' as const) : ('replace' as const),
        };
      });
      closeToast();
      setOcrSession({ ...createEmptyOcrSession(), files, rows });
      setView('ocrReview');
    }, 900);
  }

  function handleConfirmOcrFill() {
    if (!ocrSession) return;
    const selected = ocrSession.rows.filter((row) => row.selected);
    for (const row of selected) {
      if (!row.value.trim() || (row.key === 'phone' && !/^1\d{10}$/.test(row.value.trim()))) {
        const errorMsg =
          row.key === 'school' ? '请选择对应学校后再填入。' : `请核对${OCR_FIELD_LABELS[row.key]}后再填入。`;
        setOcrSession((prev) => (prev ? { ...prev, error: errorMsg } : null));
        return;
      }
    }
    setNewStudent((prev) => {
      const next = { ...prev };
      for (const row of selected) {
        if (!(row.previous && row.merge === 'keep')) {
          next[row.key] = row.value.trim();
        }
      }
      if (
        selected.some((row) =>
          (['gender', 'birthday', 'idNumber', 'address', 'school'] as OcrFieldKey[]).includes(row.key),
        )
      ) {
        next.more = true;
      }
      if (next.name.trim() && (!next.account || next.account === prev.accountAutoName)) {
        next.account = next.name.trim();
        next.accountAutoName = next.name.trim();
      }
      return next;
    });
    exitSubOverlay(() => {
      setOcrSession(null);
      setView('newStudent');
      showToast({ message: '识别结果已填入，可继续修改' });
    });
  }

  function handlePageBack() {
    if (activeView === 'students') {
      setView('edit');
      return;
    }
    if (activeView === 'edit') {
      onBack();
      return;
    }
    if (view === 'waiting') {
      setWaitExitConfirmOpen(true);
      return;
    }
    if (view === 'picker' || view === 'settle') {
      if (view === 'settle') setWalletMode(false);
      setView('edit');
      return;
    }
    if (activeView === 'newStudent') {
      leaveNewStudentFlow();
      return;
    }
    if (activeView === 'duplicateStudents') {
      if (duplicateSignature) {
        setAcknowledgedDuplicates((prev) => (prev.includes(duplicateSignature) ? prev : [...prev, duplicateSignature]));
      }
      setView('newStudent');
      return;
    }
    if (activeView === 'ocrUpload') {
      setOcrSession((prev) => (prev ? { ...prev, token: prev.token + 1, busy: false } : null));
      setOcrSession(null);
      setView('newStudent');
      return;
    }
    if (activeView === 'ocrReview') {
      setOcrSession(null);
      setView('newStudent');
      return;
    }
    if (view === 'address') {
      setView('settle');
      return;
    }
    if (view === 'pay' || view === 'pushed' || view === 'result') {
      onBack();
      return;
    }
    if (view === 'orderDetail') {
      setView(returnFromDetail);
      return;
    }
    if (view === 'receipt' || view === 'contract') {
      setView(returnFromSub);
      return;
    }
    if (view === 'contractSign') {
      setView('contract');
    }
  }

  const pageTitleMap: Record<EnrollmentView, string> = {
    edit: '报名收费',
    students: '选择学员',
    newStudent: '新增学员',
    duplicateStudents: '可能重复的学员',
    ocrUpload: 'AI识别录入',
    ocrReview: '核对识别结果',
    picker: '选择项目',
    settle: walletMode ? '预存电子钱包' : '核对订单',
    address: '编辑收货地址',
    pay: '收款',
    waiting: '二维码收款',
    pushed: '订单已推送',
    result: '收款成功',
    orderDetail: '订单详情',
    receipt: '查看收据',
    contract: '电子合同',
    contractSign: '手写签名',
  };

  // 套餐 / 收费模板没有筛选维度；收费模板单独购买（单选），其余类型都可以多选、跨类型混选。
  const isFilterlessKind = pickerKind === '套餐' || pickerKind === '收费模板';
  const filteredCatalogue = ENROLLMENT_CATALOGUE.filter((x) => {
    if (x.type !== pickerKind) return false;
    if (isFilterlessKind) return true;
    if (pickerFilters.grade && x.grade !== pickerFilters.grade) return false;
    if (pickerFilters.subject && (x.subject ?? x.category) !== pickerFilters.subject) return false;
    if (pickerFilters.courseKind && x.courseKind !== pickerFilters.courseKind) return false;
    if (pickerFilters.form && x.form !== pickerFilters.form) return false;
    if (pickerFilters.unit && x.unit !== pickerFilters.unit) return false;
    if (pickerFilters.category && x.category !== pickerFilters.category) return false;
    return true;
  });

  // 已选清单弹层里的项目：按项目列表的顺序排（和学员多选的已选名单一样跟列表顺序一致）。
  const pickedEntries = ENROLLMENT_CATALOGUE.filter((x) => pickedIds.includes(x.id));

  // 班级明细：和业务组件「选择班级」一致的两行（课程 + 人数 / 任课老师 + 校区），列表与已选清单共用。
  function renderClassDetail(entry: CatalogueEntry) {
    const [enrolledCount, capacityCount] = (entry.count ?? '').split('/').map(Number);
    return (
      <ClassDetailLines
        teacher={entry.teacher}
        campus={campusLabel(entry.campus || 'east')}
        course={entry.course}
        enrolled={Number.isFinite(enrolledCount) ? enrolledCount : undefined}
        capacity={Number.isFinite(capacityCount) ? capacityCount : undefined}
      />
    );
  }

  // 项目列表行：列表和搜索结果共用。课程和班级统一用多选行（勾选对齐标题）：
  // 课程是「课程名称 / 类型 · 所属校区 / 价格」，班级是「班级名称 / 班级明细（与选择班级一致）」。
  // `onPicked` 用于搜索结果里点选后收起搜索页（学员多选同款）。
  function renderPickerEntry(entry: CatalogueEntry, onPicked?: () => void) {
    const selected = pickedIds.includes(entry.id);
    const togglePick = () => {
      togglePicked(entry.id);
      // 参考学员多选：搜索里点未选的直接选中并收起搜索页；点已选的只是取消，留在搜索页里方便继续调整。
      if (pickerKind === '收费模板' || !selected) onPicked?.();
    };
    if (entry.type === '课程' || entry.type === '班级') {
      return (
        <button
          key={entry.id}
          type="button"
          className="ce-picker-row field-divider"
          onClick={togglePick}
        >
          <span className="ce-picker-row-check" onClick={(event) => event.stopPropagation()}>
            <Checkbox label={entry.name} hideLabel checked={selected} onChange={togglePick} />
          </span>
          <span className="ce-picker-row-main">
            <span className="ce-picker-row-title">
              <strong>{entry.name}</strong>
            </span>
            {entry.type === '班级' ? renderClassDetail(entry) : <span className="ce-picker-row-meta">{pickerEntryMeta(entry)}</span>}
          </span>
          {entry.type === '课程' && <span className="ce-picker-row-price">{pickerEntryPrice(entry)}</span>}
        </button>
      );
    }
    const desc =
      entry.type === '收费模板'
        ? (entry.components ?? [])
            .map((c) => ENROLLMENT_CATALOGUE.find((e) => e.id === c.id)?.name)
            .filter(Boolean)
            .join('; ')
        : entry.type === '物品'
          ? entry.category
          : entry.type === '套餐'
            ? entry.detail
            : `${entry.category} · ${campusLabel(entry.campus || 'east')}`;
    return (
      <Cell
        key={entry.id}
        label={entry.name}
        description={[desc, entry.schedule].filter(Boolean).join(' · ')}
        multiline
        leading={<Checkbox label={entry.name} hideLabel checked={selected} onChange={togglePick} />}
        value={
          entry.type !== '收费模板' ? (
            <span className="ce-picker-price">
              {entry.count ? `人数 ${entry.count}` : `¥${formatMoney(entry.price)}/${entry.unit}`}
            </span>
          ) : undefined
        }
        onClick={togglePick}
      />
    );
  }

  const editingItem = items.find((x) => x.id === editingItemId) ?? null;
  const quickOfferItem = items.find((x) => x.id === quickOfferItemId) ?? null;

  const studentWallets: Array<{ id: EnrollmentCampusId; name: string; balance: number }> = currentOrder
    ? (['east', 'south', 'west'] as const).map((cid) => ({
        id: cid,
        name: campusLabel(cid),
        balance: campusWalletLedger[currentOrder.student.id]?.[cid] ?? 0,
      }))
    : [];

  const remainCents = currentOrder ? Math.max(0, currentOrder.total - currentOrder.paid) : 0;
  const paymentCents = toCents(paymentAmount);
  const dueAfterWalletCents = Math.max(0, paymentCents - toCents(walletAmountYuan));
  const isPartialPayment = Boolean(currentOrder && !currentOrder.wallet && paymentCents > 0 && paymentCents < remainCents);

  function renderFooter(targetView: EnrollmentView = view) {
    if (targetView === 'edit') {
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <div className="ce-footer-summary">
            <span>合计</span>
            <strong>¥{formatCents(totals.total)}</strong>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setWalletMode(false);
              const err = validateEditStep();
              if (err) {
                showToast({ message: err });
                return;
              }
              setView('settle');
            }}
          >
            去结算
          </Button>
        </footer>
      );
    }
    if (targetView === 'newStudent') {
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <div className="ce-footer-summary">
            <span>{standaloneNewStudent ? '保存后自动选中该学员' : '保存后选中学员，继续办理收费'}</span>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              const name = newStudent.name.trim();
              const phone = newStudent.phone.trim();
              const accountLocal = stripAccountSuffix(newStudent.account);
              if (!name) return promptStudentField('name', '请填写姓名');
              if (!phone) return promptStudentField('phone', '请填写手机号');
              if (!/^1\d{10}$/.test(phone)) return promptStudentField('phone', '请输入有效手机号');
              if (!accountLocal) return promptStudentField('account', '请填写师生信账号');
              if (findDuplicateStudents(students, newStudent).length > 0) {
                setDuplicateSaveErrorOpen(true);
                return;
              }
              const now = new Date();
              const createdAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
                now.getDate(),
              ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
              const created: EnrollmentStudent = {
                id: `new-${students.length + 1}`,
                name,
                phone,
                account: `${accountLocal}@test`,
                campus,
                status: '在读',
                wallet: 0,
                points: 0,
                arrears: 0,
                code: `S${7000 + students.length}`,
                gender: newStudent.gender || undefined,
                birthday: newStudent.birthday || undefined,
                idNumber: newStudent.idNumber.trim() || undefined,
                address: newStudent.address.trim() || undefined,
                school: newStudent.school.trim() || undefined,
                createdAt,
              };
              setStudents((prev) => [created, ...prev]);
              clearNewStudentDraft();
              setPendingNewDraft(null);
              setAcknowledgedDuplicates([]);
              if (standaloneNewStudent) {
                onNewStudentSaved?.(created);
                return;
              }
              setStudent(created);
              setView('edit');
            }}
          >
            {standaloneNewStudent ? '保存' : '保存并收费'}
          </Button>
        </footer>
      );
    }
    if (targetView === 'duplicateStudents') {
      return (
        <footer className="ce-footer product-footer">
          <Button
            variant="primary"
            block
            onClick={() => {
              if (duplicateSignature) {
                setAcknowledgedDuplicates((prev) =>
                  prev.includes(duplicateSignature) ? prev : [...prev, duplicateSignature],
                );
              }
              exitSubOverlay(() => setView('newStudent'));
            }}
          >
            不是重复学员，继续录入
          </Button>
        </footer>
      );
    }
    if (targetView === 'ocrReview') {
      const selectedCount = ocrSession?.rows.filter((r) => r.selected).length ?? 0;
      return (
        <footer className="ce-footer product-footer">
          <Button block variant="primary" disabled={selectedCount === 0} onClick={handleConfirmOcrFill}>
            确认并填入（{selectedCount}）
          </Button>
        </footer>
      );
    }
    if (view === 'picker') {
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <div className="ce-footer-summary">
            {/* 参考业务组件「选择学员（多选）」的底栏：左边「已选 N 项」，点开弹层查看已选并逐项移除。 */}
            <button
              ref={pickedSheetButton}
              type="button"
              className="ce-picked-toggle"
              disabled={!pickedIds.length}
              aria-haspopup="dialog"
              aria-expanded={pickedSheetOpen}
              onClick={() => setPickedSheetOpen(true)}
            >
              <span>已选 {pickedIds.length} 项</span>
              <Icon name={pickedSheetOpen ? 'down' : 'up'} size="sm" />
            </button>
          </div>
          <Button variant="primary" onClick={handleAddPickedItems}>
            确定
          </Button>
        </footer>
      );
    }
    if (view === 'settle') {
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <div className="ce-footer-summary">
            <div className="ce-footer-inline">
              <span>{roundingEnabled ? `已抹零 ¥${formatCents(totals.rounding)}` : '应收'}</span>
              {!roundingEnabled ? (
                <Button
                  variant="text"
                  size="sm"
                  disabled={totals.beforeRound % 100 === 0}
                  onClick={() => setRoundingEnabled(true)}
                >
                  抹零
                </Button>
              ) : (
                <Button variant="text" size="sm" aria-label="撤销抹零" onClick={() => setRoundingEnabled(false)}>
                  撤销
                </Button>
              )}
            </div>
            <strong aria-label={`应收 ¥${formatCents(totals.total)}`}>¥{formatCents(totals.total)}</strong>
          </div>
          <div className="ce-footer-actions">
            <PopoverMenu
              label="更多订单操作"
              trigger={
                <Button variant="soft" aria-label="更多订单操作" icon="more" iconOnly />
              }
              actions={[{ key: 'push', label: '保存订单并推送给家长', onSelect: () => saveOrderAndGo('push') }]}
            />
            <Button variant="primary" onClick={() => saveOrderAndGo('pay')}>
              保存订单并收费
            </Button>
          </div>
        </footer>
      );
    }
    if (view === 'address') {
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <div className="ce-footer-summary">
            <span>保存后返回核对订单</span>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              if (!addressDraft.name.trim() || !/^1\d{10}$/.test(addressDraft.phone) || !addressDraft.address.trim()) {
                showToast({ message: '请填写收货人、11位手机号和详细地址。' });
                return;
              }
              if (!student) return;
              const entry: ShippingAddress = {
                id: `address-${addresses.length + 1}`,
                studentId: student.id,
                name: addressDraft.name.trim(),
                phone: addressDraft.phone,
                address: addressDraft.address.trim(),
                isDefault: addressDraft.isDefault,
              };
              setAddresses((prev) => [entry, ...prev.map((a) => (entry.isDefault && a.studentId === student.id ? { ...a, isDefault: false } : a))]);
              setSelectedAddress(entry);
              setView('settle');
            }}
          >
            保存
          </Button>
        </footer>
      );
    }
    if (view === 'pay') {
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <div className="ce-footer-summary">
            <span>另需收取</span>
            <strong>¥{formatCents(dueAfterWalletCents)}</strong>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              const err = validateCurrentPayment();
              if (err) {
                showToast({ message: err });
                return;
              }
              if (paymentMethod === '推送' && currentOrder) {
                setOrders((prev) => prev.map((o) => (o.id === currentOrder.id ? { ...o, pushStatus: '已模拟推送' } : o)));
                setView('pushed');
                return;
              }
              if (paymentMethod === '二维码' && dueAfterWalletCents > 0) {
                setView('waiting');
                return;
              }
              setConfirmRegOpen(true);
            }}
          >
            {paymentMethod === '登记' ? '确认收款登记' : paymentMethod === '推送' ? '推送给家长' : '生成收款二维码'}
          </Button>
        </footer>
      );
    }
    if (view === 'receipt') {
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <Button
            variant="soft"
            onClick={() => {
              if (!receiptImageUrl) return;
              const a = document.createElement('a');
              a.href = receiptImageUrl;
              a.download = `${currentOrder?.id || '收费收据'}-${receiptFormat}.png`;
              a.click();
            }}
          >
            保存收据
          </Button>
          <Button
            variant="primary"
            onClick={() => showToast({ message: '已生成收据图片，可保存后转发给学员' })}
          >
            分享收据
          </Button>
        </footer>
      );
    }
    if (view === 'contract' && currentOrder) {
      const c = currentOrder.contract;
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <div className="ce-footer-summary" />
          <div className="ce-footer-actions">
            {c?.saved ? (
              <Button variant="primary" onClick={() => setView(returnFromSub)}>
                返回
              </Button>
            ) : c?.signed ? (
              <>
                <Button variant="soft" onClick={() => setView('contractSign')}>
                  直接重签
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setOrders((prev) =>
                      prev.map((o) =>
                        o.id === currentOrder.id
                          ? { ...o, contract: { ...c, saved: true, savedAt: `${todayDateString()} ${new Date().toTimeString().slice(0, 5)}` } }
                          : o,
                      ),
                    );
                    showToast({ message: '合同已保存' });
                  }}
                >
                  保存合同
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="soft"
                  onClick={() => {
                    showToast({ message: '已模拟扫码签名完成' });
                    setOrders((prev) =>
                      prev.map((o) =>
                        o.id === currentOrder.id
                          ? {
                              ...o,
                              contract: {
                                signed: true,
                                saved: false,
                                signature: '',
                                source: 'scan',
                                signedAt: `${todayDateString()} ${new Date().toTimeString().slice(0, 5)}`,
                                savedAt: '',
                              },
                            }
                          : o,
                      ),
                    );
                  }}
                >
                  扫码签名
                </Button>
                <Button variant="primary" onClick={() => setView('contractSign')}>
                  直接签名
                </Button>
              </>
            )}
          </div>
        </footer>
      );
    }
    if (view === 'contractSign') {
      return (
        <footer className="ce-footer product-footer product-footer--row">
          <Button
            variant="soft"
            onClick={() => {
              const canvas = signCanvasRef.current;
              const ctx = canvas?.getContext('2d');
              if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
              hasInkRef.current = false;
            }}
          >
            清屏
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (!hasInkRef.current || !signCanvasRef.current || !currentOrder) {
                showToast({ message: '请先手写签名。' });
                return;
              }
              const sigUrl = signCanvasRef.current.toDataURL('image/png');
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === currentOrder.id
                    ? {
                        ...o,
                        contract: {
                          signed: true,
                          saved: false,
                          signature: sigUrl,
                          source: 'direct',
                          signedAt: `${todayDateString()} ${new Date().toTimeString().slice(0, 5)}`,
                          savedAt: '',
                        },
                      }
                    : o,
                ),
              );
              setView('contract');
            }}
          >
            提交
          </Button>
        </footer>
      );
    }
    return undefined;
  }

  const studentPicker = showStudentPicker && (
      <>
        <StudentPickerPage
          preview={preview}
          students={students}
          selectedStudentId={student?.id ?? null}
          onBack={handlePageBack}
          onAddStudent={() => openNewStudentFlow('students')}
          shouldExitOnSelect={(u) => u.status !== '试听'}
          onSelect={(u) => {
            if (u.status === '试听') {
              setIntentStudentConfirm(u);
              return;
            }
            setStudent(u);
            setView('edit');
          }}
        />
        <Dialog
          open={Boolean(intentStudentConfirm)}
          onOpenChange={(open) => {
            if (!open) setIntentStudentConfirm(null);
          }}
          title="选择试听学员"
          actions={[
            { label: '取消', closeOnSelect: true },
            {
              label: '选中并继续',
              onSelect: () => {
                if (!intentStudentConfirm) return;
                setStudent(intentStudentConfirm);
                setIntentStudentConfirm(null);
                setView('edit');
              },
            },
          ]}
        >
          <p className="ce-dialog-text">当前学员为试听状态，选中后可继续办理收费演示。</p>
        </Dialog>
      </>
  );

  function renderNewStudentSubView(targetView: EnrollmentView) {
    return (
      <>
        {targetView === 'newStudent' && (
          <NewStudentFormView
            formRef={studentFormRef}
            newStudent={newStudent}
            campus={campus}
            onChange={setNewStudent}
            onCheckDuplicate={handleCheckDuplicate}
            onOpenCampusPicker={() => setCampusSheetOpen(true)}
            onOpenOcr={() => setOcrEntryOpen(true)}
          />
        )}

        {targetView === 'duplicateStudents' && (
          <DuplicateStudentsView
            matches={duplicateMatches}
            onSelectStudent={(matched) => {
              if (standaloneNewStudent) {
                // 课表里选中已有学员：交还给调用方勾选，不进入报名收费。
                setNewStudent(createEmptyNewStudent());
                clearNewStudentDraft();
                setPendingNewDraft(null);
                setAcknowledgedDuplicates([]);
                setDuplicateMatches([]);
                onNewStudentSaved?.(matched);
                return;
              }
              setStudent(matched);
              setNewStudent(createEmptyNewStudent());
              clearNewStudentDraft();
              setPendingNewDraft(null);
              setAcknowledgedDuplicates([]);
              setDuplicateMatches([]);
              setView('edit');
            }}
          />
        )}

        {targetView === 'ocrReview' && ocrSession && (
          <OcrReviewView
            session={ocrSession}
            onChangeSession={(updater) => setOcrSession((prev) => (prev ? updater(prev) : prev))}
          />
        )}
      </>
    );
  }

  const newStudentOverlay = showNewStudentOverlay ? (
    <AppPage
      key="newStudent"
      title={pageTitleMap.newStudent}
      className="ce-flow-page"
      background="transparent"
      preview={preview}
      backIcon="left"
      backLabel="返回"
      onBack={() => leaveNewStudentFlow()}
      footer={renderFooter('newStudent')}
    >
      {renderNewStudentSubView('newStudent')}
    </AppPage>
  ) : null;

  const newStudentSubOverlay = showNewStudentSubOverlay ? (
    <AppPage
      key={activeView}
      title={pageTitleMap[activeView]}
      exiting={subOverlayExiting}
      onExitComplete={completeSubOverlay}
      className="ce-flow-page"
      background={activeView === 'ocrReview' ? 'transparent' : 'surface'}
      preview={preview}
      backIcon="left"
      backLabel="返回"
      onBack={() => exitSubOverlay(handlePageBack)}
      footer={renderFooter(activeView)}
    >
      {renderNewStudentSubView(activeView)}
    </AppPage>
  ) : null;

  // 课表直接进「新增学员」时底下没有报名收费页，不渲染这一层。
  const flowPage = standaloneNewStudent ? null : (
    <AppPage
      key={view}
      title={pageTitleMap[view]}
      exiting={exiting}
      onExitComplete={complete}
      className="ce-flow-page"
      // 报名收费、核对订单、收款页顶部导航透明，露出页面底色。
      background={view === 'edit' || view === 'settle' || view === 'pay' ? 'transparent' : 'surface'}
      preview={preview}
      backIcon="left"
      backLabel="返回"
      onBack={() => view === 'waiting' ? handlePageBack() : exit(handlePageBack)}
      navTitle={
        view === 'picker' ? (
          <>
            <h1 className="sr-only">选择项目</h1>
            {/* 收费类型收进顶部导航标题：显示当前类型 + 下拉箭头，点开项目类型弹窗切换。 */}
            <Button
              ref={kindSheetButton}
              variant="text"
              className="ce-picker-kind-button"
              aria-label={`切换收费项目类型：${pickerKind}`}
              aria-haspopup="dialog"
              aria-expanded={kindSheetOpen}
              onClick={() => setKindSheetOpen(true)}
            >
              <span>{pickerKind}</span>
              <Icon name="down" size="sm" />
            </Button>
          </>
        ) : undefined
      }
      actions={
        view === 'picker' ? (
          <>
            {/* 筛选放导航右边：搜索在前、筛选在搜索右边并贴右上角；套餐 / 收费模板没有筛选维度。 */}
            <AppSearch label="搜索" placeholder="搜索" preview={preview === true} iconOnly>
            {(query, close) => {
              if (!query) return null;
              const lower = query.toLowerCase();
              // 搜索只查导航标题当前收费类型下的项目，结果沿用当前类型自己的列表行。
              const matched = ENROLLMENT_CATALOGUE.filter(
                (x) =>
                  x.type === pickerKind
                  && [x.name, x.course, x.category, x.subject, x.grade, x.teacher, x.courseKind]
                    .filter(Boolean)
                    .some((field) => field!.toLowerCase().includes(lower)),
              );
              if (!matched.length) {
                return (
                  <EmptyState className="app-search-empty" message="暂无符合条件的项目" />
                );
              }
              return (
                <div className="ce-search-groups">
                  <section className="ce-search-group">
                    <div className="ce-search-group-header">
                      <span>{pickerKind}</span>
                      <span>{matched.length} 项</span>
                    </div>
                    <div className="cell-group cell-group--block ce-picker-list">
                      {matched.map((entry) => renderPickerEntry(entry, close))}
                    </div>
                  </section>
                </div>
              );
            }}
            </AppSearch>
            {!isFilterlessKind && (
              <button
                type="button"
                className="app-page-icon-button ce-picker-filter-button"
                aria-label="筛选"
                aria-haspopup="dialog"
                aria-expanded={filterSheetOpen}
                data-active={Object.values(pickerFilters).some(Boolean) ? 'true' : undefined}
                onClick={() => setFilterSheetOpen(true)}
              >
                <Icon name="list-filter" size="md" />
              </button>
            )}
          </>
        ) : undefined
      }
      scrollKey={`enrollment-${view}`}
      footer={renderFooter()}
    >
      {view === 'edit' && (
        <>
          <div className="ce-purchase-campus-line">
            <button
              type="button"
              className="ce-campus-plain-btn"
              onClick={() => setCampusSheetOpen(true)}
              aria-label="切换购买校区"
            >
              <span>{campusLabel(campus)}</span>
              <Icon name="down" size="sm" />
            </button>
          </div>
          <div className="ce-content">

          {!student ? (
            <CellGroup>
              {/* 整行都可点：Cell 传 onClick 时外层是 button，加号只是 32×32 的视觉方块（不能再嵌按钮）。 */}
              <Cell
                label="收费学员"
                onClick={() => setView('students')}
                control={
                  <span className="ce-student-add-square" aria-hidden="true">
                    <Icon name="plus" size="sm" />
                  </span>
                }
              />
            </CellGroup>
          ) : (
            <div className="ce-card ce-student-card">
              <div className="ce-person">
                <Avatar className="ce-avatar" name={student.name} identity={student.id} src={student.avatar ? `${import.meta.env.BASE_URL}${student.avatar.replace(/^\//, '')}` : undefined} />
                <div className="ce-person-copy">
                  <strong>{student.name}</strong>
                  <Button variant="text" size="sm" icon="swap" onClick={() => setView('students')}>
                    更换
                  </Button>
                  <small>
                    {student.phone} · {campusLabel(student.campus)}
                  </small>
                </div>
              </div>
              <div className="ce-balances">
                <span>
                  欠交金额<b>¥{formatMoney(student.arrears)}</b>
                </span>
                <span>
                  电子钱包<b>¥{formatCents(campusWalletLedger[student.id]?.[campus] ?? toCents(student.wallet))}</b>
                </span>
                <span>
                  积分<b>{student.points}</b>
                </span>
              </div>
            </div>
          )}

          {!items.length ? (
            <CellGroup>
              {/* 同收费学员：整行点击进选择项目页（未选学员时会提示先选学员）。 */}
              <Cell
                label="收费项目"
                onClick={openPicker}
                control={
                  <span className="ce-student-add-square" aria-hidden="true">
                    <Icon name="plus" size="sm" />
                  </span>
                }
              />
            </CellGroup>
          ) : (
            // 已选项目收在同一张卡片里：卡片头 56px 放「收费项目 · N」和 32×32 加号（同原来单元格的边距），
            // 下面各项用分割线隔开。头部吸顶，整条都能点着添加项目（加号只是视觉方块，不能再嵌按钮）。
            <section className="ce-card ce-items-card" ref={itemsCardRef}>
              <span ref={itemsHeaderAnchor} className="ce-items-head-anchor" aria-hidden="true" />
              <button
                type="button"
                className="ce-items-head field-divider"
                aria-label="添加收费项目"
                onClick={openPicker}
              >
                <span className="ce-section-title">收费项目 · {items.length}</span>
                <span className="ce-student-add-square" aria-hidden="true">
                  <Icon name="plus" size="sm" />
                </span>
              </button>
              {items.map((item) => {
                const base = calcBaseCents(item);
                const now = calcItemCents(item);
                const vLabel = validityLabel(item);
                return (
                  <section key={item.id} className="ce-item-card field-divider">
                <div className="ce-item-head">
                  {/* 多个类型的项目可以混着加在同一张单里，标题前用类型图标（iconfont 原色）区分。 */}
                  <Icon name={KIND_ICON_MAP[item.type]} size="md" className="ce-item-kind-icon" />
                  <button
                    type="button"
                    className="ce-item-title-btn"
                    onClick={() => {
                      setEditorBatch(null);
                      setEditingItemId(item.id);
                    }}
                  >
                    <span>{item.name}</span>
                    <Icon name="right" size="sm" />
                  </button>
                  <PopoverMenu
                    label={`${item.name}收费类型`}
                    appearance="light"
                    trigger={<Button variant="ghost" size="sm" className="ce-charge-type-trigger"
                      aria-label={`${item.name}收费类型：${item.chargeType}`}>
                      {item.chargeType}<Icon name="down" size="sm" />
                    </Button>}
                    actions={CHARGE_TYPES.map(type => ({
                      key: type,
                      label: type,
                      icon: type === item.chargeType ? 'check' : undefined,
                      onSelect: () => setItems(prev => prev.map(x => x.id === item.id ? { ...x, chargeType: type } : x)),
                    }))}
                  />
                  <Button
                    variant="text"
                    size="sm"
                    icon="close"
                    iconOnly
                    className="ce-item-remove"
                    aria-label={`删除${item.name}`}
                    onClick={() => setRemoveConfirmId(item.id)}
                  />
                </div>

                <div className="ce-item-purchase">
                  <button
                    type="button"
                    className="ce-standard"
                    onClick={() => {
                      setEditorBatch(null);
                      setEditingItemId(item.id);
                    }}
                  >
                    <span>{item.packageLocked ? '套餐单价' : item.pricing?.kind === 'spec' ? '折算单价' : '标准价'}</span>
                    <b>
                      ¥{formatMoney(item.price)} / {item.unit}
                    </b>
                  </button>
                  {item.packageLocked ? (
                    <span className="ce-muted-text">
                      {item.qty} {item.unit}
                    </span>
                  ) : (
                    <Stepper label="数量" editable={false} min={1} value={String(item.qty)}
                      onValueChange={next => setItems(prev => prev.map(x => x.id === item.id ? { ...x, qty: Number(next) } : x))} />
                  )}
                </div>

                {item.pricing && <div className="ce-selected-pricing">{pricingSummary(item)}</div>}

                {item.className && (
                  <dl className="ce-card-class">
                    <dt>上课班级</dt><dd>{item.className}</dd>
                    <dt>入班日期</dt><dd>{item.joinDate || todayDateString()}</dd>
                  </dl>
                )}

                {vLabel !== '不限' && (
                  <div className="ce-selected-pricing">
                    有效期至：<b>{vLabel}</b>
                  </div>
                )}

                {item.type === '物品' && (
                  <Checkbox
                    label="已领取"
                    variant="square"
                    checked={item.received}
                    onChange={(checked) =>
                      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, received: checked } : x)))
                    }
                  />
                )}

                <div className="ce-item-bottom">
                  {!item.packageLocked && (
                    <Button variant="text" size="sm" onClick={() => setQuickOfferItemId(item.id)}>
                      {now < base ? `已优惠 ¥${formatCents(base - now)}` : '设置优惠'}
                    </Button>
                  )}
                  <div className="ce-card-subtotal">
                    {now < base && <del>¥{formatCents(base)}</del>}
                    <span>小计</span>
                    <b>¥{formatCents(now)}</b>
                  </div>
                </div>
                </section>
              );
            })}
            </section>
          )}

          {!items.length && (
            <div className="ce-wallet-link-row">
              <button
                type="button"
                className="ce-campus-plain-btn ce-campus-secondary-btn"
                onClick={() => {
                  if (!student) {
                    showToast({ message: '请先选择学员。' });
                    return;
                  }
                  setWalletMode(true);
                  setView('settle');
                }}
              >
                预存电子钱包
              </button>
            </div>
          )}
          </div>
        </>
      )}

      {renderNewStudentSubView(view)}

      {view === 'picker' && (
        <>
          <div className="ce-picker-subbar">
            <span className="ce-picker-count">共 {filteredCatalogue.length} 项</span>
          </div>
          <div
            id={`ce-picker-panel-${pickerKind}`}
            role="region"
            aria-label={`${pickerKind}项目列表`}
            className="ce-picker-panel"
          >
            {filteredCatalogue.length ? (
              <div className="cell-group cell-group--block ce-picker-list">
                {filteredCatalogue.map((entry) => renderPickerEntry(entry))}
              </div>
            ) : (
              <div className="ce-caption">
                暂无符合条件的项目
                <br />
                <Button
                  variant="text"
                  size="sm"
                  onClick={() => {
                    setPickerFilters({});
                  }}
                >
                  清空筛选条件
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {view === 'settle' && (
        <div className="ce-content">
          <div className="ce-card">
            <div className="ce-card-kv">
              <span>收费校区</span>
              <strong>{campusLabel(campus)}</strong>
            </div>
            {student && (
              <div className="ce-person">
                <Avatar className="ce-avatar" name={student.name} identity={student.id} src={student.avatar ? `${import.meta.env.BASE_URL}${student.avatar.replace(/^\//, '')}` : undefined} />
                <span className="ce-person-copy">
                  <strong>{student.name}</strong>
                  <small>
                    {student.phone} · {campusLabel(student.campus)}
                  </small>
                </span>
              </div>
            )}
          </div>

          {walletMode ? (
            <CellGroup>
              <Input
                label="预存金额（元）"
                required
                type="number"
                inputMode="decimal"
                value={depositAmount}
                onValueChange={setDepositAmount}
                placeholder="请输入"
              />
              <Cell
                label="收费类型"
                value={depositType}
                arrow
                onClick={() => setDepositType((prev) => (prev === '预存-新增' ? '预存-续存' : '预存-新增'))}
              />
            </CellGroup>
          ) : (
            <>
              <div className="ce-card">
                <h2 className="ce-section-title">收费项目</h2>
                {items.map((x) => (
                  <div key={x.id} className="ce-settle-item">
                    <Icon name={KIND_ICON_MAP[x.type]} size="md" className="ce-item-kind-icon" />
                    <div className="ce-settle-item-copy">
                      <strong>{x.name}</strong>
                      <small>
                        购买 {x.qty}
                        {x.unit}
                        {x.pricing ? ` · ${pricingSummary(x)}` : ''}
                      </small>
                    </div>
                    <b>¥{formatCents(calcItemCents(x))}</b>
                  </div>
                ))}
                <div className="ce-settle-total-line">
                  <span>合计：</span>
                  <b>¥{formatCents(totals.base)}</b>
                </div>
              </div>

              <CellGroup>
                <Cell label="整单优惠" value={discountLabel(orderDiscount)} arrow onClick={() => setOrderOfferOpen(true)} />
                <Cell
                  label="设置分摊"
                  value={allocationIds?.length ? `已选 ${allocationIds.length} 项` : '请选择'}
                  arrow
                  onClick={() => setAllocationDialogOpen(true)}
                />
                <Cell
                  label="优惠券"
                  value={
                    totals.coupon
                      ? `−¥${formatCents(totals.coupon)}`
                      : `共${couponFixturesForStudent(student).filter((c) => isCouponEligible(c, totals.discounted)).length}张可用`
                  }
                  arrow
                  onClick={() => setCouponSheetOpen(true)}
                />
                <Cell
                  label="积分"
                  description={`可抵扣 ¥${formatCents(pointsAvailableCents(student))}`}
                  control={
                    <Toggle
                      label="使用积分抵扣"
                      checked={pointsEnabled}
                      onChange={setPointsEnabled}
                    />
                  }
                />
              </CellGroup>
            </>
          )}

          <CellGroup>
            <Cell
              label="业绩归属人"
              value={
                owners.length
                  ? `继续添加（${calcAllocationStatus(owners.map((n) => ownerRatios[n]), 'ratio', totals.total).text}）`
                  : '请选择'
              }
              arrow
              onClick={() => setOwnerSheetOpen(true)}
            />
            {owners.length > 0 && (
              <div className="ce-owner-tags">
                {owners.map((n) => (
                  <Tag key={n} size="sm" tone="brand">
                    {n}（{ownerRoles[n] || '未设置角色'}：{Number(ownerRatios[n] || 0).toFixed(2)}%）
                    <button
                      type="button"
                      className="ce-tag-remove"
                      onClick={() => setOwners((prev) => prev.filter((x) => x !== n))}
                      aria-label={`移除${n}`}
                    >
                      ×
                    </button>
                  </Tag>
                ))}
              </div>
            )}

            <Cell
              label="业绩归属校区"
              value={`继续选择（${calcAllocationStatus(performanceCampuses.map((id) => performanceSplits[id]), 'ratio', 0).text}）`}
              arrow
              onClick={() => setCampusAllocSheetOpen(true)}
            />
            <Cell label="收据标签" value={receiptTag} arrow onClick={() => setReceiptTagDialogOpen(true)} />
            <Cell
              label="收货地址"
              value={selectedAddress ? `${selectedAddress.name} · ${selectedAddress.address}` : '请选择'}
              arrow
              onClick={() => {
                const chosen = selectedAddress || addresses.find((a) => a.studentId === student?.id && a.isDefault);
                setAddressDraft(
                  chosen
                    ? { name: chosen.name, phone: chosen.phone, address: chosen.address, isDefault: Boolean(chosen.isDefault) }
                    : { name: student?.name || '', phone: student?.phone || '', address: '', isDefault: false },
                );
                setView('address');
              }}
            />
          </CellGroup>

          <CellGroup>
            {(['publicNote', 'privateNote'] as const).map((key) => {
              const title = key === 'publicNote' ? '对外备注' : '对内备注';
              const value = key === 'publicNote' ? publicNote : privateNote;
              const isEditing = editingNoteKey === key;
              return isEditing ? (
                <div key={key} className="ce-note-box">
                  <Input
                    label={title}
                    multiline
                    layout="vertical"
                    value={noteDraft}
                    onValueChange={(val) => setNoteDraft(val.slice(0, 500))}
                    placeholder={`请输入${title}`}
                  />
                  <div className="ce-note-actions">
                    <span className="ce-muted-text">{noteDraft.length}/500</span>
                    <div className="ce-footer-actions">
                      <Button size="sm" variant="soft" onClick={() => setEditingNoteKey(null)}>
                        取消
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          if (key === 'publicNote') setPublicNote(noteDraft);
                          else setPrivateNote(noteDraft);
                          setEditingNoteKey(null);
                        }}
                      >
                        保存
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <Cell
                  key={key}
                  label={title}
                  value={value || '添加备注'}
                  arrow
                  onClick={() => {
                    setEditingNoteKey(key);
                    setNoteDraft(value);
                  }}
                />
              );
            })}

            <Cell
              label="图片附件"
              control={
                <label className="ce-upload-label">
                  ＋ 添加
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={async (e) => {
                      const files = [...(e.target.files ?? [])].slice(0, 4 - photos.length);
                      for (const f of files) {
                        const url = await new Promise<string>((resolve) => {
                          const reader = new FileReader();
                          reader.onload = () => resolve(String(reader.result || ''));
                          reader.readAsDataURL(f);
                        });
                        setPhotos((prev) => [...prev, url]);
                      }
                    }}
                  />
                </label>
              }
            />
            {photos.length > 0 && (
              <div className="ce-photo-strip">
                {photos.map((src, idx) => (
                  <div key={idx} className="ce-photo-thumb">
                    <img src={src} alt={`附件${idx + 1}`} />
                    <button type="button" onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CellGroup>
        </div>
      )}

      {view === 'address' && (
        <div className="ce-content">
          <CellGroup>
            <Input
              label="收货人"
              required
              value={addressDraft.name}
              onValueChange={(name) => setAddressDraft({ ...addressDraft, name })}
              placeholder="请输入"
            />
            <Input
              label="手机号码"
              required
              type="tel"
              maxLength={11}
              value={addressDraft.phone}
              onValueChange={(phone) => setAddressDraft({ ...addressDraft, phone })}
              placeholder="请输入"
            />
            <Input
              label="详细地址"
              required
              value={addressDraft.address}
              onValueChange={(address) => setAddressDraft({ ...addressDraft, address })}
              placeholder="请输入"
            />
          </CellGroup>
          <CellGroup>
            <Cell
              label="设置默认地址"
              control={
                <Toggle
                  label="设置默认地址"
                  checked={addressDraft.isDefault}
                  onChange={(isDefault) => setAddressDraft({ ...addressDraft, isDefault })}
                />
              }
            />
          </CellGroup>
        </div>
      )}

      {view === 'pay' && currentOrder && (
        <div className="ce-content">
          <section className="ce-card ce-money-card">
            <div className="ce-pay-amount-line">
              <span className="ce-muted-text">订单待收金额</span>
              <strong>¥{formatCents(remainCents)}</strong>
            </div>
            <div className="ce-card-kv">
              <span>
                {currentOrder.student.name} · {campusLabel(currentOrder.campus)}
              </span>
              <span>订单 {currentOrder.id}</span>
            </div>
          </section>

          <CellGroup>
            <Input
              label="本次交费金额"
              type="number"
              inputMode="decimal"
              value={paymentAmount}
              onValueChange={setPaymentAmount}
              suffix={<span>元</span>}
            />

            {isPartialPayment && (
              <>
                <Cell
                  label={`本次交费后欠交 ¥${formatCents(remainCents - paymentCents)}`}
                  value="分摊明细"
                  arrow
                  onClick={() => setSplitSheetOpen(true)}
                />
                <Input
                  label="预计下次交费日期"
                  type="date"
                  min={tomorrowDateString()}
                  value={nextPaymentDate}
                  onValueChange={setNextPaymentDate}
                />
              </>
            )}

            {!currentOrder.wallet && (
              <Cell
                label="电子钱包冲减"
                description={`可用余额 ¥${formatCents(studentWallets.reduce((n, x) => n + x.balance, 0))}`}
                value={`¥${formatMoney(walletAmountYuan)}`}
                arrow
                onClick={() => setWalletDialogOpen(true)}
              />
            )}
          </CellGroup>

          <h2 className="ce-section-title">其他收款方式</h2>
          <section className="ce-card">
            <RadioGroup
              label="收款方式"
              value={paymentMethod}
              onChange={(val) => setPaymentMethod(val as '二维码' | '登记' | '推送')}
            >
              {(
                [
                  ['二维码', '二维码收款', '生成收款码，家长扫码支付'],
                  ['登记', '收款登记', '已通过线下完成收款，进行记账'],
                  ['推送', '推送订单给家长', '推送订单后，等待家长支付'],
                ] as const
              ).map(([m, title, sub]) => (
                <div key={m} className="ce-method-option">
                  <Radio value={m} label={title} />
                  <small className="ce-method-sub">{sub}</small>
                  {m === '登记' && paymentMethod === '登记' && (
                    <div className="ce-registration">
                      <div className="ce-card-kv">
                        <span>收款账户</span>
                        <span>
                          {dueAfterWalletCents === paymentAccounts.reduce((s, a) => s + toCents(a.amount), 0)
                            ? '金额已核对'
                            : '请核对账户合计'}
                        </span>
                      </div>
                      {paymentAccounts.map((acc) => (
                        <div key={acc.name} className="ce-account-row">
                          <Button
                            variant="text"
                            size="sm"
                            icon="minus"
                            iconOnly
                            aria-label={`移除${acc.name}`}
                            onClick={() => setPaymentAccounts((prev) => prev.filter((x) => x.name !== acc.name))}
                          />
                          <Input
                            label={acc.name}
                            type="number"
                            inputMode="decimal"
                            value={acc.amount}
                            onValueChange={(val) =>
                              setPaymentAccounts((prev) =>
                                prev.map((x) => (x.name === acc.name ? { ...x, amount: val } : x)),
                              )
                            }
                            suffix={<span>元</span>}
                          />
                        </div>
                      ))}
                      <Button variant="text" size="sm" onClick={() => setAccountsSheetOpen(true)}>
                        选择其他收款账户
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </RadioGroup>
          </section>
        </div>
      )}

      {view === 'waiting' && currentOrder && (
        <div className="ce-content">
          <section className="ce-qr-ticket">
            <Tag size="sm" tone="brand">扫码付款</Tag>
            <strong className="ce-qr-student">{currentOrder.student.name}</strong>
            <small className="ce-muted-text">订单 {currentOrder.id}</small>
            <div className="ce-qr-box">{qrDataUrl && <img src={qrDataUrl} alt="订单收款二维码" />}</div>
            <div className="ce-qr-amount">
              <span className="ce-muted-text">本次待付</span>
              <strong>¥{formatCents(dueAfterWalletCents)}</strong>
            </div>
          </section>
          <div className="ce-qr-actions">
            <Button
              variant="soft"
              onClick={() => {
                if (!qrDataUrl) return;
                const a = document.createElement('a');
                a.href = qrDataUrl;
                a.download = `收款码-${currentOrder.id}.png`;
                a.click();
              }}
            >
              保存收款码
            </Button>
            <Button variant="soft" onClick={() => showToast({ message: '已准备分享收款码给家长' })}>
              分享给家长
            </Button>
          </div>
          <Button variant="primary" onClick={finishPayment}>
            模拟付款成功
          </Button>
        </div>
      )}

      {view === 'pushed' && currentOrder && (
        <div className="ce-content">
          <section className="ce-success-hero">
            <span className="ce-success-mark">
              <Icon name="check" size="lg" />
            </span>
            <h2 className="ce-success-title">订单已推送</h2>
            <p className="ce-caption">等待家长付款，付款后更新订单状态</p>
          </section>
          <section className="ce-card ce-center-card">
            <span>
              {currentOrder.student.name} · {campusLabel(currentOrder.campus)}
            </span>
            <small className="ce-muted-text">本次待付</small>
            <strong className="ce-success-money">¥{formatCents(remainCents)}</strong>
            <small className="ce-muted-text">订单 {currentOrder.id}</small>
          </section>
          <div className="ce-qr-actions">
            <Button
              variant="primary"
              onClick={() => {
                resetDraft();
                setView('edit');
              }}
            >
              继续收费
            </Button>
            <Button
              variant="soft"
              onClick={() => {
                setReturnFromDetail('pushed');
                setView('orderDetail');
              }}
            >
              查看订单
            </Button>
          </div>
        </div>
      )}

      {view === 'result' && currentOrder && (
        <div className="ce-content">
          <section className="ce-success-hero">
            <span className="ce-success-mark">
              <Icon name="check" size="lg" />
            </span>
            <h2 className="ce-success-title">收款成功</h2>
            <p className="ce-caption">{currentOrder.student.name} · 本次收款</p>
            <strong className="ce-success-money">
              ¥{formatCents(currentOrder.payments.at(-1)?.amount ?? currentOrder.paid)}
            </strong>
            {currentOrder.paid < currentOrder.total && (
              <p className="ce-warning-text">
                剩余待收 ¥{formatCents(currentOrder.total - currentOrder.paid)}
              </p>
            )}
          </section>

          <section className="ce-card ce-center-card">
            {qrDataUrl && <img src={qrDataUrl} alt="关注师生信二维码" className="ce-follow-qr" />}
            <span>掌握学情，扫码关注“师生信”</span>
          </section>

          <div className="ce-success-links">
            <Button
              size="sm"
              variant="soft"
              onClick={() => {
                setReturnFromDetail('result');
                setView('orderDetail');
              }}
            >
              查看订单
            </Button>
            <Button
              size="sm"
              variant="soft"
              onClick={() => {
                setReturnFromSub('result');
                setView('contract');
              }}
            >
              {currentOrder.contract?.saved ? '查看合同' : '生成合同'}
            </Button>
            <Button
              size="sm"
              variant="soft"
              onClick={() => {
                setReturnFromSub('result');
                setView('receipt');
              }}
            >
              查看收据
            </Button>
          </div>

          <div className="ce-qr-actions">
            <Button
              variant="primary"
              onClick={() => {
                resetDraft();
                setView('edit');
              }}
            >
              继续收费
            </Button>
            <Button variant="soft" onClick={onOpenOrders ?? onBack}>
              返回
            </Button>
          </div>
        </div>
      )}

      {view === 'orderDetail' && currentOrder && (
        <div className="ce-content">
          <CellGroup>
            <Cell
              label={currentOrder.student.name}
              description={`${campusLabel(currentOrder.campus)} · 订单 ${currentOrder.id}`}
            />
          </CellGroup>
          <CellGroup>
            {currentOrder.wallet ? (
              <Cell label="电子钱包预存" value={`¥${formatCents(currentOrder.total)}`} />
            ) : (
              currentOrder.items.map((x) => (
                <Cell key={x.id} label={`${x.name} × ${x.qty}${x.unit}`} value={`¥${formatCents(calcItemCents(x))}`} />
              ))
            )}
            <Cell label="应收 / 已收" value={`¥${formatCents(currentOrder.total)} / ¥${formatCents(currentOrder.paid)}`} />
          </CellGroup>
          <div className="ce-qr-actions">
            <Button
              variant="soft"
              onClick={() => {
                setReturnFromSub('orderDetail');
                setView('contract');
              }}
            >
              {currentOrder.contract?.saved ? '查看合同' : '生成合同'}
            </Button>
            <Button
              variant="primary"
              disabled={currentOrder.paid >= currentOrder.total}
              onClick={() => {
                setPaymentAmount(((currentOrder.total - currentOrder.paid) / 100).toFixed(2));
                setView('pay');
              }}
            >
              {currentOrder.paid >= currentOrder.total ? '已收清' : '去收款'}
            </Button>
          </div>
        </div>
      )}

      {view === 'receipt' && (
        <div className="ce-content">
          <p className="ce-caption">长按保存收据，或直接转发给学员</p>
          <div className="ce-receipt-toolbar">
            <Tabs
              label="收据板式"
              value={receiptFormat}
              onValueChange={(val) => {
                setReceiptFormat(val as 'A4' | '小票');
                setReceiptZoom(false);
              }}
              items={[
                { value: 'A4', label: 'A4', panelId: 'ce-receipt-panel' },
                { value: '小票', label: '小票', panelId: 'ce-receipt-panel' },
              ]}
            />
            <Button variant="text" size="sm" onClick={() => setReceiptZoom((z) => !z)}>
              {receiptZoom ? '适应屏幕' : '放大查看'}
            </Button>
          </div>
          <div id="ce-receipt-panel" className={`ce-receipt-preview ${receiptZoom ? 'is-zoomed' : ''}`}>
            {receiptImageUrl && <img src={receiptImageUrl} alt={`${receiptFormat}收费收据预览`} />}
          </div>
        </div>
      )}

      {view === 'contract' && currentOrder && (
        <div className="ce-content">
          <div className="ce-card">
            <p className="ce-muted-text">报名合同预览 · 示例</p>
            <h2 className="ce-contract-title">学员课程报名合同</h2>
            <p className="ce-contract-line">学员：{currentOrder.student.name}</p>
            <p className="ce-contract-line">报名校区：{campusLabel(currentOrder.campus)}</p>
            <p className="ce-contract-line">订单编号：{currentOrder.id}</p>
            {currentOrder.items.map((x) => (
              <p key={x.id} className="ce-contract-line">
                {x.name} {x.qty}
                {x.unit}
              </p>
            ))}
            <p className="ce-contract-total">订单金额：¥{formatCents(currentOrder.total)}</p>
            <div className="ce-contract-placeholder">此处展示机构配置的合同正文</div>
            {currentOrder.contract?.signed ? (
              <div>
                <span className="ce-contract-line">学员 / 监护人签字：</span>
                {currentOrder.contract.signature ? (
                  <img src={currentOrder.contract.signature} alt="合同签名" className="ce-contract-sig-img" />
                ) : (
                  <strong> 已扫码签字</strong>
                )}
                <small className="ce-muted-text">签名时间：{currentOrder.contract.signedAt}</small>
              </div>
            ) : (
              <p className="ce-contract-line">学员 / 监护人签字：____________</p>
            )}
          </div>
        </div>
      )}

      {view === 'contractSign' && (
        <div className="ce-content">
          <div className="ce-sign-paper">
            <span className="ce-sign-watermark">请横向签名</span>
            <canvas
              ref={signCanvasRef}
              width={640}
              height={260}
              aria-label="手写签名区域"
              onPointerDown={(e) => {
                const canvas = signCanvasRef.current;
                const ctx = canvas?.getContext('2d');
                if (!canvas || !ctx) return;
                const rect = canvas.getBoundingClientRect();
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.strokeStyle = '#1f2329';
                ctx.beginPath();
                ctx.moveTo(((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height);
                isDrawingRef.current = true;
              }}
              onPointerMove={(e) => {
                if (!isDrawingRef.current) return;
                const canvas = signCanvasRef.current;
                const ctx = canvas?.getContext('2d');
                if (!canvas || !ctx) return;
                const rect = canvas.getBoundingClientRect();
                ctx.lineTo(((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height);
                ctx.stroke();
                hasInkRef.current = true;
              }}
              onPointerUp={() => {
                isDrawingRef.current = false;
              }}
              onPointerLeave={() => {
                isDrawingRef.current = false;
              }}
            />
          </div>
        </div>
      )}

      <CampusPickerSheet
        open={campusSheetOpen}
        onOpenChange={setCampusSheetOpen}
        currentCampus={campus}
        onSelect={handleCampusSwitch}
        preview={preview}
      />

      <Dialog
        open={Boolean(pendingCampus)}
        onOpenChange={(open) => {
          if (!open) setPendingCampus(null);
        }}
        title="切换收费校区"
        actions={[
          { label: '取消', closeOnSelect: true },
          {
            label: '确认切换',
            onSelect: () => {
              if (!pendingCampus) return;
              setCampus(pendingCampus);
              setStudent(null);
              resetDraft();
              setPendingCampus(null);
            },
          },
        ]}
      >
        <p className="ce-dialog-text">切换后需重新选择学员和收费项目。新增学员尚未保存的基本资料将保留。</p>
      </Dialog>

      <Dialog
        open={Boolean(intentStudentConfirm)}
        onOpenChange={(open) => {
          if (!open) setIntentStudentConfirm(null);
        }}
        title="选择试听学员"
        actions={[
          { label: '取消', closeOnSelect: true },
          {
            label: '选中并继续',
            onSelect: () => {
              if (!intentStudentConfirm) return;
              setStudent(intentStudentConfirm);
              setIntentStudentConfirm(null);
              setView('edit');
            },
          },
        ]}
      >
        <p className="ce-dialog-text">当前学员为试听状态，选中后可继续办理收费演示。</p>
      </Dialog>

      <Dialog
        open={activeView === 'newStudent' && pendingNewDraft !== null}
        title="恢复填写记录"
        onOpenChange={(open) => {
          if (!open) leaveNewStudentFlow();
        }}
        actions={[
          {
            label: '放弃',
            closeOnSelect: false,
            onSelect: () => {
              clearNewStudentDraft();
              setPendingNewDraft(null);
            },
          },
          {
            label: '恢复',
            closeOnSelect: false,
            onSelect: () => {
              if (!pendingNewDraft) return;
              setNewStudent(pendingNewDraft.newStudent);
              setCampus(pendingNewDraft.campus);
              setPendingNewDraft(null);
            },
          },
        ]}
      >
        <p className="ce-dialog-text">检测到上次未提交的填写内容，是否恢复？</p>
      </Dialog>

      {activeView === 'newStudent' && !pendingNewDraft && (
        <OcrEntrySheet
          open={ocrEntryOpen}
          onOpenChange={setOcrEntryOpen}
          onFilesReady={handleRecognizeFiles}
        />
      )}

      <Dialog
        open={duplicateAlertOpen}
        onOpenChange={setDuplicateAlertOpen}
        title="学员重复提醒"
        actions={[
          { label: '取消', closeOnSelect: true },
          {
            label: '查看学员',
            onSelect: () => {
              setDuplicateAlertOpen(false);
              setView('duplicateStudents');
            },
          },
        ]}
      >
        <div className="ce-nd-dialog-body">
          <div className="ce-nd-alert-symbol" aria-hidden="true">
            !
          </div>
          <p className="ce-dialog-text">
            发现 <strong>{duplicateMatches.length}</strong> 名可能重复的学员
          </p>
        </div>
      </Dialog>

      <Dialog
        open={duplicateSaveErrorOpen}
        onOpenChange={setDuplicateSaveErrorOpen}
        title="提示"
        actions={[{ label: '确定', closeOnSelect: true }]}
      >
        <p className="ce-dialog-text">该学员已存在，请不要重复录入。</p>
      </Dialog>

      {/* 储值卡 / 收费模板单独购买：会清空前面已选项目时先提示确认。 */}
      <Dialog
        open={Boolean(clearPicksConfirm)}
        onOpenChange={(open) => {
          if (!open) setClearPicksConfirm(null);
        }}
        title="清空已选项目"
        actions={[
          { label: '取消', closeOnSelect: true },
          {
            label: '确认清空',
            onSelect: () => {
              if (!clearPicksConfirm) return;
              setPickedIds(clearPicksConfirm.nextIds);
              setClearPicksConfirm(null);
              showToast({ message: '已清空前面的已选项目。' });
            },
          },
        ]}
      >
        <p className="ce-dialog-text">{clearPicksConfirm?.message ?? ''}</p>
      </Dialog>

      {/* 入口的项目类型弹窗：点「收费项目 / 添加收费项目」后先选要选哪类项目，选完进入选择项目页。 */}
      <ProjectKindSheet
        open={view === 'edit' && entryKindSheetOpen}
        onOpenChange={setEntryKindSheetOpen}
        onSelectKind={selectEntryKind}
      />

      {/* 项目类型弹窗（复用原来的项目类型选择弹层）：顶部导航标题下拉后用它切换收费类型。 */}
      <ProjectKindSheet
        open={view === 'picker' && kindSheetOpen}
        onOpenChange={setKindSheetOpen}
        current={pickerKind}
        onSelectKind={selectPickerKind}
      />

      {/* 已选清单弹层：参考业务组件「选择学员（多选）」的「已选学员」弹层，逐项可移除，删空收起。 */}
      <BottomSheet
        open={view === 'picker' && pickedSheetOpen && pickedEntries.length > 0}
        onOpenChange={setPickedSheetOpen}
        title={`已选项目（${pickedEntries.length} 项）`}
        finalFocus={pickedSheetButton}
      >
        {pickedEntries.length > 0 && (
          <div className="ce-picked-sheet-list ce-picker-list" aria-label="已选项目列表">
            {pickedEntries.map((entry) => {
              const price = pickerEntryPrice(entry);
              return (
                <div key={entry.id} className="ce-picker-row field-divider">
                  <span className="ce-picker-row-check">
                    <Checkbox label={entry.name} hideLabel checked onChange={() => removePicked(entry.id)} />
                  </span>
                  <span className="ce-picker-row-main">
                    <span className="ce-picker-row-title">
                      <strong>{entry.name}</strong>
                      <button
                        type="button"
                        className="ce-picked-remove-btn touch-target"
                        aria-label={`移除${entry.name}`}
                        onClick={() => removePicked(entry.id)}
                      >
                        <Icon name="close-circle-fill" size="md" />
                      </button>
                    </span>
                    {entry.type === '班级' ? renderClassDetail(entry) : <span className="ce-picker-row-meta">{pickerEntryMeta(entry)}</span>}
                  </span>
                  {price && <span className="ce-picker-row-price">{price}</span>}
                </div>
              );
            })}
          </div>
        )}
      </BottomSheet>

      <PickerFilterSheet
        open={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        kind={pickerKind}
        currentFilters={pickerFilters}
        onApply={setPickerFilters}
      />

      <ItemEditorSheet
        open={Boolean(editingItem)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingItemId(null);
            setEditorBatch(null);
          }
        }}
        item={editingItem}
        batchProgress={editorBatch ? { index: editorBatch.index, total: editorBatch.ids.length } : null}
        campus={campus}
        onSave={(updated) => {
          setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
          if (editorBatch && editorBatch.index < editorBatch.ids.length - 1) {
            const nextIdx = editorBatch.index + 1;
            setEditorBatch({ ...editorBatch, index: nextIdx });
            setEditingItemId(editorBatch.ids[nextIdx]);
          } else {
            setEditingItemId(null);
            setEditorBatch(null);
          }
        }}
      />

      <OfferSheet
        open={Boolean(quickOfferItem)}
        onOpenChange={(open) => {
          if (!open) setQuickOfferItemId(null);
        }}
        title="设置项目优惠"
        targetName={quickOfferItem?.name ?? ''}
        baseCents={quickOfferItem ? calcBaseCents(quickOfferItem) : 0}
        isCourse={quickOfferItem ? ['课程', '班级'].includes(quickOfferItem.type) : false}
        unitLabel={quickOfferItem ? giftUnit(quickOfferItem) : '课时'}
        initialDiscount={quickOfferItem?.discount ?? { mode: 'none', value: 0 }}
        initialGift={quickOfferItem?.gift ?? 0}
        initialTicket={quickOfferItem?.ticket ?? '不使用'}
        onSave={(discount, gift, ticket) => {
          if (!quickOfferItem) return;
          setItems((prev) =>
            prev.map((x) => (x.id === quickOfferItem.id ? { ...x, discount, gift, ticket } : x)),
          );
        }}
      />

      <Dialog
        open={Boolean(removeConfirmId)}
        onOpenChange={(open) => {
          if (!open) setRemoveConfirmId(null);
        }}
        title="移除收费项目"
        actions={[
          { label: '取消', closeOnSelect: true },
          {
            label: '确认移除',
            danger: true,
            onSelect: () => {
              const target = items.find((x) => x.id === removeConfirmId);
              if (target?.packageGroupId) {
                setItems((prev) => prev.filter((x) => x.packageGroupId !== target.packageGroupId));
              } else {
                setItems((prev) => prev.filter((x) => x.id !== removeConfirmId));
              }
              setRemoveConfirmId(null);
            },
          },
        ]}
      >
        <p className="ce-dialog-text">确认移除该项目？</p>
      </Dialog>

      <OfferSheet
        open={orderOfferOpen}
        onOpenChange={setOrderOfferOpen}
        title="整单优惠"
        targetName="整单优惠"
        baseCents={totals.base}
        isCourse={false}
        unitLabel="课时"
        initialDiscount={orderDiscount}
        initialGift={0}
        initialTicket="不使用"
        onSave={(discount) => setOrderDiscount({ ...discount, gift: 0 })}
      />

      <CouponPickerSheet
        open={couponSheetOpen}
        onOpenChange={setCouponSheetOpen}
        student={student}
        discountedCents={totals.discounted}
        currentCouponId={couponId}
        onSave={setCouponId}
      />

      <Dialog
        open={allocationDialogOpen}
        onOpenChange={setAllocationDialogOpen}
        title="设置分摊"
        actions={[{ label: '确定', closeOnSelect: true }]}
      >
        <p className="ce-dialog-text">勾选需要参与整单优惠分摊的收费项目：</p>
        <CellGroup>
          {items.map((x) => {
            const checked = !allocationIds || allocationIds.includes(x.id);
            return (
              <Cell
                key={x.id}
                label={x.name}
                control={
                  <Checkbox
                    label={x.name}
                    hideLabel
                    checked={checked}
                    onChange={(next) => {
                      const base = allocationIds ?? items.map((i) => i.id);
                      setAllocationIds(next ? [...new Set([...base, x.id])] : base.filter((id) => id !== x.id));
                    }}
                  />
                }
              />
            );
          })}
        </CellGroup>
      </Dialog>

      <OwnerAllocationSheet
        open={ownerSheetOpen}
        onOpenChange={setOwnerSheetOpen}
        initialOwners={owners}
        initialRoles={ownerRoles}
        initialRatios={ownerRatios}
        initialAmounts={{}}
        ownerMode="ratio"
        totalCents={totals.total}
        onSave={(nextOwners, nextRoles, nextValues) => {
          setOwners(nextOwners);
          setOwnerRoles(nextRoles);
          setOwnerRatios(nextValues);
        }}
      />

      <CampusAllocationSheet
        open={campusAllocSheetOpen}
        onOpenChange={setCampusAllocSheetOpen}
        initialSelected={performanceCampuses}
        initialSplits={performanceSplits}
        onSave={(sel, splits) => {
          setPerformanceCampuses(sel);
          setPerformanceSplits(splits);
        }}
      />

      <Dialog
        open={receiptTagDialogOpen}
        onOpenChange={setReceiptTagDialogOpen}
        title="选择收据标签"
        actions={[{ label: '关闭', closeOnSelect: true }]}
      >
        <CellGroup>
          {RECEIPT_TAGS.map((tag) => (
            <Cell
              key={tag}
              label={tag}
              value={receiptTag === tag ? '✓' : ''}
              onClick={() => {
                setReceiptTag(tag);
                setReceiptTagDialogOpen(false);
              }}
            />
          ))}
        </CellGroup>
      </Dialog>

      <WalletDeductionDialog
        open={walletDialogOpen}
        onOpenChange={setWalletDialogOpen}
        wallets={studentWallets}
        initialAllocations={walletAllocations}
        maxPaymentCents={paymentCents}
        onSave={(allocs, totalYuan) => {
          setWalletAllocations(allocs);
          setWalletAmountYuan(totalYuan);
        }}
      />

      <AccountsPickerSheet
        open={accountsSheetOpen}
        onOpenChange={setAccountsSheetOpen}
        selectedNames={paymentAccounts.map((a) => a.name)}
        onSave={(names) => {
          setPaymentAccounts(names.map((name) => paymentAccounts.find((a) => a.name === name) ?? { name, amount: '' }));
        }}
      />

      <ReceiptSplitSheet
        open={splitSheetOpen}
        onOpenChange={setSplitSheetOpen}
        order={currentOrder}
        paymentCents={paymentCents}
        currentSplit={paymentProjectSplit}
        onSave={setPaymentProjectSplit}
      />

      <Dialog
        open={confirmRegOpen}
        onOpenChange={setConfirmRegOpen}
        title="确认线下收款登记"
        actions={[
          { label: '返回核对', closeOnSelect: true },
          {
            label: '确认已收款',
            onSelect: () => {
              setConfirmRegOpen(false);
              finishPayment();
            },
          },
        ]}
      >
        <p className="ce-dialog-text">请确认已收到本次款项。该操作仅登记演示订单，不发起扣款。</p>
      </Dialog>

      <Dialog
        open={waitExitConfirmOpen}
        onOpenChange={setWaitExitConfirmOpen}
        title="暂未完成付款"
        actions={[
          { label: '继续收费', closeOnSelect: true },
          {
            label: '返回收费',
            onSelect: () => {
              setWaitExitConfirmOpen(false);
              exit(onBack);
            },
          },
        ]}
      >
        <p className="ce-dialog-text">订单仍为待付款，可稍后从订单管理继续收款。</p>
      </Dialog>
    </AppPage>
  );
  return <SlidePageStack pages={[flowPage, studentPicker, newStudentOverlay, newStudentSubOverlay]} />;
}
