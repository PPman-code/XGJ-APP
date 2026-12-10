import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export function usePersonPickerLocation(countButton: RefObject<HTMLButtonElement | null>) {
  const [target, setTarget] = useState<{ id: string }>();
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
    if (!target || !button || !list) return;
    const buttonBounds = button.getBoundingClientRect();
    const listBounds = list.getBoundingClientRect();
    list.scrollTop += buttonBounds.top - listBounds.top - (list.clientHeight - buttonBounds.height) / 2;
  }, [target]);

  function locate(id: string) {
    const active = flight.current;
    flight.current = null;
    active?.animation.cancel();
    active?.avatar.remove();
    waitingForClose.current = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPendingArrival(waitingForClose.current);
    returnToRow.current = true;
    setTarget({ id });
  }

  function getReturnFocus() {
    if (!returnToRow.current) return null;
    returnToRow.current = false;
    return row.current;
  }

  function playArrival() {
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
    ], { duration: 320, easing: 'cubic-bezier(0.35, 0, 0.2, 1)' });
    flight.current = { avatar, animation };

    function finish() {
      avatar.remove();
      if (flight.current?.animation !== animation) return;
      flight.current = null;
      setPendingArrival(false);
    }
    void animation.finished.then(finish, finish);
  }

  return { targetId: target?.id, row, pendingArrival, locate, getReturnFocus, playArrival };
}
