import { useEffect, useRef } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { AppPage } from './AppPage';
import './work-stats.css';

const demoMetrics = [
  { label: '上课率', completed: 4, total: 5, completedLabel: '已上', totalLabel: '共计', unit: '节' },
  { label: '出勤率', completed: 38, total: 42, completedLabel: '实到', totalLabel: '应到', unit: '人' },
  { label: '评价率', completed: 30, total: 38, completedLabel: '已评价', totalLabel: '应评价', unit: '人' },
] as const;
const formatPercent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 });

export function WorkStatsPage({ preview, name, school, photo, onBack }: {
  preview: boolean; name: string; school: string; photo: string; onBack: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);

  return <AppPage title="工作统计" preview={preview} enterFromRight backLabel="返回我的" onBack={onBack}
    navTitle={<h1 className="app-page-title work-stats-title" tabIndex={-1} ref={title}>工作统计</h1>}>
    <div className="work-stats">
      <header className="work-stats-person">
        <Avatar className="work-stats-avatar" name={name} identity={school || name} src={photo} />
        <div className="work-stats-identity">
          <p className="work-stats-name">{name}</p>
          {school && <p className="work-stats-school">{school}</p>}
        </div>
      </header>
      <section className="work-stats-card" aria-labelledby="work-stats-period">
        <h2 id="work-stats-period">近 7 天</h2>
        <ul className="work-stats-metrics">
          {demoMetrics.map(metric => {
            const ratio = metric.completed / metric.total;
            return <li className="work-stats-metric" key={metric.label}>
              <div className="work-stats-metric-text">
                <h3>{metric.label}</h3>
                <p>{metric.completedLabel} {metric.completed} {metric.unit} / {metric.totalLabel} {metric.total} {metric.unit}</p>
              </div>
              <strong className="work-stats-value">{formatPercent.format(ratio)}</strong>
              <div className="work-stats-track" aria-hidden="true">
                <span style={{ width: `${ratio * 100}%` }} />
              </div>
            </li>;
          })}
        </ul>
      </section>
    </div>
  </AppPage>;
}
