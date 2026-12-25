import { Cell } from '../../../components/ui/Cell';
import { useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Dialog } from '../../../components/ui/Dialog';
import { Icon } from '../../../components/ui/Icon';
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
  /** 收据所属校区：同一班级的学员可能持有不同校区的收据，缺省时回退到本节课校区。 */
  campus?: string;
};
export type RollCallAllocation = Readonly<Record<string, number>>;

// 行内余额旁的「跨」其实就是关联课程订单（外面显示「跨」、里面显示「关联课程」），
// 所以弹层里关联课程标签用和「跨」一致的警示色；上课课程 / 其他课程不算跨课程。
const relationTone: Record<RollCallCourseRelation, TagTone> = {
  上课课程: 'brand',
  关联课程: 'warning',
  其他课程: 'info',
};

function purchaseKey(item: RollCallPurchase) {
  return item.id ?? item.course;
}

const formatUnits = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 10 });
const tolerance = 1e-9;

export function RollCallBalance({ balance, unit = '课时', showUnit = true }: { balance: number; unit?: RollCallChargeUnit; showUnit?: boolean }) {
  return <span className="rollcall-balance">
    {balance < 0 ? '欠' : '剩'}
    <span data-owed={balance < 0 || undefined}>{unit === '次' ? formatUnits.format(Math.abs(balance)) : Math.abs(balance).toFixed(1)}</span>{showUnit ? unit : null}
  </span>;
}

export function RollCallAllocationSheet({ name, purchases, campus, total, allocation, mode = 'allocation', dynamicCharge = false, defaultChargeUnits = 1, unit = '课时', excludedFrozen = 0, onClose, onConfirm }: {
  name: string;
  purchases: readonly RollCallPurchase[];
  /** 自动分配时该学员因结转/退费/转费申请被冻结的数量：已从展示的剩余数量中排除，在明细顶部说明。 */
  excludedFrozen?: number;
  /** 上课校区：收据没单独标所属校区时，明细里的「所属校区」用它兜底。 */
  campus?: string;
  total: number;
  allocation: RollCallAllocation;
  mode?: 'allocation' | 'orders' | 'amount';
  dynamicCharge?: boolean;
  defaultChargeUnits?: number;
  unit?: RollCallChargeUnit;
  onClose: () => void;
  onConfirm: (total: number, allocation: RollCallAllocation) => void;
}) {
  const { showToast } = useToast();
  const readOnly = mode === 'orders';
  const amountOnly = mode === 'amount';
  const canAllocateOrders = mode === 'allocation';
  // 课消数量统一叫「课消」，单位（课时 / 次）跟在数值后面显示。
  const chargeLabel = '课消';
  const deductionLabel = unit === '次' ? '扣减次数' : '扣减课时';
  const firstKey = purchases[0] ? purchaseKey(purchases[0]) : '';
  // 只有一个课消订单时不可取消勾选、也不出扣减数字步进器，直接按课消数量全额扣减。
  const singleCourse = purchases.length === 1 ? purchases[0] : null;
  const singleKey = singleCourse ? purchaseKey(singleCourse) : '';
  const initialTotal = dynamicCharge || amountOnly ? total : (total > 0 ? total : defaultChargeUnits);
  const initialAllocation = singleCourse
    ? (initialTotal > 0 && singleKey ? { [singleKey]: initialTotal } : {})
    : Object.keys(allocation).length > 0 || initialTotal <= 0 || !firstKey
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
  const selectedUnits = allocated;
  const excess = validTotal && Number.isFinite(selectedUnits) ? selectedUnits - totalUnits : 0;
  const dirty = totalText !== String(initialTotal) || selected.length !== Object.keys(initialAllocation).length ||
    selected.some(([course, amount]) => amount !== String(initialAllocation[course]));

  function requestClose() {
    if (!readOnly && dirty) setConfirmDiscard(true);
    else onClose();
  }

  function changeTotal(value: string) {
    setTotalText(value);
    const nextUnits = Number(value);
    if (nextUnits <= 0 || !Number.isFinite(nextUnits)) {
      if (nextUnits === 0) setAmounts({});
      return;
    }
    if (singleKey) {
      setAmounts({ [singleKey]: value });
      return;
    }
    if (selected.length === 0 && firstKey) {
      setAmounts({ [firstKey]: value });
    } else if (selected.length === 1) {
      setAmounts({ [selected[0][0]]: value });
    }
  }

  function toggleCourse(course: string, checked: boolean) {
    // 单课程固定全额扣减，不允许取消勾选。
    if (singleCourse) return;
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
    } else if (amountOnly || totalUnits === 0) {
      onConfirm(totalUnits, {});
    } else if (!purchases.length) {
      // 没有可课消订单（如试听学员）：只记课消数量，不做订单分配。
      onConfirm(totalUnits, {});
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
      mode={readOnly ? 'selection' : 'editor'}
      className="rollcall-allocation-sheet"
      title={readOnly ? `${name}的剩余数量明细` : `${name}的${chargeLabel}`}
      onOpenChange={open => { if (!open) requestClose(); }}
      onCloseRequest={requestClose}
      subHeader={readOnly ? undefined : dynamicCharge || amountOnly ? (
        <Cell label={chargeLabel} control={<>
          <Stepper label={chargeLabel} value={totalText} onValueChange={amountOnly ? setTotalText : changeTotal} />
          <span className="rollcall-stepper-unit">{unit}</span>
        </>} />
      ) : (
        <div className="rollcall-fixed-charge">
          <span>{chargeLabel}</span>
          <strong>{formatUnits.format(totalUnits)} {unit}</strong>
        </div>
      )}
      footer={readOnly ? undefined : <SheetActions
        note={!amountOnly && <span className="rollcall-allocation-total" role="status" aria-atomic="true">
          <span className="rollcall-allocation-counts">
            <span>本次课消：{validTotal ? formatUnits.format(totalUnits) : '—'}</span>
            {purchases.length > 0 && <span>已选择：{Number.isFinite(selectedUnits) ? formatUnits.format(selectedUnits) : '—'}</span>}
          </span>
          {purchases.length > 0 && excess > tolerance && <span className="rollcall-allocation-excess">超出：{formatUnits.format(excess)}</span>}
        </span>}
        primary={{ label: '确定', onClick: confirm }}
      />}
    >
      {excludedFrozen > 0 && (
        <div className="rollcall-allocation-frozen-notice" role="note">
          <Icon name="exclamation-circle-fill" size="sm" className="rollcall-frozen-hint" />
          <span>已排除结转/退费/转费申请冻结数量({formatUnits.format(excludedFrozen)}{unit})</span>
        </div>
      )}
      {/* 单个或多个课消统一成同一套订单卡片样式，都展示收据编号等明细；
          没有可课消订单的学员（如试听）只给提示。动态课消下课消数量为 0 也照常显示有订单学员的订单列表。 */}
      {purchases.length === 0 ? (
        <div className="rollcall-allocation-nonbillable">无可课消收据</div>
      ) : <>
        {/* 手动分配时是勾选要课消的课程（「可课消课程」）；动态课消 + 自动分配时订单只读，标题改成「学员剩余数量明细」。 */}
        {!readOnly && <div className="rollcall-allocation-header">{amountOnly ? '学员剩余数量明细' : '可课消课程'}</div>}
        <div className="rollcall-allocation-courses" role="group" aria-label="已购课程订单">
          {purchases.map(item => {
            const key = purchaseKey(item);
            const locked = Boolean(singleCourse);
            const checked = canAllocateOrders && (locked || Object.hasOwn(amounts, key));
            const relation = item.relation ?? '上课课程';
            // 所属校区跟着「有效期至」显示（不带图标）：每张收据各取自己的校区，没标时回退到本节课校区。
            const campusName = item.campus ?? campus;
            const validUntilDetail = (
              <div className="rollcall-order-detail">
                <span className="rollcall-order-detail-label">有效期至：</span>
                <span>{item.validUntil || '-'}</span>
              </div>
            );
            const balanceDetail = (
              <div className="rollcall-order-detail">
                <span className="rollcall-order-detail-label">剩余数量：</span>
                <RollCallBalance balance={item.balance} unit={unit} />
              </div>
            );
            const expiredDetail = (
              <div className="rollcall-order-detail">
                <span className="rollcall-order-detail-label">过期数量：</span>
                <span>{item.expiredCount != null && item.expiredCount > 0 ? `${item.expiredCount}${unit}` : '-'}</span>
              </div>
            );
            const campusDetail = campusName ? (
              <div className="rollcall-order-detail">
                <span className="rollcall-order-detail-label">所属校区：</span>
                <span>{campusName}</span>
              </div>
            ) : null;
            return (
              <div
                key={key}
                className="rollcall-allocation-course"
                data-checked={checked || undefined}
                data-selectable={canAllocateOrders && !locked || undefined}
                onClick={event => {
                  if (!canAllocateOrders || locked) return;
                  // 整张卡片可点选：点卡片任意空白/明细区域切换勾选；勾选框自身和步进器保持原有交互，不重复触发。
                  const target = event.target as HTMLElement;
                  if (target.closest('.ssx-checkbox, .ssx-stepper, input, button')) return;
                  toggleCourse(key, !checked);
                }}
              >
                <div className="rollcall-allocation-course-top">
                  <div className="rollcall-allocation-course-title">
                    {/* 弹层里不再显示「跨」标签：跨课程课消即关联课程订单，由右侧的关系标签（关联课程，警示色）表达。 */}
                    {!canAllocateOrders ? <strong className="rollcall-order-course-name">{item.course}</strong> : (
                      <Checkbox
                        label={item.course}
                        checked={checked}
                        readOnly={locked}
                        onChange={next => toggleCourse(key, next)}
                      />
                    )}
                    {/* 上课课程 / 关联课程 / 其他课程等关系标签放在右边，课程名过长时省略显示。 */}
                    <Tag size="sm" tone={relationTone[relation]} className="rollcall-order-relation-tag">{relation}</Tag>
                  </div>
                  {checked && !locked && (
                    <Stepper
                      label={deductionLabel}
                      aria-label={`${item.course}${deductionLabel}`}
                      placeholder="0"
                      value={amounts[key]}
                      onValueChange={value => {
                        setAmounts(current => ({ ...current, [key]: value }));
                      }}
                    />
                  )}
                </div>
                {/* 明细两列排布：手动分配显示 收据编号 / 收费规格 / 剩余数量 / 过期数量 / 有效期至 / 所属校区；
                    自动分配（只读 / 动态课消）不显示收费规格，有效期至放在原来收费规格的位置（第一行右列），
                    所属校区紧跟在有效期至后面（同一班级的收据可能来自不同校区）。 */}
                <div className="rollcall-order-details">
                  <div className="rollcall-order-detail">
                    <span className="rollcall-order-detail-label">收据编号：</span>
                    <span>{item.receiptNo || '-'}</span>
                  </div>
                  {canAllocateOrders ? <>
                    <div className="rollcall-order-detail">
                      <span className="rollcall-order-detail-label">收费规格：</span>
                      <span>{item.spec || '标准价'}</span>
                    </div>
                    {balanceDetail}
                    {expiredDetail}
                    {validUntilDetail}
                    {campusDetail}
                  </> : <>
                    {validUntilDetail}
                    {campusDetail}
                    {balanceDetail}
                    {expiredDetail}
                  </>}
                </div>
              </div>
            );
          })}
        </div>
      </>}
    </BottomSheet>
    <Dialog stacked open={confirmDiscard} title={amountOnly ? `放弃修改${chargeLabel}？` : '放弃课消分配？'} onOpenChange={setConfirmDiscard}
      actions={[{ label: '继续编辑' }, { label: '放弃编辑', danger: true, onSelect: onClose }]}>
      {amountOnly ? `本次${chargeLabel}的修改将不保存。` : '本次课消分配的修改将不保存。'}
    </Dialog>
  </>;
}
