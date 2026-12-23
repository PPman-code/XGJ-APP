import { useEffect, useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { EmptyState } from '../../../components/ui/EmptyState';
import { FilterSheet } from '../../../components/ui/FilterPage';
import { FilterSectionCollapse } from '../../../components/ui/FilterSection';
import { Icon } from '../../../components/ui/Icon';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { AppPage } from './AppPage';
import { AppSearch } from './AppSearch';
import { PersonPickerRow } from './PersonPickerRow';
import { PersonAvailabilityTime, PersonPickerTitle, type PersonPickerAvailability } from './PersonPickerAvailability';
import { SearchHistoryPanel } from './SearchHistoryPanel';
import { SlidePageStack } from './SlidePageStack';
import { useSearchHistory } from './useSearchHistory';
import { usePersonPickerLocation } from './usePersonPickerLocation';
import { useSlidePageExit } from './useSlidePageExit';
import { getOrganizationTeacherCount, getOrganizationTeachers, type TeacherOrganization, type TeacherPickerOption } from './teacher-organization';
import { teacherPickerRoles } from './teacher-picker-roles';
import {
  TEACHER_GRADE_OPTIONS, TEACHER_SUBJECT_OPTIONS, emptyTeacherFilter, hasTeacherFilter, matchesTeacherFilter,
  type TeacherFilter,
} from './teacher-picker-filters';
import './teacher-picker.css';

type TeacherListOption = TeacherPickerOption & { organizationPath?: readonly TeacherOrganization[] };

/** 提交给调用方的角色表：老师 id → 角色名。没定角色的人不会出现在这里。 */
export type TeacherRoleMap = Record<string, string>;

/** 「暂不设置角色」这一项的内部取值：它不是角色，只是用来表达「先不定」。 */
const skipRoleValue = '__skip__';

/** 没问过就是「选择角色」；明确选了「暂不设置」也说实话；设过就显示角色名。 */
function roleLabel(role: string | undefined) {
  if (role === undefined) return '选择角色';
  return role || '暂不设置角色';
}

export function TeacherPickerPage({ school, availability, showTimeHint, selectedIds, multiple = false, withRoles = true, secondaryLabel = '取消', onSecondary, preview, onConfirm, onBack }: {
  school: TeacherOrganization;
  availability?: PersonPickerAvailability;
  showTimeHint?: boolean;
  selectedIds: string[];
  multiple?: boolean;
  /** 多选时是否给每位老师定个角色（主讲/助教…）。查老师忙闲这类场景不需要，关掉。 */
  withRoles?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  preview: boolean;
  /** 角色表只有真的定了角色才有内容：`{ 老师 id: '主讲' }`。没定 / 暂不设置都不出现。 */
  onConfirm: (ids: string[], roles: TeacherRoleMap) => void;
  onBack: () => void;
}) {
  const [draft, setDraft] = useState(selectedIds);
  const [selectedOpen, setSelectedOpen] = useState(false);
  const selectedButton = useRef<HTMLButtonElement>(null);
  const { row, targetId, targetTick, pendingArrival, locate, getReturnFocus, playArrival } = usePersonPickerLocation(selectedButton);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const [path, setPath] = useState<TeacherOrganization[] | null>(null);
  const allTeachers = getOrganizationTeachers(school);
  const selectedTeachers = allTeachers.filter(teacher => draft.includes(teacher.id))
    .sort((a, b) => Number(Boolean(b.avatar)) - Number(Boolean(a.avatar)));
  const { history, record, remove, clear } = useSearchHistory();
  const { exiting: wholeExiting, exit: exitAll, complete: completeAll } = useSlidePageExit();
  const { exiting: topExiting, exit: exitTop, complete: completeTop } = useSlidePageExit();
  // 多选时每位老师的角色：id → 角色。没有这个 key 就是还没问过；空字符串是「暂不设置」。
  const [roles, setRoles] = useState<Record<string, string>>({});
  const [rolePicker, setRolePicker] = useState<TeacherListOption | null>(null);
  // 科目 / 年级筛选：已应用的与弹层里的草稿分开，点「重置」只清草稿，取消不影响列表。
  const [filter, setFilter] = useState<TeacherFilter>(emptyTeacherFilter);
  const [draftFilter, setDraftFilter] = useState<TeacherFilter>(emptyTeacherFilter);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterButton = useRef<HTMLButtonElement>(null);
  const filtered = hasTeacherFilter(filter);
  // 从搜索页点进来时，头像是等搜索页收完再飞的，别在搜索面板底下就起飞。
  const flightOnClose = useRef(false);
  useEffect(() => {
    // 直接在列表里点选时不经过搜索页，飞行动画在这里自己收尾。
    if (!multiple || !targetTick || flightOnClose.current) return;
    playArrival({ delay: 90, duration: 420 });
  }, [targetTick, multiple, playArrival]);

  /** 从已选弹窗里点「确定」时，等弹窗收完再让页面滑出去，两段动画不叠在一起。 */
  const confirmAfterSheetClose = useRef(false);

  const organizationIcon = <span className="student-picker-avatar teacher-picker-organization-icon">
    <Icon name="organization-chart" />
  </span>;
  const campusIcon = <span className="student-picker-avatar teacher-picker-organization-icon">
    <Icon name="organization-campus" />
  </span>;

  /** 组织架构的路径条：从学校一级一级到当前这一层，点前面任意一层直接跳回去。 */
  const breadcrumbRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // 层级变深时把最后一段滚进视野，路径长了也不会看不到自己现在在哪。
    const list = breadcrumbRef.current;
    if (list) list.scrollLeft = list.scrollWidth;
  }, [path?.length]);

  function goUpOrganization() {
    setPath(previous => previous && previous.length > 1 ? previous.slice(0, -1) : null);
  }

  function openRolePicker(teacher: TeacherListOption) {
    setRolePicker(teacher);
  }

  function pickTeacher(teacher: TeacherListOption) {
    if (!multiple) {
      // 单选完就退出这一页，让页面从右侧滑回去而不是直接消失。
      submit([teacher.id]);
      return;
    }
    // 已选的人再点一下就是取消。
    if (draft.includes(teacher.id)) {
      removeTeacher(teacher.id);
      return;
    }
    // 多选一律直接进「已选」，不再一个人一个人问角色；角色留到点「确定」时在已选里设。
    setDraft(ids => [...ids, teacher.id]);
    locate(teacher.id);
  }

  function chooseRole(value: string) {
    const teacher = rolePicker;
    if (!teacher) return;
    // 选「暂不设置角色」是明确表态：记一个空字符串，别再当成「还没问过」。
    const next = value === skipRoleValue ? '' : value;
    setRoles(previous => ({ ...previous, [teacher.id]: next }));
    if (!draft.includes(teacher.id)) {
      setDraft(ids => [...ids, teacher.id]);
      locate(teacher.id);
    }
    setRolePicker(null);
  }

  function handleConfirm() {
    // 多选要分工：还有人没定角色就先弹已选，让他在那儿一次设完，弹窗里再点确定才提交。
    if (multiple && withRoles && draft.length > 0 && draft.some(id => roles[id] === undefined)) {
      setSelectedOpen(true);
      return;
    }
    submit(draft);
  }

  function confirmFromSelectedSheet() {
    confirmAfterSheetClose.current = true;
    setSelectedOpen(false);
  }

  function removeTeacher(id: string) {
    const remaining = draft.filter(item => item !== id);
    setDraft(remaining);
    setRoles(previous => {
      if (!(id in previous)) return previous;
      const next = { ...previous };
      delete next[id];
      return next;
    });
    if (remaining.length === 0) setSelectedOpen(false);
  }

  /** 把当前角色定稿成调用方能直接用的表：只留真定了角色的人，`''`（暂不设置）不占位。 */
  function rolesFor(ids: string[]) {
    const picked: TeacherRoleMap = {};
    if (!withRoles) return picked;
    for (const id of ids) {
      const role = roles[id];
      if (role) picked[id] = role;
    }
    return picked;
  }

  function submit(ids: string[]) {
    exitAll(() => onConfirm(ids, rolesFor(ids)));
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

  function renderLayer(levelPath: TeacherOrganization[] | null, isTop: boolean) {
    const levelCurrent = levelPath?.[levelPath.length - 1];
    const levelTeachers = (levelCurrent ? levelCurrent.teachers ?? [] : allTeachers)
      .filter(teacher => matchesTeacherFilter(teacher, filter));
    const layerKey = levelPath?.map(node => node.id).join('/') ?? 'root';

    return <AppPage
      key={layerKey}
      title="选择老师"
      navTitle={<PersonPickerTitle title={levelPath?.length === 1 ? '选择校区' : levelCurrent?.label ?? '选择老师'} availability={availability} showTimeHint={showTimeHint} />}
      className="student-picker-page"
      enterFromRight={Boolean(levelPath)}
      enterFromBottom={!levelPath}
      exiting={Boolean(levelPath) && isTop && topExiting}
      onExitComplete={levelPath && isTop ? completeTop : undefined}
      preview={preview}
      backIcon={levelPath ? 'left' : 'close'}
      backLabel={levelPath ? '返回' : '关闭'}
      onBack={() => {
        if (levelPath) {
          exitTop(goUpOrganization);
        } else {
          exitAll(onBack);
        }
      }}
      scrollKey={levelPath ? layerKey : 'all-teachers'}
      footer={multiple ? <div className="student-picker-footer product-footer product-footer--row">
        <button
          ref={isTop ? selectedButton : undefined}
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
          <Button variant="soft" onClick={() => exitAll(onSecondary ?? onBack)}>{secondaryLabel}</Button>
          <Button ref={isTop ? confirmButton : undefined} onClick={handleConfirm}>确定</Button>
        </div>
      </div> : (
        // 单选同样要一层安全区衬底，和学员选择页保持一致：不然 home 条下面是灰色 page 底。
        <div className="person-picker-safe-area" aria-hidden="true" />
      )}
    >
      <div className="teacher-picker-content">
        <AppSearch label="搜索老师" placeholder="搜索老师姓名" preview={preview} getReturnFocus={multiple ? getReturnFocus : undefined}
          // 搜索框右边挂筛选入口：科目 / 年级两个维度，在弹层里当场选，选中即收窄列表。
          actions={<button
            ref={isTop ? filterButton : undefined}
            type="button"
            className="sheet-filter-trigger touch-target"
            data-active={filtered || undefined}
            aria-label="筛选老师"
            aria-haspopup="dialog"
            aria-expanded={filterOpen}
            onClick={() => {
              setDraftFilter(filter);
              setFilterOpen(true);
            }}
          >
            <Icon name="list-filter" size="base" />
          </button>}
          onAfterClose={multiple ? () => {
            flightOnClose.current = false;
            playArrival({ delay: 90, duration: 420 });
          } : undefined}>
          {(query, close, setQuery) => {
            if (!query) return <SearchHistoryPanel history={history} onSelectQuery={setQuery} onRemove={remove} onClear={clear} />;
            const matched = allTeachers
              .filter(teacher => matchesTeacherFilter(teacher, filter))
              .filter(teacher => teacher.name.toLowerCase().includes(query.toLowerCase()));
            return <>
              <PersonAvailabilityTime availability={availability} />
              {matched.length ? teacherRows(matched, teacher => {
                record(teacher.name);
                if (multiple) {
                  // 搜索结果里点一下也是直接进「已选」，角色留到确认那一步。
                  if (draft.includes(teacher.id)) {
                    // 在搜索页里取消已选：留在搜索页继续挑，不关。
                    removeTeacher(teacher.id);
                    return;
                  }
                  if (levelPath && teacher.organizationPath) setPath([school, ...teacher.organizationPath]);
                  // 先定位（搜索页收完头像从这一行起飞），飞行等 onAfterClose 再起。
                  flightOnClose.current = true;
                  setDraft(ids => [...ids, teacher.id]);
                  locate(teacher.id);
                  close();
                  return;
                }
                close();
                pickTeacher(teacher);
              }, true) : <EmptyState className="app-search-empty" message="未找到匹配的老师" />}
            </>;
          }}
        </AppSearch>

        {/* 组织架构的路径条：样式和下面的「共 N 人」一致，一行小字，点前面任意一层直接跳回去。 */}
        {levelPath && <nav className="teacher-picker-breadcrumb" aria-label="组织路径">
          <ol ref={isTop ? breadcrumbRef : undefined}>
            {levelPath.map((node, index) => {
              const last = index === levelPath.length - 1;
              return <li key={node.id}>
                {index > 0 && <span className="teacher-picker-breadcrumb-sep" aria-hidden="true">›</span>}
                {last
                  ? <span className="teacher-picker-breadcrumb-current" aria-current="page">{node.label}</span>
                  : <button type="button" className="teacher-picker-breadcrumb-link" onClick={() => exitTop(() => setPath(levelPath.slice(0, index + 1)))}>{node.label}</button>}
              </li>;
            })}
          </ol>
        </nav>}

        {!levelPath && <CellGroup variant="block">
          <Cell label="组织架构" leading={organizationIcon} arrow onClick={() => setPath([school])} />
        </CellGroup>}

        {levelPath && !!levelCurrent?.children?.length && <CellGroup variant="block" label={levelPath.length === 1 ? '校区' : '部门'}>
          {levelCurrent.children.map(child => <Cell
            key={child.id}
            label={child.label}
            leading={levelPath.length === 1 ? campusIcon : organizationIcon}
            // 数的是这个架构下的所有人，含各级下级架构。
            value={`${getOrganizationTeacherCount(child)} 人`}
            arrow
            onClick={() => setPath([...levelPath, child])}
          />)}
        </CellGroup>}

        {!!levelTeachers.length && <div className="teacher-picker-count">共 {levelTeachers.length} 人</div>}

        {!!levelTeachers.length && teacherRows(levelTeachers, teacher => pickTeacher(teacher))}

        {!levelCurrent?.children?.length && !levelTeachers.length &&
          <EmptyState className="app-search-empty"
            message={filtered ? '没有符合筛选条件的老师' : levelCurrent ? '该组织暂无部门或老师' : '暂无老师'}
            action={filtered
              ? <Button className="teacher-picker-empty-back" variant="text" size="sm" onClick={() => setFilter(emptyTeacherFilter)}>清空筛选</Button>
              : levelCurrent && <Button className="teacher-picker-empty-back" variant="text" size="sm" onClick={() => exitTop(goUpOrganization)}>上一级</Button>} />}
      </div>
    </AppPage>;
  }

  const layers = [
    renderLayer(null, !path),
    ...(path ?? []).map((_, index) => renderLayer(path!.slice(0, index + 1), index === path!.length - 1)),
  ];

  return <>
    <div
      className="teacher-picker-stack"
      data-exiting={wholeExiting || undefined}
      onAnimationEnd={wholeExiting ? event => {
        if (event.target !== event.currentTarget || event.animationName !== 'app-page-exit-to-bottom') return;
        completeAll();
      } : undefined}
    >
      <SlidePageStack pages={layers} />
    </div>
    {/* 简单筛选：只有科目、年级两组，就地切标签就能定，不用整屏页。
        两组都可展开收起，默认摊开——两行标签看全了才知道有哪些条件。
        草稿在这里改，点「确定」才写回列表；「重置」只清草稿。 */}
    <FilterSheet
      open={filterOpen}
      onOpenChange={setFilterOpen}
      title="筛选老师"
      finalFocus={filterButton}
      onReset={() => setDraftFilter(emptyTeacherFilter)}
      onConfirm={() => {
        setFilter(hasTeacherFilter(draftFilter) ? draftFilter : emptyTeacherFilter);
        setFilterOpen(false);
      }}
    >
      <div className="sheet-filter-plain">
        <FilterSectionCollapse
          label="科目"
          defaultOpen
          options={['全部', ...TEACHER_SUBJECT_OPTIONS].map(value => ({ value, label: value }))}
          value={draftFilter.subjects.length ? draftFilter.subjects : ['全部']}
          onToggle={value => setDraftFilter(current => ({
            ...current,
            subjects: value === '全部' ? [] : current.subjects.includes(value)
              ? current.subjects.filter(item => item !== value)
              : [...current.subjects, value],
          }))}
        />
        <FilterSectionCollapse
          label="年级"
          defaultOpen
          options={['全部', ...TEACHER_GRADE_OPTIONS].map(value => ({ value, label: value }))}
          value={draftFilter.grades.length ? draftFilter.grades : ['全部']}
          onToggle={value => setDraftFilter(current => ({
            ...current,
            grades: value === '全部' ? [] : current.grades.includes(value)
              ? current.grades.filter(item => item !== value)
              : [...current.grades, value],
          }))}
        />
      </div>
    </FilterSheet>
    {multiple && <BottomSheet
      open={selectedOpen}
      onOpenChange={setSelectedOpen}
      onOpenChangeComplete={open => {
        // 从弹窗里点的确定：等它彻底收完再让页面滑出去，两段动画不叠。
        if (open || !confirmAfterSheetClose.current) return;
        confirmAfterSheetClose.current = false;
        submit(draft);
      }}
      title={`已选老师（${selectedTeachers.length} 人）`}
      description={withRoles ? '为老师设置角色，也可以不设置' : undefined}
      descriptionPlacement="under-title"
      finalFocus={draft.length ? selectedButton : confirmButton}
      footer={withRoles ? <div className="product-footer-actions product-footer-actions--single">
        <Button onClick={confirmFromSelectedSheet}>确定</Button>
      </div> : undefined}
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
            trailing={<div className="teacher-picker-row-actions">
              {withRoles && <button
                type="button"
                className="teacher-picker-role"
                data-empty={roles[teacher.id] ? undefined : 'true'}
                aria-label={`${teacher.name}的角色：${roleLabel(roles[teacher.id])}，点击设置`}
                onClick={() => openRolePicker(teacher)}
              >
                <span>{roleLabel(roles[teacher.id])}</span>
                <Icon name="down" size="xs" />
              </button>}
              <button
                type="button"
                className="student-picker-remove-btn touch-target"
                aria-label={`移除 ${teacher.name}`}
                onClick={() => removeTeacher(teacher.id)}
              ><Icon name="close-circle-fill" size="md" /></button>
            </div>}
          />)}
        </CellGroup>
      </div>
    </BottomSheet>}
    {multiple && withRoles && <BottomSheet
      open={rolePicker !== null}
      onOpenChange={open => { if (!open) setRolePicker(null); }}
      title={rolePicker?.name ?? '选择角色'}
      description="为老师设置角色，也可以不设置"
      descriptionPlacement="under-title"
      stacked={selectedOpen}
      // 角色弹层只从「已选」里打开，收完把焦点还给那一行的角色按钮（BottomSheet 默认回到 trigger）。
      finalFocus={undefined}
    >
      <SheetSelectionList
        label="老师角色"
        options={[
          { value: skipRoleValue, label: '暂不设置角色' },
          ...teacherPickerRoles.map(role => ({ value: role, label: role })),
        ]}
        // 没定过角色就不预选任何一项，让人自己挑。
        value={rolePicker ? roles[rolePicker.id] ?? '' : ''}
        onChange={chooseRole}
        // 再点一次已选项不会触发 onChange，用它当「保持当前值并收起」。
        onReselect={value => chooseRole(value)}
      />
    </BottomSheet>}
  </>;
}
