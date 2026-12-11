import { type ReactNode } from 'react';
import { describeScheduleRepeat, type ScheduleRepeat } from './schedule-form-model';
import './schedule-repeat-summary.css';

/**
 * 字段值里的重复规则：第一行排课方式（与字段标题同一行），下面是小字说明。
 * 小字固定分两行：第一行「日期区间 · 节数」，第二行「周几重复」；两行右边缘都与上面方式文字的右边缘对齐。
 * 只有按周排课才有第二行；「跳过节假日」跟在第二行末尾，不额外占一行。
 */
export function ScheduleRepeatSummary({ value }: { value: ScheduleRepeat }) {
  const description = describeScheduleRepeat(value);
  if (!description) return <>请选择</>;
  const count = <>{description.expected ? '预计排课：' : '排课 '}<span className="schedule-repeat-count">{description.count} 节</span></>;
  const lines: ReactNode[][] = [
    [description.prefix, count],
    [
      description.weekdaySummary,
      // 只有真的被上限截掉时才多说一句；上限大于区间节数时这句话是废话。
      description.limited ? `最多 ${description.maxCount} 节` : undefined,
      description.skipHolidays ? '跳过节假日' : undefined,
    ],
  ].map(line => line.filter(Boolean) as ReactNode[]).filter(line => line.length > 0);
  return <span className="schedule-repeat-value">
    <span className="schedule-repeat-value-title">{description.title}</span>
    <span className="schedule-repeat-value-detail">
      {lines.map((line, lineIndex) => <span className="schedule-repeat-value-line" key={lineIndex}>
        {line.map((segment, index) => <span className="schedule-repeat-value-segment" key={index}>{segment}</span>)}
      </span>)}
    </span>
  </span>;
}
