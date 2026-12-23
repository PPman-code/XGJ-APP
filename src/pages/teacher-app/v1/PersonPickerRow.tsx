import type { ReactNode, Ref } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { Icon } from '../../../components/ui/Icon';
import { PersonAvailabilityStatus, type PersonPickerAvailability } from './PersonPickerAvailability';
import './student-picker.css';

export function PersonPickerRow({
  name, identity, photo, label = name, badge, subtitle, trailing, availability, selected, multiple = false, selectionIndicator = 'check', onSelect, buttonRef,
}: {
  name: string;
  identity: string;
  photo?: string;
  label?: ReactNode;
  badge?: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  availability?: PersonPickerAvailability;
  selected: boolean;
  multiple?: boolean;
  selectionIndicator?: 'check' | 'checkbox';
  onSelect: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  const className = 'student-picker-row field-divider';
  const showLeadingCheckbox = multiple && selectionIndicator === 'checkbox';
  const content = <>
    {showLeadingCheckbox && (
      <span className="ssx-checkbox-mark person-picker-leading-check" data-checked={selected || undefined} aria-hidden="true">
        {selected && <Icon name="selection-check" size="md" className="ssx-checkbox-check" />}
      </span>
    )}
    <Avatar className="student-picker-avatar" name={name} identity={identity} src={photo} />
    <span className="student-picker-main">
      <span className="student-picker-top"><strong>{label}</strong>{badge}</span>
      {subtitle != null && <small>{subtitle}</small>}
    </span>
    {availability && <PersonAvailabilityStatus availability={availability} identity={identity} />}
    {trailing ?? (!showLeadingCheckbox && (selected ? <Icon name="check" size="md" className="student-picker-check" />
      : availability && <span className="person-picker-check-space" aria-hidden="true" />))}
  </>;

  if (trailing) return <div className={className}>{content}</div>;

  return <button
    ref={buttonRef}
    type="button"
    className={className}
    aria-selected={!multiple ? selected : undefined}
    aria-pressed={multiple ? selected : undefined}
    onClick={onSelect}
  >{content}</button>;
}
