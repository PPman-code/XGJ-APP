import { Icon } from '../../../components/ui/Icon';
import { TabBar } from '../../../components/ui/TabBar';
import type { WorkbenchVersion } from './workbench-version';
import './workbench-navigation.css';

export type WorkbenchView = 'home' | 'features' | 'mine';

function navigationMarker(icon: 'tab-home' | 'tab-features' | 'tab-mine', selected: boolean) {
  return <span className="workbench-nav-marker"><Icon name={selected ? `${icon}-selected` : icon} size="lg" /></span>;
}

export function WorkbenchNavigation({ version = 'v2', view, onChange, onAira }: {
  version?: WorkbenchVersion;
  view: WorkbenchView;
  onChange: (view: WorkbenchView) => void;
  onAira: () => void;
}) {
  if (version === 'v1') {
    const activeView = view === 'features' ? 'home' : view;
    return <div className="workbench-navigation"><TabBar<'home' | 'aira' | 'mine'> label="工作台导航" active={activeView} items={[
      { id: 'home', label: '首页', marker: navigationMarker('tab-home', activeView === 'home') },
      { id: 'aira', label: 'AIRA', marker: <span className="workbench-aira-mark" aria-hidden="true">
        <Icon name="app-tab-aira" size="lg" />
      </span> },
      { id: 'mine', label: '我的', marker: navigationMarker('tab-mine', activeView === 'mine') },
    ]} onSelect={id => id === 'aira' ? onAira() : onChange(id)} /></div>;
  }

  return <div className="workbench-navigation is-v2">
    <TabBar<WorkbenchView> label="工作台导航" active={view} items={[
      { id: 'home', label: '首页', marker: navigationMarker('tab-home', view === 'home') },
      { id: 'features', label: '工作台', marker: navigationMarker('tab-features', view === 'features') },
      { id: 'mine', label: '我的', marker: navigationMarker('tab-mine', view === 'mine') },
    ]} onSelect={onChange} />
    <button type="button" className="workbench-aira-fab" aria-label="AIRA" onClick={onAira}>
      <span className="workbench-aira-mark" aria-hidden="true"><Icon name="app-tab-aira" size="lg" /></span>
    </button>
  </div>;
}
