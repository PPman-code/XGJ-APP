/**
 * 工作统计（教师端 App）演示指标与右侧「页面配置」的进度控制共用一份数据定义。
 * 环形进度 = 完成数 / 总数；环色按达成率分级：低于 60% 警示、低于 30% 危险。
 */
export interface WorkStatsMetric {
  key: string;
  label: string;
  completed: number;
  total: number;
  completedLabel: string;
  totalLabel: string;
  unit: string;
}

export const workStatsMetrics: readonly WorkStatsMetric[] = [
  { key: 'teach', label: '上课率', completed: 4, total: 5, completedLabel: '已上', totalLabel: '共计', unit: '节' },
  { key: 'attendance', label: '出勤率', completed: 38, total: 42, completedLabel: '实到', totalLabel: '应到', unit: '人' },
  { key: 'evaluation', label: '评价率', completed: 30, total: 38, completedLabel: '已评价', totalLabel: '应评价', unit: '人' },
];

/** 环色分级阈值（达成率）：< 危险线 为危险，< 警示线 为警示，否则品牌色。 */
export const workStatsDangerRate = 0.3;
export const workStatsWarningRate = 0.6;

export function workStatsTone(ratio: number): 'brand' | 'warning' | 'danger' {
  if (ratio < workStatsDangerRate) return 'danger';
  if (ratio < workStatsWarningRate) return 'warning';
  return 'brand';
}

export function defaultWorkStatsCounts(): number[] {
  return workStatsMetrics.map(metric => metric.completed);
}

/** 解析 URL / 配置面板传入的完成数，如「2,12,30」，越界按 0..总数 收敛；格式不对返回 null。 */
export function parseWorkStatsCounts(value: string | null | undefined): number[] | null {
  if (!value) return null;
  const parts = value.split(',');
  if (parts.length !== workStatsMetrics.length || parts.some(part => !/^\d{1,3}$/.test(part))) return null;
  return parts.map((part, index) => Math.min(Math.max(Number(part), 0), workStatsMetrics[index].total));
}

export function serializeWorkStatsCounts(counts: readonly number[]): string {
  return counts.map((count, index) => Math.min(Math.max(Math.round(count), 0), workStatsMetrics[index].total)).join(',');
}
