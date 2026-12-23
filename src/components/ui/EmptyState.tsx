import type { ReactNode } from 'react';
import { EmptyStateIllustration } from './EmptyStateIllustration';
import './EmptyState.css';

/**
 * 通用空状态：管仔插画 + 主提示文案，可选补充注释与操作按钮（如「添加学员」「重置筛选」）。
 * 各页原有间距、颜色和字号差异通过 className 保留，组件只统一结构与基线。
 */
export function EmptyState({ icon, message, description, action, className = '', role = 'status', as: Tag = 'div' }: {
  /** 可选自定义图标，默认使用管仔空状态插画。 */
  icon?: ReactNode;
  /** 插画下方的主提示文案。 */
  message: ReactNode;
  /** 可选补充注释文案，排在主提示下方。 */
  description?: ReactNode;
  /** 可选操作区，排在提示下方，例如重置筛选或添加按钮。 */
  action?: ReactNode;
  className?: string;
  role?: 'status' | 'alert';
  /** 列表项内的空态（如点名搜索里的 li）可改用 li。 */
  as?: 'div' | 'li';
}) {
  return <Tag className={['empty-state', className].filter(Boolean).join(' ')} role={role}>
    {icon ?? <EmptyStateIllustration />}
    {description ? (
      <div className="empty-state-copy">
        <p className="empty-state-message">{message}</p>
        <p className="empty-state-description">{description}</p>
      </div>
    ) : (
      <p className="empty-state-message">{message}</p>
    )}
    {action}
  </Tag>;
}
