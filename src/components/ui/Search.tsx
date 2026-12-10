import { useRef, type ReactNode, type RefObject } from 'react';
import { Icon } from './Icon';
import './Search.css';

export interface SearchProps {
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  placeholder?: string;
  clearLabel?: string;
  actions?: ReactNode;
  actionsPlacement?: 'outside' | 'inside';
  className?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  /** 输入框获得焦点时回调，供「聚焦即进入搜索态」这类交互使用。 */
  onFocus?: () => void;
}

export function Search({ value, onValueChange, label, placeholder, clearLabel = '清除搜索', actions, actionsPlacement = 'outside', className, inputRef, onFocus }: SearchProps) {
  const localRef = useRef<HTMLInputElement>(null);
  const fieldRef = inputRef ?? localRef;
  const actionGroup = actions && <div className="search-actions">{actions}</div>;
  return <div className={['search', className].filter(Boolean).join(' ')} role="search" aria-label={`${label}区域`}>
    <div className="search-field" data-actions-inside={actionsPlacement === 'inside' && !!actions || undefined}>
      <Icon name="search" size="base" className="search-leading-icon" />
      <input
        ref={fieldRef}
        type="text"
        enterKeyHint="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={event => onValueChange(event.target.value)}
        onFocus={onFocus}
        onBlur={() => {
          if (window.scrollX !== 0) {
            window.scrollTo(0, window.scrollY);
          }
        }}
      />
      {value && <button type="button" className="search-clear touch-target" aria-label={clearLabel} onClick={() => { onValueChange(''); fieldRef.current?.focus(); }}><Icon name="close-circle-fill" size="base" /></button>}
      {actionsPlacement === 'inside' && actionGroup}
    </div>
    {actionsPlacement === 'outside' && actionGroup}
  </div>;
}
