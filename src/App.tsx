import { TeacherAppPage } from './pages/teacher-app/v1/TeacherAppPage';
import { SamplesPage } from './pages/samples/v1/SamplesPage';
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { Link, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { workbenchVersions } from './pages/teacher-app/v1/workbench-version';
import { rollcallVersions } from './pages/teacher-app/v1/rollcall-version';
import { loginVersions } from './pages/teacher-app/v1/login-version';
import { parseWorkStatsCounts } from './pages/teacher-app/v1/work-stats-config';
import { Workspace } from './pages/Workspace';
import { MobilePreview } from './pages/MobilePreview';
import { getPreviewBrand } from './theme-preview';

const systemAppearance = window.matchMedia('(prefers-color-scheme: dark)');

function subscribeToSystemAppearance(onChange: () => void) {
  systemAppearance.addEventListener('change', onChange);
  return () => systemAppearance.removeEventListener('change', onChange);
}

export function App() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  useEffect(() => {
    if (window.parent === window) return;
    window.parent.postMessage({ type: 'ssx-preview-location', pathname: location.pathname, search: location.search }, window.location.origin);
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (window.parent === window) return;
    function onPreviewConfig(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type !== 'ssx-preview-config' || location.pathname !== '/pages/teacher-app/v1') return;
      const { key, value }: { key: unknown; value: unknown } = event.data;
      if (key === 'workStats') {
        if (typeof value !== 'string' || (value && !parseWorkStatsCounts(value))) return;
        setParams((previous) => {
          const next = new URLSearchParams(previous);
          if (value) next.set('workStats', value); else next.delete('workStats');
          return next;
        }, { replace: true });
        return;
      }
      if (key !== 'workbenchReport' && key !== 'workbenchVersion' && key !== 'rollcallVersion' && key !== 'loginVersion' && key !== 'manualAllocation' && key !== 'dynamicCharge' && key !== 'scheduleConflict' && key !== 'rollCallEmpty') return;
      const allowedValues = {
        workbenchVersion: ['', ...workbenchVersions],
        rollcallVersion: ['', ...rollcallVersions],
        loginVersion: ['', ...loginVersions],
        workbenchReport: ['', 'hidden'],
        manualAllocation: ['', '0'],
        dynamicCharge: ['', '1'],
        scheduleConflict: ['', '1'],
        rollCallEmpty: ['', '1'],
      }[key];
      if (typeof value !== 'string' || !allowedValues.includes(value)) return;
      setParams((previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value); else next.delete(key);
        return next;
      }, { replace: true });
    }
    window.addEventListener('message', onPreviewConfig);
    return () => window.removeEventListener('message', onPreviewConfig);
  }, [setParams, location.pathname]);
  const systemDark = useSyncExternalStore(subscribeToSystemAppearance, () => systemAppearance.matches);
  const appearance = params.get('theme');
  const mode = appearance === 'dark' || (appearance === 'system' && systemDark) ? 'dark' : 'light';
  const brand = getPreviewBrand(params.get('brand'));
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.colorMode = mode;
    const swatches = brand?.[mode].swatches ?? [];
    for (const swatch of swatches) root.style.setProperty(`--role-brand-${swatch.step}`, `var(${swatch.cssVariable})`);
    return () => {
      for (const swatch of swatches) root.style.removeProperty(`--role-brand-${swatch.step}`);
    };
  }, [brand, mode]);
  const onToggleTheme = () => setParams((previous) => { previous.set('theme', mode === 'light' ? 'dark' : 'light'); return previous; }, { replace: true });
  const workspace = <Workspace mode={mode} brand={brand} onToggleTheme={onToggleTheme} />;
  return <Routes>
    <Route path="/" element={workspace} />
    <Route path="/pages/teacher-app/v1" element={<TeacherAppPage />} />
    <Route path="/pages/samples/v1" element={<SamplesPage />} />
    <Route path="/mobile" element={<MobilePreview />} />
    <Route path="/handoff" element={workspace} />
    <Route path="/palette" element={workspace} />
    <Route path="/palette/modules" element={workspace} />
    <Route path="/roles" element={workspace} />
    <Route path="/tokens" element={workspace} />
    <Route path="*" element={<main className="not-found"><h1>页面不存在</h1><p>这个设计页面可能尚未添加。</p><Link className="text-link" to="/">返回工作区</Link></main>} />
  </Routes>;
}
