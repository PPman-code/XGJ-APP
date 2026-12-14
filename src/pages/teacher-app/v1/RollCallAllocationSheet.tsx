import { useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Dialog } from '../../../components/ui/Dialog';
import { SheetActions } from '../../../components/ui/SheetContent';
import { Stepper } from '../../../components/ui/Stepper';
import { useToast } from '../../../components/ui/useToast';

export type RollCallPurchase = { course: string; balance: number };
export type RollCallAllocation = Readonly<Record<string, number>>;

const formatUnits = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 10 });
const tolerance = 1e-9;

export function RollCallBalance({ balance }: { balance: number }) {
  return <span className="rollcall-balance">
    {balance < 0 ? '欠' : '剩'}
    <span data-owed={balance < 0 || undefined}>{Math.abs(balance).toFixed(1)}</span>课时
  </span>;
}

export function RollCallAllocationSheet({ name, purchases, total, allocation, onClose, onConfirm }: {
  name: string;
  purchases: readonly RollCallPurchase[];
  total: number;
  allocation: RollCallAllocation;
  onClose: () => void;
  onConfirm: (total: number, allocation: RollCallAllocation) => void;
}) {
  const { showToast } = useToast();
  const singleCourse = purchases.length === 1 ? purchases[0] : null;
  const [totalText, setTotalText] = useState(String(total));
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(allocation).map(([course, units]) => [course, String(units)])),
  );
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const selected = Object.entries(amounts);
  const totalUnits = Number(totalText);
  const isNonBillable = totalText.trim() !== '' && totalUnits === 0;
  const numericAmounts = selected.map(([course, amount]) => [course, Number(amount)] as const);
  const allocated = numericAmounts.reduce((sum, [, units]) => sum + units, 0);
  const allocationMismatch = Number.isFinite(totalUnits) && Math.abs(allocated - totalUnits) > tolerance;
  const dirty = singleCourse
    ? totalText !== String(total)
    : totalText !== String(total) || selected.length !== Object.keys(allocation).length ||
      selected.some(([course, amount]) => amount !== String(allocation[course]));

  function requestClose() {
    if (dirty) setConfirmDiscard(true);
    else onClose();
  }

  function changeTotal(value: string) {
    setTotalText(value);
    if (selected.length === 1) setAmounts({ [selected[0][0]]: value });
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
    if (!totalText.trim() || !Number.isFinite(totalUnits) || totalUnits < 0) {
      showToast({ message: '请输入 0 或大于 0 的计费课时' });
    } else if (singleCourse) {
      onConfirm(totalUnits, totalUnits > 0 ? { [singleCourse.course]: totalUnits } : {});
    } else if (isNonBillable) {
      onConfirm(0, {});
    } else if (!numericAmounts.length) {
      showToast({ message: '请至少选择一门扣课课程' });
    } else if (numericAmounts.some(([, units]) => !Number.isFinite(units) || units <= 0)) {
      showToast({ message: '请为每门已选课程填写大于 0 的扣减课时' });
    } else if (Math.abs(allocated - totalUnits) > tolerance) {
      showToast({ message: '各课程扣减课时合计须等于计费课时' });
    } else {
      onConfirm(totalUnits, Object.fromEntries(numericAmounts));
    }
  }

  return <>
    <BottomSheet
      open
      mode="editor"
      className="rollcall-allocation-sheet"
      title={`${name}的计费课时`}
      onOpenChange={open => { if (!open) requestClose(); }}
      onCloseRequest={requestClose}
      footer={<SheetActions secondary={{ label: '取消', onClick: requestClose }} primary={{ label: '确定', onClick: confirm }} />}
    >
      <Stepper label="计费课时" layout="horizontal" unit="课时" value={totalText} onValueChange={changeTotal} />
      {singleCourse && (
        <div className="rollcall-single-course">
          <span>{singleCourse.course}</span>
          <RollCallBalance balance={singleCourse.balance} />
        </div>
      )}
      {!singleCourse && (isNonBillable ? (
        <p className="rollcall-allocation-nonbillable" role="status">不计费</p>
      ) : (
        <div className="rollcall-allocation-header">
          <span>可课消课程</span>
          <span className="rollcall-allocation-total" role="status">
            已分配{' '}
            <span data-mismatch={allocationMismatch || undefined}>
              {formatUnits.format(allocated)}
            </span>{' '}
            / {formatUnits.format(totalUnits)} 课时
          </span>
        </div>
      ))}
      {!singleCourse && !isNonBillable && <div className="rollcall-allocation-courses" role="group" aria-label="已购课程">
        {purchases.map(({ course, balance }) => (
          <div key={course} className="rollcall-allocation-course">
            <Checkbox label={course} checked={Object.hasOwn(amounts, course)}
              onChange={checked => toggleCourse(course, checked)} />
            <RollCallBalance balance={balance} />
            {Object.hasOwn(amounts, course) && <Stepper label="扣减课时" aria-label={`${course}扣减课时`} layout="horizontal"
              unit="课时" placeholder="0"
              value={amounts[course]} onValueChange={value => {
                setAmounts(current => ({ ...current, [course]: value }));
              }} />}
          </div>
        ))}
      </div>}
    </BottomSheet>
    <Dialog stacked open={confirmDiscard} title="放弃课消分配？" onOpenChange={setConfirmDiscard}
      actions={[{ label: '继续编辑' }, { label: '放弃编辑', danger: true, onSelect: onClose }]}>
      本次课消分配的修改将不保存。
    </Dialog>
  </>;
}
