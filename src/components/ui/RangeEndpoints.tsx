import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import './DateRangeFields.css';

export function RangeEndpoints({ labels, values, active, icon, readonlyIndexes, onSelect }: {
  labels: readonly string[];
  values: readonly string[];
  active: number | null;
  icon?: IconName;
  /** 只读项：照常展示取值，但不接受选择，例如由前面的输入推导出来的结果。 */
  readonlyIndexes?: readonly number[];
  onSelect: (index: number) => void;
}) {
  return <div className="date-range-dates" data-count={labels.length}>
    {labels.map((label, index) => {
      const value = values[index];
      const display = value || '请选择';
      const readonly = readonlyIndexes?.includes(index) ?? false;
      return <div key={label} className="date-range-date">
        <span aria-hidden="true">{label}</span>
        {readonly
          ? <p className="date-range-value">{display}</p>
          : <Button variant="soft" aria-label={`${label} ${display}`} aria-pressed={active === index}
            data-empty={!value || undefined} onClick={() => onSelect(index)}>
            <span>{display}</span>{icon && <Icon name={icon} />}
          </Button>}
      </div>;
    })}
  </div>;
}
