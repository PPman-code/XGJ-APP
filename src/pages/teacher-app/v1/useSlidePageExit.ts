import { useCallback, useEffect, useRef, useState } from 'react';

/** 与 app-page.css 里的退场动画时长对齐（--motion-duration-slow），再留一点余量。 */
const EXIT_FALLBACK_MS = 420;

/**
 * 全屏页（老师 / 学员选择这类从右侧进入的页面）的退场。
 *
 * 关掉页面时不要直接卸载——先让它滑回右边，动画结束再真正关。
 * `exit(callback)` 记下要执行的动作，`complete()` 交给页面的 `animationend` 触发。
 * 关掉系统动效偏好时直接执行，不做等待；动画事件万一没来也有兜底计时器。
 *
 * 三个函数都用 `useCallback` 固定引用：`FilterPage` 要在 effect 里响应 `open` 变成 false
 * 去调 `exit`，回调如果每次渲染都换新引用，那个 effect 就会被反复重建。
 */
export function useSlidePageExit() {
  const [exiting, setExiting] = useState(false);
  const pendingRef = useRef<(() => void) | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const complete = useCallback(() => {
    clearTimer();
    const pending = pendingRef.current;
    pendingRef.current = null;
    setExiting(false);
    pending?.();
  }, [clearTimer]);

  const exit = useCallback((callback: () => void) => {
    // 退场已经开始，别让重复点击把动画从头再放一遍。
    if (pendingRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      callback();
      return;
    }
    pendingRef.current = callback;
    setExiting(true);
    clearTimer();
    timerRef.current = window.setTimeout(complete, EXIT_FALLBACK_MS);
  }, [clearTimer, complete]);

  return { exiting, exit, complete };
}
