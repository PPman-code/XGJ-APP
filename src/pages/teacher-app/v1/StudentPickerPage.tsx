import { useRef, useState, type ReactNode } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { CellGroup } from '../../../components/ui/Cell';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { Icon } from '../../../components/ui/Icon';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { Avatar } from '../../../components/ui/Avatar';
import { studentStatuses } from './student-statuses';
import { AppPage } from './AppPage';
import { AppSearch } from './AppSearch';
import { CampusPickerSheet } from './CampusPickerSheet';
import { SearchHistoryPanel } from './SearchHistoryPanel';
import { useSearchHistory } from './useSearchHistory';
import { ENROLLMENT_CAMPUSES, campusLabel, type EnrollmentStudent } from './enrollment/enrollment-model';
import './student-status.css';
import './student-picker.css';

function highlightKeyword(text: string, keyword: string) {
  if (!keyword) return text;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  const lower = keyword.toLowerCase();
  return parts.map((part, idx) =>
    part.toLowerCase() === lower ? (
      <span key={idx} className="student-picker-highlight">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

export function StudentPickerRow({
  student,
  selected,
  multiple = false,
  highlight = '',
  subtitle,
  trailing,
  onSelect,
}: {
  student: EnrollmentStudent;
  selected: boolean;
  multiple?: boolean;
  highlight?: string;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onSelect: (student: EnrollmentStudent) => void;
}) {
  const content = (
    <>
      <Avatar className="student-picker-avatar" name={student.name} identity={student.id} src={student.avatar ? `${import.meta.env.BASE_URL}${student.avatar.replace(/^\//, '')}` : undefined} />
      <span className="student-picker-main">
        <span className="student-picker-top">
          <strong>{highlightKeyword(student.name, highlight)}</strong>
          <span className="student-status student-status-colors" data-status={student.status}>
            {student.status}
          </span>
        </span>
        <small>
          {subtitle ?? (
            <>
              {highlightKeyword(student.phone, highlight)} · {campusLabel(student.campus)}
            </>
          )}
        </small>
      </span>
      {trailing ?? (selected && <Icon name="check" size="md" className="student-picker-check" />)}
    </>
  );

  if (trailing) {
    return <div className="student-picker-row field-divider">{content}</div>;
  }

  return (
    <button
      type="button"
      className="student-picker-row field-divider"
      aria-selected={!multiple ? selected : undefined}
      aria-pressed={multiple ? selected : undefined}
      onClick={() => onSelect(student)}
    >
      {content}
    </button>
  );
}

/** Shared single- or multi-select student picker page for Teacher App flows. */
export function StudentPickerPage({
  preview = false,
  title = '选择学员',
  students,
  selectedStudentId,
  selectedStudentIds,
  multiple = false,
  showCampusFilter = true,
  defaultCampus = 'all',
  confirmLabel = '确定',
  onSelect,
  onConfirmMultiple,
  onBack,
  onAddStudent,
}: {
  preview?: boolean;
  title?: string;
  students: readonly EnrollmentStudent[];
  selectedStudentId?: string | null;
  selectedStudentIds?: readonly string[];
  multiple?: boolean;
  showCampusFilter?: boolean;
  defaultCampus?: string;
  confirmLabel?: string;
  onSelect?: (student: EnrollmentStudent) => void;
  onConfirmMultiple?: (students: EnrollmentStudent[]) => void;
  onBack: () => void;
  onAddStudent?: () => void;
}) {
  const [campusFilter, setCampusFilter] = useState(defaultCampus);
  const [statusFilter, setStatusFilter] = useState('all');
  const [campusOpen, setCampusOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [selectedSheetOpen, setSelectedSheetOpen] = useState(false);
  const [draftIds, setDraftIds] = useState<string[]>(() => [...(selectedStudentIds ?? [])]);
  const campusButton = useRef<HTMLButtonElement>(null);
  const statusButton = useRef<HTMLButtonElement>(null);
  const selectedSheetButton = useRef<HTMLButtonElement>(null);
  const selectedStudentsList = students.filter((s) => draftIds.includes(s.id));
  const { history, record, remove, clear } = useSearchHistory();

  function isSelected(student: EnrollmentStudent) {
    return multiple ? draftIds.includes(student.id) : student.id === selectedStudentId;
  }

  function handlePick(student: EnrollmentStudent) {
    if (multiple) {
      setDraftIds((prev) => (prev.includes(student.id) ? prev.filter((id) => id !== student.id) : [...prev, student.id]));
      return;
    }
    onSelect?.(student);
  }

  const campusPickerOptions = [
    { id: 'all', label: '全部校区' },
    ...ENROLLMENT_CAMPUSES,
  ];
  const statusOptions = [
    { value: 'all', label: '全部状态' },
    ...studentStatuses.map((status) => ({ value: status, label: status })),
  ];

  const selectedCampusLabel = campusPickerOptions.find((o) => o.id === campusFilter)?.label ?? '全部校区';
  const selectedStatusLabel = statusOptions.find((o) => o.value === statusFilter)?.label ?? '全部状态';

  const filteredStudents = students.filter(
    (s) =>
      (campusFilter === 'all' || s.campus === campusFilter) &&
      (statusFilter === 'all' || s.status === statusFilter),
  );

  function resetFilters() {
    setCampusFilter('all');
    setStatusFilter('all');
  }

  return (
    <AppPage
      title={title}
      className="student-picker-page"
      preview={preview}
      backIcon="left"
      backLabel="返回"
      onBack={onBack}
      scrollKey="student-picker"
      actions={
        onAddStudent ? (
          <button type="button" className="app-page-icon-button" aria-label="新增学员" onClick={onAddStudent}>
            <Icon name="plus-circle" />
          </button>
        ) : undefined
      }
      footer={
        multiple ? (
          <div className="student-picker-footer product-footer product-footer--row">
            <button
              ref={selectedSheetButton}
              type="button"
              className="student-picker-footer-count"
              disabled={draftIds.length === 0}
              aria-haspopup="dialog"
              aria-expanded={selectedSheetOpen}
              onClick={() => setSelectedSheetOpen(true)}
            >
              <span>已选 {draftIds.length} 人</span>
              <Icon name={selectedSheetOpen ? 'down' : 'up'} size="sm" />
            </button>
            <div className="student-picker-footer-actions">
              <Button variant="soft" onClick={onBack}>
                取消
              </Button>
              <Button onClick={() => onConfirmMultiple?.(students.filter((s) => draftIds.includes(s.id)))}>
                {confirmLabel}
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      <AppSearch label="搜索学员" placeholder="搜索姓名、手机号" preview={preview}>
        {(query, close, setQuery) => {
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
          const matched = students.filter((s) => `${s.name}${s.phone}`.includes(query));
          return matched.length ? (
            <CellGroup variant="block">
              {matched.map((u) => (
                <StudentPickerRow
                  key={u.id}
                  student={u}
                  selected={isSelected(u)}
                  multiple={multiple}
                  highlight={query}
                  onSelect={(picked) => {
                    record(picked.name);
                    if (!multiple) close();
                    handlePick(picked);
                  }}
                />
              ))}
            </CellGroup>
          ) : (
            <div className="app-search-empty" role="status">
              <EmptyStateIllustration />
              未找到匹配的学员
            </div>
          );
        }}
      </AppSearch>

      <div className="student-picker-filter-bar">
        <div className="student-picker-filters">
          {showCampusFilter && (
            <button
              ref={campusButton}
              type="button"
              className="student-picker-filter-btn"
              data-active={campusFilter !== 'all' ? 'true' : undefined}
              aria-haspopup="dialog"
              aria-expanded={campusOpen}
              onClick={() => setCampusOpen(true)}
            >
              <span>{selectedCampusLabel}</span>
              <Icon name="down" size="sm" />
            </button>
          )}
          <button
            ref={statusButton}
            type="button"
            className="student-picker-filter-btn"
            data-active={statusFilter !== 'all' ? 'true' : undefined}
            aria-haspopup="dialog"
            aria-expanded={statusOpen}
            onClick={() => setStatusOpen(true)}
          >
            <span>{selectedStatusLabel}</span>
            <Icon name="down" size="sm" />
          </button>
        </div>
        <span className="student-picker-count">共 {filteredStudents.length} 位</span>
      </div>

      {filteredStudents.length ? (
        <CellGroup variant="block">
          {filteredStudents.map((u) => (
            <StudentPickerRow
              key={u.id}
              student={u}
              selected={isSelected(u)}
              multiple={multiple}
              onSelect={handlePick}
            />
          ))}
        </CellGroup>
      ) : (
        <div className="student-picker-empty">
          <EmptyStateIllustration />
          <p>暂无符合条件的学员</p>
          {(campusFilter !== 'all' || statusFilter !== 'all') && (
            <Button variant="soft" onClick={resetFilters}>
              重置筛选
            </Button>
          )}
        </div>
      )}

      <CampusPickerSheet
        open={campusOpen}
        onOpenChange={setCampusOpen}
        currentCampus={campusFilter}
        options={campusPickerOptions}
        onSelect={setCampusFilter}
        preview={preview}
        finalFocus={campusButton}
      />

      <BottomSheet open={statusOpen} onOpenChange={setStatusOpen} title="选择状态" finalFocus={statusButton}>
        <SheetSelectionList
          label="学员状态"
          options={statusOptions}
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setStatusOpen(false);
          }}
          onReselect={() => setStatusOpen(false)}
        />
      </BottomSheet>

      <BottomSheet
        open={multiple && selectedSheetOpen}
        onOpenChange={setSelectedSheetOpen}
        title={`已选学员（${selectedStudentsList.length} 人）`}
        finalFocus={selectedSheetButton}
      >
        {selectedStudentsList.length ? (
          <div className="student-picker-selected-list" aria-label="已选学员列表">
            <CellGroup variant="block">
              {selectedStudentsList.map((student) => (
                <StudentPickerRow
                  key={student.id}
                  student={student}
                  selected={false}
                  onSelect={() => {}}
                  trailing={
                    <button
                      type="button"
                      className="student-picker-remove-btn touch-target"
                      aria-label={`移除 ${student.name}`}
                      onClick={() => {
                        const next = draftIds.filter((id) => id !== student.id);
                        setDraftIds(next);
                        if (next.length === 0) setSelectedSheetOpen(false);
                      }}
                    >
                      <Icon name="close-circle-fill" size="md" />
                    </button>
                  }
                />
              ))}
            </CellGroup>
          </div>
        ) : (
          <p className="student-picker-selected-empty">暂未选择学员</p>
        )}
      </BottomSheet>
    </AppPage>
  );
}
