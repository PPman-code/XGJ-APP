import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export function usePersonPickerLocation(countButton: RefObject<HTMLButtonElement | null>) {
  // tick 每定位一次加一：连着定位同一个人（取消后再选）也能重新起一次动画。
  // align 决定定位时怎么滚：'nearest' 只在那一行看不见时才把它带进视野，点选时不会让列表跳。
  const [target, setTarget] = useState<{ id: string; tick: number; align: 'nearest' | 'center' | 'none' }>();
  const [pendingArrival, setPendingArrival] = useState(false);
  const row = useRef<HTMLButtonElement>(null);
  const returnToRow = useRef(false);
  const waitingForClose = useRef(false);
  const flight = useRef<{ avatar: HTMLElement; animation: Animation } | null>(null);

  useEffect(() => () => {
    const active = flight.current;
    flight.current = null;
    active?.animation.cancel();
    active?.avatar.remove();
  }, []);

  useLayoutEffect(() => {
    const button = row.current;
    const list = button?.closest('.product-scroll');
    if (!target || target.align === 'none' || !button || !list) return;
    const buttonBounds = button.getBoundingClientRect();
    const listBounds = list.getBoundingClientRect();
    if (target.align === 'center') {
      list.scrollTop += buttonBounds.top - listBounds.top - (list.clientHeight - buttonBounds.height) / 2;
      return;
    }
    // nearest：已经完全在视野里就一点不动，只在上下露不全时补最少的那一段。
    if (buttonBounds.top < listBounds.top) list.scrollTop -= listBounds.top - buttonBounds.top;
    else if (buttonBounds.bottom > listBounds.bottom) list.scrollTop += buttonBounds.bottom - listBounds.bottom;
  }, [target]);

  /** `align` 默认「够得着就行」：点选时不打扰列表位置。 */
  function locate(id: string, { align = 'nearest' }: { align?: 'nearest' | 'center' | 'none' } = {}) {
    const active = flight.current;
    flight.current = null;
    active?.animation.cancel();
    active?.avatar.remove();
    waitingForClose.current = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPendingArrival(waitingForClose.current);
    returnToRow.current = true;
    setTarget(previous => ({ id, tick: (previous?.tick ?? 0) + 1, align }));
  }

  function getReturnFocus() {
    if (!returnToRow.current) return null;
    returnToRow.current = false;
    return row.current;
  }

  /** `delay` 让头像在弹层彻底收完之后再起飞；`duration` 调飞行快慢。 */
  const playArrival = useCallback(({ delay = 0, duration = 320 }: { delay?: number; duration?: number } = {}) => {
    if (!waitingForClose.current) return;
    waitingForClose.current = false;
    const source = row.current?.querySelector<HTMLElement>('.ssx-avatar');
    const destination = countButton.current?.querySelector('span');
    if (!source || !destination || typeof source.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPendingArrival(false);
      return;
    }

    const start = source.getBoundingClientRect();
    const end = destination.getBoundingClientRect();
    const x = end.left + end.width / 2 - start.left - start.width / 2;
    const y = end.top + end.height / 2 - start.top - start.height / 2;
    const avatar = source.cloneNode(true) as HTMLElement;
    avatar.setAttribute('aria-hidden', 'true');
    avatar.classList.add('person-picker-avatar-flight');
    avatar.style.left = `${start.left}px`;
    avatar.style.top = `${start.top}px`;
    source.ownerDocument.body.append(avatar);
    const animation = avatar.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${x}px, ${y}px) scale(0.2)`, opacity: 0 },
    ], { duration, delay, easing: 'cubic-bezier(0.35, 0, 0.2, 1)', fill: 'backwards' });
    flight.current = { avatar, animation };

    function finish() {
      avatar.remove();
      if (flight.current?.animation !== animation) return;
      flight.current = null;
      setPendingArrival(false);
    }
    void animation.finished.then(finish, finish);
    // countButton 是 ref，引用本身不变，这里不需要跟着重算。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { targetId: target?.id, targetTick: target?.tick, row, pendingArrival, locate, getReturnFocus, playArrival };
}
