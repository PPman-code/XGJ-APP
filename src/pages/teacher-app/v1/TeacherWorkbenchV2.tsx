import { useEffect, useRef, useState, type RefObject } from 'react';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';
import { type AttendanceStatus } from './CourseAttendanceStatus';
import { courseDurationMinutes } from './course-time';
import { WorkbenchTodayCard, WorkbenchTodoCard } from './TeacherWorkbench';
import { defaultShortcutIds, resolveShortcutItems } from './workbench-shortcuts';
import './home-page.css';
import './teacher-workbench.css';

const chargeFeature = ['收费', 'yellow', 'home-enrollment'] as const;
const scheduleFeature = ['课表', 'orange', 'home-timetable'] as const;
const rollCallFeature = ['点名', 'blue', 'home-roll-call'] as const;
const workbenchFeatures = [chargeFeature, scheduleFeature, rollCallFeature, ['订单', 'orange', 'home-orders']] as const;

type WorkbenchCourse = {
  time: string;
  className: string;
  room: string;
  phase: 'finished' | 'ongoing' | 'upcoming';
  attendance: AttendanceStatus;
  attendanceCount: number;
  total: number;
};

// Fixed Figma samples deliberately show several states at once, independent of device time.
const courses: readonly WorkbenchCourse[] = [
  { time: '08:00–08:45', className: '少儿水彩 · A 班', room: '城东校区 · 教室 01', phase: 'finished', attendance: 'recorded', attendanceCount: 7, total: 10 },
  { time: '09:00–09:45', className: '小学高段阅读理解与创意写作提升课程 · 周二晚间 B 班', room: '城东校区 · 教室 02', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 10 },
  { time: '10:00–11:00', className: '素描基础 · C 班', room: '城东校区 · 教室 03', phase: 'ongoing', attendance: 'recorded', attendanceCount: 7, total: 10 },
  { time: '14:00–14:45', className: '创意手工 · A 班', room: '城西校区 · 教室 04', phase: 'upcoming', attendance: 'pending', attendanceCount: 0, total: 10 },
  { time: '16:00–16:45', className: '硬笔书法 · B 班', room: '城西校区 · 教室 05', phase: 'upcoming', attendance: 'pending', attendanceCount: 0, total: 10 },
];

const courseHistory: readonly { daysAgo: number; courses: readonly WorkbenchCourse[] }[] = [
  { daysAgo: 0, courses },
  { daysAgo: 1, courses: [
    { time: '10:30–11:30', className: '低年级趣味数学思维与逻辑推理训练课程 · 周一启蒙班', room: '城东校区 · 教室 02', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 12 },
    { time: '16:00–16:45', className: '钢琴启蒙 · B 班', room: '城西校区 · 教室 05', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 8 },
  ] },
  { daysAgo: 3, courses: [
    { time: '14:00–15:00', className: '创意美术 · 提高班', room: '城西校区 · 教室 04', phase: 'finished', attendance: 'overdue', attendanceCount: 0, total: 14 },
  ] },
];
const overdueCourseGroups = courseHistory
  .map(group => ({ ...group, courses: group.courses.filter(course => course.attendance === 'overdue') }))
  .filter(group => group.courses.length > 0);
const overdueCount = overdueCourseGroups.reduce((total, group) => total + group.courses.length, 0);

const reportPreviews = ['运营日报', '校区报表', '招生转化', '课消收入'];
const workbenchDate = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
const courseStatuses = { finished: '已上课', ongoing: '上课中', upcoming: '待上课' };
const attendanceLabels: Record<AttendanceStatus, string> = { recorded: '已点名', overdue: '超时未点名', pending: '未点名' };

export type TodoTab = 'today-courses' | 'roll-call' | 'follow-up' | 'review' | 'approval';

const todoTabs: readonly { value: TodoTab; label: string; count: number; icon: string; id: string; panelId: string }[] = [
  { value: 'today-courses', label: '今日课程', count: courses.length, icon: 'todo-roll-call.svg', id: 'wb-tab-today-courses', panelId: 'wb-panel-today-courses' },
  { value: 'roll-call', label: '待点名', count: overdueCount, icon: 'todo-pending-call.svg', id: 'wb-tab-roll-call', panelId: 'wb-panel-roll-call' },
  { value: 'review', label: '待点评', count: 0, icon: 'todo-review.svg', id: 'wb-tab-review', panelId: 'wb-panel-review' },
  { value: 'follow-up', label: '待跟进', count: 0, icon: 'todo-follow-up.svg', id: 'wb-tab-follow-up', panelId: 'wb-panel-follow-up' },
  { value: 'approval', label: '待审批', count: 0, icon: 'todo-approval.svg', id: 'wb-tab-approval', panelId: 'wb-panel-approval' },
];

export function WorkbenchTodoTabs({ todoTab, onSelect, scrollLeft = 0, onScrollLeftChange, inHeader = false, hidden = false }: {
  todoTab: TodoTab;
  onSelect: (tab: TodoTab) => void;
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
        return (
          <button
            key={tab.value}
            id={hidden ? undefined : tab.id}
            type="button"
            role={hidden ? undefined : 'tab'}
            tabIndex={hidden ? -1 : undefined}
            aria-selected={hidden ? undefined : selected}
            aria-controls={hidden ? undefined : tab.panelId}
            aria-label={hidden ? undefined : `${tab.label} (${tab.count})`}
            className={`workbench-v2-tile-tab${selected ? ' is-selected' : ''}`}
            onClick={() => onSelect(tab.value)}
          >
            <span className="workbench-v2-tile-icon" aria-hidden="true">
              <img src={`${assets}todo-tabs/${tab.icon}`} width="18" height="18" alt="" />
            </span>
            <span className="workbench-v2-tile-label">{tab.label}</span>
            {!selected && tab.count > 0 && (
              <span className="workbench-v2-tile-badge" aria-hidden="true">{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function WorkbenchCourseList({ items, onRollCall, showTimeline = true }: {
  items: readonly WorkbenchCourse[];
  onRollCall: () => void;
  showTimeline?: boolean;
}) {
  return <ul className="home-lessons workbench-course-list">
    {items.map(({ time, className, room, phase, attendance, attendanceCount, total }) => {
      const status = courseStatuses[phase];
      const [start, end] = time.split('–');
      return <li className="workbench-course" data-phase={showTimeline ? phase : undefined} data-attendance={attendance} key={time}>
        <div className="workbench-course-meta">
          {showTimeline && <span className="app-course-dot" aria-hidden="true" />}
          <div className="workbench-course-time"><strong>{time}</strong><Tag size="sm" tone="neutral">{courseDurationMinutes(start, end)}分钟</Tag>{showTimeline && <span className="sr-only">{status}</span>}</div>
        </div>
        <div className="workbench-course-body">
          {showTimeline && <span className="workbench-course-connector" aria-hidden="true" />}
          <div className="workbench-course-detail">
            <div>
              <div className="workbench-course-title-row">
                <p className="workbench-course-name">{className}</p>
                {showTimeline && (
                  <Tag size="sm" className="workbench-status-tag" tone={attendance === 'recorded' ? 'success' : attendance === 'overdue' ? 'danger' : 'warning'}>
                    {attendanceLabels[attendance]}
                  </Tag>
                )}
              </div>
              <p className="workbench-course-description">
                <span>{room}</span>
              </p>
            </div>
            <div className="workbench-course-footer">
              <div className="workbench-course-attendance">
                <span className="workbench-attendance-count">出勤：<strong>{attendanceCount}/{total}</strong></span>
              </div>
              <Button variant="soft" size="sm" className="workbench-course-action touch-target" onClick={onRollCall}>点名</Button>
            </div>
          </div>
        </div>
      </li>;
    })}
  </ul>;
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
  onOpenRollCall,
  onOpenMyRollCall,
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
  onOpenEntry: () => void; onOpenCharge: () => void; onOpenSchedule: () => void; onOpenRollCall: () => void; onOpenMyRollCall: () => void; onOpenFollowUp: () => void; onOpenApproval: () => void; onOpenReport: () => void; reportRef: RefObject<HTMLButtonElement | null>; showReport: boolean;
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
            : item.destination === 'rollCall' ? onOpenRollCall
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

    {compactHome ? <>
      <WorkbenchTodoCard onOpenEntry={onOpenEntry} onOpenFollowUp={onOpenFollowUp} onOpenApproval={onOpenApproval} onOpenPendingRollCall={onOpenMyRollCall} />
      <WorkbenchTodayCard showAttendanceSummary onOpenEntry={onOpenEntry} onOpenMyRollCall={onOpenMyRollCall} />
    </> : <WorkbenchTodoPanels
      todoTab={controlledTodoTab}
      onTodoTabChange={onTodoTabChange}
      tabsStuck={controlledTabsStuck}
      onTabsStuckChange={onTabsStuckChange}
      tabScrollLeft={tabScrollLeft}
      onTabScrollLeftChange={onTabScrollLeftChange}
      onOpenEntry={onOpenEntry}
      onOpenMyRollCall={onOpenMyRollCall}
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
          <WorkbenchCourseList items={courses} onRollCall={onOpenEntry} />
        </div>
      )}

      {todoTab === 'roll-call' && (
        <div id="wb-panel-roll-call" role="tabpanel" aria-labelledby="wb-tab-roll-call" className="workbench-v2-panel">
          {overdueCount > 0 ? overdueCourseGroups.map(group => {
            const date = new Date(now);
            date.setDate(date.getDate() - group.daysAgo);
            return <section className="workbench-overdue-group" key={group.daysAgo}>
              <h3><time dateTime={date.toLocaleDateString('sv-SE')}>{workbenchDate.format(date)}</time></h3>
              <WorkbenchCourseList items={group.courses} onRollCall={onOpenEntry} showTimeline={false} />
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
  </>;
}

export function TeacherFeaturesView({ onOpenEntry, onOpenCharge, onOpenSchedule, onOpenRollCall, onOpenOrders }: {
  onOpenEntry: () => void;
  onOpenCharge: () => void;
  onOpenSchedule: () => void;
  onOpenRollCall: () => void;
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
        {workbenchFeatures.map(([label, tone, icon]) => <button key={label} type="button" className="home-entry" onClick={label === '收费' ? onOpenCharge : label === '课表' ? onOpenSchedule : label === '点名' ? onOpenRollCall : onOpenOrders}>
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
