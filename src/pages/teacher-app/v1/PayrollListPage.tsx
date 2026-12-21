import { useEffect, useRef, useState } from 'react';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Icon } from '../../../components/ui/Icon';
import { Picker } from '../../../components/ui/Picker';
import type { WheelColumn } from '../../../components/ui/WheelPicker';
import { AppPage } from './AppPage';
import { getPayrollMonths, payrollYears } from './payroll-data';
import './payroll.css';

const yearColumns: WheelColumn[] = [{
  key: 'year',
  label: '年份',
  options: payrollYears.map(year => ({ value: year, label: `${year}年` })),
}];

/** 我的工资条：顶部年份下拉（滚轮弹层），下方为该年份 12 月 → 1 月的工资列表。 */
export function PayrollListPage({ preview, year, onYearChange, onBack, onOpenMonth }: {
  preview: boolean;
  year: string;
  onYearChange: (year: string) => void;
  onBack: () => void;
  onOpenMonth: (key: string) => void;
}) {
  const [draftYear, setDraftYear] = useState<string[]>([year]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const months = getPayrollMonths(year);

  useEffect(() => {
    const scroller = barRef.current?.closest('.product-scroll');
    if (!scroller) return;
    const sync = () => setScrolled(scroller.scrollTop > 0);
    sync();
    scroller.addEventListener('scroll', sync, { passive: true });
    return () => scroller.removeEventListener('scroll', sync);
  }, []);

  return <AppPage title="我的工资条" preview={preview} backIcon="left" background="transparent" backLabel="返回我的" onBack={onBack}>
    <div className="payroll-page">
      <div ref={barRef} className="payroll-year-bar" data-scrolled={scrolled || undefined}>
        <button ref={triggerRef} type="button" className="payroll-year-trigger"
          aria-label={`切换工资年份，当前 ${year} 年`}
          onClick={() => { setDraftYear([year]); setPickerOpen(true); }}>
          <span>{year}年</span>
          <Icon name="down" size="sm" />
        </button>
      </div>
      <div className="payroll-month-group">
        <CellGroup label={`${year}年工资条`}>
          {months.map(month => <Cell key={month.key} label={month.title} arrow onClick={() => onOpenMonth(month.key)} />)}
        </CellGroup>
      </div>
    </div>
    <Picker open={pickerOpen} onOpenChange={setPickerOpen} title="选择年份"
      columns={yearColumns} value={draftYear} onChange={setDraftYear}
      onConfirm={() => { if (draftYear[0]) onYearChange(draftYear[0]); }}
      finalFocus={triggerRef} />
  </AppPage>;
}
