import { useRef, useState } from 'react';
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

function StudentPickerRow({
  student,
  selected,
  highlight = '',
  onSelect,
}: {
  student: EnrollmentStudent;
  selected: boolean;
  highlight?: string;
  onSelect: (student: EnrollmentStudent) => void;
}) {
  return (
    <button
      type="button"
      className="student-picker-row field-divider"
      aria-selected={selected}
      onClick={() => onSelect(student)}
    >
      <Avatar className="student-picker-avatar" name={student.name} identity={student.id} src={student.avatar ? `${import.meta.env.BASE_URL}${student.avatar.replace(/^\//, '')}` : undefined} />
      <span className="student-picker-main">
        <span className="student-picker-top">
          <strong>{highlightKeyword(student.name, highlight)}</strong>
          <span className="student-status student-status-colors" data-status={student.status}>
            {student.status}
          </span>
        </span>
        <small>
          {highlightKeyword(student.phone, highlight)} · {campusLabel(student.campus)}
        </small>
      </span>
      {selected && <Icon name="check" size="md" className="student-picker-check" />}
    </button>
  );
}

/** Shared single-select student picker page for Teacher App flows. */
export function StudentPickerPage({
  preview = false,
  students,
  selectedStudentId,
  onSelect,
  onBack,
  onAddStudent,
}: {
  preview?: boolean;
  students: readonly EnrollmentStudent[];
  selectedStudentId?: string | null;
  onSelect: (student: EnrollmentStudent) => void;
  onBack: () => void;
  onAddStudent?: () => void;
}) {
  const [campusFilter, setCampusFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [campusOpen, setCampusOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const campusButton = useRef<HTMLButtonElement>(null);
  const statusButton = useRef<HTMLButtonElement>(null);

  const campusOptions = [
    { value: 'all', label: '全部校区' },
    ...ENROLLMENT_CAMPUSES.map((item) => ({ value: item.id, label: item.label })),
  ];
  const statusOptions = [
    { value: 'all', label: '全部状态' },
    ...studentStatuses.map((status) => ({ value: status, label: status })),
  ];

  const selectedCampusLabel = campusOptions.find((o) => o.value === campusFilter)?.label ?? '全部校区';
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
      title="选择学员"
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
    >
      <AppSearch label="搜索学员" placeholder="搜索姓名、手机号" preview={preview}>
        {(query, close) => {
          if (!query) return null;
          const matched = students.filter((s) => `${s.name}${s.phone}`.includes(query));
          return matched.length ? (
            <CellGroup variant="block">
              {matched.map((u) => (
                <StudentPickerRow
                  key={u.id}
                  student={u}
                  selected={u.id === selectedStudentId}
                  highlight={query}
                  onSelect={(picked) => {
                    close();
                    onSelect(picked);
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
              selected={u.id === selectedStudentId}
              onSelect={onSelect}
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

      <BottomSheet open={campusOpen} onOpenChange={setCampusOpen} title="选择校区" finalFocus={campusButton}>
        <SheetSelectionList
          label="校区"
          options={campusOptions}
          value={campusFilter}
          onChange={(val) => {
            setCampusFilter(val);
            setCampusOpen(false);
          }}
          onReselect={() => setCampusOpen(false)}
        />
      </BottomSheet>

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
    </AppPage>
  );
}
