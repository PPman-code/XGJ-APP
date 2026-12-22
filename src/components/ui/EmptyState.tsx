import type { ReactNode } from 'react';
import { EmptyStateIllustration } from './EmptyStateIllustration';
import './EmptyState.css';

/**
 * 通用空状态：管仔插画 + 下方提示文案，可再带一个操作（如「重置筛选」）。
 * 各页原有间距、颜色和字号差异通过 className 保留，组件只统一结构与基线。
 */
export function EmptyState({ message, action, className = '', role = 'status', as: Tag = 'div' }: {
  /** 插画下方的一行提示文案。 */
  message: ReactNode;
  /** 可选操作区，排在提示下方，例如重置筛选按钮。 */
  action?: ReactNode;
  className?: string;
  role?: 'status' | 'alert';
  /** 列表项内的空态（如点名搜索里的 li）可改用 li。 */
  as?: 'div' | 'li';
}) {
  return <Tag className={['empty-state', className].filter(Boolean).join(' ')} role={role}>
    <EmptyStateIllustration />
    <p className="empty-state-message">{message}</p>
    {action}
  </Tag>;
}
