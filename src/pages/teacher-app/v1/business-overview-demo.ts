export const trends = {
  income: { label: '实收', values: [29680, 33020, 32040, 33240, 33520, 35575.30, 34520] },
  lessons: { label: '课消', values: [18200, 19370, 18550, 20200, 19960, 20610, 20350] },
} as const;

const currency = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });
export const money = (amount: number) => currency.format(amount).replace('CN¥', '¥');

export const workbenchBusinessMetrics = [
  ['实收', money(trends.income.values[5])],
  ['课消', money(trends.lessons.values[5])],
  ['满班率', '82%'],
] as const;
