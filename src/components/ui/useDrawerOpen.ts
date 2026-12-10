import { useEffect, useState } from 'react';

/** Start a conditionally mounted drawer closed so the primitive runs its entrance transition. */
export function useDrawerOpen(open: boolean) {
  const [ready, setReady] = useState(!open);

  useEffect(() => {
    if (ready) return;
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  return ready && open;
}
