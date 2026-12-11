import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { AppPage } from '../../pages/teacher-app/v1/AppPage';
import { useSlidePageExit } from '../../pages/teacher-app/v1/useSlidePageExit';
import { BottomSheet } from './BottomSheet';
import { SheetActions } from './SheetContent';
import './filter.css';

/** 两个筛选容器共用的 props：同一份内容不改就能在「整屏页」和「底部弹层」之间换形态。 */
type FilterShellProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  /** 校验没过时的提示，贴在操作区上方。 */
  error?: ReactNode;
  /** 重置：由调用方把草稿恢复成默认值。 */
  onReset?: () => void;
  /** 应用草稿；容器不代关，调用方自己决定什么时候关。 */
  onConfirm?: () => void;
  confirmLabel?: string;
  resetLabel?: string;
  /** 需要自定义底部时传它，优先于 onReset / onConfirm。 */
  footer?: ReactNode;
  /** 关掉后焦点回到哪。 */
  finalFocus?: RefObject<HTMLElement | null>;
  /** 叠在另一个弹层之上（如「选择班级」里再开筛选）。 */
  stacked?: boolean;
  /** 整屏页在预览容器里要自己画一条状态栏，和别的整屏页一致。 */
  preview?: boolean;
};

function buildFooter(props: FilterShellProps) {
  const { footer, onReset, onConfirm, confirmLabel, resetLabel, error } = props;
  if (footer) return footer;
  return <>
    {error && <p className="filter-error" role="alert">{error}</p>}
    <SheetActions
      secondary={onReset ? { label: resetLabel ?? '重置', onClick: onReset } : undefined}
      primary={{ label: confirmLabel ?? '确定', onClick: onConfirm ?? (() => {}) }}
    />
  </>;
}

/**
 * 简单筛选：同一套内容，换成高度跟着内容走的底部弹层。只有一两组、就地切标签就能定的场景用它。
 */
export function FilterSheet(props: FilterShellProps) {
  const { open, onOpenChange, title, children, finalFocus, stacked } = props;
  return <BottomSheet
    open={open}
    onOpenChange={onOpenChange}
    title={title}
    finalFocus={finalFocus}
    stacked={stacked}
    className="filter-sheet"
    footer={buildFooter(props)}
  >
    <div className="filter-sheet-body">{children}</div>
  </BottomSheet>;
}

/**
 * 复杂筛选：整屏页，和「选择班级」同一套承载方式——从右侧滑进来把原来那一屏整个盖住，
 * 关掉再滑回去。条件再多也铺得开，不用挤在一个弹层里上下翻。
 *
 * 关闭有两种入口：点左上角「×」走 `onOpenChange(false)`，点「确定」由调用方改 `open`；
 * 两条路都汇总到「open 变 false → 滑出 → 卸载」，所以调用方不用关心退场。
 */
export function FilterPage(props: FilterShellProps) {
  const { open, onOpenChange, title, children, finalFocus, preview } = props;
  const [mounted, setMounted] = useState(open);
  const { exiting, exit, complete } = useSlidePageExit();
  // 打开就挂载（渲染期对齐，不进 effect）。
  if (open && !mounted) setMounted(true);
  // 关掉时先滑回右侧，动画结束再卸载；卸载后把焦点还给打开它的那个按钮。
  useEffect(() => {
    if (open || !mounted) return;
    exit(() => {
      setMounted(false);
      requestAnimationFrame(() => finalFocus?.current?.focus());
    });
  }, [open, mounted, exit, finalFocus]);

  if (!mounted) return null;

  return <div className="filter-page-layer">
    <AppPage
      title={title}
      preview={preview}
      className="filter-sheet filter-page"
      enterFromRight
      exiting={exiting}
      onExitComplete={complete}
      backIcon="close"
      backLabel="关闭"
      onBack={() => onOpenChange(false)}
      footer={<div className="product-footer">{buildFooter(props)}</div>}
    >
      <div className="filter-page-body">{children}</div>
    </AppPage>
  </div>;
}
