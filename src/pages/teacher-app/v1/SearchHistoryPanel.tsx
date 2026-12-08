import { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';

/** Shared search history section for AppSearch empty-query state. */
export function SearchHistoryPanel({
  history,
  onSelectQuery,
  onRemove,
  onClear,
}: {
  history: readonly string[];
  onSelectQuery: (keyword: string) => void;
  onRemove: (keyword: string) => void;
  onClear: () => void;
}) {
  const [editing, setEditing] = useState(false);

  function handleRemove(item: string) {
    if (history.length <= 1) setEditing(false);
    onRemove(item);
  }

  function handleClear() {
    setEditing(false);
    onClear();
  }

  return (
    <div className="app-search-history">
      <div className="app-search-history-head">
        <span>搜索历史</span>
        {history.length > 0 && (
          editing ? (
            <div className="app-search-history-actions">
              <Button variant="text" size="sm" onClick={handleClear}>
                全部删除
              </Button>
              <Button variant="text" size="sm" onClick={() => setEditing(false)}>
                取消
              </Button>
            </div>
          ) : (
            <Button variant="text" size="sm" onClick={() => setEditing(true)}>
              删除
            </Button>
          )
        )}
      </div>
      {history.length > 0 ? (
        <div className="app-search-history-list">
          {history.map(item => (
            <Tag key={item} size="lg" className="app-search-history-tag">
              <button
                type="button"
                className="app-search-history-label"
                onClick={() => (editing ? handleRemove(item) : onSelectQuery(item))}
              >
                {item}
              </button>
              {editing && (
                <button
                  type="button"
                  className="app-search-history-remove"
                  aria-label={`删除搜索历史 ${item}`}
                  onClick={() => handleRemove(item)}
                >
                  <Icon name="close" size="xs" />
                </button>
              )}
            </Tag>
          ))}
        </div>
      ) : (
        <p className="app-search-history-empty">暂无搜索历史</p>
      )}
    </div>
  );
}
