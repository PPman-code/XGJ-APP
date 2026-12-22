import { Drawer } from '@base-ui/react/drawer';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import { Icon } from './Icon';
import { useThemeScope } from './theme-scope';
import './SideDrawer.css';

/** Product-viewport drawer; shares modal boundaries, focus and keyboard handling with BottomSheet. */
export function SideDrawer({ open, onOpenChange, title, children, footer, initialFocus, finalFocus, side = 'right', closeLabel = '关闭筛选', hideHeader = false, className = '', stacked = false, stackLevel = 1 }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; children: ReactNode;
  footer?: ReactNode; initialFocus?: RefObject<HTMLElement | null>; finalFocus?: RefObject<HTMLElement | null>; side?: 'left' | 'right'; closeLabel?: string; hideHeader?: boolean;
  /** 追加在弹层根上的类名，例如给某处抽屉定宽或换底色。 */
  className?: string;
  /** 叠在其它弹层上时打开：遮罩与视口按 stackLevel 上移，压住下面那层。 */
  stacked?: boolean;
  /** 叠在第几层，默认 1（规则同 BottomSheet：每多叠一层上移 2 级）。 */
  stackLevel?: number;
}) {
  const themeScope = useThemeScope();
  const stackStyle = stacked && stackLevel > 1
    ? ({ '--sheet-stack-offset': String((stackLevel - 1) * 2) } as CSSProperties)
    : undefined;
  return <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection={side}>
    <Drawer.Portal><Drawer.Backdrop style={stackStyle} className={`sheet-backdrop side-drawer-backdrop${stacked ? ' sheet-backdrop--stacked' : ''}`} /><Drawer.VirtualKeyboardProvider>
      <Drawer.Viewport style={stackStyle} className={`sheet-viewport side-drawer-viewport${stacked ? ' sheet-viewport--stacked' : ''}`} data-side={side}>
        <Drawer.Popup data-theme-scope={themeScope?.scope} style={themeScope?.style} className={`sheet side-drawer ${className}`.trim()} data-side={side} initialFocus={initialFocus} finalFocus={finalFocus}>
          {hideHeader ? <Drawer.Title className="sr-only">{title}</Drawer.Title> :
            <div className="side-drawer-heading"><Drawer.Title>{title}</Drawer.Title><Drawer.Close className="icon-button" aria-label={closeLabel}><Icon name="close" /></Drawer.Close></div>}
          <Drawer.Content className="sheet-content">{children}</Drawer.Content>
          {footer && <div className="sheet-footer">{footer}</div>}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.VirtualKeyboardProvider></Drawer.Portal>
  </Drawer.Root>;
}
