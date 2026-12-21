import { Icon } from './Icon';
import './Steps.css';

export interface StepItem {
  title: string;
}

export interface StepsProps {
  items: readonly (string | StepItem)[];
  /** 1-based current step index. */
  current: number;
  /** vertical: 圆点在上文字在下；inline: 圆点与文字同行。 */
  variant?: 'vertical' | 'inline';
  label?: string;
  className?: string;
}

/** Horizontal step indicator supporting 2+ steps (finish / process / default). */
export function Steps({ items, current, variant = 'vertical', label = '步骤进度', className = '' }: StepsProps) {
  return (
    <ol
      className={['ssx-steps', `ssx-steps--${variant}`, className].filter(Boolean).join(' ')}
      aria-label={label}
    >
      {items.map((item, index) => {
        const stepNum = index + 1;
        const title = typeof item === 'string' ? item : item.title;
        const status = stepNum < current ? 'finish' : stepNum === current ? 'process' : 'default';
        const prevDone = index > 0 && stepNum - 1 < current;
        const nextDone = index < items.length - 1 && status === 'finish';

        if (variant === 'inline') {
          return (
            <li
              key={`${stepNum}-${title}`}
              className="ssx-step ssx-step--inline"
              data-status={status}
              data-last={index === items.length - 1 || undefined}
              aria-current={status === 'process' ? 'step' : undefined}
            >
              <span className="ssx-step-dot">
                {status === 'finish' ? <Icon name="check" size="sm" /> : stepNum}
              </span>
              <span className="ssx-step-title">{title}</span>
              {index < items.length - 1 && (
                <span className="ssx-step-line" data-done={nextDone || undefined} aria-hidden="true" />
              )}
            </li>
          );
        }

        return (
          <li
            key={`${stepNum}-${title}`}
            className="ssx-step"
            data-status={status}
            aria-current={status === 'process' ? 'step' : undefined}
          >
            <div className="ssx-step-track" aria-hidden="true">
              <span
                className="ssx-step-line"
                data-hidden={index === 0 || undefined}
                data-done={prevDone || undefined}
              />
              <span className="ssx-step-dot">
                {status === 'finish' ? <Icon name="check" size="sm" /> : stepNum}
              </span>
              <span
                className="ssx-step-line"
                data-hidden={index === items.length - 1 || undefined}
                data-done={nextDone || undefined}
              />
            </div>
            <span className="ssx-step-title">{title}</span>
          </li>
        );
      })}
    </ol>
  );
}
