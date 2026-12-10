import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { IosHomeIndicator, IosStatusBar } from '../../../components/ui/IosSystemChrome';
import { PullToRefresh } from '../../../components/ui/PullToRefresh';
import './app-page.css';
import './app-ambient.css';

export function AppPreviewStatus() {
  return <IosStatusBar />;
}

/** Candidate shell. Navigation geometry awaits the App component design. */
export function AppPage({ enterFromRight = false, exiting = false, onExitComplete, title, navTitle, navLeading, headerExtra, solidNavOnScroll = false, navFadeDistance, showNavTitle = true, preview = false, previewStatus, background = 'surface', backIcon = 'left', backLabel = 'App 返回', onBack, actions, footer, onRefresh, scrollKey, className, children }: {
  enterFromRight?: boolean;
  /** 从右侧进入的页面正在滑出，动画结束后交给 `onExitComplete` 真正卸载。 */
  exiting?: boolean;
  onExitComplete?: () => void;
  title: string; preview?: boolean; background?: 'surface' | 'brand' | 'transparent';
  previewStatus?: ReactNode;
  showNavTitle?: boolean; navTitle?: ReactNode; navLeading?: ReactNode; headerExtra?: ReactNode; solidNavOnScroll?: boolean;
  navFadeDistance?: number;
  backIcon?: IconName | null; backLabel?: string; onBack: () => void; actions?: ReactNode; footer?: ReactNode; children: ReactNode;
  onRefresh?: (signal: AbortSignal) => Promise<void>;
  scrollKey?: string;
  className?: string;
}) {
  const scrollRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    headerRef.current?.style.removeProperty('--app-nav-fade-progress');
  }, [scrollKey]);
  useEffect(() => { const previous = document.title; document.title = title; return () => { document.title = previous; }; }, [title]);
  return <div data-enter-from-right={enterFromRight || undefined} data-exiting={exiting || undefined} className={`product-page app-page ${preview ? 'app-page--preview' : ''} ${className ?? ''}`} onAnimationEnd={onExitComplete ? event => {
    // 只认自己身上那条退场动画，子元素的动画会冒泡上来。
    if (event.target !== event.currentTarget || event.animationName !== 'app-page-exit-to-right') return;
    onExitComplete();
  } : undefined}>
    <header ref={headerRef} className="app-page-top" data-background={background} data-scrolled={solidNavOnScroll && scrolled || undefined}>
      {preview && (previewStatus ?? <AppPreviewStatus />)}
      {(showNavTitle || navLeading || backIcon || actions) && <nav className={`app-page-nav ${navLeading ? 'app-page-nav--leading' : ''}`} aria-label="App 顶部导航">
        <div className="app-page-nav-side">{navLeading ?? (backIcon && <button type="button" className="app-page-icon-button" aria-label={backLabel} onClick={onBack}><Icon name={backIcon} /></button>)}</div>
        {showNavTitle ? (navTitle ?? <strong className="app-page-title">{title}</strong>) : <span aria-hidden="true" />}
        <div className="app-page-nav-side app-page-nav-actions">{actions}</div>
      </nav>}
      {headerExtra}
    </header>
    <main ref={scrollRef} className="product-scroll" aria-label={title} onScroll={event => {
      const offset = Math.max(0, event.currentTarget.scrollTop);
      if (solidNavOnScroll) setScrolled(offset > 0);
      if (navFadeDistance) {
        headerRef.current?.style.setProperty('--app-nav-fade-progress', String(Math.min(1, offset / navFadeDistance)));
      }
    }}>
      {onRefresh && <PullToRefresh scrollRef={scrollRef} onRefresh={onRefresh} successText="模拟刷新完成" />}
      {children}
    </main>
    {footer}
    {preview && createPortal(<IosHomeIndicator className="app-home-indicator" />, document.body)}
  </div>;
}
