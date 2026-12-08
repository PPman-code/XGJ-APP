import { useState } from 'react';

/** In-memory search history state for AppSearch pickers. */
export function useSearchHistory(limit = 6) {
  const [history, setHistory] = useState<string[]>([]);

  function record(keyword: string) {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    setHistory(prev => [trimmed, ...prev.filter(item => item !== trimmed)].slice(0, limit));
  }

  function remove(target: string) {
    setHistory(prev => prev.filter(item => item !== target));
  }

  function clear() {
    setHistory([]);
  }

  return { history, record, remove, clear };
}
