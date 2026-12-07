import type { CSSProperties } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { TabBar } from '../../../components/ui/TabBar';
import type { WorkbenchVersion } from './workbench-version';
import './workbench-navigation.css';

export type WorkbenchView = 'home' | 'features' | 'mine';

export function WorkbenchNavigation({ version = 'v2', view, onChange, onAira }: {
  version?: WorkbenchVersion;
  view: WorkbenchView;
  onChange: (view: WorkbenchView) => void;
  onAira: () => void;
}) {
  if (version === 'v1') {
    const activeView = view === 'features' ? 'home' : view;
    return <div className="workbench-navigation"><TabBar<'home' | 'aira' | 'mine'> label="工作台导航" active={activeView} items={[
      { id: 'home', label: '首页', marker: <span className="workbench-nav-marker"><Icon name="app-tab-home" size="lg" /></span> },
      { id: 'aira', label: 'AIRA', marker: <span className="workbench-aira-mark" aria-hidden="true">
        <Icon name="app-tab-aira" size="lg" />
      </span> },
      { id: 'mine', label: '我的', marker: <span className="workbench-nav-marker"><Icon name="app-tab-mine" size="lg" /></span> },
    ]} onSelect={id => id === 'aira' ? onAira() : onChange(id)} /></div>;
  }

  const activeIndex = view === 'features' ? 1 : view === 'mine' ? 2 : 0;
  return <div className="workbench-navigation is-v2" style={{ '--tab-index': activeIndex } as CSSProperties}>
    <TabBar<WorkbenchView> label="工作台导航" active={view} items={[
      { id: 'home', label: '首页', marker: <span className="workbench-nav-marker"><Icon name="tab-home" size="lg" /></span> },
      { id: 'features', label: '工作台', marker: <span className="workbench-nav-marker"><Icon name="tab-features" size="lg" /></span> },
      { id: 'mine', label: '我的', marker: <span className="workbench-nav-marker"><Icon name="tab-mine" size="lg" /></span> },
    ]} onSelect={onChange} />
    <button type="button" className="workbench-aira-fab" aria-label="AIRA" onClick={onAira}>
      <span className="workbench-aira-mark" aria-hidden="true"><Icon name="app-tab-aira" size="lg" /></span>
    </button>
  </div>;
}
