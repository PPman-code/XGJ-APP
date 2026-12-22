import { Drawer } from '@base-ui/react/drawer';
import { useDrawerOpen } from './useDrawerOpen';
import type { ComponentProps, CSSProperties, ReactNode, RefObject } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';
import { useThemeScope } from './theme-scope';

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
  /**
   * 叠在第几层，默认 1。
   * 弹层叠弹层时（例如「已调出学员」上面再叠「时段冲突」）要传 2：
   * 这样上面那层的遮罩才压在下一层弹层之上，把它压暗，两层白底才不会糊成一块。
   */
  stackLevel?: number;
  /**
   * 能不能下拉收起。默认可以——顶部有那条横杠就是在说「拽我」。
   * 顶满整屏的弹层没有横杠，也就不用给这个手势。
   */
  swipeable?: boolean;
}
export function BottomSheet({ open, onOpenChange, onOpenChangeComplete, title, titleAddon, headerEnd, description, descriptionPlacement = 'below-header', children, subHeader, footer, header, className = '', finalFocus, initialFocus, mode = 'selection', onCloseRequest, onBack, stacked = false, stackLevel = 1, swipeable = true }: Props) {
  const themeScope = useThemeScope();
  const drawerOpen = useDrawerOpen(open);
  const descriptionElement = description ? <Drawer.Description data-base-ui-swipe-ignore="" className="sheet-description">{description}</Drawer.Description> : null;
  const descriptionUnderTitle = header == null && descriptionPlacement === 'under-title' && descriptionElement !== null;
  const titleElement = <Drawer.Title>{title}{titleAddon && <span className="sheet-title-addon">{titleAddon}</span>}</Drawer.Title>;
  // 每多叠一层，遮罩与视口各上移 2 级：上面那层的遮罩才能压住下面那层弹层。
  const stackStyle = stacked && stackLevel > 1
    ? ({ '--sheet-stack-offset': String((stackLevel - 1) * 2) } as CSSProperties)
    : undefined;

  return (
    <Drawer.Root open={drawerOpen} onOpenChange={(next, details) => {
      // 不给下拉收起的弹层：手势滑动一律取消，只能点关闭或确定走。
      if (!next && !swipeable && details.reason === 'swipe') { details.cancel(); return; }
      if (!next && mode === 'editor' && details.reason === 'swipe') { details.cancel(); return; }
      if (!next && onCloseRequest) { details.cancel(); onCloseRequest(); return; }
      onOpenChange(next);
    }} onOpenChangeComplete={onOpenChangeComplete} swipeDirection="down">
      <Drawer.Portal>
        <Drawer.Backdrop style={stackStyle} className={`sheet-backdrop${stacked ? ' sheet-backdrop--stacked' : ''}`} />
        <Drawer.VirtualKeyboardProvider>
          <Drawer.Viewport style={stackStyle} className={`sheet-viewport${stacked ? ' sheet-viewport--stacked' : ''}`}>
            {/* 带这个属性的区域不参与拖拽：禁了手势的弹层整块都别跟着手指动。 */}
            <Drawer.Popup data-theme-scope={themeScope?.scope} style={themeScope?.style} data-base-ui-swipe-ignore={mode === 'editor' || !swipeable ? '' : undefined} className={`sheet sheet--${mode} ${footer != null ? 'sheet--with-footer' : ''} ${className}`} initialFocus={initialFocus} finalFocus={finalFocus}>
              {header != null ? <>
                <Drawer.Title className="sr-only">{title}</Drawer.Title>
                {header}
              </> : <>
                {mode === 'selection' && swipeable && <div className="sheet-handle" aria-hidden="true" />}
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
