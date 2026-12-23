import { useEffect, useRef, useState, type RefObject } from 'react';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { WorkbenchTodayCard, WorkbenchTodoCard } from './TeacherWorkbench';
import { defaultShortcutIds, resolveShortcutItems } from './workbench-shortcuts';
import { WorkbenchCourseList } from './workbench-course-list';
import { overdueCount, overdueCourseGroups, workbenchCourses, workbenchDate, type WorkbenchCourse } from './workbench-courses';

const chargeFeature = ['收费', 'charge', 'home-enrollment'] as const;
const scheduleFeature = ['课表', 'schedule', 'home-timetable'] as const;
const workbenchFeatures = [chargeFeature, scheduleFeature, ['订单', 'orange', 'home-orders']] as const;

const reportPreviews = ['运营日报', '校区报表', '招生转化', '课消收入'];

export type TodoTab = 'today-courses' | 'roll-call' | 'follow-up' | 'review' | 'approval';

const todoTabs: readonly { value: TodoTab; label: string; count: number; icon: string; id: string; panelId: string }[] = [
  { value: 'today-courses', label: '今日课程', count: workbenchCourses.length, icon: 'todo-roll-call.svg', id: 'wb-tab-today-courses', panelId: 'wb-panel-today-courses' },
  { value: 'roll-call', label: '待点名', count: overdueCount, icon: 'todo-pending-call.svg', id: 'wb-tab-roll-call', panelId: 'wb-panel-roll-call' },
  { value: 'review', label: '待点评', count: 0, icon: 'todo-review.svg', id: 'wb-tab-review', panelId: 'wb-panel-review' },
  { value: 'follow-up', label: '待跟进', count: 0, icon: 'todo-follow-up.svg', id: 'wb-tab-follow-up', panelId: 'wb-panel-follow-up' },
  { value: 'approval', label: '待审批', count: 0, icon: 'todo-approval.svg', id: 'wb-tab-approval', panelId: 'wb-panel-approval' },
];

export function WorkbenchTodoTabs({ todoTab, onSelect, scrollLeft = 0, onScrollLeftChange, inHeader = false, hidden = false, todayCount }: {
  todoTab: TodoTab;
  onSelect: (tab: TodoTab) => void;
  /** 「今日课程」的课节数，跟随「我的课表」的数据。 */
  todayCount?: number;
  scrollLeft?: number;
  onScrollLeftChange?: (left: number) => void;
  inHeader?: boolean;
  hidden?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const assets = `${import.meta.env.BASE_URL}pages/teacher-app/v1/home/`;

  useEffect(() => {
    const el = listRef.current;
    if (el && Math.abs(el.scrollLeft - scrollLeft) > 1) {
      el.scrollLeft = scrollLeft;
    }
  }, [scrollLeft]);

  return (
    <div
      ref={listRef}
      className={`workbench-v2-tile-tabs${inHeader ? ' workbench-v2-tile-tabs--in-header' : ''}${hidden ? ' is-hidden-placeholder' : ''}`}
      role={hidden ? undefined : 'tablist'}
      aria-label={hidden ? undefined : '我的待办'}
      aria-hidden={hidden || undefined}
      onScroll={e => {
        if (!hidden) onScrollLeftChange?.(e.currentTarget.scrollLeft);
      }}
    >
      {todoTabs.map(tab => {
        const selected = todoTab === tab.value;
        const count = tab.value === 'today-courses' ? (todayCount ?? tab.count) : tab.count;
        return (
          <button
            key={tab.value}
            id={hidden ? undefined : tab.id}
            type="button"
            role={hidden ? undefined : 'tab'}
            tabIndex={hidden ? -1 : undefined}
            aria-selected={hidden ? undefined : selected}
            aria-controls={hidden ? undefined : tab.panelId}
            aria-label={hidden ? undefined : `${tab.label} (${count})`}
            className={`workbench-v2-tile-tab${selected ? ' is-selected' : ''}`}
            onClick={() => onSelect(tab.value)}
          >
            <span className="workbench-v2-tile-icon" aria-hidden="true">
              <img src={`${assets}todo-tabs/${tab.icon}`} width="18" height="18" alt="" />
            </span>
            <span className="workbench-v2-tile-label">{tab.label}</span>
            {!selected && count > 0 && (
              <span className="workbench-v2-tile-badge" aria-hidden="true">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TeacherWorkbenchV2({
  todoTab: controlledTodoTab,
  onTodoTabChange,
  tabsStuck: controlledTabsStuck,
  onTabsStuckChange,
  tabScrollLeft = 0,
  onTabScrollLeftChange,
  onOpenEntry,
  onOpenWorkbench,
  onOpenCharge,
  onOpenSchedule,
  onOpenStudents,
  onOpenMyRollCall,
  onOpenTodayCourses,
  onOpenPendingRollCall,
  onOpenCourseDetail,
  onOpenCourseRollCall,
  courses = workbenchCourses,
  onOpenFollowUp,
  onOpenApproval,
  onOpenReport,
  reportRef,
  showReport,
  compactHome,
  shortcutIds = defaultShortcutIds,
  onOpenOrders,
}: {
  compactHome: boolean;
  shortcutIds?: readonly string[];
  onOpenOrders?: () => void;
  todoTab?: TodoTab;
  onTodoTabChange?: (tab: TodoTab) => void;
  tabsStuck?: boolean;
  onTabsStuckChange?: (stuck: boolean) => void;
  tabScrollLeft?: number;
  onTabScrollLeftChange?: (left: number) => void;
  onOpenWorkbench: () => void;
  onOpenStudents: () => void;
  onOpenEntry: () => void; onOpenCharge: () => void; onOpenSchedule: () => void; onOpenTodayCourses: () => void; onOpenMyRollCall: () => void; onOpenPendingRollCall?: () => void; onOpenCourseDetail?: (course: WorkbenchCourse) => void; onOpenCourseRollCall: (course: WorkbenchCourse) => void; courses?: readonly WorkbenchCourse[]; onOpenFollowUp: () => void; onOpenApproval: () => void; onOpenReport: () => void; reportRef: RefObject<HTMLButtonElement | null>; showReport: boolean;
}) {
  const now = new Date();
  const assets = `${import.meta.env.BASE_URL}pages/teacher-app/v1/home/`;
  const shortcutItems = resolveShortcutItems(shortcutIds);
  return <div className={`home-page home-content teacher-workbench teacher-workbench--v2${compactHome ? ' teacher-workbench--v4' : ''}`}>
    <div className="workbench-intro" data-report-hidden={!compactHome && !showReport || undefined}>
      <header className="workbench-greeting">
        <div className="workbench-greeting-copy">
          <h2>Hi 上午好，李老师</h2>
          <p>{workbenchDate.format(now)}</p>
        </div>
      </header>
      {!compactHome && <img className="workbench-portrait" src={`${assets}guanzai.png`} width="126" height="135" alt="" />}
      {!compactHome && showReport && <section className="workbench-report" aria-label="经营数据专区">
        <img className="workbench-report-background" src={`${assets}report-card.svg`} alt="" />
        <h2><img className="workbench-report-title" src={`${assets}report-title.png`} width="115" height="22" alt="经营数据专区" /></h2>
        <div className="workbench-report-row">
          <div className="workbench-report-options" aria-hidden="true">
            <div className="workbench-report-track">
              {[0, 1].map(copy => <div className="workbench-report-tags" key={copy}>
                {reportPreviews.map(label => <span key={label}>{label}</span>)}
              </div>)}
            </div>
          </div>
          <Button ref={reportRef} className="workbench-report-view touch-target" variant="primary" onClick={onOpenReport} aria-label="查看经营数据专区">查看</Button>
        </div>
      </section>}
    </div>

    <section className={compactHome ? 'workbench-home-shortcuts' : 'home-card'} aria-label="常用功能">
      {!compactHome && <div className="home-card-heading">
        <h2>常用功能</h2>
        <Button className="workbench-heading-action" variant="text" onClick={onOpenWorkbench} aria-label="打开工作台"><Icon name="right" size="base" /></Button>
      </div>}
      <div className="home-grid">
        {shortcutItems.map(item => <button key={item.id} type="button" className="home-entry" onClick={
          item.destination === 'charge' ? onOpenCharge
            : item.destination === 'schedule' ? onOpenSchedule
            : item.destination === 'students' ? onOpenStudents
            : item.destination === 'followUp' ? onOpenFollowUp
            : item.destination === 'orders' ? (onOpenOrders ?? onOpenEntry)
            : onOpenEntry
        }>
          {item.icon
            ? <span className="workbench-feature-icon" data-tone={item.tone}><Icon name={item.icon} size="lg" /></span>
            : <span className="workbench-module-placeholder" data-tone={item.tone} aria-hidden="true" />}
          <span>{item.homeLabel ?? item.label}</span>
        </button>)}
      </div>
    </section>

    {compactHome ? <div className="workbench-home-agenda">
      <WorkbenchTodoCard onOpenEntry={onOpenEntry} onOpenFollowUp={onOpenFollowUp} onOpenApproval={onOpenApproval} onOpenPendingRollCall={onOpenPendingRollCall ?? onOpenMyRollCall} courses={courses} />
      <WorkbenchTodayCard onOpenEntry={onOpenEntry} onOpenMyRollCall={onOpenMyRollCall} onOpenSchedule={onOpenTodayCourses} onOpenCourseDetail={onOpenCourseDetail} onOpenCourseRollCall={onOpenCourseRollCall} courses={courses} />
    </div> : <WorkbenchTodoPanels
      todoTab={controlledTodoTab}
      onTodoTabChange={onTodoTabChange}
      tabsStuck={controlledTabsStuck}
      onTabsStuckChange={onTabsStuckChange}
      tabScrollLeft={tabScrollLeft}
      onTabScrollLeftChange={onTabScrollLeftChange}
      onOpenEntry={onOpenEntry}
      onOpenMyRollCall={onOpenMyRollCall}
      onOpenPendingRollCall={onOpenPendingRollCall}
      onOpenCourseDetail={onOpenCourseDetail}
      onOpenCourseRollCall={onOpenCourseRollCall}
      courses={courses}
      onOpenApproval={onOpenApproval}
    />}
  </div>;
}

function WorkbenchTodoPanels({
  todoTab: controlledTodoTab,
  onTodoTabChange,
  tabsStuck: controlledTabsStuck,
  onTabsStuckChange,
  tabScrollLeft,
  onTabScrollLeftChange,
  onOpenEntry,
  onOpenMyRollCall,
  onOpenPendingRollCall,
  onOpenCourseDetail,
  onOpenCourseRollCall,
  courses,
  onOpenApproval,
}: {
  todoTab?: TodoTab;
  onTodoTabChange?: (tab: TodoTab) => void;
  tabsStuck?: boolean;
  onTabsStuckChange?: (stuck: boolean) => void;
  tabScrollLeft?: number;
  onTabScrollLeftChange?: (left: number) => void;
  onOpenEntry: () => void;
  onOpenMyRollCall: () => void;
  onOpenPendingRollCall?: () => void;
  onOpenCourseDetail?: (course: import('./workbench-courses').WorkbenchCourse) => void;
  onOpenCourseRollCall: (course: WorkbenchCourse) => void;
  courses: readonly WorkbenchCourse[];
  onOpenApproval: () => void;
}) {
  const [internalTodoTab, setInternalTodoTab] = useState<TodoTab>('today-courses');
  const [internalTabsStuck, setInternalTabsStuck] = useState(false);
  const todoTab = controlledTodoTab ?? internalTodoTab;
  const setTodoTab = onTodoTabChange ?? setInternalTodoTab;
  const tabsStuck = controlledTabsStuck ?? internalTabsStuck;
  const setTabsStuck = onTabsStuckChange ?? setInternalTabsStuck;
  const tabsSlotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const slot = tabsSlotRef.current;
    const root = slot?.closest('.product-scroll');
    const page = root?.closest('.app-page') as HTMLElement | null;
    const header = root?.previousElementSibling;
    const nav = header?.querySelector('.app-page-nav') ?? header;
    if (!slot || !root || !nav) return;

    const updateStuck = () => {
      const navBottom = nav.getBoundingClientRect().bottom;
      const slotTop = slot.getBoundingClientRect().top;
      const stuck = slotTop <= navBottom + 0.5;
      setTabsStuck(stuck);
      if (page) {
        const compact = stuck ? Math.min(1, Math.max(0, (navBottom - slotTop) / 48)) : 0;
        page.style.setProperty('--workbench-v2-tab-compact', String(compact));
      }
    };

    updateStuck();
    root.addEventListener('scroll', updateStuck, { passive: true });
    window.addEventListener('resize', updateStuck, { passive: true });
    return () => {
      root.removeEventListener('scroll', updateStuck);
      window.removeEventListener('resize', updateStuck);
      page?.style.removeProperty('--workbench-v2-tab-compact');
      setTabsStuck(false);
    };
  }, [setTabsStuck]);
  const now = new Date();
  const recordedCount = courses.filter(course => course.attendance === 'recorded').length;
  const pendingRollCallCount = courses.length - recordedCount;
  const emptyPanels: Partial<Record<TodoTab, { id: string; tabId: string; text: string; actionLabel?: string; onAction?: () => void }>> = {
    review: { id: 'wb-panel-review', tabId: 'wb-tab-review', text: '暂无待点评课次' },
    'follow-up': { id: 'wb-panel-follow-up', tabId: 'wb-tab-follow-up', text: '暂无待跟进客户' },
    approval: { id: 'wb-panel-approval', tabId: 'wb-tab-approval', text: '暂无待审批记录', actionLabel: '去审批', onAction: onOpenApproval },
  };
  const emptyPanel = emptyPanels[todoTab];

  return <>
    <div ref={tabsSlotRef} className="workbench-v2-tabs-slot">
      <WorkbenchTodoTabs
        todoTab={todoTab}
        onSelect={setTodoTab}
        scrollLeft={tabScrollLeft}
        onScrollLeftChange={onTabScrollLeftChange}
        hidden={tabsStuck}
        todayCount={courses.length}
      />
    </div>

    <section className="home-card workbench-v2-todo-card" aria-label="我的待办">

      {todoTab === 'today-courses' && (
        <div id="wb-panel-today-courses" role="tabpanel" aria-labelledby="wb-tab-today-courses" className="workbench-v2-panel">
          <div className="workbench-v2-stats-row">
            <Button
              className="workbench-v2-course-stats"
              variant="ghost"
              onClick={onOpenMyRollCall}
              aria-label={`课程 ${courses.length}，已点名 ${recordedCount}，待点名 ${pendingRollCallCount}`}
            >
              <span className="workbench-v2-course-metric">
                <strong>{courses.length}</strong>
                <span>课程总数</span>
              </span>
              <span className="workbench-v2-course-metric">
                <strong>{recordedCount}</strong>
                <span>已点名</span>
              </span>
              <span className="workbench-v2-course-metric">
                <strong className={pendingRollCallCount > 0 ? 'is-warning' : undefined}>{pendingRollCallCount}</strong>
                <span>待点名</span>
              </span>
              <Icon name="right" size="sm" className="workbench-v2-course-stats-chevron" />
            </Button>
          </div>
          <WorkbenchCourseList items={courses} onRollCall={onOpenCourseRollCall} onOpenCourse={onOpenCourseDetail} />
        </div>
      )}

      {todoTab === 'roll-call' && (
        <div id="wb-panel-roll-call" role="tabpanel" aria-labelledby="wb-tab-roll-call" className="workbench-v2-panel">
          {overdueCount > 0 ? overdueCourseGroups.map(group => {
            const date = new Date(now);
            date.setDate(date.getDate() - group.daysAgo);
            return <section className="workbench-overdue-group" key={group.daysAgo}>
              <h3><time dateTime={date.toLocaleDateString('sv-SE')}>{workbenchDate.format(date)}</time></h3>
              <WorkbenchCourseList items={group.courses} onRollCall={() => (onOpenPendingRollCall ? onOpenPendingRollCall() : onOpenEntry())} onOpenCourse={onOpenCourseDetail} showTimeline={false} />
            </section>;
          }) : <EmptyState className="workbench-v2-empty" message="暂无待点名课程" />}
        </div>
      )}

      {emptyPanel && (
        <div id={emptyPanel.id} role="tabpanel" aria-labelledby={emptyPanel.tabId} className="workbench-v2-panel">
          <EmptyState className="workbench-v2-empty" message={emptyPanel.text}
            action={emptyPanel.actionLabel && emptyPanel.onAction && (
              <Button variant="soft" size="sm" onClick={emptyPanel.onAction}>{emptyPanel.actionLabel}</Button>
            )} />
        </div>
      )}
    </section>
  </>;
}

export function TeacherFeaturesView({ onOpenEntry, onOpenCharge, onOpenSchedule, onOpenOrders }: {
  onOpenEntry: () => void;
  onOpenCharge: () => void;
  onOpenSchedule: () => void;
  onOpenOrders: () => void;
  onOpenFollowUp?: () => void;
  onOpenApproval?: () => void;
  onOpenReport?: () => void;
}) {
  return <div className="home-page home-content teacher-workbench teacher-features-page">
    <section className="home-card" aria-labelledby="workbench-features">
      <div className="home-card-heading">
        <h2 id="workbench-features">常用功能</h2>
        <Button className="workbench-heading-action" variant="text" onClick={onOpenEntry}>编辑<Icon name="right" size="base" /></Button>
      </div>
      <div className="home-grid">
        {workbenchFeatures.map(([label, tone, icon]) => <button key={label} type="button" className="home-entry" onClick={label === '收费' ? onOpenCharge : label === '课表' ? onOpenSchedule : onOpenOrders}>
          <span className="workbench-feature-icon" data-tone={tone}><Icon name={icon} size="lg" /></span>
          <span>{label}</span>
        </button>)}
      </div>
    </section>

    <section className="home-card" aria-labelledby="workbench-more-features">
      <div className="home-card-heading">
        <h2 id="workbench-more-features">更多功能</h2>
      </div>
      <p className="workbench-features-placeholder">待补充</p>
    </section>
  </div>;
}
