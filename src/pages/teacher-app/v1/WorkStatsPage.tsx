import { useEffect, useRef } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { AppPage } from './AppPage';
import './work-stats.css';

// tone 决定右侧圆环的颜色：三枚环各用一种语义色。
const demoMetrics = [
  { label: '上课率', completed: 4, total: 5, completedLabel: '已上', totalLabel: '共计', unit: '节', tone: 'brand' },
  { label: '出勤率', completed: 38, total: 42, completedLabel: '实到', totalLabel: '应到', unit: '人', tone: 'info' },
  { label: '评价率', completed: 30, total: 38, completedLabel: '已评价', totalLabel: '应评价', unit: '人', tone: 'success' },
] as const;
const formatPercent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 });
// 圆环 SVG：viewBox 80，r=37，描边 6（与 CSS 里的 stroke-width 一致）。
const ringRadius = 37;
const ringCircumference = 2 * Math.PI * ringRadius;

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
            // 百分比拆成数字与「%」：数字用专用数字字体，「%」小一号并与数字底部对齐。
            const number = formatPercent.format(ratio).split('%')[0];
            return <li className="work-stats-metric" key={metric.label} data-tone={metric.tone}>
              <div className="work-stats-metric-text">
                <h3>{metric.label}</h3>
                <p>{metric.completedLabel} {metric.completed} {metric.unit} / {metric.totalLabel} {metric.total} {metric.unit}</p>
              </div>
              <div className="work-stats-ring">
                <svg className="work-stats-ring-graphic" viewBox="0 0 80 80" aria-hidden="true">
                  <circle className="work-stats-ring-track" cx="40" cy="40" r={ringRadius} />
                  <circle className="work-stats-ring-arc" cx="40" cy="40" r={ringRadius}
                    strokeDasharray={`${ratio * ringCircumference} ${ringCircumference}`} />
                </svg>
                <strong className="work-stats-value">
                  <span className="work-stats-number">{number}</span><span className="work-stats-percent">%</span>
                </strong>
              </div>
            </li>;
          })}
        </ul>
      </section>
    </div>
  </AppPage>;
}
