import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { IosHomeIndicator, IosStatusBar } from '../../../components/ui/IosSystemChrome';
import { PullToRefresh } from '../../../components/ui/PullToRefresh';
import { useSlidePageExit } from './useSlidePageExit';
import './app-page.css';
import './app-ambient.css';

export function AppPreviewStatus() {
  return <IosStatusBar />;
}

/** Candidate shell. Navigation geometry awaits the App component design. */
export function AppPage({ enterFromRight, enterFromBottom, skipEnter = false, exiting = false, onExitComplete, title, navTitle, navLeading, headerExtra, solidNavOnScroll = false, navFadeDistance, showNavTitle = true, preview = false, previewStatus, background = 'surface', backIcon = 'left', backLabel = 'App 返回', onBack, actions, footer, onRefresh, scrollKey, scrollTopRef, className, children }: {
  enterFromRight?: boolean;
  enterFromBottom?: boolean;
  skipEnter?: boolean;
  /** 自定义退场流程在动画结束后交给 `onExitComplete` 卸载。 */
  exiting?: boolean;
  onExitComplete?: () => void;
  title: string; preview?: boolean; background?: 'surface' | 'brand' | 'transparent';
  previewStatus?: ReactNode;
  showNavTitle?: boolean; navTitle?: ReactNode; navLeading?: ReactNode; headerExtra?: ReactNode; solidNavOnScroll?: boolean;
  navFadeDistance?: number;
  backIcon?: IconName | null; backLabel?: string; onBack: () => void; actions?: ReactNode; footer?: ReactNode; children: ReactNode;
  onRefresh?: (signal: AbortSignal) => Promise<void>;
  scrollKey?: string;
  /**
   * 把这一页的滚动位置交给调用方保管：滚动时 AppPage 写进去，重新挂载时读回来还原。
   * 子页面（选人、加学员…）会把上一页整页顶掉，DOM 卸载后位置就没了，得靠它记住。
   */
  scrollTopRef?: { current: number };
  className?: string;
}) {
  const navigationExit = useSlidePageExit();
  const fromBottom = enterFromBottom ?? (!navLeading && backIcon === 'close');
  const fromRight = !fromBottom && (enterFromRight ?? (!navLeading && backIcon === 'left'));
  const isExiting = exiting || navigationExit.exiting;
  const finishExit = onExitComplete ?? navigationExit.complete;
  const handleBack = !onExitComplete && (fromRight || fromBottom) ? () => navigationExit.exit(onBack) : onBack;
  const scrollRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    headerRef.current?.style.removeProperty('--app-nav-fade-progress');
  }, [scrollKey]);
  // 还原只做一次：同一个挂载里后面用户自己滚到哪儿就是哪儿，不再插手。
  useLayoutEffect(() => {
    if (!scrollTopRef || !scrollTopRef.current) return;
    if (scrollRef.current) scrollRef.current.scrollTop = scrollTopRef.current;
  }, [scrollTopRef]);
  useEffect(() => { const previous = document.title; document.title = title; return () => { document.title = previous; }; }, [title]);
  useEffect(() => {
    if (preview || exiting) return;
    const header = headerRef.current;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!header || !meta) return;
    const previous = meta.getAttribute('content') ?? '#ffffff';
    const isTransparent = (value: string) => !value || value === 'transparent' || value === 'rgba(0, 0, 0, 0)';
    let color = getComputedStyle(header).backgroundColor;
    if (isTransparent(color)) {
      const pageEl = header.closest('.app-page');
      if (pageEl) color = getComputedStyle(pageEl).backgroundColor;
    }
    if (!isTransparent(color)) {
      meta.setAttribute('content', color);
    }
    return () => { meta.setAttribute('content', previous); };
  }, [preview, exiting, background, className, title]);
  return <div data-enter-from-right={fromRight && !skipEnter || undefined} data-enter-from-bottom={fromBottom && !skipEnter || undefined} data-exit-to-bottom={fromBottom && isExiting || undefined} data-exiting={isExiting || undefined} className={`product-page app-page ${preview ? 'app-page--preview' : ''} ${className ?? ''}`} onAnimationEnd={isExiting ? event => {
    // 只认自己身上那条退场动画，子元素的动画会冒泡上来。
    if (event.target !== event.currentTarget || event.animationName !== (fromBottom ? 'app-page-exit-to-bottom' : 'app-page-exit-to-right')) return;
    finishExit();
  } : undefined}>
    <header ref={headerRef} className="app-page-top" data-background={background} data-scrolled={solidNavOnScroll && scrolled || undefined}>
      {preview && (previewStatus ?? <AppPreviewStatus />)}
      {(showNavTitle || navLeading || backIcon || actions) && <nav className={`app-page-nav ${navLeading ? 'app-page-nav--leading' : ''}`} aria-label="App 顶部导航">
        <div className="app-page-nav-side">{navLeading ?? (backIcon && <button type="button" className="app-page-icon-button" aria-label={backLabel} onClick={handleBack}><Icon name={backIcon} /></button>)}</div>
        {showNavTitle ? (navTitle ?? <strong className="app-page-title">{title}</strong>) : <span aria-hidden="true" />}
        <div className="app-page-nav-side app-page-nav-actions">{actions}</div>
      </nav>}
      {headerExtra}
    </header>
    <main ref={scrollRef} className="product-scroll" aria-label={title} onScroll={event => {
      const offset = Math.max(0, event.currentTarget.scrollTop);
      if (scrollTopRef) scrollTopRef.current = offset;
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
