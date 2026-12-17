import { useEffect, useState } from 'react';
import { defaultWorkbenchVersion, isWorkbenchVersion, workbenchVersions, type WorkbenchVersion } from '../pages/teacher-app/v1/workbench-version';
import { defaultRollcallVersion, isRollcallVersion, rollcallVersions, type RollcallVersion } from '../pages/teacher-app/v1/rollcall-version';
import { readLoginSession } from '../pages/teacher-app/v1/login-session';
import { TeacherLoginDemoConfig } from './TeacherLoginDemoConfig';
import { Icon } from './ui/Icon';
import { Toggle } from './ui/Toggle';

type TeacherAppContext = 'login' | 'workbench' | 'other';
type BusinessPickerContext = 'campus' | 'room' | 'student' | 'students' | 'teacher' | 'teachers' | null;
const businessPickerLabels: Record<Exclude<BusinessPickerContext, null>, string> = {
  campus: '选择校区',
  room: '选择教室',
  student: '选择学员',
  students: '选择学员（多选）',
  teacher: '选择老师',
  teachers: '选择老师（多选）',
};

interface Props {
  pageId?: string;
  pageName?: string;
  showWorkbenchReport?: boolean;
  workbenchVersion?: WorkbenchVersion;
  onShowWorkbenchReportChange?: (enabled: boolean) => void;
  onWorkbenchVersionChange?: (version: WorkbenchVersion) => void;
  showAvailability?: boolean;
  onShowAvailabilityChange?: (enabled: boolean) => void;
  showCampusLocation?: boolean;
  onShowCampusLocationChange?: (enabled: boolean) => void;
  dynamicCharge?: boolean;
  onDynamicChargeChange?: (enabled: boolean) => void;
  manualAllocation?: boolean;
  onManualAllocationChange?: (enabled: boolean) => void;
  dailyCharge?: boolean;
  onDailyChargeChange?: (enabled: boolean) => void;
  showStudentTags?: boolean;
  onShowStudentTagsChange?: (enabled: boolean) => void;
  rollCallDemoFill?: boolean;
  onRollCallDemoFillChange?: (enabled: boolean) => void;
  rollcallVersion?: RollcallVersion;
  onRollcallVersionChange?: (version: RollcallVersion) => void;
}

export function WorkspaceConfig({ pageId, pageName, showWorkbenchReport = true, workbenchVersion = defaultWorkbenchVersion, onShowWorkbenchReportChange, onWorkbenchVersionChange, showAvailability = true, onShowAvailabilityChange, showCampusLocation = true, onShowCampusLocationChange, dynamicCharge = false, onDynamicChargeChange, manualAllocation = true, onManualAllocationChange, dailyCharge = false, onDailyChargeChange, showStudentTags = true, onShowStudentTagsChange, rollCallDemoFill = false, onRollCallDemoFillChange, rollcallVersion = defaultRollcallVersion, onRollcallVersionChange }: Props) {
  const [teacherAppContext, setTeacherAppContext] = useState<TeacherAppContext>(() => (readLoginSession().schoolId ? 'workbench' : 'login'));
  const [teacherAppTitle, setTeacherAppTitle] = useState<string>(() => (readLoginSession().schoolId ? '首页' : '登录'));
  const [rollCallActive, setRollCallActive] = useState(false);
  const [businessPicker, setBusinessPicker] = useState<BusinessPickerContext>(null);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'ssx-rollcall-context') {
        setRollCallActive(Boolean(event.data.active));
        return;
      }
      if (event.data?.type === 'ssx-business-picker-context') {
        const next = event.data.picker;
        setBusinessPicker(next === 'campus' || next === 'room' || next === 'student' || next === 'students' || next === 'teacher' || next === 'teachers' ? next : null);
        return;
      }
      if (event.data?.type !== 'ssx-teacher-app-context') return;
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
  const isTeacherHome = pageId === 'teacher-app' && teacherAppContext === 'workbench' && !rollCallActive;
  const showReportToggle = isTeacherHome && (workbenchVersion === 'v1' || workbenchVersion === 'v2');
  const showRollCallConfig = pageId === 'teacher-app' && rollCallActive;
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
        </> : showRollCallConfig ? <>
          <select aria-label="页面版本" value={rollcallVersion} onChange={event => {
            if (isRollcallVersion(event.target.value)) onRollcallVersionChange?.(event.target.value);
          }}>
            {rollcallVersions.map(version => <option key={version} value={version}>点名 {version}</option>)}
          </select>
          <Icon name="down" size="xs" className="config-version-chevron" />
        </> : <span>{(pageId === 'business-components' && businessPicker ? businessPickerLabels[businessPicker] : pageName) || '组件预览'}</span>}
      </div>
    </div>
    {showRollCallConfig && (
      <div className="config-toggles">
        <div className="config-toggle-row"><span>动态课消</span><Toggle label="动态课消" checked={dynamicCharge} onChange={onDynamicChargeChange} /></div>
        <div className="config-toggle-row"><span>手动分配课消订单</span><Toggle label="手动分配课消订单" checked={manualAllocation} onChange={onManualAllocationChange} /></div>
        <div className="config-toggle-row"><span>按天计费</span><Toggle label="按天计费" checked={dailyCharge} onChange={onDailyChargeChange} /></div>
        <div className="config-toggle-row"><span>学员标签</span><Toggle label="学员标签" checked={showStudentTags} onChange={onShowStudentTagsChange} /></div>
        <div className="config-toggle-row"><span>默认填入资料</span><Toggle label="默认填入资料" checked={rollCallDemoFill} onChange={onRollCallDemoFillChange} /></div>
      </div>
    )}
    {showReportToggle && (
      <div className="config-toggles">
        <div className="config-toggle-row"><span>显示经营数据专区</span><Toggle label="显示经营数据专区" checked={showWorkbenchReport} onChange={onShowWorkbenchReportChange} /></div>
      </div>
    )}
    {pageId === 'business-components' && businessPicker === 'campus' && (
      <div className="config-toggles">
        <div className="config-toggle-row"><span>显示地区定位</span><Toggle label="显示地区定位" checked={showCampusLocation} onChange={onShowCampusLocationChange} /></div>
      </div>
    )}
    {pageId === 'business-components' && businessPicker !== null && businessPicker !== 'campus' && (
      <div className="config-toggles">
        <div className="config-toggle-row"><span>显示闲忙</span><Toggle label="显示闲忙" checked={showAvailability} onChange={onShowAvailabilityChange} /></div>
      </div>
    )}
    {pageId === 'teacher-app' && teacherAppContext === 'login' && <TeacherLoginDemoConfig />}
  </section>;
}
