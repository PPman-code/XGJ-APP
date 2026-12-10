import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface GroupProps {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  children: ReactNode;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  className?: string;
}
export function RadioGroup({ label, value, onChange, children, className = '', ...props }: GroupProps) {
  return <BaseRadioGroup className={`ssx-radio-group ${className}`} aria-label={label} value={value} onValueChange={onChange} {...props}>{children}</BaseRadioGroup>;
}
interface RadioProps {
  value: string;
  label: string;
  description?: ReactNode;
  trailing?: ReactNode;
  variant?: 'dot' | 'check' | 'list';
  onSelect?: () => void;
  disabled?: boolean;
  hideLabel?: boolean;
  className?: string;
  describedBy?: string;
}
export function Radio({ value, label, description, trailing, variant = 'dot', onSelect, disabled, hideLabel = false, className = '', describedBy }: RadioProps) {
  return <label className={`ssx-radio-label ${hideLabel ? 'ssx-radio-label--icon' : ''} ${className}`}
    onClick={!disabled && onSelect ? event => { if (!(event.target instanceof HTMLInputElement)) onSelect(); } : undefined}>
    <BaseRadio.Root value={value} disabled={disabled} aria-label={hideLabel ? label : undefined} aria-describedby={describedBy} className={`ssx-radio ${hideLabel ? 'touch-target' : ''} ssx-radio--${variant}`}>
      <span className="ssx-radio-mark" aria-hidden="true"><BaseRadio.Indicator className="ssx-radio-indicator">{variant === 'list' ? <Icon name="check" size="md" /> : null}</BaseRadio.Indicator></span>
    </BaseRadio.Root>
    {!hideLabel && (description ? <span className="ssx-radio-content"><span className="ssx-radio-text">{label}</span><span className="ssx-radio-description">{description}</span></span> : <span className="ssx-radio-text">{label}</span>)}
    {!hideLabel && trailing ? <span className="ssx-radio-trailing">{trailing}</span> : null}
  </label>;
}
