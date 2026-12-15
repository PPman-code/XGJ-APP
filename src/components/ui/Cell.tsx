import type { ReactNode, Ref } from 'react';
import { Icon } from './Icon';
import './CellIcons.css';
import './FieldDivider.css';

interface ContentProps {
  label: string;
  description?: string;
  overline?: string;
  leading?: ReactNode;
  value?: ReactNode;
  arrow?: boolean;
  multiline?: boolean;
  required?: boolean;
  media?: 'avatar' | 'image';
  /** 嵌入已有左右留白的容器（如简单筛选）时去掉组件自带的左右 16px 内边距，避免双重留白。 */
  flush?: boolean;
  /** 可点的那一行是个 button：二级页面收回来时，焦点得还给调用方指的这一行。 */
  buttonRef?: Ref<HTMLButtonElement>;
}
type Props = ContentProps & (
  | { control: ReactNode; onClick?: never; disabled?: never }
  | { control?: never; onClick?: () => void; disabled?: boolean }
);

export function Cell({ label, description, overline, leading, value, arrow = false, multiline = false, required = false, media = 'avatar', flush = false, control, onClick, disabled = false, buttonRef }: Props) {
  const className = `base-cell field-divider ${description ? 'base-cell--description' : ''} ${multiline || overline ? 'base-cell--multiline' : ''} ${media === 'image' ? 'base-cell--image' : ''} ${flush ? 'base-cell--flush' : ''}`;
  const content = <span className="base-cell-inner">
    {leading && <span className="base-cell-leading">{leading}</span>}
    <span className="base-cell-labels">{overline && <span className="base-cell-overline">{overline}</span>}<span className="base-cell-label">{label}{required && <><span className="base-cell-required" aria-hidden="true">*</span><span className="sr-only"> 必填</span></>}</span>{description && <span className="base-cell-description">{description}</span>}</span>
    {value != null && <span className="base-cell-value">{value}</span>}
    {control != null && <span className="base-cell-control">{control}</span>}
    {arrow && <span className="base-cell-arrow"><Icon name="right" size="md" /></span>}
  </span>;
  return onClick ? <button ref={buttonRef} type="button" className={className} onClick={onClick} disabled={disabled}>{content}</button> : <div className={className}>{content}</div>;
}

export function CellGroup({ children, label, variant = 'card', flush = false }: { children: ReactNode; label?: string; variant?: 'card' | 'block'; flush?: boolean }) {
  return <div className={`cell-group cell-group--${variant}${flush ? ' cell-group--flush' : ''}`} role={label ? 'group' : undefined} aria-label={label}>{children}</div>;
}
