import { useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Dialog } from '../../../components/ui/Dialog';
import { SheetActions } from '../../../components/ui/SheetContent';
import { Stepper } from '../../../components/ui/Stepper';
import { Tag, type TagTone } from '../../../components/ui/Tag';
import { useToast } from '../../../components/ui/useToast';

export type RollCallChargeUnit = '课时' | '次';
export type RollCallCourseRelation = '上课课程' | '关联课程' | '其他课程';
export type RollCallPurchase = {
  id?: string;
  course: string;
  relation?: RollCallCourseRelation;
  balance: number;
  expiredCount?: number;
  validUntil?: string;
  receiptNo?: string;
  spec?: string;
};
export type RollCallAllocation = Readonly<Record<string, number>>;

const relationTone: Record<RollCallCourseRelation, TagTone> = {
  上课课程: 'brand',
  关联课程: 'success',
  其他课程: 'info',
};

function purchaseKey(item: RollCallPurchase) {
  return item.id ?? item.course;
}

const formatUnits = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 10 });
const tolerance = 1e-9;

export function RollCallBalance({ balance, unit = '课时' }: { balance: number; unit?: RollCallChargeUnit }) {
  return <span className="rollcall-balance">
    {balance < 0 ? '欠' : '剩'}
    <span data-owed={balance < 0 || undefined}>{unit === '次' ? formatUnits.format(Math.abs(balance)) : Math.abs(balance).toFixed(1)}</span>{unit}
  </span>;
}

export function RollCallAllocationSheet({ name, purchases, total, allocation, dynamicCharge = false, defaultChargeUnits = 1, unit = '课时', onClose, onConfirm }: {
  name: string;
  purchases: readonly RollCallPurchase[];
  total: number;
  allocation: RollCallAllocation;
  dynamicCharge?: boolean;
  defaultChargeUnits?: number;
  unit?: RollCallChargeUnit;
  onClose: () => void;
  onConfirm: (total: number, allocation: RollCallAllocation) => void;
}) {
  const { showToast } = useToast();
  const chargeLabel = unit === '次' ? '计费次数' : '计费课时';
  const deductionLabel = unit === '次' ? '扣减次数' : '扣减课时';
  const singleCourse = purchases.length === 1 ? purchases[0] : null;
  const firstKey = purchases[0] ? purchaseKey(purchases[0]) : '';
  const initialTotal = dynamicCharge ? total : (total > 0 ? total : defaultChargeUnits);
  const initialAllocation = Object.keys(allocation).length > 0 || initialTotal <= 0 || !firstKey
    ? allocation
    : { [firstKey]: initialTotal };
  const [totalText, setTotalText] = useState(String(initialTotal));
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initialAllocation).map(([course, units]) => [course, String(units)])),
  );
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const selected = Object.entries(amounts);
  const totalUnits = Number(totalText);
  const numericAmounts = selected.map(([course, amount]) => [course, Number(amount)] as const);
  const allocated = numericAmounts.reduce((sum, [, units]) => sum + units, 0);
  const validTotal = Boolean(totalText.trim()) && Number.isFinite(totalUnits) && totalUnits >= 0;
  const selectedUnits = singleCourse && validTotal ? totalUnits : allocated;
  const excess = validTotal && Number.isFinite(selectedUnits) ? selectedUnits - totalUnits : 0;
  const dirty = singleCourse
    ? totalText !== String(initialTotal)
    : totalText !== String(initialTotal) || selected.length !== Object.keys(initialAllocation).length ||
      selected.some(([course, amount]) => amount !== String(initialAllocation[course]));

  function requestClose() {
    if (dirty) setConfirmDiscard(true);
    else onClose();
  }

  function changeTotal(value: string) {
    setTotalText(value);
    const nextUnits = Number(value);
    if (nextUnits <= 0 || !Number.isFinite(nextUnits)) {
      if (nextUnits === 0) setAmounts({});
      return;
    }
    if (selected.length === 0 && firstKey) {
      setAmounts({ [firstKey]: value });
    } else if (selected.length === 1) {
      setAmounts({ [selected[0][0]]: value });
    }
  }

  function toggleCourse(course: string, checked: boolean) {
    const next = { ...amounts };
    if (checked) {
      const remaining = totalUnits - allocated;
      next[course] = remaining > tolerance ? String(Number(remaining.toFixed(10))) : '';
    } else {
      delete next[course];
    }
    setAmounts(next);
  }

  function confirm() {
    if (!validTotal) {
      showToast({ message: `请输入有效的${chargeLabel}` });
    } else if (totalUnits === 0) {
      onConfirm(0, {});
    } else if (singleCourse) {
      onConfirm(totalUnits, { [purchaseKey(singleCourse)]: totalUnits });
    } else if (!numericAmounts.length) {
      showToast({ message: '请至少选择一个扣课订单' });
    } else if (numericAmounts.some(([, units]) => !Number.isFinite(units) || units <= 0)) {
      showToast({ message: `请为每个已选订单填写大于 0 的${deductionLabel}` });
    } else if (Math.abs(allocated - totalUnits) > tolerance) {
      showToast({ message: `各订单${deductionLabel}合计须等于${chargeLabel}` });
    } else {
      onConfirm(totalUnits, Object.fromEntries(numericAmounts));
    }
  }

  return <>
    <BottomSheet
      open
      mode="editor"
      className="rollcall-allocation-sheet"
      title={`${name}的${chargeLabel}`}
      onOpenChange={open => { if (!open) requestClose(); }}
      onCloseRequest={requestClose}
      subHeader={dynamicCharge ? (
        <Stepper label={chargeLabel} layout="horizontal" unit={unit} value={totalText} onValueChange={changeTotal} />
      ) : (
        <div className="rollcall-fixed-charge">
          <span>{chargeLabel}</span>
          <strong>{formatUnits.format(totalUnits)} {unit}</strong>
        </div>
      )}
      footer={<SheetActions
        note={<span className="rollcall-allocation-total" role="status" aria-atomic="true">
          <span className="rollcall-allocation-counts">
            <span>本次课消：{validTotal ? formatUnits.format(totalUnits) : '—'}</span>
            <span>已选择：{Number.isFinite(selectedUnits) ? formatUnits.format(selectedUnits) : '—'}</span>
          </span>
          {excess > tolerance && <span className="rollcall-allocation-excess">超出：{formatUnits.format(excess)}</span>}
        </span>}
        primary={{ label: '确定', onClick: confirm }}
      />}
    >
      {totalUnits > 0 && (singleCourse ? (
        <div className="rollcall-single-course">
          <span>{singleCourse.course}</span>
          <RollCallBalance balance={singleCourse.balance} unit={unit} />
        </div>
      ) : <>
        <div className="rollcall-allocation-header">可课消课程</div>
        <div className="rollcall-allocation-courses" role="group" aria-label="已购课程订单">
          {purchases.map(item => {
            const key = purchaseKey(item);
            const checked = Object.hasOwn(amounts, key);
            const relation = item.relation ?? '上课课程';
            return (
              <div key={key} className="rollcall-allocation-course" data-checked={checked || undefined}>
                <div className="rollcall-allocation-course-top">
                  <div className="rollcall-allocation-course-title">
                    <Checkbox
                      label={item.course}
                      checked={checked}
                      onChange={next => toggleCourse(key, next)}
                    />
                    <Tag size="sm" tone={relationTone[relation]}>{relation}</Tag>
                  </div>
                  {checked && (
                    <Stepper
                      label={deductionLabel}
                      hideLabel
                      aria-label={`${item.course}${deductionLabel}`}
                      layout="horizontal"
                      placeholder="0"
                      value={amounts[key]}
                      onValueChange={value => {
                        setAmounts(current => ({ ...current, [key]: value }));
                      }}
                    />
                  )}
                </div>
                <div className="rollcall-order-details">
                  <div className="rollcall-order-detail">
                    <span className="rollcall-order-detail-label">订单编号：</span>
                    <span>{item.receiptNo || '-'}</span>
                  </div>
                  <div className="rollcall-order-detail">
                    <span className="rollcall-order-detail-label">收费规格：</span>
                    <span>{item.spec || '标准价'}</span>
                  </div>
                  <div className="rollcall-order-detail">
                    <span className="rollcall-order-detail-label">剩余数量：</span>
                    <RollCallBalance balance={item.balance} unit={unit} />
                  </div>
                  <div className="rollcall-order-detail">
                    <span className="rollcall-order-detail-label">过期数量：</span>
                    <span>{item.expiredCount != null && item.expiredCount > 0 ? `${item.expiredCount}${unit}` : '-'}</span>
                  </div>
                  <div className="rollcall-order-detail">
                    <span className="rollcall-order-detail-label">有效期至：</span>
                    <span>{item.validUntil || '-'}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </>)}
    </BottomSheet>
    <Dialog stacked open={confirmDiscard} title="放弃课消分配？" onOpenChange={setConfirmDiscard}
      actions={[{ label: '继续编辑' }, { label: '放弃编辑', danger: true, onSelect: onClose }]}>
      本次课消分配的修改将不保存。
    </Dialog>
  </>;
}
