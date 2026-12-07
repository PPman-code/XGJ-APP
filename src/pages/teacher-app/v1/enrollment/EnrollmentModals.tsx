import { useState } from 'react';
import { BottomSheet } from '../../../../components/ui/BottomSheet';
import { Button } from '../../../../components/ui/Button';
import { Cell, CellGroup } from '../../../../components/ui/Cell';
import { Checkbox } from '../../../../components/ui/Checkbox';
import { Dialog } from '../../../../components/ui/Dialog';
import { Icon, type IconName } from '../../../../components/ui/Icon';
import { Input } from '../../../../components/ui/Input';
import { Radio, RadioGroup } from '../../../../components/ui/Radio';
import { Search } from '../../../../components/ui/Search';
import { SheetChoiceGroup, SheetSelectionList } from '../../../../components/ui/SheetContent';
import { Tag } from '../../../../components/ui/Tag';
import { Avatar } from '../../../../components/ui/Avatar';
import {
  ENROLLMENT_CAMPUSES,
  ENROLLMENT_CATALOGUE,
  ENROLLMENT_PROJECT_KINDS,
  RECEIPT_ACCOUNTS,
  SALES_ROLES,
  STAFF_CHOICES,
  TICKET_OPTIONS,
  VALIDITY_MODES,
  calcAllocationStatus,
  calcBaseCents,
  calcDiscountCents,
  calcItemCents,
  calcProjectLedger,
  calcReceiptSplitDefault,
  classesForCourse,
  couponFixturesForStudent,
  discountLabel,
  formatCents,
  giftUnit,
  isCouponEligible,
  isRelativeValidity,
  pricingOptionsForItem,
  pricingSummary,
  pricingUnit,
  toCents,
  todayDateString,
  validateItemOffer,
  validateReceiptSplit,
  validityLabel,
  type DiscountMode,
  type EnrollmentCampusId,
  type EnrollmentCartItem,
  type EnrollmentOrder,
  type EnrollmentProjectKind,
  type EnrollmentStudent,
  type ItemDiscount,
  type ItemValidity,
  type ValidityMode,
} from './enrollment-model';

export function CampusPickerSheet({
  open,
  onOpenChange,
  currentCampus,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentCampus: EnrollmentCampusId;
  onSelect: (id: EnrollmentCampusId) => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = ENROLLMENT_CAMPUSES.filter((c) => c.label.includes(query.trim()));
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="选择购买校区" mode="selection">
      <div className="ce-sheet-search">
        <Search label="搜索购买校区" placeholder="请输入校区名称搜索" value={query} onValueChange={setQuery} />
      </div>
      {filtered.length ? (
        <SheetSelectionList
          label="购买校区"
          options={filtered.map((c) => ({ value: c.id, label: c.label }))}
          value={currentCampus}
          onChange={(val) => {
            onSelect(val as EnrollmentCampusId);
            onOpenChange(false);
          }}
          onReselect={() => onOpenChange(false)}
        />
      ) : (
        <p className="ce-caption">没有匹配的校区。</p>
      )}
    </BottomSheet>
  );
}

const KIND_ICON_MAP: Record<EnrollmentProjectKind, IconName> = {
  课程: 'aira-shortcut-courses',
  班级: 'charge-hub-student',
  套餐: 'gift',
  物品: 'drive-file',
  储值卡: 'idcard',
  收费模板: 'file-copy-line',
};

export function ProjectKindSheet({
  open,
  onOpenChange,
  items,
  onSelectKind,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: EnrollmentCartItem[];
  onSelectKind: (kind: EnrollmentProjectKind) => void;
}) {
  const hasStoredCard = items.some((x) => x.type === '储值卡');
  const hasNonStored = items.some((x) => x.type !== '储值卡');
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="添加收费项目"
      description="储值卡和套餐需单独购买。"
      descriptionPlacement="under-title"
      mode="selection"
    >
      <div className="ce-kind-grid">
        {ENROLLMENT_PROJECT_KINDS.map((kind) => {
          const incompatible = kind === '储值卡' ? hasNonStored : hasStoredCard;
          return (
            <button
              key={kind}
              type="button"
              className="ce-kind-tile"
              disabled={incompatible}
              title={incompatible ? '储值卡需单独购买' : undefined}
              onClick={() => {
                onOpenChange(false);
                onSelectKind(kind);
              }}
            >
              <Icon name={KIND_ICON_MAP[kind]} size="md" />
              <span>{kind}</span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

export function PriceSpecSheet({
  open,
  onOpenChange,
  item,
  onApply,
  onBack,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: EnrollmentCartItem | null;
  onApply: (optionId: string) => string;
  onBack?: () => void;
}) {
  const options = item ? pricingOptionsForItem(item) : [];
  const [selected, setSelected] = useState(item?.pricing?.id || 'period');
  const [error, setError] = useState('');
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSelected(item?.pricing?.id || 'period');
      setError('');
    }
  }

  const activeId = options.some((o) => o.id === selected) ? selected : (options[0]?.id ?? 'period');

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="选择收费规格"
      description="选择规格后自动带入购买时长，单价按规格金额折算。"
      descriptionPlacement="under-title"
      mode="selection"
      onBack={onBack}
      footer={
        <div className="ce-sheet-footer-actions">
          <Button variant="soft" onClick={() => (onBack ? onBack() : onOpenChange(false))}>
            取消
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              const err = onApply(activeId);
              if (err) setError(err);
              else {
                setError('');
                onOpenChange(false);
              }
            }}
          >
            确定
          </Button>
        </div>
      }
    >
      {item && (
        <div className="ce-sheet-stack">
          <strong className="ce-sheet-subtitle">{item.name}</strong>
          <RadioGroup label="收费规格" value={activeId} onChange={setSelected}>
            {options.map((opt) => (
              <div key={opt.id} className={`ce-offer-option ${activeId === opt.id ? 'is-selected' : ''}`}>
                <Radio
                  value={opt.id}
                  label={`${opt.name}（${
                    opt.kind === 'hour'
                      ? `¥${formatCents(toCents(pricingUnit(opt)))} / 小时`
                      : opt.kind === 'period'
                        ? `¥${formatCents(opt.amountCents)} / 期 · ${opt.hours ?? 0}小时/期`
                        : `¥${formatCents(opt.amountCents)} / ${opt.quantity}小时`
                  }）`}
                />
              </div>
            ))}
          </RadioGroup>
          {error && <p className="ce-error" role="alert">{error}</p>}
        </div>
      )}
    </BottomSheet>
  );
}

export function ValiditySheet({
  open,
  onOpenChange,
  initial,
  onSave,
  onBack,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: ItemValidity;
  onSave: (next: ItemValidity) => void;
  onBack?: () => void;
}) {
  const [mode, setMode] = useState<ValidityMode>(initial.mode);
  const [date, setDate] = useState(initial.date || '');
  const [days, setDays] = useState(initial.days ? String(initial.days) : '');
  const [error, setError] = useState('');
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setMode(initial.mode);
      setDate(initial.date || '');
      setDays(initial.days ? String(initial.days) : '');
      setError('');
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="选择有效期"
      mode="selection"
      onBack={onBack}
      footer={
        <div className="ce-sheet-footer-actions">
          <Button variant="soft" onClick={() => (onBack ? onBack() : onOpenChange(false))}>
            取消
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (mode === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                setError('请选择指定日期。');
                return;
              }
              if (isRelativeValidity(mode) && (!Number.isInteger(Number(days)) || Number(days) < 1)) {
                setError('请输入大于0的整数天数。');
                return;
              }
              onSave(
                isRelativeValidity(mode)
                  ? { mode, days: Number(days) }
                  : mode === 'date'
                    ? { mode: 'date', date }
                    : { mode: 'none' },
              );
              onOpenChange(false);
            }}
          >
            确定
          </Button>
        </div>
      }
    >
      <div className="ce-sheet-stack">
        <RadioGroup
          label="有效期方式"
          value={mode}
          onChange={(val) => {
            setMode(val as ValidityMode);
            setError('');
          }}
        >
          {VALIDITY_MODES.map((m) => (
            <div key={m.mode} className={`ce-offer-option ${mode === m.mode ? 'is-selected' : ''}`}>
              <Radio value={m.mode} label={m.label} />
              {mode === m.mode && m.mode === 'date' && (
                <Input label="指定日期" type="date" value={date} onValueChange={setDate} />
              )}
              {mode === m.mode && isRelativeValidity(m.mode) && (
                <Input
                  label="有效天数"
                  type="number"
                  inputMode="numeric"
                  value={days}
                  onValueChange={setDays}
                  placeholder="天数"
                  suffix={<span>天内有效</span>}
                />
              )}
            </div>
          ))}
        </RadioGroup>
        {error && <p className="ce-error" role="alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}

export function OfferSheet({
  open,
  onOpenChange,
  title,
  targetName,
  baseCents,
  isCourse,
  unitLabel,
  initialDiscount,
  initialGift,
  initialTicket,
  onSave,
  onBack,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  targetName: string;
  baseCents: number;
  isCourse: boolean;
  unitLabel: string;
  initialDiscount: ItemDiscount;
  initialGift: number;
  initialTicket: string;
  onSave: (discount: ItemDiscount, gift: number, ticket: string) => void;
  onBack?: () => void;
}) {
  const [mode, setMode] = useState<DiscountMode>(initialDiscount.mode);
  const [rateFold, setRateFold] = useState(
    initialDiscount.mode === 'rate' ? String(Number(initialDiscount.value) / 10) : '10',
  );
  const [cutYuan, setCutYuan] = useState(
    initialDiscount.mode === 'cut' ? String(initialDiscount.value) : '0',
  );
  const [amountYuan, setAmountYuan] = useState(
    initialDiscount.mode === 'amount' ? String(initialDiscount.value) : String(baseCents / 100),
  );
  const [gift, setGift] = useState(String(initialGift || 0));
  const [ticket, setTicket] = useState(initialTicket || '不使用');
  const [error, setError] = useState('');
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setMode(initialDiscount.mode);
      setRateFold(initialDiscount.mode === 'rate' ? String(Number(initialDiscount.value) / 10) : '10');
      setCutYuan(initialDiscount.mode === 'cut' ? String(initialDiscount.value) : '0');
      setAmountYuan(initialDiscount.mode === 'amount' ? String(initialDiscount.value) : String(baseCents / 100));
      setGift(String(initialGift || 0));
      setTicket(initialTicket || '不使用');
      setError('');
    }
  }

  const draftDiscount: ItemDiscount = {
    mode,
    value: mode === 'rate' ? Number(rateFold) * 10 : mode === 'cut' ? Number(cutYuan) : mode === 'amount' ? Number(amountYuan) : 0,
    gift: Number(gift) || 0,
  };
  const previewCents = calcDiscountCents(baseCents, draftDiscount);

  function handleSave() {
    if (mode === 'rate' && (!Number.isFinite(Number(rateFold)) || Number(rateFold) < 0 || Number(rateFold) > 10)) {
      setError('折扣应在0至10折之间。');
      return;
    }
    if ((mode === 'cut' || mode === 'amount') && (!Number.isFinite(draftDiscount.value) || draftDiscount.value < 0 || toCents(draftDiscount.value) > baseCents)) {
      setError('优惠或购买金额不能超过原金额。');
      return;
    }
    if (!Number.isFinite(Number(gift)) || Number(gift) < 0) {
      setError('赠送数量不能小于0。');
      return;
    }
    onSave(
      { mode, value: mode === 'none' ? 0 : draftDiscount.value, gift: Number(gift) || 0 },
      Number(gift) || 0,
      ticket,
    );
    onOpenChange(false);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      mode="editor"
      onBack={onBack}
      footer={
        <div className="ce-sheet-footer-split">
          <div className="ce-sheet-footer-amount">
            <span>优惠后小计</span>
            <strong>¥{formatCents(previewCents)}</strong>
          </div>
          <div className="ce-footer-actions">
            <Button variant="soft" onClick={() => (onBack ? onBack() : onOpenChange(false))}>
              取消
            </Button>
            <Button variant="primary" onClick={handleSave}>
              确定
            </Button>
          </div>
        </div>
      }
    >
      <div className="ce-sheet-stack">
        <div className="ce-offer-context">
          <strong>{targetName}</strong>
          <span>原价 ¥{formatCents(baseCents)}</span>
        </div>

        <RadioGroup
          label="优惠方式"
          value={mode}
          onChange={(val) => {
            setMode(val as DiscountMode);
            setError('');
          }}
        >
          {(
            [
              ['rate', '手动输入折扣'],
              ['cut', '手动输入直减'],
              ['amount', '直接输入购买金额'],
              ['none', '不使用优惠'],
            ] as const
          ).map(([m, label]) => (
            <div key={m} className={`ce-offer-option ${mode === m ? 'is-selected' : ''}`}>
              <Radio value={m} label={label} />
              {mode === m && m === 'rate' && (
                <Input label="折扣" type="number" inputMode="decimal" value={rateFold} onValueChange={setRateFold} suffix={<span>折</span>} />
              )}
              {mode === m && m === 'cut' && (
                <Input label="直减金额" type="number" inputMode="decimal" value={cutYuan} onValueChange={setCutYuan} suffix={<span>元</span>} />
              )}
              {mode === m && m === 'amount' && (
                <Input label="购买金额" type="number" inputMode="decimal" value={amountYuan} onValueChange={setAmountYuan} suffix={<span>元</span>} />
              )}
            </div>
          ))}
        </RadioGroup>

        {isCourse && (
          <CellGroup>
            <Input
              label={`赠送（${unitLabel}）`}
              type="number"
              inputMode="decimal"
              value={gift}
              onValueChange={setGift}
            />
            <Cell
              label="课时券"
              value={ticket}
              arrow
              onClick={() => setTicket((prev) => (prev === TICKET_OPTIONS[0] ? TICKET_OPTIONS[1] : TICKET_OPTIONS[0]))}
            />
          </CellGroup>
        )}

        {error && <p className="ce-error" role="alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}

export function ItemEditorSheet({
  open,
  onOpenChange,
  item,
  batchProgress,
  campus,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: EnrollmentCartItem | null;
  batchProgress?: { index: number; total: number } | null;
  campus: EnrollmentCampusId;
  onSave: (updated: EnrollmentCartItem) => void;
}) {
  const [draft, setDraft] = useState<EnrollmentCartItem | null>(item ? structuredClone(item) : null);
  const [priceSheetOpen, setPriceSheetOpen] = useState(false);
  const [offerSheetOpen, setOfferSheetOpen] = useState(false);
  const [validitySheetOpen, setValiditySheetOpen] = useState(false);
  const [classSheetOpen, setClassSheetOpen] = useState(false);
  const [error, setError] = useState('');
  const [prevKey, setPrevKey] = useState(`${open}-${item?.id ?? ''}`);
  const nextKey = `${open}-${item?.id ?? ''}`;
  if (nextKey !== prevKey) {
    setPrevKey(nextKey);
    if (open && item) {
      setDraft(structuredClone(item));
      setPriceSheetOpen(false);
      setOfferSheetOpen(false);
      setValiditySheetOpen(false);
      setClassSheetOpen(false);
      setError('');
    }
  }

  const isCourse = draft ? ['课程', '班级'].includes(draft.type) : false;
  const classes = draft ? classesForCourse(draft).filter((c) => c.campus === campus || c.name === draft.className) : [];
  const baseCents = draft ? calcBaseCents(draft) : 0;
  const nowCents = draft ? calcItemCents(draft) : 0;
  const pricingOptions = draft ? pricingOptionsForItem(draft) : [];

  return (
    <>
      <BottomSheet
        open={open && Boolean(draft)}
        onOpenChange={onOpenChange}
        title={
          batchProgress && batchProgress.total > 1
            ? `编辑收费项目 · ${batchProgress.index + 1}/${batchProgress.total}`
            : '编辑收费项目'
        }
        mode="editor"
        footer={
          draft ? (
            <div className="ce-sheet-footer-split">
              <div className="ce-sheet-footer-amount">
              <span>小计 · 已优惠 ¥{formatCents(Math.max(0, baseCents - nowCents))}</span>
              <strong>¥{formatCents(nowCents)}</strong>
            </div>
            <div className="ce-footer-actions">
              <Button variant="soft" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const err = validateItemOffer(draft, draft.discount);
                  if (err) {
                    setError(err);
                    return;
                  }
                  onSave(draft);
                }}
              >
                {batchProgress && batchProgress.index < batchProgress.total - 1 ? '确认并编辑下一项' : '确认修改'}
              </Button>
            </div>
          </div>
          ) : null
        }
      >
        {draft && <div className="ce-sheet-stack">
          <div className="ce-card">
            <div className="ce-inline-title">
              <Tag size="sm" tone="brand">{draft.type}</Tag>
              <strong>{draft.name}</strong>
            </div>
            <span className="ce-muted-text">
              {draft.packageLocked
                ? `套餐单价 ¥${formatCents(toCents(draft.price))} / ${draft.unit}`
                : `标准价 ¥${formatCents(toCents(draft.price))} / ${draft.unit}`}
            </span>
          </div>

          <CellGroup>
            {!draft.packageLocked && pricingOptions.length > 0 && (
              <Cell label="收费规格" value={pricingSummary(draft) || '按期购买'} arrow onClick={() => setPriceSheetOpen(true)} />
            )}
            <Cell
              label={`购买数量（${draft.unit}）`}
              control={
                draft.packageLocked ? (
                  <span>
                    {draft.qty} {draft.unit}
                  </span>
                ) : (
                  <div className="ce-qty-stepper">
                    <Button
                      variant="soft"
                      size="sm"
                      icon="minus"
                      iconOnly
                      aria-label="减少数量"
                      onClick={() => setDraft({ ...draft, qty: Math.max(1, draft.qty - 1) })}
                    />
                    <span className="ce-qty-value">{draft.qty}</span>
                    <Button
                      variant="soft"
                      size="sm"
                      icon="plus"
                      iconOnly
                      aria-label="增加数量"
                      onClick={() => setDraft({ ...draft, qty: draft.qty + 1 })}
                    />
                  </div>
                )
              }
            />
            {!draft.packageLocked && (
              <Cell label="优惠设置" value={discountLabel(draft.discount)} arrow onClick={() => setOfferSheetOpen(true)} />
            )}
          </CellGroup>

          {isCourse && (
            <CellGroup>
              <Cell
                label="上课班级"
                value={draft.className || '暂不选班'}
                arrow
                onClick={() => setClassSheetOpen(true)}
              />
              {draft.className && (
                <Input
                  label="入班日期"
                  type="date"
                  value={draft.joinDate}
                  onValueChange={(joinDate) => setDraft({ ...draft, joinDate })}
                />
              )}
              <Cell label="有效期至" value={validityLabel(draft)} arrow onClick={() => setValiditySheetOpen(true)} />
            </CellGroup>
          )}

          {error && <p className="ce-error" role="alert">{error}</p>}
        </div>}
      </BottomSheet>

      <BottomSheet
        open={classSheetOpen}
        onOpenChange={setClassSheetOpen}
        title="选择班级"
        mode="selection"
        onBack={() => setClassSheetOpen(false)}
      >
        {draft && <SheetSelectionList
          label="上课班级"
          options={[{ value: '', label: '暂不选班' }, ...classes.map((c) => ({ value: c.name, label: c.name }))]}
          value={draft.className}
          onChange={(cls) => {
            setDraft({
              ...draft,
              className: cls,
              joinDate: cls ? draft.joinDate || todayDateString() : '',
            });
            setClassSheetOpen(false);
          }}
          onReselect={() => setClassSheetOpen(false)}
        />}
      </BottomSheet>

      <PriceSpecSheet
        open={priceSheetOpen}
        onOpenChange={setPriceSheetOpen}
        item={draft}
        onBack={() => setPriceSheetOpen(false)}
        onApply={(optionId) => {
          if (!draft) return '';
          const opt = pricingOptions.find((o) => o.id === optionId);
          if (!opt) return '';
          const candidate: EnrollmentCartItem = {
            ...draft,
            pricing: { ...opt },
            price: pricingUnit(opt),
            unit: opt.unit,
            qty: opt.kind === 'spec' ? opt.quantity : 1,
          };
          const err = validateItemOffer(candidate, candidate.discount);
          if (err) return `切换后${err}请先调整项目优惠。`;
          setDraft(candidate);
          return '';
        }}
      />

      <OfferSheet
        open={offerSheetOpen}
        onOpenChange={setOfferSheetOpen}
        title="设置项目优惠"
        targetName={draft?.name ?? ''}
        baseCents={baseCents}
        isCourse={isCourse}
        unitLabel={draft ? giftUnit(draft) : '课时'}
        initialDiscount={draft?.discount ?? { mode: 'none', value: 0 }}
        initialGift={draft?.gift ?? 0}
        initialTicket={draft?.ticket ?? '不使用'}
        onBack={() => setOfferSheetOpen(false)}
        onSave={(discount, gift, ticket) => {
          if (!draft) return;
          setDraft({ ...draft, discount, gift, ticket });
        }}
      />

      <ValiditySheet
        open={validitySheetOpen}
        onOpenChange={setValiditySheetOpen}
        initial={draft?.validity ?? { mode: 'none' }}
        onBack={() => setValiditySheetOpen(false)}
        onSave={(validity) => {
          if (!draft) return;
          setDraft({ ...draft, validity });
        }}
      />
    </>
  );
}

export function CouponPickerSheet({
  open,
  onOpenChange,
  student,
  discountedCents,
  currentCouponId,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: EnrollmentStudent | null;
  discountedCents: number;
  currentCouponId: string;
  onSave: (couponId: string) => void;
}) {
  const coupons = couponFixturesForStudent(student);
  const [selected, setSelected] = useState(currentCouponId);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setSelected(currentCouponId);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="选择优惠券"
      mode="selection"
      footer={
        <div className="ce-sheet-footer-actions">
          <Button variant="soft" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onSave(selected);
              onOpenChange(false);
            }}
          >
            确定
          </Button>
        </div>
      }
    >
      <RadioGroup label="优惠券" value={selected} onChange={setSelected}>
        <div className={`ce-offer-option ${!selected ? 'is-selected' : ''}`}>
          <Radio value="" label="不使用优惠券" />
        </div>
        {coupons.map((c) => {
          const eligible = isCouponEligible(c, discountedCents);
          return (
            <div key={c.id} className={`ce-coupon-ticket ${eligible ? '' : 'is-unavailable'}`}>
              <div className="ce-coupon-value">
                <b>{c.kind === 'rate' ? `${(c.rate ?? 100) / 10}折` : `¥${c.amount}`}</b>
                <small>{c.threshold ? `满${c.threshold}元` : '无门槛'}</small>
              </div>
              <div className="ce-coupon-copy">
                <strong>{c.name}</strong>
                <small>
                  {c.start} 至 {c.end}
                </small>
                {!eligible && <Tag size="sm" tone="danger">未达使用门槛</Tag>}
              </div>
              <Radio value={c.id} label={c.name} hideLabel disabled={!eligible} />
            </div>
          );
        })}
      </RadioGroup>
      {!coupons.length && <p className="ce-caption">暂无可用优惠券</p>}
    </BottomSheet>
  );
}

export function OwnerAllocationSheet({
  open,
  onOpenChange,
  initialOwners,
  initialRoles,
  initialRatios,
  initialAmounts,
  ownerMode,
  totalCents,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialOwners: string[];
  initialRoles: Record<string, string>;
  initialRatios: Record<string, number>;
  initialAmounts: Record<string, number>;
  ownerMode: 'ratio' | 'amount';
  totalCents: number;
  onSave: (owners: string[], roles: Record<string, string>, values: Record<string, number>) => void;
}) {
  const [step, setStep] = useState<'pick' | 'input'>(initialOwners.length ? 'input' : 'pick');
  const [selected, setSelected] = useState<string[]>(initialOwners);
  const [roles, setRoles] = useState<Record<string, string>>(initialRoles);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const src = ownerMode === 'ratio' ? initialRatios : initialAmounts;
    return Object.fromEntries(Object.entries(src).map(([k, v]) => [k, String(v)]));
  });
  const [rolePickerFor, setRolePickerFor] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setStep(initialOwners.length ? 'input' : 'pick');
      setSelected(initialOwners);
      setRoles(initialRoles);
      const src = ownerMode === 'ratio' ? initialRatios : initialAmounts;
      setValues(Object.fromEntries(Object.entries(src).map(([k, v]) => [k, String(v)])));
      setRolePickerFor(null);
      setError('');
    }
  }

  const status = calcAllocationStatus(
    selected.map((n) => values[n]),
    ownerMode,
    totalCents,
  );

  return (
    <>
      <BottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title={step === 'pick' ? '选择业绩归属人' : '设置业绩归属人'}
        mode={step === 'pick' ? 'selection' : 'editor'}
        onBack={step === 'input' ? () => setStep('pick') : undefined}
        footer={
          step === 'pick' ? (
            <div className="ce-sheet-footer-split">
              <span className="ce-muted-text">已选 {selected.length} 位</span>
              <Button
                variant="primary"
                onClick={() => {
                  if (!selected.length) {
                    setError('请先选择员工。');
                    return;
                  }
                  setError('');
                  setStep('input');
                }}
              >
                设置分配
              </Button>
            </div>
          ) : (
            <div className="ce-sheet-footer-stack">
              <div className={`ce-allocation-status ${status.over ? 'is-over' : ''}`}>{status.summary}</div>
              <div className="ce-sheet-footer-actions">
                <Button variant="soft" onClick={() => setStep('pick')}>
                  上一步
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    if (selected.some((n) => values[n] === '' || values[n] === undefined || Number(values[n]) < 0)) {
                      setError('请填写有效的非负分配数值。');
                      return;
                    }
                    const parsed = Object.fromEntries(selected.map((n) => [n, Number(values[n])]));
                    onSave(selected, roles, parsed);
                    onOpenChange(false);
                  }}
                >
                  保存分配
                </Button>
              </div>
            </div>
          )
        }
      >
        {step === 'pick' ? (
          <CellGroup>
            {STAFF_CHOICES.map((name) => {
              const checked = selected.includes(name);
              return (
                <Cell
                  key={name}
                  label={name}
                  leading={
                    <Avatar className="ce-avatar ce-avatar--sm" name={name} identity={name} />
                  }
                  control={
                    <Checkbox
                      label={name}
                      hideLabel
                      checked={checked}
                      onChange={(next) =>
                        setSelected((prev) => (next ? [...new Set([...prev, name])] : prev.filter((x) => x !== name)))
                      }
                    />
                  }
                />
              );
            })}
          </CellGroup>
        ) : (
          <div className="ce-sheet-stack">
            {selected.map((name) => (
              <CellGroup key={name}>
                <Cell
                  label={name}
                  leading={
                    <Avatar className="ce-avatar ce-avatar--sm" name={name} identity={name} />
                  }
                  control={
                    <Button
                      variant="text"
                      size="sm"
                      icon="close"
                      iconOnly
                      aria-label={`移除${name}`}
                      onClick={() => setSelected((prev) => prev.filter((x) => x !== name))}
                    />
                  }
                />
                <Cell label="销售角色" value={roles[name] || '请选择'} arrow onClick={() => setRolePickerFor(name)} />
                <Input
                  label={ownerMode === 'ratio' ? '角色比例' : '分配金额'}
                  type="number"
                  inputMode="decimal"
                  value={values[name] ?? ''}
                  onValueChange={(val) => setValues((prev) => ({ ...prev, [name]: val }))}
                  placeholder="请输入"
                  suffix={<span>{ownerMode === 'ratio' ? '%' : '元'}</span>}
                />
              </CellGroup>
            ))}
          </div>
        )}
        {error && <p className="ce-error" role="alert">{error}</p>}
      </BottomSheet>

      <BottomSheet
        open={Boolean(rolePickerFor)}
        onOpenChange={(val) => {
          if (!val) setRolePickerFor(null);
        }}
        title="选择销售角色"
        mode="selection"
        onBack={() => setRolePickerFor(null)}
      >
        {rolePickerFor && (
          <SheetSelectionList
            label="销售角色"
            options={SALES_ROLES.map((r) => ({ value: r, label: r }))}
            value={roles[rolePickerFor] || ''}
            onChange={(val) => {
              setRoles((prev) => ({ ...prev, [rolePickerFor]: val }));
              setRolePickerFor(null);
            }}
          />
        )}
      </BottomSheet>
    </>
  );
}

export function CampusAllocationSheet({
  open,
  onOpenChange,
  initialSelected,
  initialSplits,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSelected: EnrollmentCampusId[];
  initialSplits: Record<string, number>;
  onSave: (selected: EnrollmentCampusId[], splits: Record<string, number>) => void;
}) {
  const [selected, setSelected] = useState<EnrollmentCampusId[]>(initialSelected);
  const [splits, setSplits] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(initialSplits).map(([k, v]) => [k, String(v)])),
  );
  const [error, setError] = useState('');
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSelected(initialSelected);
      setSplits(Object.fromEntries(Object.entries(initialSplits).map(([k, v]) => [k, String(v)])));
      setError('');
    }
  }

  const status = calcAllocationStatus(
    selected.map((id) => splits[id]),
    'ratio',
    0,
  );

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="业绩归属校区"
      mode="editor"
      footer={
        <div className="ce-sheet-footer-stack">
          <div className={`ce-allocation-status ${status.over ? 'is-over' : ''}`}>{status.summary}</div>
          <div className="ce-sheet-footer-actions">
            <Button variant="soft" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!selected.length) {
                  setError('请先选择校区。');
                  return;
                }
                if (selected.some((id) => splits[id] === '' || splits[id] === undefined || Number(splits[id]) < 0)) {
                  setError('请填写有效的非负比例数值。');
                  return;
                }
                const parsed = Object.fromEntries(selected.map((id) => [id, Number(splits[id])]));
                onSave(selected, parsed);
                onOpenChange(false);
              }}
            >
              保存分配
            </Button>
          </div>
        </div>
      }
    >
      <div className="ce-sheet-stack">
        {ENROLLMENT_CAMPUSES.map((c) => {
          const checked = selected.includes(c.id);
          return (
            <CellGroup key={c.id}>
              <Cell
                label={c.label}
                control={
                  <Checkbox
                    label={c.label}
                    hideLabel
                    checked={checked}
                    onChange={(next) => {
                      if (next) setSelected((prev) => [...new Set([...prev, c.id])]);
                      else setSelected((prev) => prev.filter((x) => x !== c.id));
                    }}
                  />
                }
              />
              {checked && (
                <Input
                  label="归属比例"
                  type="number"
                  inputMode="decimal"
                  value={splits[c.id] ?? '100'}
                  onValueChange={(val) => setSplits((prev) => ({ ...prev, [c.id]: val }))}
                  suffix={<span>%</span>}
                />
              )}
            </CellGroup>
          );
        })}
        {error && <p className="ce-error" role="alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}

export function WalletDeductionDialog({
  open,
  onOpenChange,
  wallets,
  initialAllocations,
  maxPaymentCents,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallets: Array<{ id: EnrollmentCampusId; name: string; balance: number }>;
  initialAllocations: Record<string, number>;
  maxPaymentCents: number;
  onSave: (allocations: Record<string, number>, totalYuan: number) => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>(
    Object.fromEntries(wallets.map((w) => [w.id, initialAllocations[w.id] ? String(initialAllocations[w.id]) : ''])),
  );
  const [error, setError] = useState('');
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setDraft(
        Object.fromEntries(wallets.map((w) => [w.id, initialAllocations[w.id] ? String(initialAllocations[w.id]) : ''])),
      );
      setError('');
    }
  }

  const draftTotalCents = Object.values(draft).reduce((sum, v) => sum + toCents(v), 0);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="电子钱包冲减"
      variant="ios"
      actions={[
        { label: '取消', closeOnSelect: true },
        {
          label: '确定',
          closeOnSelect: false,
          onSelect: () => {
            for (const row of wallets) {
              const val = Number(draft[row.id] || 0);
              if (!Number.isFinite(val) || val < 0 || toCents(val) > row.balance) {
                setError(`请检查${row.name}的冲减金额，不能超过可用余额。`);
                return;
              }
            }
            if (draftTotalCents > maxPaymentCents) {
              setError('钱包冲减合计不能超过本次交费金额。');
              return;
            }
            const parsed = Object.fromEntries(wallets.map((w) => [w.id, Number(draft[w.id] || 0)]));
            onSave(parsed, draftTotalCents / 100);
            onOpenChange(false);
          },
        },
      ]}
    >
      <div className="ce-sheet-stack">
        <div className="ce-offer-context">
          <span>冲减金额合计</span>
          <strong>¥{formatCents(draftTotalCents)}</strong>
        </div>
        {wallets.filter((w) => w.balance > 0).length ? (
          <CellGroup>
            {wallets
              .filter((w) => w.balance > 0)
              .map((w) => (
                <Input
                  key={w.id}
                  label={w.name}
                  description={`可用余额 ¥${formatCents(w.balance)}`}
                  type="number"
                  inputMode="decimal"
                  value={draft[w.id] ?? ''}
                  onValueChange={(val) => {
                    setDraft((prev) => ({ ...prev, [w.id]: val }));
                    setError('');
                  }}
                  placeholder="0.00"
                  suffix={<span>元</span>}
                />
              ))}
          </CellGroup>
        ) : (
          <p className="ce-caption">暂无可用余额</p>
        )}
        {error && <p className="ce-error" role="alert">{error}</p>}
      </div>
    </Dialog>
  );
}

export function ReceiptSplitSheet({
  open,
  onOpenChange,
  order,
  paymentCents,
  currentSplit,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: EnrollmentOrder | null;
  paymentCents: number;
  currentSplit: { manual: boolean; amounts: Record<string, number> } | null;
  onSave: (split: { manual: boolean; amounts: Record<string, number> }) => void;
}) {
  const rows = order ? calcProjectLedger(order) : [];
  const defaults = order ? calcReceiptSplitDefault(order, paymentCents) : [];
  const [manual, setManual] = useState(Boolean(currentSplit?.manual));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      rows.map((r, i) => [
        r.id,
        ((currentSplit?.manual ? currentSplit.amounts[r.id] ?? 0 : defaults[i]) / 100).toFixed(2),
      ]),
    ),
  );
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setManual(Boolean(currentSplit?.manual));
      setValues(
        Object.fromEntries(
          rows.map((r, i) => [
            r.id,
            ((currentSplit?.manual ? currentSplit.amounts[r.id] ?? 0 : defaults[i]) / 100).toFixed(2),
          ]),
        ),
      );
    }
  }

  const centsList = rows.map((r) => toCents(values[r.id] || 0));
  const error = order ? validateReceiptSplit(order, centsList, paymentCents) : '';

  return (
    <BottomSheet
      open={open && Boolean(order)}
      onOpenChange={onOpenChange}
      title="实交分摊明细"
      mode="editor"
      footer={
        <div className="ce-sheet-footer-stack">
          <div className={`ce-allocation-status ${error ? 'is-over' : ''}`}>{error || '金额已分配完成'}</div>
          <div className="ce-sheet-footer-actions">
            <Button variant="soft" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              disabled={Boolean(error)}
              onClick={() => {
                onSave({
                  manual,
                  amounts: Object.fromEntries(rows.map((r, i) => [r.id, centsList[i]])),
                });
                onOpenChange(false);
              }}
            >
              保存分摊
            </Button>
          </div>
        </div>
      }
    >
      <div className="ce-sheet-stack">
        <div className="ce-offer-context">
          <span>本次交费金额：¥{formatCents(paymentCents)}</span>
          <Button
            variant="text"
            size="sm"
            onClick={() => {
              setManual(false);
              setValues(Object.fromEntries(rows.map((r, i) => [r.id, (defaults[i] / 100).toFixed(2)])));
            }}
          >
            恢复默认分摊
          </Button>
        </div>
        {rows.map((r, i) => {
          const left = r.due - r.paid - centsList[i];
          return (
            <CellGroup key={r.id}>
              <Cell
                label={r.name}
                leading={<Tag size="sm" tone="brand">{r.type}</Tag>}
                description={`应交 ¥${formatCents(r.due)} · 已交 ¥${formatCents(r.paid)} · 剩余 ¥${formatCents(Math.max(0, left))}`}
              />
              <Input
                label="本次分摊"
                type="number"
                inputMode="decimal"
                disabled={r.due === r.paid}
                value={values[r.id] ?? '0.00'}
                onValueChange={(val) => {
                  setManual(true);
                  setValues((prev) => ({ ...prev, [r.id]: val }));
                }}
                suffix={<span>元</span>}
              />
            </CellGroup>
          );
        })}
      </div>
    </BottomSheet>
  );
}

export function AccountsPickerSheet({
  open,
  onOpenChange,
  selectedNames,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedNames: string[];
  onSave: (names: string[]) => void;
}) {
  const [draft, setDraft] = useState<string[]>(selectedNames);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setDraft(selectedNames);
  }
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="选择收款账户"
      mode="selection"
      footer={
        <div className="ce-sheet-footer-actions">
          <Button variant="soft" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onSave(draft);
              onOpenChange(false);
            }}
          >
            确定
          </Button>
        </div>
      }
    >
      <SheetSelectionList
        label="收款账户"
        multiple
        options={RECEIPT_ACCOUNTS.map((name) => ({ value: name, label: name }))}
        value={draft}
        onToggle={(name) =>
          setDraft((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
        }
      />
    </BottomSheet>
  );
}

export interface PickerFilterValues {
  grade?: string;
  subject?: string;
  courseKind?: string;
  form?: string;
  unit?: string;
  category?: string;
}

const BILLING_UNIT_LABELS: Record<string, string> = {
  课时: '按课时',
  期: '按期',
  次: '按次',
  月: '按月',
};

export function PickerFilterSheet({
  open,
  onOpenChange,
  kind,
  currentFilters,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: EnrollmentProjectKind;
  currentFilters: PickerFilterValues;
  onApply: (filters: PickerFilterValues) => void;
}) {
  const [grade, setGrade] = useState(currentFilters.grade || '');
  const [subject, setSubject] = useState(currentFilters.subject || '');
  const [courseKind, setCourseKind] = useState(currentFilters.courseKind || '');
  const [form, setForm] = useState(currentFilters.form || '');
  const [unit, setUnit] = useState(currentFilters.unit || '');
  const [category, setCategory] = useState(currentFilters.category || '');
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setGrade(currentFilters.grade || '');
      setSubject(currentFilters.subject || '');
      setCourseKind(currentFilters.courseKind || '');
      setForm(currentFilters.form || '');
      setUnit(currentFilters.unit || '');
      setCategory(currentFilters.category || '');
    }
  }

  const entries = ENROLLMENT_CATALOGUE.filter((x) => x.type === kind);
  const grades = [...new Set(entries.map((x) => x.grade).filter((v): v is string => Boolean(v)))];
  const subjects = [...new Set(entries.map((x) => x.subject ?? x.category).filter(Boolean))];
  const courseKinds = [...new Set(entries.map((x) => x.courseKind).filter((v): v is string => Boolean(v)))];
  const forms = [...new Set(entries.map((x) => x.form).filter((v): v is '集体班' | '一对一' | '一对多' => Boolean(v)))];
  const units = [...new Set(entries.map((x) => x.unit).filter(Boolean))];
  const categories = [...new Set(entries.map((x) => x.category).filter(Boolean))];

  const withUnlimited = (vals: string[], format?: (v: string) => string) => [
    { value: '', label: '不限' },
    ...vals.map((v) => ({ value: v, label: format ? format(v) : v })),
  ];

  const isCourseOrClass = kind === '课程' || kind === '班级';

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`筛选${kind}`}
      mode="selection"
      footer={
        <div className="ce-sheet-footer-actions">
          <Button
            variant="soft"
            onClick={() => {
              setGrade('');
              setSubject('');
              setCourseKind('');
              setForm('');
              setUnit('');
              setCategory('');
            }}
          >
            重置
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onApply({
                grade: grade || undefined,
                subject: subject || undefined,
                courseKind: courseKind || undefined,
                form: form || undefined,
                unit: unit || undefined,
                category: category || undefined,
              });
              onOpenChange(false);
            }}
          >
            确定
          </Button>
        </div>
      }
    >
      <div className="ce-sheet-stack">
        {isCourseOrClass ? (
          <>
            {grades.length > 0 && (
              <SheetChoiceGroup
                label="年级"
                options={withUnlimited(grades)}
                value={[grade]}
                onToggle={(v) => setGrade((prev) => (prev === v ? '' : v))}
              />
            )}
            {subjects.length > 0 && (
              <SheetChoiceGroup
                label="科目"
                options={withUnlimited(subjects)}
                value={[subject]}
                onToggle={(v) => setSubject((prev) => (prev === v ? '' : v))}
              />
            )}
            {courseKinds.length > 0 && (
              <SheetChoiceGroup
                label="类型"
                options={withUnlimited(courseKinds)}
                value={[courseKind]}
                onToggle={(v) => setCourseKind((prev) => (prev === v ? '' : v))}
              />
            )}
            {forms.length > 0 && (
              <SheetChoiceGroup
                label="班型"
                options={withUnlimited(forms)}
                value={[form]}
                onToggle={(v) => setForm((prev) => (prev === v ? '' : v))}
              />
            )}
            {units.length > 0 && (
              <SheetChoiceGroup
                label="计费形式"
                options={withUnlimited(units, (u) => BILLING_UNIT_LABELS[u] ?? `按${u}`)}
                value={[unit]}
                onToggle={(v) => setUnit((prev) => (prev === v ? '' : v))}
              />
            )}
          </>
        ) : (
          <SheetChoiceGroup
            label="类别"
            options={withUnlimited(categories)}
            value={[category]}
            onToggle={(v) => setCategory((prev) => (prev === v ? '' : v))}
          />
        )}
      </div>
    </BottomSheet>
  );
}
