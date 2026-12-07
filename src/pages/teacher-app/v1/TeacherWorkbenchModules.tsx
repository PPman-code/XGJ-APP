import type { RefObject } from 'react';
import { Button } from '../../../components/ui/Button';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { Icon } from '../../../components/ui/Icon';
import { AppSearch } from './AppSearch';
import { workbenchBusinessMetrics } from './business-overview-demo';
import { workbenchModuleGroups } from './workbench-shortcuts';
import './teacher-workbench-modules.css';

export type WorkbenchModuleDestination = 'schedule' | 'rollCall' | 'followUp' | 'charge' | 'orders';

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
      </ul> : <div className="workbench-module-empty">
        <EmptyStateIllustration />
        <p>未找到相关功能</p>
      </div>;
    }}
  </AppSearch>;
}

export function TeacherWorkbenchModules({ openModule, openReport, reportRef }: {
  openModule: (destination?: WorkbenchModuleDestination) => void;
  openReport: () => void;
  reportRef: RefObject<HTMLButtonElement | null>;
}) {
  return <div className="workbench-modules">
    <section className="home-card workbench-overview" aria-labelledby="workbench-overview-heading">
      <div className="home-card-heading workbench-overview-heading">
        <div className="workbench-overview-title">
          <h2 id="workbench-overview-heading"><Icon name="home-report-badge" size="md" />经营概览</h2>
          <span>昨日</span>
        </div>
        <Button ref={reportRef} variant="ghost" iconOnly icon="right" size="sm" className="workbench-overview-detail" aria-label="查看经营概览详情" onClick={openReport} />
      </div>
      <dl>
        {workbenchBusinessMetrics.map(([label, value]) => <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>)}
      </dl>
    </section>
    {workbenchModuleGroups.map((group, groupIndex) => <section className="home-card workbench-module-group" aria-labelledby={`workbench-module-group-${groupIndex}`} key={group.label}>
      <div className="home-card-heading"><h2 id={`workbench-module-group-${groupIndex}`}>{group.label}</h2></div>
      <ul className="home-grid">
        {group.entries.map(entry => <li key={entry.label}>
          <button type="button" className="home-entry workbench-module-entry" onClick={() => openModule(entry.destination)}>
            <span className="workbench-module-placeholder" data-tone={entry.tone} aria-hidden="true" />
            <span>{entry.label}</span>
          </button>
        </li>)}
      </ul>
    </section>)}
  </div>;
}
