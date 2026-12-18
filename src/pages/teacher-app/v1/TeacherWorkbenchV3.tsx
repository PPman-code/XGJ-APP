import { useEffect, useRef, useState, type RefObject } from 'react';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { WorkbenchCourseSummary } from './TeacherWorkbench';
import { WorkbenchCourseList } from './workbench-course-list';
import { overdueCount, overdueCourseGroups, workbenchCourses, workbenchDate, type WorkbenchCourse } from './workbench-courses';

export type TodoTab = 'today-courses' | 'roll-call' | 'follow-up' | 'review' | 'approval';

const todoTabs: readonly { value: TodoTab; label: string; count: number; icon: string; id: string; panelId: string }[] = [
  { value: 'today-courses', label: '今日课程', count: workbenchCourses.length, icon: 'todo-roll-call.svg', id: 'wb-tab-today-courses', panelId: 'wb-panel-today-courses' },
  { value: 'roll-call', label: '待点名', count: overdueCount, icon: 'todo-pending-call.svg', id: 'wb-tab-roll-call', panelId: 'wb-panel-roll-call' },
  { value: 'review', label: '待点评', count: 0, icon: 'todo-review.svg', id: 'wb-tab-review', panelId: 'wb-panel-review' },
  { value: 'follow-up', label: '待跟进', count: 0, icon: 'todo-follow-up.svg', id: 'wb-tab-follow-up', panelId: 'wb-panel-follow-up' },
  { value: 'approval', label: '待审批', count: 0, icon: 'todo-approval.svg', id: 'wb-tab-approval', panelId: 'wb-panel-approval' },
];

export function WorkbenchTodoTabsV3({ todoTab, onSelect, scrollLeft = 0, onScrollLeftChange, inHeader = false, hidden = false, todayCount }: {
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

export function TeacherWorkbenchV3({
  todoTab: controlledTodoTab,
  onTodoTabChange,
  tabsStuck: controlledTabsStuck,
  onTabsStuckChange,
  tabScrollLeft = 0,
  onTabScrollLeftChange,
  onOpenEntry,
  onOpenMyRollCall,
  onOpenPendingRollCall,
  onOpenCourseDetail,
  onOpenCourseRollCall,
  courses = workbenchCourses,
  onOpenApproval,
}: {
  todoTab?: TodoTab;
  onTodoTabChange?: (tab: TodoTab) => void;
  tabsStuck?: boolean;
  onTabsStuckChange?: (stuck: boolean) => void;
  tabScrollLeft?: number;
  onTabScrollLeftChange?: (left: number) => void;
  onOpenWorkbench?: () => void;
  onOpenEntry: () => void; onOpenCharge: () => void; onOpenSchedule: () => void; onOpenMyRollCall: () => void; onOpenPendingRollCall?: () => void; onOpenCourseDetail?: (course: WorkbenchCourse) => void; onOpenCourseRollCall: (course: WorkbenchCourse) => void; courses?: readonly WorkbenchCourse[]; onOpenOrders: () => void; onOpenFollowUp: () => void; onOpenApproval: () => void; onOpenReport?: () => void; reportRef?: RefObject<HTMLButtonElement | null>; showReport?: boolean;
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

  return <div className="home-page home-content teacher-workbench teacher-workbench--v2 teacher-workbench--v3">
    <header className="workbench-greeting">
      <div className="workbench-greeting-copy">
        <h2>Hi 上午好，李老师</h2>
        <p>{workbenchDate.format(now)}</p>
      </div>
    </header>

    <div ref={tabsSlotRef} className="workbench-v2-tabs-slot">
      <WorkbenchTodoTabsV3
        todoTab={todoTab}
        onSelect={setTodoTab}
        scrollLeft={tabScrollLeft}
        onScrollLeftChange={onTabScrollLeftChange}
        hidden={tabsStuck}
        todayCount={courses.length}
      />
    </div>

    <div className="v3-todo-stack">
      {todoTab === 'today-courses' && (
        <button
          type="button"
          className="v3-todo-stats-sheet"
          onClick={onOpenMyRollCall}
          aria-label={`课程 ${courses.length}，已点名 ${recordedCount}，待点名 ${pendingRollCallCount}`}
        >
          <WorkbenchCourseSummary total={courses.length} recorded={recordedCount} />
          <Icon name="right" size="sm" className="v3-todo-stats-chevron" />
        </button>
      )}

      <section className="home-card workbench-v2-todo-card" aria-label="我的待办">

        {todoTab === 'today-courses' && (
          <div id="wb-panel-today-courses" role="tabpanel" aria-labelledby="wb-tab-today-courses" className="workbench-v2-panel">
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
          }) : <div className="workbench-v2-empty">
            <EmptyStateIllustration />
            <p>暂无待点名课程</p>
          </div>}
        </div>
      )}

      {emptyPanel && (
        <div id={emptyPanel.id} role="tabpanel" aria-labelledby={emptyPanel.tabId} className="workbench-v2-panel">
          <div className="workbench-v2-empty">
            <EmptyStateIllustration />
            <p>{emptyPanel.text}</p>
            {emptyPanel.actionLabel && emptyPanel.onAction && (
              <Button variant="soft" size="sm" onClick={emptyPanel.onAction}>{emptyPanel.actionLabel}</Button>
            )}
          </div>
        </div>
      )}
      </section>
    </div>
  </div>;
}
