import { useEffect, useState } from 'react';
import { defaultWorkbenchVersion, isWorkbenchVersion, workbenchVersions, type WorkbenchVersion } from '../pages/teacher-app/v1/workbench-version';
import { readLoginSession } from '../pages/teacher-app/v1/login-session';
import { TeacherLoginDemoConfig } from './TeacherLoginDemoConfig';
import { Icon } from './ui/Icon';
import { Toggle } from './ui/Toggle';

type TeacherAppContext = 'login' | 'workbench' | 'other';

interface Props {
  pageId?: string;
  pageName?: string;
  showWorkbenchReport?: boolean;
  workbenchVersion?: WorkbenchVersion;
  onShowWorkbenchReportChange?: (enabled: boolean) => void;
  onWorkbenchVersionChange?: (version: WorkbenchVersion) => void;
}

export function WorkspaceConfig({ pageId, pageName, showWorkbenchReport = true, workbenchVersion = defaultWorkbenchVersion, onShowWorkbenchReportChange, onWorkbenchVersionChange }: Props) {
  const [teacherAppContext, setTeacherAppContext] = useState<TeacherAppContext>(() => (readLoginSession().schoolId ? 'workbench' : 'login'));
  const [teacherAppTitle, setTeacherAppTitle] = useState<string>(() => (readLoginSession().schoolId ? '首页' : '登录'));
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== 'ssx-teacher-app-context') return;
      const context = event.data.context;
      if (context === 'login' || context === 'workbench' || context === 'other') {
        setTeacherAppContext(context);
      }
      if (typeof event.data.title === 'string' && event.data.title) {
        setTeacherAppTitle(event.data.title);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  const isTeacherHome = pageId === 'teacher-app' && teacherAppContext === 'workbench';
  const showReportToggle = isTeacherHome && (workbenchVersion === 'v1' || workbenchVersion === 'v2');
  return <section className="workspace-config" aria-label="页面配置">
    <div className="config-heading">
      <h2>页面配置</h2>
      <div className="config-page-version">
        {isTeacherHome ? <>
          <select aria-label="页面版本" value={workbenchVersion} onChange={event => {
            if (isWorkbenchVersion(event.target.value)) onWorkbenchVersionChange?.(event.target.value);
          }}>
            {workbenchVersions.map(version => <option key={version} value={version}>{teacherAppTitle} {version}</option>)}
          </select>
          <Icon name="down" size="xs" className="config-version-chevron" />
        </> : <span>{pageName || '组件预览'}</span>}
      </div>
    </div>
    {showReportToggle && (
      <div className="config-toggles">
        <div className="config-toggle-row"><span>显示经营数据专区</span><Toggle label="显示经营数据专区" checked={showWorkbenchReport} onChange={onShowWorkbenchReportChange} /></div>
      </div>
    )}
    {pageId === 'teacher-app' && teacherAppContext === 'login' && <TeacherLoginDemoConfig />}
  </section>;
}
