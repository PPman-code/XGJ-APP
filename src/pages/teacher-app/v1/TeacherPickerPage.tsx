import { useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { Icon } from '../../../components/ui/Icon';
import { AppPage } from './AppPage';
import { AppSearch } from './AppSearch';
import { PersonPickerRow } from './PersonPickerRow';
import { PersonAvailabilityTime, PersonPickerTitle, type PersonPickerAvailability } from './PersonPickerAvailability';
import { SearchHistoryPanel } from './SearchHistoryPanel';
import { useSearchHistory } from './useSearchHistory';
import { usePersonPickerLocation } from './usePersonPickerLocation';
import { useSlidePageExit } from './useSlidePageExit';
import { getOrganizationTeachers, type TeacherOrganization, type TeacherPickerOption } from './teacher-organization';
import './teacher-picker.css';

type TeacherListOption = TeacherPickerOption & { organizationPath?: readonly TeacherOrganization[] };

export function TeacherPickerPage({ school, availability, showTimeHint, selectedIds, multiple = false, preview, onConfirm, onBack }: {
  school: TeacherOrganization;
  availability?: PersonPickerAvailability;
  showTimeHint?: boolean;
  selectedIds: string[];
  multiple?: boolean;
  preview: boolean;
  onConfirm: (ids: string[]) => void;
  onBack: () => void;
}) {
  const [draft, setDraft] = useState(selectedIds);
  const [selectedOpen, setSelectedOpen] = useState(false);
  const selectedButton = useRef<HTMLButtonElement>(null);
  const { row, targetId, pendingArrival, locate, getReturnFocus, playArrival } = usePersonPickerLocation(selectedButton);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const [path, setPath] = useState<TeacherOrganization[] | null>(null);
  const allTeachers = getOrganizationTeachers(school);
  const selectedTeachers = allTeachers.filter(teacher => draft.includes(teacher.id))
    .sort((a, b) => Number(Boolean(b.avatar)) - Number(Boolean(a.avatar)));
  const { history, record, remove, clear } = useSearchHistory();
  const { exiting, exit, complete } = useSlidePageExit();
  const current = path?.[path.length - 1];
  const visibleTeachers = current ? current.teachers ?? [] : allTeachers;
  const organizationIcon = <span className="student-picker-avatar teacher-picker-organization-icon">
    <Icon name="organization-chart" />
  </span>;

  function goUpOrganization() {
    setPath(previous => previous && previous.length > 1 ? previous.slice(0, -1) : null);
  }

  function pickTeacher(id: string) {
    if (multiple) {
      setDraft(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
    } else {
      // 单选完就退出这一页，让页面从右侧滑回去而不是直接消失。
      exit(() => onConfirm([id]));
    }
  }

  function handleBack() {
    // 还在组织架构里就只回上一级，不退出整页。
    if (path) {
      goUpOrganization();
      return;
    }
    exit(onBack);
  }

  function handleConfirm() {
    exit(() => onConfirm(draft));
  }

  function removeTeacher(id: string) {
    const remaining = draft.filter(item => item !== id);
    setDraft(remaining);
    if (remaining.length === 0) setSelectedOpen(false);
  }

  function teacherRows(teachers: readonly TeacherListOption[], onPick: (teacher: TeacherListOption) => void, searchResults = false) {
    return <CellGroup variant="block" label="老师名单">
      {[...teachers].sort((a, b) => Number(Boolean(b.avatar)) - Number(Boolean(a.avatar))).map(teacher => <PersonPickerRow
        key={teacher.id}
        name={teacher.name}
        identity={teacher.id}
        photo={teacher.avatar}
        availability={availability}
        subtitle={searchResults && teacher.organizationPath?.length ? teacher.organizationPath.map(node => node.label).join(' · ') : undefined}
        buttonRef={!searchResults && teacher.id === targetId ? row : undefined}
        selected={draft.includes(teacher.id)}
        multiple={multiple}
        onSelect={() => onPick(teacher)}
      />)}
    </CellGroup>;
  }

  return <AppPage
    title="选择老师"
    navTitle={<PersonPickerTitle title={path?.length === 1 ? '选择校区' : current?.label ?? '选择老师'} availability={availability} showTimeHint={showTimeHint} />}
    className="student-picker-page"
    enterFromRight
    exiting={exiting}
    onExitComplete={complete}
    preview={preview}
    backIcon={path ? 'left' : 'close'}
    backLabel={path ? '返回' : '关闭'}
    onBack={handleBack}
    scrollKey={path?.map(node => node.id).join('/') ?? 'all-teachers'}
    footer={multiple && <div className="student-picker-footer product-footer product-footer--row">
      <button
        ref={selectedButton}
        type="button"
        className="student-picker-footer-count"
        disabled={!draft.length}
        aria-haspopup="dialog"
        aria-expanded={selectedOpen}
        onClick={() => setSelectedOpen(true)}
      >
        <span>已选 {Math.max(0, draft.length - Number(pendingArrival))} 人</span>
        <Icon name={selectedOpen ? 'down' : 'up'} size="sm" />
      </button>
      <div className="student-picker-footer-actions">
        <Button variant="soft" onClick={() => exit(onBack)}>取消</Button>
        <Button ref={confirmButton} onClick={handleConfirm}>确定</Button>
      </div>
    </div>}
  >
    <div className="teacher-picker-content">
      <AppSearch label="搜索老师" placeholder="搜索老师姓名" preview={preview} getReturnFocus={multiple ? getReturnFocus : undefined} onAfterClose={multiple ? playArrival : undefined}>
        {(query, close, setQuery) => {
          if (!query) return <SearchHistoryPanel history={history} onSelectQuery={setQuery} onRemove={remove} onClear={clear} />;
          const matched = allTeachers.filter(teacher => teacher.name.toLowerCase().includes(query.toLowerCase()));
          return <>
            <PersonAvailabilityTime availability={availability} />
            {matched.length ? teacherRows(matched, teacher => {
              record(teacher.name);
              if (multiple && draft.includes(teacher.id)) {
                pickTeacher(teacher.id);
                return;
              }
              if (multiple) {
                if (path && teacher.organizationPath) setPath([school, ...teacher.organizationPath]);
                locate(teacher.id);
              }
              close();
              pickTeacher(teacher.id);
            }, true) : <div className="app-search-empty" role="status"><EmptyStateIllustration />未找到匹配的老师</div>}
          </>;
        }}
      </AppSearch>
      {!path && <CellGroup variant="block">
        <Cell label="组织架构" leading={organizationIcon} arrow onClick={() => setPath([school])} />
      </CellGroup>}

      {path && !!current?.children?.length && <CellGroup variant="block" label={path.length === 1 ? '校区' : '部门'}>
        {current.children.map(child => <Cell
          key={child.id}
          label={child.label}
          leading={organizationIcon}
          value={`${getOrganizationTeachers(child).length} 人`}
          arrow
          onClick={() => setPath([...path, child])}
        />)}
      </CellGroup>}

      {!!visibleTeachers.length && teacherRows(visibleTeachers, teacher => pickTeacher(teacher.id))}

      {!current?.children?.length && !visibleTeachers.length &&
        <div className="app-search-empty">
          <EmptyStateIllustration />
          <div role="status">{current ? '该组织暂无部门或老师' : '暂无老师'}</div>
          {current && <Button className="teacher-picker-empty-back" variant="text" size="sm" onClick={goUpOrganization}>上一级</Button>}
        </div>}
    </div>
    {multiple && <BottomSheet
      open={selectedOpen}
      onOpenChange={setSelectedOpen}
      title={`已选老师（${selectedTeachers.length} 人）`}
      finalFocus={draft.length ? selectedButton : confirmButton}
    >
      <div className="student-picker-selected-list">
        <CellGroup variant="block" label="已选老师列表">
          {selectedTeachers.map(teacher => <PersonPickerRow
            key={teacher.id}
            name={teacher.name}
            identity={teacher.id}
            photo={teacher.avatar}
            availability={availability}
            selected={false}
            onSelect={() => removeTeacher(teacher.id)}
            trailing={<button
              type="button"
              className="student-picker-remove-btn touch-target"
              aria-label={`移除 ${teacher.name}`}
              onClick={() => removeTeacher(teacher.id)}
            ><Icon name="close-circle-fill" size="md" /></button>}
          />)}
        </CellGroup>
      </div>
    </BottomSheet>}
  </AppPage>;
}
