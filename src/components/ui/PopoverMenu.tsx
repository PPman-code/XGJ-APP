import { Menu } from '@base-ui/react/menu';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import type { PopoverPlacement } from './Popover';
import { useThemeScope } from './theme-scope';

export interface PopoverMenuAction {
  key: string;
  label: string;
  icon?: IconName;
  swatch?: { light: string; dark: string };
  checked?: boolean;
  dot?: boolean;
  count?: number;
  danger?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}
interface Props {
  label: string;
  trigger: ReactElement;
  header?: ReactNode;
  actions: readonly PopoverMenuAction[];
  appearance?: 'light' | 'dark';
  arrow?: boolean;
  placement?: PopoverPlacement;
  anchor?: Menu.Positioner.Props['anchor'];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const assets = `${import.meta.env.BASE_URL}components/popover-menu`;

export function PopoverMenu({ label, trigger, header, actions, appearance = 'dark', arrow = true, placement = 'bottom-end', anchor, open, onOpenChange }: Props) {
  const themeScope = useThemeScope();
  const [side, alignment] = placement.split('-');
  const align = alignment === 'start' || alignment === 'end' ? alignment : 'center';
  // Use an explicit variant class for older mobile WebViews.
  const hasSwatch = actions.some(action => action.swatch);
  return <Menu.Root modal={false} open={open} onOpenChange={onOpenChange}>
    <Menu.Trigger render={trigger} openOnHover={false} />
    <Menu.Portal>
      <Menu.Positioner className="popover-menu-positioner" anchor={anchor} side={side === 'top' ? 'top' : 'bottom'} align={align}
        sideOffset={hasSwatch ? 0 : arrow ? 9 : 4} alignOffset={!hasSwatch && anchor && align === 'end' ? -8 : 0}
        collisionPadding={anchor ? { top: 12, bottom: 12, left: 8, right: 8 } : 12}
        arrowPadding={anchor ? 8 : 12}>
        <Menu.Popup data-theme-scope={themeScope?.scope} style={themeScope?.style} className={`popover-menu popover-menu--${appearance}${hasSwatch ? ' popover-menu--swatch' : ''}`} aria-label={label} finalFocus>
          {arrow && !hasSwatch && <Menu.Arrow className="popover-menu-arrow" />}
          <div className="popover-menu-list">
            {header}
            {actions.map(action => <Menu.Item key={action.key} className="popover-menu-item" label={action.label} role={action.checked === undefined ? undefined : 'menuitemradio'} aria-checked={action.checked} data-danger={action.danger || undefined} disabled={action.disabled} onClick={action.onSelect} closeOnClick>
              {action.icon && <span className="popover-menu-icon"><Icon name={action.icon} /></span>}
              {action.swatch && <span className="popover-menu-swatch" aria-hidden="true" style={{
                '--color-menu-swatch-light': action.swatch.light,
                '--color-menu-swatch-dark': action.swatch.dark,
              } as CSSProperties} />}
              <span className="popover-menu-label">{action.label}</span>
              {(action.checked || action.swatch) && <span className="popover-menu-check" aria-hidden="true">
                {action.checked && <Icon name="check" />}
              </span>}
              {typeof action.count === 'number' && action.count > 0 && <span className="popover-menu-count">{action.count}</span>}
              {action.dot && <span className="popover-menu-dot" role="img" aria-label="有新消息"><img src={`${assets}/${appearance}-dot.svg`} alt="" width={appearance === 'dark' ? 24 : 20} height={appearance === 'dark' ? 24 : 20} /></span>}
            </Menu.Item>)}
          </div>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>;
}
