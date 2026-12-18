import type { Ref } from 'react';
import { Icon, type IconName } from './Icon';
import './CellIcons.css';

export function MenuCell({ icon, iconClassName, label, onClick, ref }: { icon: IconName; iconClassName?: string; label: string; onClick: () => void; ref?: Ref<HTMLButtonElement> }) {
  return <button ref={ref} type="button" className="menu-cell" onClick={onClick}>
    <Icon name={icon} size="md" className={iconClassName} /><span>{label}</span><span className="menu-cell-arrow"><Icon name="right" size="md" /></span>
  </button>;
}
