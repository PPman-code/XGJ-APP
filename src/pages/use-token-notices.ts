import { useEffect, useState } from 'react';
import { semanticColorCatalog, semanticTokenCatalog } from '../handoff/token-catalog.generated';

const storageKey = 'ssx:semantic-token-notices';
const tokenIds: readonly string[] = [...semanticColorCatalog, ...semanticTokenCatalog].map(token => token.cssVariable);

type SeenTokens = { sidebar: readonly string[]; tabs: readonly string[] };
const initialSeen: SeenTokens = { sidebar: tokenIds, tabs: tokenIds };

function readSeenTokens(): SeenTokens | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (value && [value.sidebar, value.tabs].every(list => Array.isArray(list) && list.every(item => typeof item === 'string'))) {
      return value;
    }
  } catch {
    // Storage may be unavailable in private previews.
  }
}

function writeSeenTokens(seen: SeenTokens) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(seen));
  } catch {
    // Acknowledge in the current workspace even without storage.
  }
}

export function useTokenNotices() {
  const [seen, setSeen] = useState(() => readSeenTokens() ?? initialSeen);

  useEffect(() => {
    if (!readSeenTokens()) writeSeenTokens(initialSeen);
    function syncSeen(event: StorageEvent) {
      if (event.key === storageKey) setSeen(readSeenTokens() ?? initialSeen);
    }
    window.addEventListener('storage', syncSeen);
    return () => window.removeEventListener('storage', syncSeen);
  }, []);

  const unread = new Set(tokenIds.filter(id => !seen.tabs.includes(id)));
  const showSidebarDot = [...unread].some(id => !seen.sidebar.includes(id));

  function markSeen(target: keyof SeenTokens, ids: readonly string[]) {
    const previous = readSeenTokens() ?? seen;
    const next = { ...previous, [target]: [...new Set([...previous[target], ...ids])] };
    setSeen(next);
    writeSeenTokens(next);
  }

  return {
    unread,
    showSidebarDot,
    markSidebarSeen: () => markSeen('sidebar', tokenIds),
    markTabSeen: (ids: readonly string[]) => markSeen('tabs', ids),
  };
}
