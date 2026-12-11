import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Search } from '../../../components/ui/Search';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { CampusPickerSheet, type CampusOption } from './CampusPickerSheet';
import { SearchHistoryPanel } from './SearchHistoryPanel';
import { useSearchHistory } from './useSearchHistory';
import './student-picker.css';

export type SearchSelectionOption = string | {
  value: string;
  label?: string;
  /** 选项标题下面的补充说明，例如校区地址。 */
  description?: ReactNode;
  campus?: string;
  trailing?: ReactNode;
};

export interface SearchSelectionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  /** 选项列表上方的一行提示（左对齐、占一整格），例如「班级所在校区：城东校区」。 */
  hint?: ReactNode;
  /** 搜索行里、搜索框右侧的入口，例如班级弹层的「筛选」。 */
  searchAccessory?: ReactNode;
  searchLabel?: string;
  searchPlaceholder: string;
  emptyText: string;
  options: readonly SearchSelectionOption[];
  value?: string;
  onSelect?: (value: string) => void;
  /** 多选：点一下只切换勾选、不关弹层，由 footer 的按钮提交。 */
  multiple?: boolean;
  values?: readonly string[];
  onToggle?: (value: string) => void;
  /** 多选时的底部操作区（一般是「完成」）。 */
  footer?: ReactNode;
  campuses?: readonly CampusOption[];
  defaultCampus?: string;
  showCampusFilter?: boolean;
  hideSearch?: boolean;
  countUnit?: string;
  preview?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
  stacked?: boolean;
}

/**
 * 带搜索的列表弹层。搜索就在这一个弹层里完成，不跳全屏搜索页、也不新开弹窗：
 * 搜索框常驻在标题下面，点上去弹层原地长高、选项收起来换成搜索历史，
 * 右侧出现「取消」；输入即出结果；点「取消」收回列表。
 */
export function SearchSelectionSheet({
  open,
  onOpenChange,
  title,
  description,
  hint,
  searchAccessory,
  searchLabel,
  searchPlaceholder,
  emptyText,
  options,
  value = '',
  onSelect,
  multiple = false,
  values,
  onToggle,
  footer,
  campuses,
  defaultCampus = 'all',
  showCampusFilter = false,
  hideSearch = false,
  countUnit = '项',
  preview = false,
  finalFocus,
  stacked = false,
}: SearchSelectionSheetProps) {
  const { history, record, remove, clear } = useSearchHistory();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedCampus, setSelectedCampus] = useState<string | null>(null);
  const [campusOpen, setCampusOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const browseMetricsRef = useRef<{ sheet: number; heading: number } | null>(null);
  const campusButtonRef = useRef<HTMLButtonElement>(null);
  const campusFilter = selectedCampus ?? defaultCampus;

  const normalizedOptions = options.map(opt =>
    typeof opt === 'string'
      ? { value: opt, label: opt, description: undefined, campus: undefined, trailing: undefined }
      : { value: opt.value, label: opt.label ?? opt.value, description: opt.description, campus: opt.campus, trailing: opt.trailing },
  );

  const hasCampusFilter = showCampusFilter && Boolean(campuses?.length);
  const campusOptions: CampusOption[] = hasCampusFilter && campuses
    ? [{ id: 'all', label: '全部校区' }, ...campuses]
    : [];
  const selectedCampusLabel = campusOptions.find(item => item.id === campusFilter)?.label ?? '全部校区';

  const campusFiltered = hasCampusFilter && campusFilter !== 'all'
    ? normalizedOptions.filter(item => item.campus === campusFilter)
    : normalizedOptions;

  const trimmed = query.trim().toLowerCase();
  const searched = trimmed
    ? campusFiltered.filter(item => item.label.toLowerCase().includes(trimmed))
    : [];

  // 进入搜索态不再自动抢焦点：先把动效走完（标题渐隐、这一层长高），
  // 键盘留到用户真正点输入框时再弹，避免弹层一半高时键盘先顶上来把动画打断。
  function exitSearch() {
    const browse = browseMetricsRef.current;
    animateTo(browse ? browse.sheet : null, browse ? browse.heading : 0, () => setSearching(false));
    setQuery('');
  }

  /**
   * 高度动画全部用像素值驱动（Web Animations），不依赖 CSS 的 height: auto 插值——
   * 那个特性支持面太窄（手机上的 Safari / WebView 直接没有），一不支持整段动画就变成跳变。
   * 弹层本身和标题一起动：弹层长到目标高度，标题收掉自己的高度，观感是搜索框缓缓顶到顶部。
   */
  function sheetElement() {
    return bodyRef.current?.closest('.sheet') as HTMLElement | null;
  }

  function headingElement() {
    return sheetElement()?.querySelector(':scope > .sheet-heading') as HTMLElement | null;
  }

  function animateTo(sheetTo: number | null, headingTo: number, apply: () => void) {
    const sheet = sheetElement();
    const heading = headingElement();
    const from = sheet ? { sheet: sheet.getBoundingClientRect().height, heading: heading?.getBoundingClientRect().height ?? 0 } : null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    apply();
    if (!sheet || !from || sheetTo == null || reduceMotion || typeof sheet.animate !== 'function') return;
    const timing = { duration: 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
    sheet.animate([{ height: `${from.sheet}px` }, { height: `${sheetTo}px` }], timing);
    heading?.animate([{ height: `${from.heading}px` }, { height: `${headingTo}px` }], timing);
  }

  function enterSearch() {
    if (searching) return;
    const sheet = sheetElement();
    if (!sheet) {
      setSearching(true);
      return;
    }
    // 记下列表态的两个高度，退出时原路返回。
    browseMetricsRef.current = {
      sheet: sheet.getBoundingClientRect().height,
      heading: headingElement()?.getBoundingClientRect().height ?? 0,
    };
    // 搜索态撑到这一层自己的最高高度：就是它在列表态受的 max-height 上限。
    const cap = Number.parseFloat(getComputedStyle(sheet).maxHeight);
    animateTo(Number.isFinite(cap) ? cap : browseMetricsRef.current.sheet, 0, () => setSearching(true));
  }

  // 滚搜索结果时把输入框失焦：键盘收起，露出更多结果（键盘是叠在弹层上的，不会把弹层顶回去）。
  useEffect(() => {
    const scroller = bodyRef.current?.closest('.sheet-content');
    if (!searching || !scroller) return;
    let last = scroller.scrollTop;
    const onScroll = () => {
      if (Math.abs(scroller.scrollTop - last) < 6) return;
      last = scroller.scrollTop;
      if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, [searching]);

  function resetSearch() {
    setSelectedCampus(null);
    setCampusOpen(false);
    setSearching(false);
    setQuery('');
    browseMetricsRef.current = null;
  }

  // 重新打开时总是从列表开始，避免上一次的搜索态残留（渲染期对齐，不用 effect）。
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSearching(false);
      setQuery('');
      setSelectedCampus(null);
      setCampusOpen(false);
    }
  }

  function selectOption(nextValue: string) {
    const label = normalizedOptions.find(item => item.value === nextValue)?.label ?? nextValue;
    if (label) record(label);
    onSelect?.(nextValue);
    onOpenChange(false);
  }

  // 关闭过程中先保持搜索态：弹层是整块往下滑的，这时缩回列表高度会看着别扭。
  // 等收完（onOpenChangeComplete）再复位。
  function handleOpenChange(nextOpen: boolean) {
    onOpenChange(nextOpen);
  }

  function handleOpenChangeComplete(nextOpen: boolean) {
    if (!nextOpen) resetSearch();
  }

  // 列表在浏览态和搜索态共用一套渲染，只有取哪份数据和分组名不同。
  function renderList(items: typeof normalizedOptions) {
    const listOptions = items.map(item => ({
      value: item.value,
      label: item.label,
      description: item.description,
      trailing: item.trailing,
    }));
    // 多选只切勾选，选完由 footer 的按钮统一提交。
    if (multiple) return <SheetSelectionList
      multiple
      label={title}
      value={[...(values ?? [])]}
      options={listOptions}
      onToggle={nextValue => onToggle?.(nextValue)}
    />;
    return <SheetSelectionList
      label={title}
      value={value}
      options={listOptions}
      onChange={selectOption}
      onReselect={() => onOpenChange(false)}
    />;
  }
  const browseList = renderList(campusFiltered);
  const searchList = renderList(searched);
  const empty = <p className="campus-picker-empty" role="status">{emptyText}</p>;

  // 搜索行常驻在标题下面（不随列表滚动）。点上去不是新开弹窗，而是这一层原地变成搜索：
  // 标题和关闭收起，搜索行顶上来占住它们的位置，右侧换成「取消」。
  // 第一次点击只切换形态、不抢焦点（不弹键盘）；进了搜索态再点才是真的开始输入。
  const searchRow = !hideSearch ? (
    <div
      className="sheet-search-row"
      onPointerDownCapture={event => {
        if (searching) return;
        // 右侧的入口（筛选等）自己处理点击，不要顺手把这一层切成搜索态。
        if ((event.target as HTMLElement).closest('.search-actions, button')) return;
        event.preventDefault();
        enterSearch();
      }}
    >
      <Search
        label={searchLabel ?? `搜索${title}`}
        placeholder={searchPlaceholder}
        value={query}
        onValueChange={setQuery}
        onFocus={enterSearch}
        inputRef={searchInput}
        actions={searching ? <Button variant="text" onClick={exitSearch}>取消</Button> : searchAccessory}
      />
    </div>
  ) : null;

  return (
    <BottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      onOpenChangeComplete={handleOpenChangeComplete}
      title={title}
      description={description}
      descriptionPlacement="under-title"
      mode="selection"
      subHeader={searchRow}
      className={searching ? 'sheet--searching' : undefined}
      footer={footer}
      finalFocus={finalFocus}
      stacked={stacked}
    >
      {/* 两层叠在同一个滚动区里：浏览层进搜索时原地淡出，搜索层淡入。
          都在这一层内部，没有新弹窗，也没有整页搜索。 */}
      <div ref={bodyRef} className="sheet-search-body" data-searching={searching || undefined}>
        <div className="sheet-search-pane sheet-search-pane--browse" inert={searching || undefined} aria-hidden={searching || undefined}>
          {hint != null ? <p className="sheet-list-hint">{hint}</p> : null}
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
          {campusFiltered.length ? browseList : empty}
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
        </div>
        {searching ? (
          <div className="sheet-search-pane sheet-search-pane--search">
            {trimmed ? (searched.length ? searchList : empty) : (
              <SearchHistoryPanel
                history={history}
                onSelectQuery={setQuery}
                onRemove={remove}
                onClear={clear}
              />
            )}
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}
