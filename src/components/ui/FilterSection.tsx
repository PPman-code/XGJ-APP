import { useId, useState, type ReactNode, type Ref } from 'react';
import { Button } from './Button';
import { Cell, CellGroup } from './Cell';
import { Icon } from './Icon';
import { SheetChoiceGroup } from './SheetContent';
import './filter.css';

/**
 * 业务筛选弹层里的条件分组。一套筛选通常有两类条件，这里各给一个部件：
 *
 * - `FilterSection` + `FilterSectionRow`：下拉选择。左边标题和右边当前值都是 16px，
 *   值太长（放不下一行）时退一档到 14px 并换行，宁可小一号也要整句看得全。
 * - `FilterSectionChips`：平铺标签。组标题 16px，里面的选项 14px。
 *
 * 卡片本身是细边框 + 12px 圆角的线框，和排课筛选、班级筛选长得一样。
 */
export function FilterSection({ title, children, className = '' }: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return <section className={`sheet-filter-card ${className}`.trim()}>
    <h3 className="sheet-filter-card-title">{title}</h3>
    {children}
  </section>;
}

/** 一段下拉选择行：每行点开一个二级弹层，行尾显示已选内容（没选就说「请选择」）。 */
export function FilterSectionRows({ label, flush = false, children }: { label: string; flush?: boolean; children: ReactNode }) {
  return <CellGroup label={label} variant="block" flush={flush}>{children}</CellGroup>;
}

/** 下拉选择的一行。`summary` 是已经选好的内容，留空就显示 `placeholder`。 */
export function FilterSectionRow({ label, summary, placeholder = '请选择', singleLine = false, onClick, rowRef }: {
  label: string;
  summary?: string;
  placeholder?: string;
  /** 单行省略展示（如「李老师、王老师 等 6 人」），不在超过 12 字时自动换行。 */
  singleLine?: boolean;
  onClick: () => void;
  /** 点开的二级页面收回来时，焦点落回这一行。 */
  rowRef?: Ref<HTMLButtonElement>;
}) {
  // 十几个字基本就到单元格值那一栏的边界了，再长就降一档字号换行。
  const long = !singleLine && (summary ?? '').length > 12;
  return <Cell
    label={label}
    value={<span className={summary ? 'sheet-filter-row-value' : 'sheet-filter-row-placeholder'} data-long={summary && long ? true : undefined}>
      {summary || placeholder}
    </span>}
    arrow
    buttonRef={rowRef}
    onClick={onClick}
  />;
}

/** 平铺标签组：组标题 16、选项 14，可多选。「全部」由调用方作为第一个选项传进来。 */
export function FilterSectionChips({ label, options, value, onToggle, columns }: {
  label: string;
  options: { value: string; label: string; disabled?: boolean }[];
  value: string[];
  onToggle: (value: string) => void;
  columns?: 2 | 3 | 4;
}) {
  return <SheetChoiceGroup label={label} options={options} value={value} onToggle={onToggle} columns={columns} />;
}

/**
 * 可收起的平铺组：标题本身就是按钮（16px，箭头贴右），点开才铺标签。
 * 选项多、又只是「有就选几个」的条件用它——默认收起，一屏里能摆下更多组。
 *
 * 收起态归自己管：传了 `open` / `onOpenChange` 就是受控（调用方要「重置时一并收起」
 * 这种联动时用），不传就在内部记着。`allLabel` 是「不限」那个选项，它被选中时不算已选条数。
 */
export function FilterSectionCollapse({
  label, options, value, onToggle, allLabel = '全部', columns, open, defaultOpen = false, onOpenChange,
}: {
  label: string;
  options: { value: string; label: string; disabled?: boolean }[];
  value: readonly string[];
  onToggle: (value: string) => void;
  allLabel?: string;
  columns?: 2 | 3 | 4;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const id = useId();
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const expanded = open ?? innerOpen;
  const panelId = `${id}-panel`;
  // 选中「全部」等于这一维没设条件，不该报成「已选 1 项」。
  const picked = value.filter(item => item !== allLabel).length;

  function toggle() {
    if (onOpenChange) onOpenChange(!expanded);
    else setInnerOpen(!expanded);
  }

  return <div className="sheet-filter-collapse">
    <button type="button" className="sheet-filter-toggle" aria-expanded={expanded} aria-controls={panelId} onClick={toggle}>
      <span>{label}</span>
      {picked > 0 && <span className="sheet-filter-toggle-count">已选 {picked} 项</span>}
      <span className="sheet-filter-toggle-arrow" aria-hidden="true"><Icon name="down" size="sm" /></span>
    </button>
    <div className="sheet-filter-chips" id={panelId} role="group" aria-label={label} data-columns={columns} hidden={!expanded}>
      {options.map(option => (
        <Button
          key={option.value}
          className="sheet-choice-option"
          variant="soft"
          disabled={option.disabled}
          aria-pressed={value.includes(option.value)}
          onClick={() => onToggle(option.value)}
        >
          {option.label}
          {option.disabled ? <span className="sheet-filter-option-status">已停用</span> : null}
        </Button>
      ))}
    </div>
  </div>;
}
