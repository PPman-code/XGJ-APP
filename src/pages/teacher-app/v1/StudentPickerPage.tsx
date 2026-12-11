import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { CellGroup } from '../../../components/ui/Cell';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { Icon } from '../../../components/ui/Icon';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { studentStatuses } from './student-statuses';
import { AppPage } from './AppPage';
import { AppSearch } from './AppSearch';
import { PersonPickerRow } from './PersonPickerRow';
import { PersonAvailabilityTime, PersonPickerTitle, type PersonPickerAvailability } from './PersonPickerAvailability';
import { CampusPickerSheet } from './CampusPickerSheet';
import { SearchHistoryPanel } from './SearchHistoryPanel';
import { useSearchHistory } from './useSearchHistory';
import { usePersonPickerLocation } from './usePersonPickerLocation';
import { useSlidePageExit } from './useSlidePageExit';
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
  campusName = campusLabel(student.campus),
  selected,
  multiple = false,
  highlight = '',
  subtitle,
  trailing,
  availability,
  onSelect,
  buttonRef,
}: {
  student: EnrollmentStudent;
  campusName?: string;
  selected: boolean;
  multiple?: boolean;
  highlight?: string;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  availability?: PersonPickerAvailability;
  onSelect: (student: EnrollmentStudent) => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return <PersonPickerRow
    name={student.name}
    identity={student.id}
    photo={student.avatar ? `${import.meta.env.BASE_URL}${student.avatar.replace(/^\//, '')}` : undefined}
    label={highlightKeyword(student.name, highlight)}
    badge={<span className="student-status student-status-colors" data-status={student.status}>{student.status}</span>}
    subtitle={subtitle ?? <>{highlightKeyword(student.phone, highlight)} · {campusName}</>}
    trailing={trailing}
    availability={availability}
    selected={selected}
    multiple={multiple}
    buttonRef={buttonRef}
    onSelect={() => onSelect(student)}
  />;
}

/** Shared single- or multi-select student picker page for Teacher App flows. */
export function StudentPickerPage({
  preview = false,
  title = '选择学员',
  students,
  availability,
  campuses = ENROLLMENT_CAMPUSES,
  selectedStudentId,
  selectedStudentIds,
  multiple = false,
  showCampusFilter = true,
  defaultCampus = 'all',
  confirmLabel = '确定',
  onSelect,
  shouldExitOnSelect = () => true,
  onConfirmMultiple,
  onBack,
  onAddStudent,
}: {
  preview?: boolean;
  title?: string;
  students: readonly EnrollmentStudent[];
  availability?: PersonPickerAvailability;
  campuses?: typeof ENROLLMENT_CAMPUSES;
  selectedStudentId?: string | null;
  selectedStudentIds?: readonly string[];
  multiple?: boolean;
  showCampusFilter?: boolean;
  defaultCampus?: string;
  confirmLabel?: string;
  onSelect?: (student: EnrollmentStudent) => void;
  /** 单选命中某位学员时，这一页是否真的会离开。返回 false 就不做右滑退场。 */
  shouldExitOnSelect?: (student: EnrollmentStudent) => boolean;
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
  const selectedSheetButton = useRef<HTMLButtonElement>(null);
  const { row, targetId, targetTick, pendingArrival, locate, getReturnFocus, playArrival } = usePersonPickerLocation(selectedSheetButton);
  // 从搜索页点进来时，头像是等搜索页收完再飞的，别在搜索面板底下就起飞。
  const flightOnClose = useRef(false);
  const campusButton = useRef<HTMLButtonElement>(null);
  const statusButton = useRef<HTMLButtonElement>(null);
  const selectedStudentsList = students.filter((s) => draftIds.includes(s.id));
  const { history, record, remove, clear } = useSearchHistory();
  const { exiting, exit, complete } = useSlidePageExit();

  function isSelected(student: EnrollmentStudent) {
    return multiple ? draftIds.includes(student.id) : student.id === selectedStudentId;
  }

  useEffect(() => {
    // 直接在列表里点选时不经过搜索页，飞行动画在这里自己收尾。
    if (!multiple || !targetTick || flightOnClose.current) return;
    playArrival({ delay: 90, duration: 420 });
  }, [targetTick, multiple, playArrival]);

  function removeStudent(id: string) {
    const next = draftIds.filter(item => item !== id);
    setDraftIds(next);
    if (next.length === 0) setSelectedSheetOpen(false);
  }

  function handlePick(student: EnrollmentStudent) {
    if (multiple) {
      // 已选的人再点一下就是取消，不再飞。
      if (draftIds.includes(student.id)) {
        removeStudent(student.id);
        return;
      }
      setDraftIds((prev) => [...prev, student.id]);
      // 只定位、不滚动：点选时列表保持原位，头像自己去飞。
      locate(student.id);
      return;
    }
    // 单选完就退出这一页，让页面从右侧滑回去而不是直接消失。
    if (!onSelect) return;
    if (!shouldExitOnSelect(student)) {
      onSelect(student);
      return;
    }
    exit(() => onSelect(student));
  }

  function handleConfirmMultiple() {
    const picked = students.filter((s) => draftIds.includes(s.id));
    exit(() => onConfirmMultiple?.(picked));
  }

  const campusPickerOptions = [
    { id: 'all', label: '全部校区' },
    ...campuses,
  ];
  const statusOptions = [
    { value: 'all', label: '全部状态' },
    ...studentStatuses.map((status) => ({ value: status, label: status })),
  ];

  const selectedCampusLabel = campusPickerOptions.find((o) => o.id === campusFilter)?.label ?? '全部校区';
  const selectedStatusLabel = statusOptions.find((o) => o.value === statusFilter)?.label ?? '全部状态';
  const campusNames = new Map(campuses.map(campus => [campus.id, campus.label]));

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
      navTitle={<PersonPickerTitle title={title} availability={availability} />}
      className="student-picker-page"
      enterFromRight
      exiting={exiting}
      onExitComplete={complete}
      preview={preview}
      backIcon="close"
      backLabel="关闭"
      onBack={() => exit(onBack)}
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
              <span>已选 {Math.max(0, draftIds.length - Number(pendingArrival))} 人</span>
              <Icon name={selectedSheetOpen ? 'down' : 'up'} size="sm" />
            </button>
            <div className="student-picker-footer-actions">
              <Button variant="soft" onClick={() => exit(onBack)}>
                取消
              </Button>
              <Button onClick={handleConfirmMultiple}>{confirmLabel}</Button>
            </div>
          </div>
        ) : undefined
      }
    >
      <AppSearch label="搜索学员" placeholder="搜索姓名、手机号" preview={preview} getReturnFocus={multiple ? getReturnFocus : undefined} onAfterClose={multiple ? () => {
        flightOnClose.current = false;
        playArrival({ delay: 90, duration: 420 });
      } : undefined}>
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
          return <>
            <PersonAvailabilityTime availability={availability} />
            {matched.length ? (
              <CellGroup variant="block">
                {matched.map((u) => (
                  <StudentPickerRow
                    key={u.id}
                    student={u}
                    availability={availability}
                    campusName={campusNames.get(u.campus)}
                    selected={isSelected(u)}
                    multiple={multiple}
                    highlight={query}
                    onSelect={(picked) => {
                      record(picked.name);
                      if (multiple && isSelected(picked)) {
                        handlePick(picked);
                        return;
                      }
                      if (multiple) {
                        if (campusFilter !== 'all' && campusFilter !== picked.campus) setCampusFilter('all');
                        if (statusFilter !== 'all' && statusFilter !== picked.status) setStatusFilter('all');
                        // 先定位（焦点、视野都在这一行），飞行等搜索页收完再起。
                        flightOnClose.current = true;
                        locate(picked.id);
                      }
                      close();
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
            )}
          </>;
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
              availability={availability}
              campusName={campusNames.get(u.campus)}
              selected={isSelected(u)}
              multiple={multiple}
              buttonRef={u.id === targetId ? row : undefined}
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
                  availability={availability}
                  campusName={campusNames.get(student.campus)}
                  selected={false}
                  onSelect={() => {}}
                  trailing={
                    <button
                      type="button"
                      className="student-picker-remove-btn touch-target"
                      aria-label={`移除 ${student.name}`}
                      onClick={() => removeStudent(student.id)}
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
