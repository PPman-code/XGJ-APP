import { Cell, CellGroup } from '../../../components/ui/Cell';
import { AppPage } from './AppPage';
import { formatPayrollAmount, getPayrollMonth } from './payroll-data';
import './payroll.css';

/** 工资页面：顶部实发工资与发薪日期卡片，下方为明细列表（本地模拟数据）。 */
export function PayrollDetailPage({ preview, monthKey, onBack }: {
  preview: boolean;
  monthKey: string;
  onBack: () => void;
}) {
  const month = getPayrollMonth(monthKey);
  const title = month ? `${month.year}年${month.title}` : '工资明细';

  return <AppPage title={title} preview={preview} backIcon="left" background="transparent" backLabel="返回我的工资条" onBack={onBack}>
    <div className="payroll-page">
      {month ? <>
        <section className="payroll-summary-card" aria-label="工资概况">
          <span className="payroll-summary-label">实发工资</span>
          <strong className="payroll-summary-amount">{formatPayrollAmount(month.netPay)}</strong>
          <span className="payroll-summary-date">发工资日期：{month.payDate}</span>
        </section>
        <div className="payroll-detail-group">
          <CellGroup label="工资明细">
            {month.items.map(item => <Cell key={item.label} label={item.label}
              value={<span className="payroll-item-amount" data-total={item.label === '实发工资' || undefined}>{formatPayrollAmount(item.amount)}</span>} />)}
          </CellGroup>
        </div>
      </> : <p className="payroll-empty">暂无工资条</p>}
    </div>
  </AppPage>;
}
