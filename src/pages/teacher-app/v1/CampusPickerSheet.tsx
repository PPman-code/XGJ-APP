import type { RefObject } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { AppSearch } from './AppSearch';
import { SearchHistoryPanel } from './SearchHistoryPanel';
import { useSearchHistory } from './useSearchHistory';
import { ENROLLMENT_CAMPUSES } from './enrollment/enrollment-model';
import './CampusPickerSheet.css';

export interface CampusOption {
  id: string;
  label: string;
}

export interface CampusPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  currentCampus: string;
  options?: readonly CampusOption[];
  onSelect: (id: string) => void;
  preview?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}

/** 通用业务组件：校区选择弹层，首行嵌入整页搜索入口（顶部带左返回箭头与搜索框，空搜索时展示搜索历史）。 */
export function CampusPickerSheet({
  open,
  onOpenChange,
  title = '选择校区',
  currentCampus,
  options = ENROLLMENT_CAMPUSES,
  onSelect,
  preview = false,
  finalFocus,
}: CampusPickerSheetProps) {
  const { history, record, remove, clear } = useSearchHistory();

  function recordHistory(campusId: string) {
    const label = options.find(c => c.id === campusId)?.label;
    if (label) record(label);
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title} mode="selection" finalFocus={finalFocus}>
      <AppSearch
        label={`搜索${title}`}
        placeholder="请输入校区名称搜索"
        preview={preview}
        backArrow
      >
        {(query, closeSearch, setQuery) => {
          if (!query) {
            return (
              <SearchHistoryPanel
                history={history}
                onSelectQuery={setQuery}
                onRemove={remove}
                onClear={clear}
              />
            );
          }

          const filtered = options.filter(c => c.label.includes(query));
          return filtered.length ? (
            <SheetSelectionList
              label={title}
              options={filtered.map(c => ({ value: c.id, label: c.label }))}
              value={currentCampus}
              onChange={val => {
                recordHistory(val);
                onSelect(val);
                closeSearch();
                onOpenChange(false);
              }}
              onReselect={() => {
                recordHistory(currentCampus);
                onSelect(currentCampus);
                closeSearch();
                onOpenChange(false);
              }}
            />
          ) : (
            <p className="campus-picker-empty" role="status">
              没有匹配的校区
            </p>
          );
        }}
      </AppSearch>
      <SheetSelectionList
        label={title}
        options={options.map(c => ({ value: c.id, label: c.label }))}
        value={currentCampus}
        onChange={val => {
          onSelect(val);
          onOpenChange(false);
        }}
        onReselect={() => {
          onSelect(currentCampus);
          onOpenChange(false);
        }}
      />
    </BottomSheet>
  );
}
