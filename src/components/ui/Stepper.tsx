import { Button } from './Button';
import { Input, type InputProps } from './Input';
import './Stepper.css';

type Props = Omit<InputProps, 'prefix' | 'suffix' | 'layout' | 'hideLabel'> & { min?: number; editable?: boolean };

/** Candidate composition: editable decimal field with one-unit increments. */
export function Stepper({ label, value, onValueChange, placeholder = '0', className = '', disabled, readOnly, min = 0, editable = true, ...props }: Props) {
  function step(direction: number) {
    const current = Number(value.trim());
    const cents = value.trim() && Number.isFinite(current) ? Math.round(current * 100) : 0;
    const next = Math.max(Math.round(min * 100), cents + direction * 100);
    if (Number.isSafeInteger(next)) onValueChange(String(Number((next / 100).toFixed(2))));
  }
  const current = Number(value.trim());
  const atMin = !value.trim() || !Number.isFinite(current) || current <= min;
  const decrease = <Button variant="ghost" iconOnly icon="minus"
    aria-label={`减少${label}`} disabled={disabled || readOnly || atMin} onClick={() => step(-1)} />;
  const increase = <Button variant="ghost" iconOnly icon="plus"
    aria-label={`增加${label}`} disabled={disabled || readOnly} onClick={() => step(1)} />;
  return <Input {...props} label={label} hideLabel value={value} onValueChange={onValueChange} disabled={disabled} readOnly={readOnly || !editable} className={`ssx-stepper ${className}`} inputMode="decimal" placeholder={placeholder}
    prefix={decrease} suffix={increase} />;
}
