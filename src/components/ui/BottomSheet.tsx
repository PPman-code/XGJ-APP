import { Drawer } from '@base-ui/react/drawer';
import { useDrawerOpen } from './useDrawerOpen';
import type { ComponentProps, ReactNode, RefObject } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';

interface Props {
  mode?: 'selection' | 'editor';
  onBack?: () => void;
  onCloseRequest?: () => void;
  open: boolean;
  onOpenChange: (value: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  title: string;
  /** Node rendered after the title text, e.g. a promotional badge. Kept out of the accessible name by callers when decorative. */
  titleAddon?: ReactNode;
  /** Shortcut rendered in the heading's trailing slot, left of the close button. */
  headerEnd?: ReactNode;
  description?: ReactNode;
  descriptionPlacement?: 'below-header' | 'under-title';
  children: ReactNode;
  /** 常驻在标题与滚动区之间的一行，不随内容滚动，例如弹层内的搜索框。 */
  subHeader?: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
  className?: string;
  finalFocus?: ComponentProps<typeof Drawer.Popup>['finalFocus'];
  initialFocus?: RefObject<HTMLElement | null>;
  stacked?: boolean;
}
export function BottomSheet({ open, onOpenChange, onOpenChangeComplete, title, titleAddon, headerEnd, description, descriptionPlacement = 'below-header', children, subHeader, footer, header, className = '', finalFocus, initialFocus, mode = 'selection', onCloseRequest, onBack, stacked = false }: Props) {
  const drawerOpen = useDrawerOpen(open);
  const descriptionElement = description ? <Drawer.Description data-base-ui-swipe-ignore="" className="sheet-description">{description}</Drawer.Description> : null;
  const descriptionUnderTitle = header == null && descriptionPlacement === 'under-title' && descriptionElement !== null;
  const titleElement = <Drawer.Title>{title}{titleAddon && <span className="sheet-title-addon">{titleAddon}</span>}</Drawer.Title>;

  return (
    <Drawer.Root open={drawerOpen} onOpenChange={(next, details) => {
      if (!next && mode === 'editor' && details.reason === 'swipe') { details.cancel(); return; }
      if (!next && onCloseRequest) { details.cancel(); onCloseRequest(); return; }
      onOpenChange(next);
    }} onOpenChangeComplete={onOpenChangeComplete} swipeDirection="down">
      <Drawer.Portal>
        <Drawer.Backdrop className={`sheet-backdrop${stacked ? ' sheet-backdrop--stacked' : ''}`} />
        <Drawer.VirtualKeyboardProvider>
          <Drawer.Viewport className={`sheet-viewport${stacked ? ' sheet-viewport--stacked' : ''}`}>
            <Drawer.Popup data-base-ui-swipe-ignore={mode === 'editor' ? '' : undefined} className={`sheet sheet--${mode} ${footer != null ? 'sheet--with-footer' : ''} ${className}`} initialFocus={initialFocus} finalFocus={finalFocus}>
              {header != null ? <>
                <Drawer.Title className="sr-only">{title}</Drawer.Title>
                {header}
              </> : <>
                {mode === 'selection' && <div className="sheet-handle" aria-hidden="true" />}
                <div className={`sheet-heading${onBack ? ' sheet-heading--back' : ''}${descriptionUnderTitle ? ' sheet-heading--with-description' : ''}${headerEnd ? ' sheet-heading--end' : ''}`}>
                  {onBack && <Button className="sheet-nav-back" variant="text" icon="left" onClick={onBack}>返回</Button>}
                  {titleElement}
                  {headerEnd
                    ? <div className="sheet-heading-actions">
                      {headerEnd}
                      {!onBack && <Drawer.Close className="icon-button" aria-label="关闭弹层"><Icon name="close" size="md" className="sheet-close-icon" /></Drawer.Close>}
                    </div>
                    : !onBack && <Drawer.Close className="icon-button" aria-label="关闭弹层"><Icon name="close" size="md" className="sheet-close-icon" /></Drawer.Close>}
                  {descriptionUnderTitle && descriptionElement}
                </div>
              </>}
              {!descriptionUnderTitle && descriptionElement}
              {subHeader != null && <div data-base-ui-swipe-ignore="" className="sheet-subheader">{subHeader}</div>}
              <Drawer.Content data-base-ui-swipe-ignore="" className="sheet-content">{children}</Drawer.Content>
              {footer != null && <div data-base-ui-swipe-ignore="" className="sheet-footer">{footer}</div>}
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.VirtualKeyboardProvider>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
