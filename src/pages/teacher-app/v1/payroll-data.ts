/** 我的工资条：本地模拟数据。页面不连接生产接口，金额与发薪日期均为演示值。 */

export const payrollYears = ['2022', '2023', '2024', '2025', '2026'];

export interface PayrollItem {
  label: string;
  amount: number;
}

export interface PayrollMonth {
  /** `${year}-${month}` */
  key: string;
  year: number;
  month: number;
  title: string;
  netPay: number;
  payDate: string;
  items: PayrollItem[];
}

const currency = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });
export const formatPayrollAmount = (amount: number) => currency.format(amount).replace('CN¥', '¥');

/** 年份对应的月份数：过去年份 12 个月，当前年份只到当前月；演示数据以 2026-12 为当前月。 */
const currentYear = 2026;
const currentMonth = 12;

function monthCount(year: number) {
  if (year > currentYear) return 0;
  return year === currentYear ? Math.min(12, currentMonth) : 12;
}

/** 稳定伪随机：同一年月的演示金额固定，不随渲染顺序变化。 */
function variation(year: number, month: number, seed: number) {
  return ((year * 37 + month * 17 + seed * 53) % 13) * 60;
}

function buildMonth(year: number, month: number): PayrollMonth {
  const base = 3600 + (year - 2022) * 180 + variation(year, month, 1);
  const lesson = 2100 + variation(year, month, 2);
  const bonus = variation(year, month, 3) + (month === 12 ? 800 : 0);
  const insurance = 620 + (year - 2022) * 24;
  const deduction = variation(year, month, 4) / 4;
  const netPay = base + lesson + bonus - insurance - deduction;
  const payYear = month === 12 ? year + 1 : year;
  const payMonth = month === 12 ? 1 : month + 1;
  return {
    key: `${year}-${month}`,
    year,
    month,
    title: `${month}月-工资`,
    netPay,
    payDate: `${payYear}年${payMonth}月10日`,
    items: [
      { label: '基本工资', amount: base },
      { label: '课时费', amount: lesson },
      { label: '奖金', amount: bonus },
      { label: '五险一金', amount: -insurance },
      { label: '扣款', amount: -deduction },
      { label: '实发工资', amount: netPay },
    ],
  };
}

/** 按 12 月 → 1 月倒序列出该年份的工资条。 */
export function getPayrollMonths(year: string): PayrollMonth[] {
  const numericYear = Number(year);
  const count = monthCount(numericYear);
  return Array.from({ length: count }, (_, index) => buildMonth(numericYear, count - index));
}

export function getPayrollMonth(key: string): PayrollMonth | undefined {
  const [year, month] = key.split('-').map(Number);
  if (!payrollYears.includes(String(year)) || month > monthCount(year)) return undefined;
  return buildMonth(year, month);
}
