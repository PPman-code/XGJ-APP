import { useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Search } from '../../../components/ui/Search';
import { AppPreviewStatus } from './AppPage';
import './app-search.css';

export function AppSearch({ label, placeholder = label, clearLabel, preview, iconOnly = false, backArrow = false, className, actions, historyKey, children }: {
  label: string;
  placeholder?: string;
  clearLabel?: string;
  preview: boolean;
  iconOnly?: boolean;
  backArrow?: boolean;
  className?: string;
  actions?: ReactNode;
  historyKey?: string;
  children: (query: string, close: () => void, setQuery: (value: string) => void) => ReactNode;
}) {
  const [localQuery, setLocalQuery] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const savedQuery = historyKey ? location.state?.[historyKey] : localQuery;
  const open = typeof savedQuery === 'string';
  const query = open ? savedQuery : '';
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);

  function setQuery(next: string | null) {
    if (!historyKey) {
      setLocalQuery(next);
      return;
    }
    void navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, {
      replace: true,
      state: { ...location.state, [historyKey]: next },
    });
  }

  const close = () => setQuery(null);
  const entry = <button ref={trigger} type="button" className={iconOnly ? 'app-page-icon-button' : 'search-field app-search-trigger'}
    aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={() => setQuery('')}>
    <Icon name="search" size={iconOnly ? 'md' : 'base'} />
    {!iconOnly && <span>{placeholder}</span>}
  </button>;

  return <>
    {iconOnly ? entry : <div className={['search', 'app-search-entry', className].filter(Boolean).join(' ')} role="search" aria-label={`${label}区域`}>
      {entry}
      {actions && <div className="search-actions">{actions}</div>}
    </div>}
    <BottomSheet open={open} onOpenChange={next => { if (!next) close(); }} title={label} mode="editor" className="app-search-page" initialFocus={input} finalFocus={trigger}
      header={<header className="app-search-header app-page-top" data-preview={preview || undefined}>
        {preview && <AppPreviewStatus />}
        <nav aria-label="搜索页导航" className={backArrow ? 'app-search-nav--with-back' : undefined}>
          {backArrow && (
            <button type="button" className="app-page-icon-button app-search-back" aria-label="返回" onClick={close}>
              <Icon name="left" size="md" />
            </button>
          )}
          <Search label={label} placeholder={placeholder} clearLabel={clearLabel} value={query} onValueChange={setQuery} inputRef={input}
            actions={backArrow ? undefined : <Button variant="text" onClick={close}>取消</Button>} />
        </nav>
      </header>}>
      {children(query.trim(), close, value => setQuery(value))}
    </BottomSheet>
  </>;
}
