import { useEffect, useRef } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { AppPage } from './AppPage';
import { workStatsMetrics, workStatsTone } from './work-stats-config';
import './work-stats.css';

const formatPercent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 });
// 圆环 SVG：viewBox 80，r=37，描边 6（与 CSS 里的 stroke-width 一致）。
const ringRadius = 37;
const ringCircumference = 2 * Math.PI * ringRadius;

export function WorkStatsPage({ preview, name, school, photo, onBack, counts }: {
  preview: boolean; name: string; school: string; photo: string; onBack: () => void;
  /** 右侧「页面配置」控制的各指标完成数（顺序同 workStatsMetrics）；不传时用演示默认值。 */
  counts?: readonly number[];
}) {
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);

  // 通知工作区右侧页面配置面板：当前在工作统计页，可显示「工作统计 v1」进度控制。
  useEffect(() => {
    if (window.parent === window) return;
    window.parent.postMessage({ type: 'ssx-work-stats-context', active: true }, window.location.origin);
    return () => {
      window.parent.postMessage({ type: 'ssx-work-stats-context', active: false }, window.location.origin);
    };
  }, []);

  return <AppPage title="工作统计" preview={preview} enterFromRight background="transparent" backLabel="返回我的" onBack={onBack}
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
          {workStatsMetrics.map((metric, index) => {
            const completed = Math.min(Math.max(counts?.[index] ?? metric.completed, 0), metric.total);
            const ratio = completed / metric.total;
            // 百分比拆成数字与「%」：数字用专用数字字体，「%」小一号并与数字底部对齐。
            const number = formatPercent.format(ratio).split('%')[0];
            const tone = workStatsTone(ratio);
            return <li className="work-stats-metric" key={metric.key} data-tone={tone}>
              <div className="work-stats-metric-text">
                <h3>{metric.label}</h3>
                <p>{metric.completedLabel} {completed} {metric.unit} / {metric.totalLabel} {metric.total} {metric.unit}</p>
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
