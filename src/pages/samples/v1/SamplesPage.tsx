import { useRef, useState } from 'react';
import { MobilePage } from '../../../components/ui/MobilePage';
import { Button } from '../../../components/ui/Button';
import { useToast } from '../../../components/ui/useToast';
import { StudentFilters as StudentFilterPanel } from './StudentFilterPanel';
import { defaultFilters, type StudentFilters } from './student-filter-model';
import { PointsAdjustment as PointsAdjustmentSheet } from './PointsAdjustmentSheet';
import { formatPoints, initialPointsRules, initialSubtractRules, type PointsOperation, type PointsRule } from './points-model';
import { BundleSelectionSheet } from './BundleSelectionSheet';
import { bundleItems, type BundleSelection } from './course-data';
import './samples.css';

const filterSections = [
  ['campuses', '校区'], ['classes', '班级'], ['teachers', '任课老师'], ['statuses', '状态'],
  ['periods', '期段'], ['courseTypes', '课程类型'],
] as const;

const rangeKeys = ['quantityRange', 'tuitionRange', 'lastDate', 'birthDate', 'birthday'] as const;

/** 移动端通用交互示例：筛选面板、加减积分、规格与选座。数据均为本地模拟。 */
export function SamplesPage() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState<StudentFilters>(defaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const activeFilterCount = filterSections.reduce((sum, [key]) => sum + filters[key].length, 0)
    + (filters.gender ? 1 : 0)
    + rangeKeys.filter(key => filters[key].some(Boolean)).length;

  const [pointsOpen, setPointsOpen] = useState(false);
  const [operation, setOperation] = useState<PointsOperation>('add');
  const pointsTrigger = useRef<HTMLButtonElement>(null);
  const [addRules, setAddRules] = useState<PointsRule[]>(initialPointsRules);
  const [subtractRules, setSubtractRules] = useState<PointsRule[]>(initialSubtractRules);
  const [balance, setBalance] = useState(1280);
  const rules = operation === 'add' ? addRules : subtractRules;

  const [bundleId, setBundleId] = useState<string | null>(null);
  const [bundleSelection, setBundleSelection] = useState<BundleSelection | null>(null);
  const bundleTrigger = useRef<HTMLButtonElement>(null);
  const bundleItem = bundleItems.find(item => item.id === bundleId);

  function openPoints(next: PointsOperation) {
    setOperation(next);
    setPointsOpen(true);
  }

  return <MobilePage title="组件示例">
    <div className="samples-content">
      <header className="samples-intro">
        <span className="eyebrow">SSX / MOBILE PATTERNS</span>
        <h1>通用交互示例</h1>
        <p>从页面中沉淀下来的组合式交互，保留可运行状态；全部使用本地模拟数据。</p>
      </header>

      <section className="samples-section" aria-labelledby="samples-filter-title">
        <div className="samples-section-head">
          <h2 id="samples-filter-title">筛选面板</h2>
          <span className="samples-badge">FilterPage</span>
        </div>
        <p className="samples-desc">复杂筛选用整屏页承载（从右侧进出，左上角关闭）：分组多选、单元格进入二级选择弹层、日期区间与数值区间。适用于学员、客户、订单等列表筛选。</p>
        <ul className="samples-points">
          <li>校区 / 班级 / 任课老师：单元格进入二级弹层，支持搜索与多选</li>
          <li>状态、期段、类型：面板内直接多选</li>
          <li>沟通时间 / 出生日期 / 生日：日期区间，含快捷选项与校验</li>
          <li>剩余数量 / 剩余学费：数值区间，校验最低值不高于最高值</li>
        </ul>
        <div className="samples-row">
          <Button ref={filterTrigger} variant="soft" onClick={() => setFilterOpen(true)}>打开筛选</Button>
          <span className="samples-meta" role="status">{activeFilterCount ? `已生效 ${activeFilterCount} 项条件` : '未设置条件'}</span>
        </div>
      </section>

      <section className="samples-section" aria-labelledby="samples-points-title">
        <div className="samples-section-head">
          <h2 id="samples-points-title">加减积分</h2>
          <span className="samples-badge">多层 BottomSheet</span>
        </div>
        <p className="samples-desc">先选积分项、再编辑分值，弹层内可新增规则；关闭时拦截未保存内容。适用于积分、课时等需要二次确认的调整。</p>
        <ul className="samples-points">
          <li>选择弹层：搜索 + 圆形复选 + 新增规则（嵌套编辑器弹层）</li>
          <li>编辑弹层：固定分值直接展示，不限分值需输入并逐项校验</li>
          <li>放弃修改二次确认，返回与关闭区分层级</li>
        </ul>
        <div className="samples-row">
          <Button ref={pointsTrigger} variant="soft" onClick={() => openPoints('add')}>加积分</Button>
          <Button variant="outline" onClick={() => openPoints('subtract')}>减积分</Button>
          <span className="samples-meta">当前余额 {formatPoints(balance)} 分</span>
        </div>
      </section>

      <section className="samples-section" aria-labelledby="samples-bundle-title">
        <div className="samples-section-head">
          <h2 id="samples-bundle-title">规格与选座</h2>
          <span className="samples-badge">BottomSheet</span>
        </div>
        <p className="samples-desc">规格单选、班级卡片（名额/已满）、座位图缩放拖拽、物品多选，价格随选择实时计算。</p>
        <ul className="samples-points">
          <li>规格必选，未选时提交给出定位提示</li>
          <li>座位图支持双指缩放与拖拽，选中/可选/不可选三态</li>
          <li>已包含物品不可取消，点击给出说明</li>
        </ul>
        <div className="samples-row">
          <Button ref={bundleTrigger} variant="soft" onClick={() => setBundleId('music-1')}>普通课程</Button>
          <Button variant="outline" onClick={() => setBundleId('football')}>含物品课程</Button>
        </div>
        {bundleSelection && <p className="samples-meta" role="status">
          已选：{bundleSelection.specification}{bundleSelection.seat ? ` · ${bundleSelection.seat.split('-')[0]}排${bundleSelection.seat.split('-')[1]}座` : ''}
          {bundleSelection.goods?.length ? ` · 物品 ${bundleSelection.goods.length} 件` : ''}
        </p>}
      </section>
    </div>

    <StudentFilterPanel value={filters} onApply={setFilters} open={filterOpen} onOpenChange={setFilterOpen} finalFocus={filterTrigger} />

    {pointsOpen && <PointsAdjustmentSheet
      operation={operation}
      open={pointsOpen}
      onOpenChange={setPointsOpen}
      student={{ name: '金灿灿' }}
      balance={balance}
      rules={rules}
      finalFocus={pointsTrigger}
      onCreateRule={rule => { if (operation === 'add') setAddRules(current => [...current, rule]); else setSubtractRules(current => [...current, rule]); }}
      onConfirm={delta => { setBalance(current => current + delta); showToast({ message: `${delta > 0 ? '加' : '减'}分 ${formatPoints(Math.abs(delta))} 分`, type: 'success' }); }}
    />}

    {bundleItem && <BundleSelectionSheet
      item={bundleItem}
      onClose={() => setBundleId(null)}
      onConfirm={selection => { setBundleSelection(selection); setBundleId(null); showToast({ message: '已选择规格', type: 'success' }); }}
    />}
  </MobilePage>;
}
