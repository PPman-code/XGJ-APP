import { useId } from 'react';
import { Input } from './Input';
import './DialogTextarea.css';

export function DialogTextarea({ label, placeholder, value, onValueChange, maxLength }: {
  label: string;
  placeholder?: string;
  value: string;
  onValueChange: (value: string) => void;
  maxLength: number;
}) {
  const countId = useId();

  return <div className="dialog-textarea">
    <Input label={label} hideLabel multiline layout="external" placeholder={placeholder}
      maxLength={maxLength} value={value} onValueChange={onValueChange} aria-describedby={countId} />
    <span className="dialog-textarea-count" id={countId}>{value.length}/{maxLength}</span>
  </div>;
}
