import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Toggle } from '../components/ui/Toggle';
import { PhoneAccess } from '../components/PhoneAccess';
import { DevicePreview } from '../components/DevicePreview';
import { WorkspaceConfig } from '../components/WorkspaceConfig';
import { PreviewSettings } from '../components/PreviewSettings';
import { archivedBusinessPages, businessPages } from '../page-registry';
import { Handoff } from './Handoff';
import { Palette } from './Palette';
import { ModuleColors } from './ModuleColors';
import { Roles } from './Roles';
import { SemanticTokens } from './SemanticTokens';
import { useTokenNotices } from './use-token-notices';
import { resolveWorkbenchVersion } from './teacher-app/v1/workbench-version';
import { resolveRollcallVersion } from './teacher-app/v1/rollcall-version';
import { resolveLoginVersion } from './teacher-app/v1/login-version';
import { defaultWorkStatsCounts, parseWorkStatsCounts, serializeWorkStatsCounts } from './teacher-app/v1/work-stats-config';
import { businessPreviewKey, businessPreviewLabels, componentNavGroups } from '../components/component-nav';
import { defaultBrandName, previewBrands, previewThemeQuery, type ColorMode, type PreviewBrand } from '../theme-preview';

export function Workspace({ mode, brand, onToggleTheme }: { mode: ColorMode; brand?: PreviewBrand; onToggleTheme: () => void }) {
  const [params, setParams] = useSearchParams();
  const tokenNotices = useTokenNotices();
  const { pathname } = useLocation();
  const handoff = pathname === '/handoff';
  const palette = pathname === '/palette';
  const modulePalette = pathname === '/palette/modules';
  const roles = pathname === '/roles';
  const semantic = pathname === '/tokens';
  const tokenLayer = palette || modulePalette || roles || semantic;
  const selectedPage = businessPages.find((page) => page.id === params.get('page'));
  const isTeacherApp = selectedPage?.id === 'teacher-app';
  const [width, setWidth] = useState(390);
  const component = params.get('component');
  const businessPreview = Boolean(component && Object.hasOwn(businessPreviewLabels, component));
  const componentPreview = !selectedPage && !handoff && !tokenLayer;
  const themeQuery = previewThemeQuery(mode, brand);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [showAvailability, setShowAvailability] = useState(() => params.get('availability') !== '0');
  const [showCampusLocation, setShowCampusLocation] = useState(() => params.get('campusLocation') !== '0');
  const [dailyCharge, setDailyCharge] = useState(() => params.get('dailyCharge') === '1');
  const [showRollCallTags, setShowRollCallTags] = useState(() => params.get('studentTags') !== '0');
  const [rollCallDemoFill, setRollCallDemoFill] = useState(() => params.get('demoFill') === '1');
  const [previewLocation, setPreviewLocation] = useState<{ pathname: string; search: string } | null>(null);
  const previewPage = previewLocation ? [...businessPages, ...archivedBusinessPages].find((page) => page.route === previewLocation.pathname) : undefined;
  const matchesPage = !!selectedPage && !!previewPage && previewPage.id === selectedPage.id;
  const currentPage = matchesPage ? previewPage : selectedPage;
  const currentParams = matchesPage && previewLocation ? new URLSearchParams(previewLocation.search) : params;
  const currentPageName = currentPage?.name;
  const workStatsCounts = parseWorkStatsCounts(currentParams.get('workStats')) ?? defaultWorkStatsCounts();
  // Live config is sent to the running preview. Only the workspace URL seeds the iframe.
  const appParams = (isTeacherApp ? ['appNav', 'appBack', 'appAction', 'workbenchReport', 'workbenchVersion', 'rollcallVersion', 'loginVersion', 'workStats', 'scheduleConflict', 'rollCallEmpty'] : []).map(key => params.has(key) ? `${key}=${encodeURIComponent(params.get(key)!)}` : '').filter(Boolean);
  const initialAllocationParam = isTeacherApp && params.get('manualAllocation') === '0' ? '&manualAllocation=0' : '';
  const initialDynamicChargeParam = isTeacherApp && params.get('dynamicCharge') === '1' ? '&dynamicCharge=1' : '';
  const directRoute = selectedPage
    ? `${selectedPage.route}?${[themeQuery, ...appParams].join('&')}${initialAllocationParam}${initialDynamicChargeParam}`
    : `/mobile?${themeQuery}${component ? `&component=${encodeURIComponent(component)}` : ''}`;
  const iframeRoute = `${directRoute}&chrome=${selectedPage ? 'app' : 'status'}${isTeacherApp && dailyCharge ? '&dailyCharge=1' : ''}${isTeacherApp && !showRollCallTags ? '&studentTags=0' : ''}${isTeacherApp && rollCallDemoFill ? '&demoFill=1' : ''}`;
  const directParams = new URLSearchParams(previewLocation?.search);
  directParams.delete('chrome');
  const activeDirectRoute = matchesPage && currentPage && previewLocation
    ? `${currentPage.route}?${directParams}`
    : `${directRoute}${businessPreview && !showAvailability ? '&availability=0' : ''}${businessPreview && !showCampusLocation ? '&campusLocation=0' : ''}`;
  function updatePreviewConfig(key: 'workbenchReport' | 'workbenchVersion' | 'rollcallVersion' | 'loginVersion' | 'manualAllocation' | 'dynamicCharge' | 'workStats' | 'scheduleConflict' | 'rollCallEmpty', value: string) {
    document.querySelector('iframe')?.contentWindow?.postMessage({ type: 'ssx-preview-config', key, value }, window.location.origin);
  }
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== document.querySelector('iframe')?.contentWindow) return;
      if (event.data?.type === 'ssx-preview-location' && typeof event.data.pathname === 'string' && typeof event.data.search === 'string') {
        setPreviewLocation({ pathname: event.data.pathname, search: event.data.search });
        return;
      }
      if (event.data?.type !== 'ssx-preview-close') return;
      setParams((previous) => { const next = new URLSearchParams(previous); next.delete('page'); return next; });
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [setParams]);
  return <div className="workspace">
    <aside className="sidebar">
      <Link to={`/?${themeQuery}`} className="brand"><img className="brand-mark" src={`${import.meta.env.BASE_URL}brand/wone-logo.png`} alt="智校" /><span>智校设计<span className="brand-sub">APP WORKSPACE</span></span></Link>
      <div className="sidebar-group-label">设计工作区</div>
      <nav aria-label="工作区导航">
        <Link className={`nav-item ${selectedPage?.id === 'teacher-app' && !handoff ? 'active' : ''}`} to={`/?page=teacher-app&${themeQuery}`} aria-current={selectedPage?.id === 'teacher-app' && !handoff ? 'page' : undefined}><Icon name="apps" />教师端-app</Link>
      </nav>
      <div className="sidebar-group-label">组件与规范</div>
      <nav aria-label="组件与规范导航">
        <Link className={`nav-item ${componentPreview && !businessPreview ? 'active' : ''}`} to={`/?${themeQuery}`} aria-current={componentPreview && !businessPreview ? 'page' : undefined}><Icon name="apps" />组件预览<span className="nav-count">01</span></Link>
        <Link className={`nav-item ${componentPreview && businessPreview ? 'active' : ''}`} to={`/?component=${businessPreviewKey}&${themeQuery}`} aria-current={componentPreview && businessPreview ? 'page' : undefined}><Icon name="folder" />业务组件</Link>
      </nav>
      <div className="sidebar-group-label">Design Token</div>
      <nav aria-label="Design Token 分层导航">
        <Link className={`nav-item ${palette ? 'active' : ''}`} to={`/palette?${themeQuery}`} aria-current={palette ? 'page' : undefined}><Icon name="application" />色板<span className="nav-count">L1</span></Link>
        <Link className={`nav-item ${roles ? 'active' : ''}`} to={`/roles?${themeQuery}`} aria-current={roles ? 'page' : undefined}><Icon name="dashboard" />角色/Roles<span className="nav-count">L2</span></Link>
        <Link className={`nav-item ${semantic ? 'active' : ''}`} to={`/tokens?${themeQuery}`} aria-current={semantic ? 'page' : undefined}
          aria-description={tokenNotices.showSidebarDot ? '有新增 Token' : undefined} onClick={tokenNotices.markSidebarSeen}>
          <Icon name="file-copy-line" />语义/Semantic<span className="nav-count">L3</span>
          {tokenNotices.showSidebarDot && <i className="token-new-dot" aria-hidden="true" />}
        </Link>
      </nav>
      <div className="sidebar-group-label">模块配色</div>
      <nav aria-label="模块配色">
        <Link className={`nav-item ${modulePalette ? 'active' : ''}`} to={`/palette/modules?${themeQuery}`} aria-current={modulePalette ? 'page' : undefined}><Icon name="folder" />模块专属色</Link>
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-theme">
          <label className="sidebar-theme-row"><span>主色预览</span>
            <span className="sidebar-brand-picker">
              <span className="sidebar-brand-swatch" aria-hidden="true" />
              <select value={brand?.light.name ?? defaultBrandName} onChange={event => {
                const value = event.target.value;
                setParams(previous => {
                  const next = new URLSearchParams(previous);
                  if (value === defaultBrandName) next.delete('brand'); else next.set('brand', value);
                  return next;
                }, { replace: true });
              }}>
                {previewBrands.map(({ light }) => <option key={light.name} value={light.name}>
                  {light.label.replace('（亮）', '')}
                </option>)}
              </select>
              <Icon name="down" size="sm" className="sidebar-brand-chevron" />
            </span>
          </label>
          <div className="sidebar-theme-row"><span>深色预览</span>
            <Toggle label="深色预览" size="sm" content="theme" checked={mode === 'dark'} onChange={onToggleTheme} />
          </div>
        </div>
        <div className="sidebar-footer"><span className="status-dot" />本地设计项目<small>SSX App Design · v0.1.0</small></div>
      </div>
    </aside>

    <div className="workspace-main">
      <main className="workspace-content" hidden={handoff || tokenLayer}>
        <header className="preview-toolbar">
          <PreviewSettings width={width} onWidthChange={setWidth} />
          <div className="preview-links">
            {selectedPage?.figmaUrl && <a className="text-link" href={selectedPage.figmaUrl} target="_blank" rel="noreferrer">Figma 原稿 <Icon name="launch" /></a>}
            <a href={`#${activeDirectRoute}`} target="_blank" rel="noreferrer" className="text-link">独立打开 <Icon name="launch" /></a>
            <Button variant="text" size="sm" onClick={() => setPhoneOpen(true)}>手机预览 <Icon name="launch" /></Button>
          </div>
        </header>
        <div className="workspace-columns">
          {!selectedPage && !businessPreview && <aside className="component-browser" aria-label="组件分类">
            {componentNavGroups.map(group => <div className="component-browser-group" key={group.key}>
              <h2 className="component-browser-category">{group.label}</h2>
              {group.children.map(item => item.implemented
                ? <Link key={item.key} className={`component-browser-item${component === item.key ? ' active' : ''}`}
                    to={`/?component=${item.key}&${themeQuery}`} aria-current={component === item.key ? 'page' : undefined}>{item.label}</Link>
                : <span key={item.key} className="component-browser-item is-pending" title="待补充">{item.label}<small>待补充</small></span>)}
            </div>)}
          </aside>}
          <section className="preview-panel" aria-label="页面预览">
            <div className="preview-stage">
              <div className="device-scroll"><DevicePreview key={selectedPage?.id ?? 'components'} title={selectedPage ? `移动端${selectedPage.name}页面预览` : '移动端组件预览'} src={`./#${iframeRoute}`} width={width} height={selectedPage ? 858 : 700} shell={true} /></div>
            </div>
          </section>
          {(selectedPage && currentPage || businessPreview) && <aside className="page-config-panel" aria-label="当前页面配置"><WorkspaceConfig
            key={selectedPage && currentPage ? currentPage.id : 'business-components'}
            pageId={selectedPage && currentPage ? currentPage.id : 'business-components'}
            pageName={selectedPage && currentPage ? `${currentPageName} ${currentPage.version}` : (businessPreviewLabels[component!] ?? '业务组件')}
            showWorkbenchReport={currentParams.get('workbenchReport') !== 'hidden'}
            onShowWorkbenchReportChange={enabled => updatePreviewConfig('workbenchReport', enabled ? '' : 'hidden')}
            workbenchVersion={resolveWorkbenchVersion(currentParams.get('workbenchVersion'))}
            onWorkbenchVersionChange={version => updatePreviewConfig('workbenchVersion', version)}
            showAvailability={showAvailability}
            onShowAvailabilityChange={enabled => {
              setShowAvailability(enabled);
              document.querySelector('iframe')?.contentWindow?.postMessage(
                { type: 'ssx-business-availability', value: enabled },
                window.location.origin,
              );
            }}
            showCampusLocation={showCampusLocation}
            onShowCampusLocationChange={enabled => {
              setShowCampusLocation(enabled);
              document.querySelector('iframe')?.contentWindow?.postMessage(
                { type: 'ssx-business-campus-location', value: enabled },
                window.location.origin,
              );
            }}
            dynamicCharge={currentParams.get('dynamicCharge') === '1'}
            onDynamicChargeChange={enabled => updatePreviewConfig('dynamicCharge', enabled ? '1' : '')}
            manualAllocation={currentParams.get('manualAllocation') !== '0'}
            onManualAllocationChange={enabled => updatePreviewConfig('manualAllocation', enabled ? '' : '0')}
            dailyCharge={dailyCharge}
            onDailyChargeChange={enabled => {
              setDailyCharge(enabled);
              document.querySelector('iframe')?.contentWindow?.postMessage(
                { type: 'ssx-rollcall-daily-charge', value: enabled },
                window.location.origin,
              );
            }}
            showStudentTags={showRollCallTags}
            onShowStudentTagsChange={enabled => {
              setShowRollCallTags(enabled);
              document.querySelector('iframe')?.contentWindow?.postMessage(
                { type: 'ssx-rollcall-student-tags', value: enabled },
                window.location.origin,
              );
            }}
            rollCallDemoFill={rollCallDemoFill}
            onRollCallDemoFillChange={enabled => {
              setRollCallDemoFill(enabled);
              document.querySelector('iframe')?.contentWindow?.postMessage(
                { type: 'ssx-rollcall-demo-fill', value: enabled },
                window.location.origin,
              );
            }}
            rollcallVersion={resolveRollcallVersion(currentParams.get('rollcallVersion'))}
            onRollcallVersionChange={version => updatePreviewConfig('rollcallVersion', version)}
            loginVersion={resolveLoginVersion(currentParams.get('loginVersion'))}
            onLoginVersionChange={version => updatePreviewConfig('loginVersion', version)}
            workStatsCounts={workStatsCounts}
            onWorkStatsCountsChange={counts => {
              const serialized = serializeWorkStatsCounts(counts);
              updatePreviewConfig('workStats', serialized === serializeWorkStatsCounts(defaultWorkStatsCounts()) ? '' : serialized);
            }}
            scheduleConflict={currentParams.get('scheduleConflict') === '1'}
            onScheduleConflictChange={enabled => updatePreviewConfig('scheduleConflict', enabled ? '1' : '')}
            rollCallEmpty={currentParams.get('rollCallEmpty') === '1'}
            onRollCallEmptyChange={enabled => updatePreviewConfig('rollCallEmpty', enabled ? '1' : '')}
          /></aside>}
        </div>
      </main>
      {handoff && <Handoff mode={mode} themeQuery={themeQuery} />}
      {palette && <Palette />}
      {roles && <Roles brand={brand} />}
      {semantic && <SemanticTokens mode={mode} brand={brand} unread={tokenNotices.unread} onViewRead={tokenNotices.markTabSeen} />}
      {modulePalette && <ModuleColors mode={mode} />}
    </div>
    <PhoneAccess open={phoneOpen} onOpenChange={setPhoneOpen} route={activeDirectRoute} />
  </div>;
}
