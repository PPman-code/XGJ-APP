import { useId, useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Icon } from '../../../components/ui/Icon';
import { AppPage } from './AppPage';
import { AppSearch } from './AppSearch';
import { ClassDetailLines } from './ClassDetailLines';
import { CampusPickerSheet, type CampusOption } from './CampusPickerSheet';
import { useSlidePageExit } from './useSlidePageExit';
import './student-picker.css';
import './class-picker.css';

export interface RoomChoiceOption {
  value: string;
  label?: string;
  campus: string;
  campusLabel?: string;
}

function campusText(item: RoomChoiceOption) {
  return item.campusLabel ?? item.campus;
}

function roomTitle(item: RoomChoiceOption) {
  return item.label ?? item.value;
}

function RoomPickerRow({ item, selected, onSelect }: {
  item: RoomChoiceOption;
  selected: boolean;
  onSelect: () => void;
}) {
  const rowId = useId();
  const titleId = `${rowId}-title`;
  const metaId = `${rowId}-meta`;
  return (
    <button
      type="button"
      className="class-picker-row class-picker-row--selectable"
      aria-pressed={selected}
      aria-labelledby={titleId}
      aria-describedby={metaId}
      onClick={onSelect}
    >
      <span className="ssx-checkbox-mark class-picker-row-circle" data-checked={selected || undefined} aria-hidden="true">
        {selected && <Icon name="selection-check" size="md" className="ssx-checkbox-check" />}
      </span>
      <span className="class-picker-row-body">
        <span className="class-picker-row-head">
          <span className="class-picker-row-title" id={titleId}>{roomTitle(item)}</span>
        </span>
        <span className="class-picker-row-detail" id={metaId}>
          <ClassDetailLines campus={campusText(item)} />
        </span>
      </span>
    </button>
  );
}

/**
 * 业务组件：选择教室（整屏页面）。左上角支持按校区切换，每个教室选项下方展示所属校区名称。
 */
export function RoomPickerPage({
  title = '选择教室',
  rooms,
  values = [],
  onSelect,
  onBack,
  preview = false,
}: {
  title?: string;
  rooms: readonly RoomChoiceOption[];
  values?: readonly string[];
  onSelect: (roomValues: string[]) => void;
  onBack: () => void;
  preview?: boolean;
}) {
  const [draft, setDraft] = useState(() => [...values]);
  const [campus, setCampus] = useState('all');
  const [campusOpen, setCampusOpen] = useState(false);
  const [selectedOpen, setSelectedOpen] = useState(false);
  const selectedButton = useRef<HTMLButtonElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const selectedRooms = rooms.filter(room => draft.includes(room.value));
  const { exiting, exit, complete } = useSlidePageExit();
  const campusButton = useRef<HTMLButtonElement>(null);

  const campusMap = new Map<string, string>();
  for (const item of rooms) {
    if (!item.campus) continue;
    if (!campusMap.has(item.campus)) campusMap.set(item.campus, campusText(item));
  }
  const campusOptions: CampusOption[] = [
    { id: 'all', label: '全部校区' },
    ...Array.from(campusMap.entries(), ([id, label]) => ({ id, label })),
  ];
  const campusLabel = campus === 'all' ? '全部校区' : (campusMap.get(campus) ?? campus);

  function filterRooms(query = '') {
    const trimmed = query.trim().toLowerCase();
    return rooms.filter(item => {
      if (campus !== 'all' && item.campus !== campus) return false;
      if (!trimmed) return true;
      return roomTitle(item).toLowerCase().includes(trimmed) || campusText(item).toLowerCase().includes(trimmed);
    });
  }

  const visible = filterRooms();
  const toggleRoom = (roomValue: string) => {
    if (draft.length === 1 && draft[0] === roomValue) setSelectedOpen(false);
    setDraft(current => current.includes(roomValue)
      ? current.filter(value => value !== roomValue)
      : [...current, roomValue]);
  };

  return (
    <AppPage
      title={title}
      preview={preview}
      className="class-picker-page"
      enterFromBottom
      exiting={exiting}
      onExitComplete={complete}
      backIcon="close"
      backLabel="关闭"
      onBack={() => exit(onBack)}
      footer={<div className="student-picker-footer product-footer product-footer--row">
        <button ref={selectedButton} type="button" className="student-picker-footer-count"
          disabled={!draft.length} aria-haspopup="dialog" aria-expanded={selectedOpen}
          onClick={() => setSelectedOpen(true)}>
          <span>已选 {draft.length} 间</span>
          <Icon name={selectedOpen ? 'down' : 'up'} size="sm" />
        </button>
        <div className="student-picker-footer-actions">
          <Button variant="soft" onClick={() => exit(onBack)}>取消</Button>
          <Button ref={confirmButton} onClick={() => exit(() => onSelect(draft))}>确定</Button>
        </div>
      </div>}
    >
      <AppSearch label="搜索教室" placeholder="输入教室名称" preview={preview}>
        {(searchQuery) => {
          const trimmed = searchQuery.trim();
          if (!trimmed) return null;
          const results = filterRooms(trimmed);
          return results.length ? (
            <CellGroup variant="block">
              <div className="class-picker-list" role="group" aria-label="搜索结果">
                {results.map(item => (
                  <RoomPickerRow
                    key={`${item.campus}-${item.value}`}
                    item={item}
                    selected={draft.includes(item.value)}
                    onSelect={() => toggleRoom(item.value)}
                  />
                ))}
              </div>
            </CellGroup>
          ) : (
            <EmptyState className="app-search-empty" message="没有匹配的教室" />
          );
        }}
      </AppSearch>

      <div className="student-picker-filter-bar">
        <div className="student-picker-filters">
          <button
            ref={campusButton}
            type="button"
            className="student-picker-filter-btn"
            data-active={campus !== 'all' ? 'true' : undefined}
            aria-haspopup="dialog"
            aria-expanded={campusOpen}
            onClick={() => setCampusOpen(true)}
          >
            <span>{campusLabel}</span>
            <Icon name="down" size="sm" />
          </button>
        </div>
        <span className="student-picker-count">共 {visible.length} 间</span>
      </div>

      {visible.length ? (
        <CellGroup variant="block">
          <div className="class-picker-list" role="group" aria-label={title}>
            {visible.map(item => (
              <RoomPickerRow
                key={`${item.campus}-${item.value}`}
                item={item}
                selected={draft.includes(item.value)}
                onSelect={() => toggleRoom(item.value)}
              />
            ))}
          </div>
        </CellGroup>
      ) : (
        <EmptyState
          className="class-picker-empty"
          message="暂无教室"
          action={campus !== 'all' && <Button variant="soft" onClick={() => setCampus('all')}>查看全部校区</Button>}
        />
      )}

      <BottomSheet open={selectedOpen && draft.length > 0} onOpenChange={setSelectedOpen}
        title={`已选教室（${draft.length} 间）`}
        finalFocus={draft.length ? selectedButton : confirmButton}>
        {selectedRooms.length > 0 && (
          <div className="student-picker-selected-list">
            <CellGroup variant="block" label="已选教室列表">
              {selectedRooms.map(room => (
                <Cell key={room.value} label={roomTitle(room)} description={campusText(room)}
                  control={<button type="button" className="student-picker-remove-btn touch-target"
                    aria-label={`移除 ${roomTitle(room)}`} onClick={() => toggleRoom(room.value)}>
                    <Icon name="close-circle-fill" size="md" />
                  </button>} />
              ))}
            </CellGroup>
          </div>
        )}
      </BottomSheet>
      <CampusPickerSheet
        stacked
        open={campusOpen}
        onOpenChange={setCampusOpen}
        currentCampus={campus}
        options={campusOptions}
        showLocation={false}
        onSelect={setCampus}
        finalFocus={campusButton}
      />
    </AppPage>
  );
}
