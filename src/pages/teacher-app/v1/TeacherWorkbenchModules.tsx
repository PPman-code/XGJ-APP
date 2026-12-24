import type { RefObject } from 'react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Icon } from '../../../components/ui/Icon';
import { AppSearch } from './AppSearch';
import { workbenchBusinessMetrics } from './business-overview-demo';
import { workbenchModuleGroups } from './workbench-shortcuts';
import './teacher-workbench-modules.css';

export type WorkbenchModuleDestination =
  | 'schedule'
  /** 课表模块里的「排课」快捷：直接进「新增排课」表单页，不先落到课表。 */
  | 'newSchedule'
  | 'rollCall'
  | 'followUp'
  | 'charge'
  | 'studentCharge'
  | 'quickCharge'
  | 'orders'
  | 'students'
  | 'classes'
  | 'createClass';

const workbenchColorBlocks = [
  {
    key: 'charge',
    name: '收费',
    areaLabel: '收费',
    tone: 'charge',
    icon: 'workbench-charge',
    destination: 'charge',
    shortcuts: [
      { label: '报名收费', destination: 'studentCharge' },
      { label: '二维码收费', destination: 'quickCharge' },
    ],
  },
  {
    key: 'schedule',
    name: '课表',
    areaLabel: '教学',
    tone: 'schedule',
    icon: 'workbench-schedule',
    destination: 'schedule',
    shortcuts: [
      { label: '排课', destination: 'newSchedule' },
      { label: '点名', destination: 'rollCall' },
    ],
  },
  {
    key: 'students',
    name: '学员管理',
    areaLabel: '学员',
    tone: 'students',
    icon: 'workbench-students',
    destination: 'students',
    shortcuts: [
      { label: '班级管理', destination: 'classes' },
      { label: '新增班级', destination: 'createClass' },
    ],
  },
  {
    key: 'homework',
    name: '作业',
    areaLabel: '作业',
    tone: 'homework',
    icon: 'workbench-homework',
    destination: undefined,
    shortcuts: [
      { label: '查作业', destination: undefined },
      { label: '登记作业', destination: undefined },
    ],
  },
] as const satisfies readonly {
  key: string;
  name: string;
  areaLabel: string;
  tone: 'charge' | 'schedule' | 'students' | 'homework';
  icon: 'workbench-charge' | 'workbench-schedule' | 'workbench-students' | 'workbench-homework';
  destination?: WorkbenchModuleDestination;
  shortcuts: readonly { label: string; destination?: WorkbenchModuleDestination }[];
}[];

export function WorkbenchModuleSearch({ preview, openModule }: {
  preview: boolean;
  openModule: (destination?: WorkbenchModuleDestination) => void;
}) {
  return <AppSearch label="搜索工作台功能" placeholder="搜索功能名称" preview={preview} iconOnly>
    {(query, close) => {
      if (!query) return null;
      const matches = workbenchModuleGroups.flatMap(group => group.entries
        .filter(entry => entry.label.includes(query)));
      return matches.length > 0 ? <ul className="workbench-module-results">
        {matches.map(entry => <li key={entry.label}>
          <Button variant="ghost" block onClick={() => {
            close();
            openModule(entry.destination);
          }}><span className="workbench-module-placeholder" data-tone={entry.tone} aria-hidden="true" />{entry.label}<Icon name="right" size="base" /></Button>
        </li>)}
      </ul> : <EmptyState className="workbench-module-empty" message="未找到相关功能" />;
    }}
  </AppSearch>;
}

export function TeacherWorkbenchModules({ openModule, openReport, reportRef }: {
  openModule: (destination?: WorkbenchModuleDestination) => void;
  openReport: () => void;
  reportRef: RefObject<HTMLButtonElement | null>;
}) {
  return <div className="workbench-modules">
    {/* 整张卡片可点击跳转经营数据；右侧箭头按钮保留为键盘/读屏入口，阻止冒泡避免重复触发。 */}
    <section className="home-card workbench-overview" aria-labelledby="workbench-overview-heading" onClick={openReport}>
      <div className="home-card-heading workbench-overview-heading">
        <div className="workbench-overview-title">
          <h2 id="workbench-overview-heading"><Icon name="home-report-badge" size="md" />经营概览</h2>
          <span>昨日</span>
        </div>
        <Button ref={reportRef} variant="ghost" iconOnly icon="right" size="sm" className="workbench-overview-detail" aria-label="查看经营概览详情" onClick={event => { event.stopPropagation(); openReport(); }} />
      </div>
      <dl>
        {workbenchBusinessMetrics.map(([label, value]) => <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>)}
      </dl>
    </section>
    <div className="workbench-color-blocks">
      {workbenchColorBlocks.map(block => <section className="workbench-color-block" data-tone={block.tone} aria-label={block.areaLabel} key={block.key}>
        <button type="button" className="workbench-color-main" aria-label={block.name} onClick={() => openModule(block.destination)}>
          <span className="workbench-color-icon" aria-hidden="true"><Icon name={block.icon} size="lg" /></span>
          <strong>{block.name}</strong>
        </button>
        <div className="workbench-color-shortcuts">
          {block.shortcuts.map(shortcut => <button key={shortcut.label} type="button" onClick={() => openModule(shortcut.destination)}>{shortcut.label}</button>)}
        </div>
      </section>)}
    </div>
  </div>;
}
