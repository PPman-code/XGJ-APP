import type { RefObject } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Icon } from '../../../components/ui/Icon';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { AppSearch } from './AppSearch';
import { SearchHistoryPanel } from './SearchHistoryPanel';
import { useSearchHistory } from './useSearchHistory';
import { ENROLLMENT_CAMPUSES } from './enrollment/enrollment-model';
import './CampusPickerSheet.css';

export interface CampusOption {
  id: string;
  label: string;
  location?: string;
}

export interface CampusPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  currentCampus: string;
  options?: readonly CampusOption[];
  showLocation?: boolean;
  onSelect: (id: string) => void;
  preview?: boolean;
  stacked?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}

/** 通用业务组件：校区选择弹层，首行嵌入整页搜索入口（右侧带「取消」按钮，空搜索时展示搜索历史）。 */
export function CampusPickerSheet({
  open,
  onOpenChange,
  title = '选择校区',
  currentCampus,
  options = ENROLLMENT_CAMPUSES,
  showLocation = true,
  onSelect,
  preview = false,
  stacked,
  finalFocus,
}: CampusPickerSheetProps) {
  const { history, record, remove, clear } = useSearchHistory();

  function toSelectionOption(campus: CampusOption) {
    return {
      value: campus.id,
      label: campus.label,
      description: showLocation && campus.location ? (
        <span className="campus-picker-location">
          <Icon name="location" size="xs" />
          <span>{campus.location}</span>
        </span>
      ) : undefined,
    };
  }

  function recordHistory(campusId: string) {
    const label = options.find(c => c.id === campusId)?.label;
    if (label) record(label);
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title} mode="selection" stacked={stacked} finalFocus={finalFocus}>
      <AppSearch
        label={`搜索${title}`}
        placeholder="请输入校区名称搜索"
        preview={preview}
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

          const filtered = options.filter(c => c.label.includes(query) || (showLocation && c.location?.includes(query)));
          return filtered.length ? (
            <SheetSelectionList
              label={title}
              options={filtered.map(toSelectionOption)}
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
        options={options.map(toSelectionOption)}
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
