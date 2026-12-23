import { useId, useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { CellGroup } from '../../../components/ui/Cell';
import { EmptyState } from '../../../components/ui/EmptyState';
import { FilterPage } from '../../../components/ui/FilterPage';
import { FilterSection, FilterSectionCollapse, FilterSectionRow, FilterSectionRows } from '../../../components/ui/FilterSection';
import { Icon } from '../../../components/ui/Icon';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { AppPage } from './AppPage';
import { AppSearch } from './AppSearch';
import { CampusPickerSheet, type CampusOption } from './CampusPickerSheet';
import { TeacherPickerPage } from './TeacherPickerPage';
import { getOrganizationTeachers, type TeacherOrganization } from './teacher-organization';
import { demoTeacherSchool } from '../../../mocks/teacher-organization';
import { ClassDetailLines } from './ClassDetailLines';
import { CLASS_FORMS, CLASS_TYPES, classCourseAttrs, type ClassChoiceOption, type ClassForm, type ClassType } from './class-choice-model';
import {
  COURSE_FILTER_GROUPS, hasCourseFilter, matchesCourseFilter,
  type CourseFilterKey, type CourseFilterState,
} from './course-choice-model';
import { useSlidePageExit } from './useSlidePageExit';
import './student-picker.css';
import './class-picker.css';

export type { ClassChoiceOption, ClassForm, ClassType } from './class-choice-model';

function campusText(item: ClassChoiceOption) {
  return item.campusLabel ?? item.campus ?? '';
}

function teacherText(item: ClassChoiceOption) {
  return item.teacher ?? '';
}

/**
 * 筛选行尾怎么念老师：一位就报名字，多位只报第一位 + 「等 N 位」。
 * 筛五六个老师时把名字全铺在右端会挤成两行，反而看不出选了几个。
 */
function teacherSummary(names: readonly string[]) {
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  return `${names[0]} 等 ${names.length} 位`;
}

/**
 * 班级选择列表的一行：班级名 + 右端一个勾，下面两行是老师·校区、课程·容量。
 * 明细的排布和排课表单里的班级卡片共用 `ClassDetailLines`。
 */
function ClassPickerRow({ item, selected, onSelect }: {
  item: ClassChoiceOption;
  selected: boolean;
  onSelect: () => void;
}) {
  // 用 useId 生成 id：班级名里带空格和「·」，拿去拼 id 会被 aria-labelledby 拆成几段。
  const rowId = useId();
  const titleId = `${rowId}-title`;
  const metaId = `${rowId}-meta`;
  return <button
    type="button"
    className="class-picker-row"
    role="radio"
    aria-checked={selected}
    aria-labelledby={titleId}
    // 标题作为可访问名，读屏再顺着读到老师、校区、课程和容量。
    aria-describedby={metaId}
    onClick={onSelect}
  >
    <span className="class-picker-row-head">
      <span className="class-picker-row-title" id={titleId}>{item.title}</span>
      {/* 勾和其它单选一样落在标题那一行的右端，未选中时留白占位，宽度不跳。 */}
      <span className="class-picker-row-check" aria-hidden="true">
        {selected && <Icon name="check" size="md" />}
      </span>
    </span>
    <span className="class-picker-row-detail" id={metaId}>
      <ClassDetailLines
        teacher={teacherText(item)}
        campus={campusText(item)}
        course={item.course}
        enrolled={item.students?.enrolled}
        capacity={item.students?.capacity}
      />
    </span>
  </button>;
}

/**
 * 业务组件：选择班级（页面承载）。班级不依赖先选课程，列表直接给全部班级，选中后由调用方回填课程。
 * 上方常驻搜索行（右侧是筛选入口），下面一行是校区、课程两个可切换筛选。
 * 「筛选」里先是班级自己的两件事（类型、是否含结业班），再把课程的六维一并收进来——
 * 现在主流程是「先挑班级」，站在班级列表上还得能按年份期段年级这些课程维度收窄。
 */
export function ClassPickerPage({
  title = '选择班级',
  classes,
  value = '',
  campuses,
  initialCampus,
  initialCourse,
  teacherSchool,
  onSelect,
  onBack,
  preview = false,
}: {
  title?: string;
  classes: readonly ClassChoiceOption[];
  value?: string;
  /** 校区筛选项；不给就从班级数据里自己汇总。 */
  campuses?: readonly CampusOption[];
  /** 初始校区（如临时调课带入当前班级所在校区），可在筛选条里切换。 */
  initialCampus?: string;
  /** 初始课程（如临时调课带入当前班级的课程），可在筛选条里切换。 */
  initialCourse?: string;
  /** 老师的组织架构：筛选里的「任课老师」用它开「选择老师」页；不给就用全校那份演示架构。 */
  teacherSchool?: TeacherOrganization;
  onSelect: (title: string) => void;
  onBack: () => void;
  preview?: boolean;
}) {
  // 已应用的筛选与筛选弹层里的草稿分开，弹层取消时不影响列表。
  // 班级类型是多选，空数组表示「全部」；「全部」与具体类型互斥，选中它等于清空其余选项。
  // 校区、课程两个筛选直接放在筛选条上，切换即筛选列表。
  const [campus, setCampus] = useState(initialCampus ?? 'all');
  const [campusOpen, setCampusOpen] = useState(false);
  const [course, setCourse] = useState(initialCourse ?? 'all');
  const [courseOpen, setCourseOpen] = useState(false);
  const [includeGraduated, setIncludeGraduated] = useState(false);
  const [types, setTypes] = useState<ClassType[]>([]);
  // 授课形式只选一种，空串表示「全部」。
  const [form, setForm] = useState<ClassForm | ''>('');
  // 任课老师可多选，空数组表示「全部老师」。
  const [teachers, setTeachers] = useState<string[]>([]);
  // 班级挂在课程下面，课程的六个维度就是班级的六个维度，跟着班级一起筛。
  const [courseFilter, setCourseFilter] = useState<CourseFilterState>({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftGraduated, setDraftGraduated] = useState(false);
  const [draftTypes, setDraftTypes] = useState<ClassType[]>([]);
  const [draftForm, setDraftForm] = useState<ClassForm | ''>('');
  const [draftTeachers, setDraftTeachers] = useState<string[]>([]);
  const [draftCourseFilter, setDraftCourseFilter] = useState<CourseFilterState>({});
  // 任课老师走专门的选择老师页（和排课表单、查忙闲同一个），它自己管草稿，
  // 点「确定」才把老师写回筛选草稿；所以这里只需要一个开关。
  const [teacherOpen, setTeacherOpen] = useState(false);
  // 课程维度的每一组各自收起：自定义字段的选项多少不定，铺开会让弹层很长。
  const [openCourseGroups, setOpenCourseGroups] = useState<CourseFilterKey[]>([]);
  const filterButton = useRef<HTMLButtonElement>(null);
  const campusButton = useRef<HTMLButtonElement>(null);
  const courseButton = useRef<HTMLButtonElement>(null);
  // 选完老师回来，焦点要落回筛选页里「任课老师」那一行。
  const teacherRow = useRef<HTMLButtonElement>(null);
  const { exiting, exit, complete } = useSlidePageExit();

  const campusOptions: CampusOption[] = [
    { id: 'all', label: '全部校区' },
    ...(campuses ?? [...new Map(
      classes
        .map(item => [item.campus ?? '', { id: item.campus ?? '', label: campusText(item) }] as const)
        .filter(([id]) => id),
    ).values()]),
  ];
  const campusLabel = campusOptions.find(item => item.id === campus)?.label ?? campus ?? '全部校区';
  const courseOptions = [
    { value: 'all', label: '全部课程' },
    ...[...new Set(classes.map(item => item.course).filter((name): name is string => Boolean(name)))].map(name => ({ value: name, label: name })),
  ];
  const courseLabel = courseOptions.find(item => item.value === course)?.label ?? course ?? '全部课程';

  // 任课老师走「选择老师」整屏页，那一页按老师 id 说话，而班级上存的是姓名，两头换一下。
  // 名单就用全校组织架构（和排课表单、查忙闲同一个），不另造一份——同一个「选择老师」，
  // 无论在哪儿点开看到的都该是同一批人。
  const teacherOrg: TeacherOrganization = teacherSchool ?? demoTeacherSchool;
  const teacherDirectory = getOrganizationTeachers(teacherOrg);
  const teacherIdOf = (name: string) => teacherDirectory.find(item => item.name === name)?.id ?? name;
  const teacherNameOf = (id: string) => teacherDirectory.find(item => item.id === id)?.name ?? id;

  const filtered = includeGraduated || types.length > 0 || Boolean(form) || teachers.length > 0
    || campus !== 'all' || course !== 'all' || hasCourseFilter(courseFilter);
  const visible = classes.filter(item => (includeGraduated || !item.graduated)
    && (campus === 'all' || item.campus === campus)
    && (course === 'all' || item.course === course)
    && (types.length === 0 || types.includes(item.type ?? '常规班级'))
    && (!form || item.form === form)
    // 老师是多选：命中其中任意一位就算这条班级留下来。
    && (teachers.length === 0 || teachers.includes(teacherText(item)))
    // 课程那六维取交集：班级名里看不出年份期段，按「2026 秋」这类条件缩小范围最省事。
    && matchesCourseFilter(classCourseAttrs(item), courseFilter));

  const filterClasses = (keyword: string) => {
    const normalized = keyword.trim().toLowerCase();
    return normalized
      ? visible.filter(item => `${item.title}${item.course ?? ''}${teacherText(item)}`.toLowerCase().includes(normalized))
      : visible;
  };

  function openFilter() {
    setDraftGraduated(includeGraduated);
    setDraftTypes([...types]);
    setDraftForm(form);
    setDraftTeachers([...teachers]);
    setDraftCourseFilter(courseFilter);
    // 已经按某一维筛过的话，一进来就把那一维摊开，省得还要摸一下才知道条件藏在哪。
    setOpenCourseGroups(COURSE_FILTER_GROUPS.filter(group => (courseFilter[group.key]?.length ?? 0) > 0).map(group => group.key));
    setFilterOpen(true);
  }

  function toggleDraftType(option: ClassType) {
    setDraftTypes(current => (current.includes(option)
      ? current.filter(item => item !== option)
      : CLASS_TYPES.filter(item => item === option || current.includes(item))));
  }

  // 课程六维同样是「同一维里或不选、不同维之间且」，空数组就是这一维不限。
  function toggleDraftCourse(key: CourseFilterKey, value: string) {
    setDraftCourseFilter(current => {
      const picked = current[key] ?? [];
      return { ...current, [key]: picked.includes(value) ? picked.filter(item => item !== value) : [...picked, value] };
    });
  }

  function toggleCourseGroup(key: CourseFilterKey) {
    setOpenCourseGroups(current => (current.includes(key)
      ? current.filter(item => item !== key)
      : [...current, key]));
  }

  function resetFilters() {
    setCampus('all');
    setCourse('all');
    setIncludeGraduated(false);
    setTypes([]);
    setForm('');
    setTeachers([]);
    setCourseFilter({});
  }

  // 选中就退出这一页，让页面从右侧滑回去而不是直接消失。
  const pick = (next: string) => exit(() => onSelect(next));

  return <AppPage
    title={title}
    preview={preview}
    className="class-picker-page"
    enterFromBottom
    exiting={exiting}
    onExitComplete={complete}
    backIcon="close"
    backLabel="关闭"
    onBack={() => exit(onBack)}
  >
    <AppSearch
      label="搜索班级"
      placeholder="输入班级名称"
      preview={preview}
      actions={<button
        ref={filterButton}
        type="button"
        className="sheet-filter-trigger"
        data-active={filtered || undefined}
        aria-label="筛选班级"
        aria-haspopup="dialog"
        aria-expanded={filterOpen}
        onClick={openFilter}
      ><Icon name="list-filter" size="base" /></button>}
    >
      {(searchQuery, close) => {
        const trimmed = searchQuery.trim();
        if (!trimmed) return null;
        const results = filterClasses(trimmed);
        return results.length ? (
          <CellGroup variant="block">
            <div className="class-picker-list" role="radiogroup" aria-label="搜索结果">
              {results.map(item => (
                <ClassPickerRow
                  key={item.title}
                  item={item}
                  selected={item.title === value}
                  onSelect={() => { close(); pick(item.title); }}
                />
              ))}
            </div>
          </CellGroup>
        ) : (
          <EmptyState className="app-search-empty" message="没有匹配的班级" />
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
        <button
          ref={courseButton}
          type="button"
          className="student-picker-filter-btn"
          data-active={course !== 'all' ? 'true' : undefined}
          aria-haspopup="dialog"
          aria-expanded={courseOpen}
          onClick={() => setCourseOpen(true)}
        >
          <span>{courseLabel}</span>
          <Icon name="down" size="sm" />
        </button>
      </div>
      <span className="student-picker-count">共 {visible.length} 个</span>
    </div>

    {visible.length ? <CellGroup variant="block">
      <div className="class-picker-list" role="radiogroup" aria-label={title}>
        {visible.map(item => <ClassPickerRow
          key={item.title}
          item={item}
          selected={item.title === value}
          onSelect={() => pick(item.title)}
        />)}
      </div>
    </CellGroup> : <EmptyState className="class-picker-empty" message={filtered ? '没有符合筛选条件的班级' : '暂无班级'}
      action={filtered && <Button variant="soft" onClick={resetFilters}>重置筛选</Button>} />}

    <CampusPickerSheet
      stacked
      open={campusOpen}
      onOpenChange={setCampusOpen}
      currentCampus={campus}
      options={campusOptions}
      onSelect={next => { setCampus(next); setCampusOpen(false); }}
      preview={preview}
      finalFocus={campusButton}
    />
    <BottomSheet stacked open={courseOpen} onOpenChange={setCourseOpen} title="选择课程" finalFocus={courseButton}>
      <SheetSelectionList label="课程" options={courseOptions} value={course}
        onChange={next => { setCourse(next); setCourseOpen(false); }}
        onReselect={() => setCourseOpen(false)} />
    </BottomSheet>

    <FilterPage
      stacked
      open={filterOpen}
      onOpenChange={setFilterOpen}
      title="筛选班级"
      preview={preview}
      finalFocus={filterButton}
      // 重置只清草稿；确定才落到列表上。展开状态跟着草稿一起收回去——已经没条件了，没必要还摊着。
      onReset={() => {
        setDraftGraduated(false);
        setDraftTypes([]);
        setDraftForm('');
        setDraftTeachers([]);
        setDraftCourseFilter({});
        setOpenCourseGroups([]);
      }}
      onConfirm={() => {
        setIncludeGraduated(draftGraduated);
        setTypes([...draftTypes]);
        setForm(draftForm);
        setTeachers([...draftTeachers]);
        setCourseFilter(draftCourseFilter);
        setFilterOpen(false);
      }}
    >
      <div className="sheet-filter-panel">
        {/* 和课表的筛选同一套模板：线框卡把条件分成两堆，
            上面是班级自己的基础条件，下面是课程的六维。 */}
        <FilterSection title="基础">
          {/* 下拉选择类：任课老师可多选，点多选这一行开「选择老师」整屏页（和排课表单、查忙闲同一个）。
              行尾不铺开念名字，只报「第一位 等 N 位」。
              这一行自己带 16px 内边距，所以放在 card-body 外面，不然会和 body 的 16px 叠成 32px。 */}
          <FilterSectionRows label="任课老师">
            <FilterSectionRow
              label="任课老师"
              summary={teacherSummary(draftTeachers)}
              placeholder="全部老师"
              rowRef={teacherRow}
              onClick={() => setTeacherOpen(true)}
            />
          </FilterSectionRows>
          <div className="sheet-filter-card-body">
            {/* 两组都用「排课方式」那套标签规格；班级类型可多选，「全部」= 一个都不选。 */}
            <p className="sheet-filter-label">班级状态</p>
            <div className="sheet-filter-chips" data-columns="2" role="group" aria-label="班级状态">
              {[false, true].map(graduated => (
                <Button
                  key={String(graduated)}
                  className="sheet-choice-option"
                  variant="soft"
                  aria-pressed={draftGraduated === graduated}
                  onClick={() => setDraftGraduated(graduated)}
                >
                  {graduated ? '含结业班级' : '不含结业班级'}
                </Button>
              ))}
            </div>
            <p className="sheet-filter-label">班级类型</p>
            {/* 班级类型的标签都是四个字，四列太窄会折成两行；改成一行两个，文字不再折行。 */}
            <div className="sheet-filter-chips" data-columns="2" role="group" aria-label="班级类型">
              <Button
                className="sheet-choice-option"
                variant="soft"
                aria-pressed={draftTypes.length === 0}
                onClick={() => setDraftTypes([])}
              >全部</Button>
              {CLASS_TYPES.map(option => (
                <Button
                  key={option}
                  className="sheet-choice-option"
                  variant="soft"
                  aria-pressed={draftTypes.includes(option)}
                  onClick={() => toggleDraftType(option)}
                >
                  {option}
                </Button>
              ))}
            </div>
            {/* 授课形式：按几个人一起上课分。和上面的班级类型不是一回事，单选。 */}
            <p className="sheet-filter-label">授课形式</p>
            <div className="sheet-filter-chips" data-columns="4" role="group" aria-label="授课形式">
              <Button
                className="sheet-choice-option"
                variant="soft"
                aria-pressed={draftForm === ''}
                onClick={() => setDraftForm('')}
              >全部</Button>
              {CLASS_FORMS.map(option => (
                <Button
                  key={option}
                  className="sheet-choice-option"
                  variant="soft"
                  aria-pressed={draftForm === option}
                  onClick={() => setDraftForm(option)}
                >
                  {option}
                </Button>
              ))}
            </div>
          </div>
        </FilterSection>
        {/* 班级以课程为主，课程的六维一并收进来，不用先跑去课程页筛一遍再回来。
            这几维是园所自定义的字段，选项可多可少，所以每一维各自可收起：
            默认只露标题，点开才是标签；已经选过的维度一进来就摊开。 */}
        <FilterSection title="课程维度">
          <div className="sheet-filter-card-body">
            {COURSE_FILTER_GROUPS.map(group => {
              const picked = draftCourseFilter[group.key] ?? [];
              return <FilterSectionCollapse
                key={group.key}
                label={group.label}
                // 首项固定是「全部」：选中它等于这一维没设条件。
                options={[{ value: '全部', label: '全部' }, ...group.options.map(option => ({ value: option.value, label: option.value, disabled: option.disabled }))]}
                value={picked.length ? picked : ['全部']}
                onToggle={value => {
                  if (value === '全部') setDraftCourseFilter(current => ({ ...current, [group.key]: [] }));
                  else toggleDraftCourse(group.key, value);
                }}
                open={openCourseGroups.includes(group.key)}
                onOpenChange={() => toggleCourseGroup(group.key)}
              />;
            })}
          </div>
        </FilterSection>
      </div>
    </FilterPage>

    {/* 任课老师是筛选里的下拉条件，点它开「选择老师」整屏页，压在筛选页上面。
        勾选只动那一页自己的草稿，点「确定」才写回筛选草稿；回来时焦点还给这一行。 */}
    {teacherOpen && <div className="class-picker-teacher-layer">
      <TeacherPickerPage
        school={teacherOrg}
        preview={preview === true}
        multiple
        withRoles={false}
        secondaryLabel="全部老师"
        onSecondary={() => {
          setDraftTeachers([]);
          setTeacherOpen(false);
          requestAnimationFrame(() => teacherRow.current?.focus());
        }}
        selectedIds={draftTeachers.map(teacherIdOf)}
        onBack={() => setTeacherOpen(false)}
        onConfirm={ids => {
          setDraftTeachers(ids.map(teacherNameOf));
          setTeacherOpen(false);
          requestAnimationFrame(() => teacherRow.current?.focus());
        }}
      />
    </div>}
  </AppPage>;
}
