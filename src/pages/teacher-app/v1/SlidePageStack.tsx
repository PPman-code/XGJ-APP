import type { ReactNode } from 'react';
import './slide-page-stack.css';

/**
 * 页面叠层保留来源页，进出方向由上层页面的导航配置。
 *
 * 上层页面叠在当前页面上方，底下那一页留在原地不动——这样上层滑出时露出来的
 * 就是原来那一页，不会重新挂载、也不会再播一次进入动画（否则会出现上下两页
 * 各动一次的双动效）。只允许最上面一层交互，下面几层 inert。
 */
export function SlidePageStack({ pages }: { pages: readonly (ReactNode | null | false | undefined)[] }) {
  const visible = pages.filter(Boolean);
  return (
    <div className="slide-page-stack">
      {visible.map((page, index) => (
        <div
          // 叠层按顺序往下追加 / 弹掉，用下标做 key 才能让底下的页面保持同一个实例。
          key={index}
          className="slide-page-stack-layer"
          inert={index < visible.length - 1}
          aria-hidden={index < visible.length - 1 || undefined}
        >
          {page}
        </div>
      ))}
    </div>
  );
}
