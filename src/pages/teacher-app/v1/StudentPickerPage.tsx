import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { CellGroup } from '../../../components/ui/Cell';
import { Checkbox } from '../../../components/ui/Checkbox';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Icon } from '../../../components/ui/Icon';
import { SheetActions, SheetSelectionList } from '../../../components/ui/SheetContent';
import { studentStatuses } from './student-statuses';
import { AppPage } from './AppPage';
import { AppSearch } from './AppSearch';
import { PersonPickerRow } from './PersonPickerRow';
import type { PersonPickerAvailability } from './PersonPickerAvailability';
import { personHasConflict } from './person-conflict';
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
  showAvailability = false,
  campuses = ENROLLMENT_CAMPUSES,
  selectedStudentId,
  selectedStudentIds,
  multiple = false,
  showSearch = true,
  showFilters = true,
  showCampusFilter = true,
  defaultCampus = 'all',
  confirmLabel = '确定',
  checkConflicts = false,
  defaultCheckConflicts = false,
  conflictCheckLabel = '检查时段冲突',
  conflictDescription = '这些学员在这个课节时段已排了别的课',
  emptyText = '暂无符合条件的学员',
  rowSubtitle,
  hideFooterWhenEmpty = false,
  confirmInPlace = false,
  onSelect,
  shouldExitOnSelect = () => true,
  onConfirmMultiple,
  onBack,
  onAddStudent,
  onScanAddStudent,
  autoSelectStudentId,
}: {
  preview?: boolean;
  title?: string;
  students: readonly EnrollmentStudent[];
  availability?: PersonPickerAvailability;
  showAvailability?: boolean;
  campuses?: typeof ENROLLMENT_CAMPUSES;
  selectedStudentId?: string | null;
  selectedStudentIds?: readonly string[];
  multiple?: boolean;
  /** 顶部搜索：名单固定时（例如「已调出学员」）不用摆。 */
  showSearch?: boolean;
  /** 搜索下面那条筛选栏（校区 / 状态）。传 false 就整条不出现。 */
  showFilters?: boolean;
  showCampusFilter?: boolean;
  defaultCampus?: string;
  confirmLabel?: string;
  /** 底部给一个「检查时段冲突」的勾选：勾了才在确认时拦一下冲突学员。 */
  checkConflicts?: boolean;
  /** 这条勾选默认是否勾上。加学员默认不勾；已调出学员要默认勾上再问一次。 */
  defaultCheckConflicts?: boolean;
  conflictCheckLabel?: string;
  conflictDescription?: string;
  /** 列表行副标题的替代文案，例如「已调出学员」要显示调出时间而不是手机号。 */
  rowSubtitle?: (student: EnrollmentStudent) => ReactNode;
  emptyText?: string;
  /** 名单空了就把底部工具栏收掉：没有可操作的对象，留着勾选和按钮只是误导。 */
  hideFooterWhenEmpty?: boolean;
  /**
   * 点确认后这一页不自己退出：交给调用方在这页上面接着问下一步
   * （比如「这批人只进这一节 / 进班 / 试听」），问完了才由调用方收起。
   */
  confirmInPlace?: boolean;
  onSelect?: (student: EnrollmentStudent) => void;
  /** 单选命中某位学员时，这一页是否真的会离开。返回 false 就不做右滑退场。 */
  shouldExitOnSelect?: (student: EnrollmentStudent) => boolean;
  onConfirmMultiple?: (students: EnrollmentStudent[]) => void;
  onBack: () => void;
  onAddStudent?: () => void;
  /** 扫码添加学员：渲染在「新增学员」左侧的扫码图标按钮。 */
  onScanAddStudent?: () => void;
  /** 新增学员保存后自动勾上（课表添加学员页里新建的学员回到列表时默认选中）。 */
  autoSelectStudentId?: string;
}) {
  const [campusFilter, setCampusFilter] = useState(defaultCampus);
  const [statusFilter, setStatusFilter] = useState('all');
  const [campusOpen, setCampusOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [selectedSheetOpen, setSelectedSheetOpen] = useState(false);
  const [draftIds, setDraftIds] = useState<string[]>(() => [...(selectedStudentIds ?? [])]);
  // 刚从「新增学员」保存回来的那位：保留已勾的人，再把它加进已选（渲染期调整，不用 effect）。
  const [lastAutoSelectId, setLastAutoSelectId] = useState<string | null>(null);
  if (multiple && autoSelectStudentId && autoSelectStudentId !== lastAutoSelectId) {
    setLastAutoSelectId(autoSelectStudentId);
    if (!draftIds.includes(autoSelectStudentId)) setDraftIds(prev => [...prev, autoSelectStudentId]);
  }
  // 默认不勾：确认就直接加入。勾上才在确认时先查一遍这些人的时段冲突。
  const [checkConflictOnConfirm, setCheckConflictOnConfirm] = useState(defaultCheckConflicts);
  const [conflictSheetOpen, setConflictSheetOpen] = useState(false);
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

  /** 确认多选：默认右滑退场后再回调；`confirmInPlace` 时原地回调，页面留着。 */
  function commitMultiple(picked: EnrollmentStudent[]) {
    if (confirmInPlace) {
      onConfirmMultiple?.(picked);
      return;
    }
    exit(() => onConfirmMultiple?.(picked));
  }

  function handleConfirmMultiple() {
    const picked = students.filter((s) => draftIds.includes(s.id));
    // 勾了「检查时段冲突」就先拦一下：有冲突不直接加，摆出来让人决定。
    if (checkConflictOnConfirm && availability && picked.some(s => personHasConflict(availability, s.id))) {
      setConflictSheetOpen(true);
      return;
    }
    commitMultiple(picked);
  }

  const conflictingStudents = availability
    ? students.filter(s => draftIds.includes(s.id) && personHasConflict(availability, s.id))
    : [];

  /**
   * 移除冲突的那几位：只把撞课的从选中里剔掉，人留在这一页。
   * 剩下的还留在选中里，等人自己再点一次「确定」——别替他决定「就这么加」。
   */
  function confirmAfterRemovingConflicts() {
    const safeIds = draftIds.filter(id => !conflictingStudents.some(s => s.id === id));
    setConflictSheetOpen(false);
    setDraftIds(safeIds);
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

  // 只有「加学员」这类带时段的场景才摆这条勾选，别处调这一页时底部保持原样。
  const conflictCheckVisible = checkConflicts && availability != null;
  const visibleAvailability = showAvailability ? availability : undefined;
  const emptyFooterHidden = hideFooterWhenEmpty && students.length === 0;

  const footerBar = (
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
  );

  return (
    <AppPage
      title={title}
      className={`student-picker-page${showSearch || showFilters ? '' : ' student-picker-page--bare'}`}
      enterFromBottom
      exiting={exiting}
      onExitComplete={complete}
      preview={preview}
      backIcon="close"
      backLabel="关闭"
      onBack={() => exit(onBack)}
      scrollKey="student-picker"
      actions={
        onAddStudent || onScanAddStudent ? (
          <>
            {onScanAddStudent && (
              <button type="button" className="app-page-icon-button" aria-label="扫码添加学员" onClick={onScanAddStudent}>
                <Icon name="qr-scan-line" />
              </button>
            )}
            {onAddStudent && (
              <button type="button" className="app-page-icon-button" aria-label="新增学员" onClick={onAddStudent}>
                <Icon name="plus-circle" />
              </button>
            )}
          </>
        ) : undefined
      }
      footer={
        multiple && emptyFooterHidden ? (
          // 名单空着：工具栏整条收掉，只留安全区白底。
          <div className="person-picker-safe-area" aria-hidden="true" />
        ) : multiple ? (
          // 没开冲突检查时，这里必须是改动前那一条工具栏：选老师、选学员组件都复用这一页，
          // 不能让它们跟着多出一层外壳。
          conflictCheckVisible ? (
            <div className="student-picker-footer-stack">
              <div className="student-picker-conflict-bar">
                <Checkbox
                  className="student-picker-conflict-check"
                  variant="square"
                  label={conflictCheckLabel}
                  checked={checkConflictOnConfirm}
                  onChange={setCheckConflictOnConfirm}
                />
              </div>
              {footerBar}
            </div>
          ) : footerBar
        ) : (
          // 单选没有工具栏，但底部那 34px 安全区也得是白的：否则 home 条落在一片灰色 page 底上，
          // 看着像指示条背景透明。这条只补安全区，不占内容高度。
          <div className="person-picker-safe-area" aria-hidden="true" />
        )
      }
    >
      {showSearch && <AppSearch label="搜索学员" placeholder="搜索姓名、手机号" preview={preview} getReturnFocus={multiple ? getReturnFocus : undefined} onAfterClose={multiple ? () => {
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
            {matched.length ? (
              <CellGroup variant="block">
                {matched.map((u) => (
                  <StudentPickerRow
                    key={u.id}
                    student={u}
                    availability={visibleAvailability}
                    campusName={campusNames.get(u.campus)}
                    subtitle={rowSubtitle?.(u)}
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
              <EmptyState className="app-search-empty" message="未找到匹配的学员" />
            )}
          </>;
        }}
      </AppSearch>}

      {showFilters && <div className="student-picker-filter-bar">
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
      </div>}

      {filteredStudents.length ? (
        <CellGroup variant="block">
          {filteredStudents.map((u) => (
            <StudentPickerRow
              key={u.id}
              student={u}
              availability={visibleAvailability}
              campusName={campusNames.get(u.campus)}
              subtitle={rowSubtitle?.(u)}
              selected={isSelected(u)}
              multiple={multiple}
              buttonRef={u.id === targetId ? row : undefined}
              onSelect={handlePick}
            />
          ))}
        </CellGroup>
      ) : (
        <EmptyState className="student-picker-empty" message={emptyText}
          action={(campusFilter !== 'all' || statusFilter !== 'all') && (
            <Button variant="soft" onClick={resetFilters}>
              重置筛选
            </Button>
          )} />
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
                  availability={visibleAvailability}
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

      {/* 勾了「检查时段冲突」才会走到这里：先把冲突的人摆出来，再问是移掉还是算了。 */}
      <BottomSheet
        open={conflictSheetOpen}
        onOpenChange={setConflictSheetOpen}
        title={`时段冲突（${conflictingStudents.length} 人）`}
        description={conflictDescription}
        descriptionPlacement="under-title"
        stacked
        footer={
          <SheetActions
            secondary={{ label: '取消', onClick: () => setConflictSheetOpen(false) }}
            primary={{ label: '弃选冲突学员', onClick: confirmAfterRemovingConflicts }}
          />
        }
      >
        <div className="student-picker-conflict-list" aria-label="冲突学员列表">
          <CellGroup variant="block">
            {conflictingStudents.map(student => (
              <StudentPickerRow
                key={student.id}
                student={student}
                campusName={campusNames.get(student.campus)}
                subtitle={rowSubtitle?.(student)}
                selected={false}
                availability={availability}
                onSelect={() => {}}
              />
            ))}
          </CellGroup>
        </div>
      </BottomSheet>
    </AppPage>
  );
}
