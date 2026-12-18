import { Drawer } from '@base-ui/react/drawer';
import type { ReactNode, RefObject } from 'react';
import { Icon } from './Icon';
import './SideDrawer.css';

/** Product-viewport drawer; shares modal boundaries, focus and keyboard handling with BottomSheet. */
export function SideDrawer({ open, onOpenChange, title, children, footer, initialFocus, finalFocus, side = 'right', closeLabel = '关闭筛选', hideHeader = false }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; children: ReactNode;
  footer?: ReactNode; initialFocus?: RefObject<HTMLElement | null>; finalFocus?: RefObject<HTMLElement | null>; side?: 'left' | 'right'; closeLabel?: string; hideHeader?: boolean;
}) {
  return <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection={side}>
    <Drawer.Portal><Drawer.Backdrop className="sheet-backdrop side-drawer-backdrop" /><Drawer.VirtualKeyboardProvider>
      <Drawer.Viewport className="sheet-viewport side-drawer-viewport" data-side={side}>
        <Drawer.Popup className="sheet side-drawer" data-side={side} initialFocus={initialFocus} finalFocus={finalFocus}>
          {hideHeader ? <Drawer.Title className="sr-only">{title}</Drawer.Title> :
            <div className="side-drawer-heading"><Drawer.Title>{title}</Drawer.Title><Drawer.Close className="icon-button" aria-label={closeLabel}><Icon name="close" /></Drawer.Close></div>}
          <Drawer.Content className="sheet-content">{children}</Drawer.Content>
          {footer && <div className="sheet-footer">{footer}</div>}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.VirtualKeyboardProvider></Drawer.Portal>
  </Drawer.Root>;
}
