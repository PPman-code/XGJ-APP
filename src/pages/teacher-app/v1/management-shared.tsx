import { Icon } from '../../../components/ui/Icon';

export type ManagementScope = 'mine' | 'all';
export type ManagementMode = 'students' | 'classes';

export function ManagementScopeToggle({ scope, onChange }: { scope: ManagementScope; onChange: (scope: ManagementScope) => void }) {
  return <button type="button" className="management-scope-toggle"
    aria-label={`切换查看范围，当前${scope === 'mine' ? '我的' : '全部'}`}
    onClick={() => onChange(scope === 'mine' ? 'all' : 'mine')}>
    <span>{scope === 'mine' ? '我的' : '全部'}</span>
    <Icon name="swap" size="sm" />
  </button>;
}
