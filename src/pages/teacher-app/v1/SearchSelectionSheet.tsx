import { useRef, useState, type ReactNode, type RefObject } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Icon } from '../../../components/ui/Icon';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { AppSearch } from './AppSearch';
import { CampusPickerSheet, type CampusOption } from './CampusPickerSheet';
import { SearchHistoryPanel } from './SearchHistoryPanel';
import { useSearchHistory } from './useSearchHistory';
import './student-picker.css';

export type SearchSelectionOption = string | { value: string; label?: string; campus?: string; trailing?: ReactNode };

export interface SearchSelectionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  /** 选项列表上方的一行提示（左对齐、占一整格），例如「班级所在校区：城东校区」。 */
  hint?: ReactNode;
  /** 跟在提示行右端的开关等控件，例如教室弹层里的「显示闲忙」。 */
  hintAccessory?: ReactNode;
  /** 搜索行里、搜索框右侧的入口，例如班级弹层的「筛选」。 */
  searchAccessory?: ReactNode;
  searchLabel?: string;
  searchPlaceholder: string;
  emptyText: string;
  options: readonly SearchSelectionOption[];
  value: string;
  onSelect: (value: string) => void;
  campuses?: readonly CampusOption[];
  defaultCampus?: string;
  showCampusFilter?: boolean;
  hideSearch?: boolean;
  countUnit?: string;
  preview?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}

export function SearchSelectionSheet({
  open,
  onOpenChange,
  title,
  description,
  hint,
  hintAccessory,
  searchAccessory,
  searchLabel,
  searchPlaceholder,
  emptyText,
  options,
  value,
  onSelect,
  campuses,
  defaultCampus = 'all',
  showCampusFilter = false,
  hideSearch = false,
  countUnit = '项',
  preview = false,
  finalFocus,
}: SearchSelectionSheetProps) {
  const { history, record, remove, clear } = useSearchHistory();
  const [selectedCampus, setSelectedCampus] = useState<string | null>(null);
  const [campusOpen, setCampusOpen] = useState(false);
  const campusButtonRef = useRef<HTMLButtonElement>(null);
  const campusFilter = selectedCampus ?? defaultCampus;

  const normalizedOptions = options.map(opt =>
    typeof opt === 'string'
      ? { value: opt, label: opt, campus: undefined, trailing: undefined }
      : { value: opt.value, label: opt.label ?? opt.value, campus: opt.campus, trailing: opt.trailing },
  );

  const hasCampusFilter = showCampusFilter && Boolean(campuses?.length);
  const campusOptions: CampusOption[] = hasCampusFilter && campuses
    ? [{ id: 'all', label: '全部校区' }, ...campuses]
    : [];
  const selectedCampusLabel = campusOptions.find(item => item.id === campusFilter)?.label ?? '全部校区';

  const campusFiltered = hasCampusFilter && campusFilter !== 'all'
    ? normalizedOptions.filter(item => item.campus === campusFilter)
    : normalizedOptions;

  function selectOption(nextValue: string) {
    const label = normalizedOptions.find(item => item.value === nextValue)?.label ?? nextValue;
    if (label) record(label);
    onSelect(nextValue);
    setSelectedCampus(null);
    setCampusOpen(false);
    onOpenChange(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setSelectedCampus(null);
      setCampusOpen(false);
    }
    onOpenChange(nextOpen);
  }

  return (
    <BottomSheet open={open} onOpenChange={handleOpenChange} title={title} description={description}
      descriptionPlacement="under-title" mode="selection" finalFocus={finalFocus}>
      {!hideSearch ? (
        <AppSearch
          label={searchLabel ?? `搜索${title}`}
          placeholder={searchPlaceholder}
          preview={preview}
          actions={searchAccessory}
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

            const trimmed = query.trim().toLowerCase();
            const filtered = campusFiltered.filter(item => item.label.toLowerCase().includes(trimmed));
            return filtered.length ? (
              <SheetSelectionList
                label={title}
                value={value}
                options={filtered.map(item => ({ value: item.value, label: item.label, trailing: item.trailing }))}
                onChange={next => {
                  closeSearch();
                  selectOption(next);
                }}
                onReselect={() => {
                  closeSearch();
                  onOpenChange(false);
                }}
              />
            ) : (
              <p className="campus-picker-empty" role="status">
                {emptyText}
              </p>
            );
          }}
        </AppSearch>
      ) : null}
      {hint != null || hintAccessory != null ? (
        <div className="sheet-list-hint">
          <span className="sheet-list-hint-text">{hint}</span>
          {hintAccessory}
        </div>
      ) : null}
      {hasCampusFilter ? (
        <div className="student-picker-filter-bar">
          <div className="student-picker-filters">
            <button
              ref={campusButtonRef}
              type="button"
              className="student-picker-filter-btn"
              data-active={campusFilter !== 'all' ? 'true' : undefined}
              onClick={() => setCampusOpen(true)}
            >
              <span>{selectedCampusLabel}</span>
              <Icon name="down" size="sm" />
            </button>
          </div>
          <span className="student-picker-count">共 {campusFiltered.length} {countUnit}</span>
        </div>
      ) : null}
      {campusFiltered.length ? (
        <SheetSelectionList
          label={title}
          value={value}
          options={campusFiltered.map(item => ({ value: item.value, label: item.label, trailing: item.trailing }))}
          onChange={selectOption}
          onReselect={() => onOpenChange(false)}
        />
      ) : (
        <p className="campus-picker-empty" role="status">
          {emptyText}
        </p>
      )}
      {hasCampusFilter ? (
        <CampusPickerSheet
          stacked
          open={campusOpen}
          onOpenChange={setCampusOpen}
          currentCampus={campusFilter}
          options={campusOptions}
          onSelect={setSelectedCampus}
          preview={preview}
          finalFocus={campusButtonRef}
        />
      ) : null}
    </BottomSheet>
  );
}
