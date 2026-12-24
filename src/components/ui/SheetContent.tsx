import { useId, type ReactNode } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { Radio, RadioGroup } from './Radio';

type Option = { value: string; label: string; description?: ReactNode; trailing?: ReactNode; disabled?: boolean };
type SelectionProps = {
  label: string;
  options: Option[];
} & ({
  multiple?: false;
  value: string;
  onChange: (value: string) => void;
  onReselect?: (value: string) => void;
  indicator?: 'list' | 'dot';
} | {
  multiple: true;
  value: string[];
  onToggle: (value: string) => void;
});

/** Selection presentation only. Draft state, validation and dismissal belong to the caller. */
export function SheetSelectionList(props: SelectionProps) {
  if (props.multiple) {
    return <div className="sheet-selection-list" role="group" aria-label={props.label}>
      {props.options.map(option => {
        const checked = props.value.includes(option.value);
        return <button className="sheet-selection-option sheet-selection-option--circle" type="button" key={option.value} disabled={option.disabled} aria-pressed={checked} onClick={() => props.onToggle(option.value)}>
          <span className="ssx-checkbox-mark sheet-selection-circle" data-checked={checked || undefined} aria-hidden="true">
            {checked && <Icon name="selection-check" size="md" className="ssx-checkbox-check" />}
          </span>
          <span>{option.label}</span>
        </button>;
      })}
    </div>;
  }
  return <RadioGroup className="sheet-selection-list" label={props.label} value={props.value} onChange={props.onChange}>
    {props.options.map(option => <Radio key={option.value} value={option.value} label={option.label} description={option.description} trailing={option.trailing} disabled={option.disabled} variant={props.indicator ?? 'list'} onSelect={option.value === props.value ? () => props.onReselect?.(option.value) : undefined} />)}
  </RadioGroup>;
}

export function SheetChoiceGroup({ label, hideLabel, options, value, onToggle, onUnavailablePress, hint, error, columns }: {
  label: string;
  /** 组标题只留给读屏，不占一行：弹层标题已经说清楚时不用再写一遍「展示方式」。 */
  hideLabel?: boolean;
  options: Option[];
  value: string[];
  onToggle: (value: string) => void;
  onUnavailablePress?: (value: string) => void;
  hint?: string;
  error?: string;
  columns?: 2 | 3 | 4;
}) {
  const id = useId();
  return <section className="sheet-choice-section" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`} className={hideLabel ? 'sr-only' : undefined}>{label}</h3>
    <div className="sheet-choice-grid" data-columns={columns} role="group" aria-label={label} aria-describedby={[hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined}>
      {options.map(option => {
        const explain = option.disabled ? onUnavailablePress : undefined;
        return <button
          className="sheet-choice-option"
          type="button"
          key={option.value}
          disabled={option.disabled && !explain}
          aria-pressed={value.includes(option.value)}
          aria-describedby={explain && hint ? `${id}-hint` : undefined}
          onClick={() => (explain ?? onToggle)(option.value)}
        >{option.label}</button>;
      })}
    </div>
    {hint && <p className="sheet-choice-hint" id={`${id}-hint`}>{hint}</p>}
    {error && <p className="sheet-choice-error" id={`${id}-error`} role="alert">{error}</p>}
  </section>;
}

type Action = { label: string; onClick: () => void; disabled?: boolean };
type PrimaryAction = Action & { tone?: 'brand' | 'danger' | 'warning' };
export function SheetActions({ primary, secondary, note }: { primary: PrimaryAction; secondary?: Action; note?: ReactNode }) {
  // 有 note 时按钮不再均分整行，改为靠右、左侧留给说明文字（如已选区间）。
  return <div className={`sheet-actions ${secondary ? '' : 'sheet-actions--single'}${note === undefined ? '' : ' sheet-actions--with-note'}`}>
    {note !== undefined && <span className="sheet-actions-note">{note}</span>}
    {secondary && <Button variant="soft" disabled={secondary.disabled} onClick={secondary.onClick}>{secondary.label}</Button>}
    <Button tone={primary.tone} disabled={primary.disabled} onClick={primary.onClick}>{primary.label}</Button>
  </div>;
}
