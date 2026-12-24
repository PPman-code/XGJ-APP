import { useEffect, useState } from 'react';
import { defaultWorkbenchVersion, isWorkbenchVersion, workbenchVersions, type WorkbenchVersion } from '../pages/teacher-app/v1/workbench-version';
import { defaultRollcallVersion, isRollcallVersion, rollcallVersions, type RollcallVersion } from '../pages/teacher-app/v1/rollcall-version';
import { defaultLoginVersion, isLoginVersion, loginVersions, type LoginVersion } from '../pages/teacher-app/v1/login-version';
import { readLoginSession } from '../pages/teacher-app/v1/login-session';
import { workStatsDangerRate, workStatsMetrics, workStatsWarningRate, workStatsTone } from '../pages/teacher-app/v1/work-stats-config';
import { TeacherLoginDemoConfig } from './TeacherLoginDemoConfig';
import { Button } from './ui/Button';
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
  loginVersion?: LoginVersion;
  onLoginVersionChange?: (version: LoginVersion) => void;
  workStatsCounts?: readonly number[];
  onWorkStatsCountsChange?: (counts: number[]) => void;
  scheduleConflict?: boolean;
  onScheduleConflictChange?: (enabled: boolean) => void;
  rollCallEmpty?: boolean;
  onRollCallEmptyChange?: (enabled: boolean) => void;
}

export function WorkspaceConfig({ pageId, pageName, showWorkbenchReport = true, workbenchVersion = defaultWorkbenchVersion, onShowWorkbenchReportChange, onWorkbenchVersionChange, showAvailability = true, onShowAvailabilityChange, showCampusLocation = true, onShowCampusLocationChange, dynamicCharge = false, onDynamicChargeChange, manualAllocation = true, onManualAllocationChange, dailyCharge = false, onDailyChargeChange, showStudentTags = true, onShowStudentTagsChange, rollCallDemoFill = false, onRollCallDemoFillChange, rollcallVersion = defaultRollcallVersion, onRollcallVersionChange, loginVersion = defaultLoginVersion, onLoginVersionChange, workStatsCounts = workStatsMetrics.map(metric => metric.completed), onWorkStatsCountsChange, scheduleConflict = false, onScheduleConflictChange, rollCallEmpty = false, onRollCallEmptyChange }: Props) {
  const [teacherAppContext, setTeacherAppContext] = useState<TeacherAppContext>(() => (readLoginSession().schoolId ? 'workbench' : 'login'));
  const [teacherAppTitle, setTeacherAppTitle] = useState<string>(() => (readLoginSession().schoolId ? '首页' : '登录'));
  const [activePageTitle, setActivePageTitle] = useState<string>('');
  const [airaPopupActive, setAiraPopupActive] = useState(false);
  const [airaPermission, setAiraPermission] = useState(true);
  useEffect(() => {
    if (!airaPopupActive) return;
    document.querySelector<HTMLIFrameElement>('.device-frame iframe')?.contentWindow?.postMessage(
      { type: 'ssx-aira-popup-permission', enabled: airaPermission },
      window.location.origin,
    );
  }, [airaPopupActive, airaPermission]);
  const [rollCallActive, setRollCallActive] = useState(false);
  const [rollCallListActive, setRollCallListActive] = useState(false);
  const [workStatsActive, setWorkStatsActive] = useState(false);
  const [scheduleFormActive, setScheduleFormActive] = useState(false);
  const [ocrUploadActive, setOcrUploadActive] = useState(false);
  const [businessPicker, setBusinessPicker] = useState<BusinessPickerContext>(null);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'ssx-aira-popup-context') {
        if (event.source === document.querySelector<HTMLIFrameElement>('.device-frame iframe')?.contentWindow) {
          setAiraPopupActive(event.data.active === true);
        }
        return;
      }
      if (event.data?.type === 'ssx-rollcall-context') {
        setRollCallActive(Boolean(event.data.active));
        return;
      }
      if (event.data?.type === 'ssx-rollcall-list-context') {
        setRollCallListActive(Boolean(event.data.active));
        return;
      }
      if (event.data?.type === 'ssx-work-stats-context') {
        setWorkStatsActive(Boolean(event.data.active));
        return;
      }
      if (event.data?.type === 'ssx-schedule-form-context') {
        setScheduleFormActive(Boolean(event.data.active));
        return;
      }
      if (event.data?.type === 'ssx-ocr-upload-context') {
        setOcrUploadActive(Boolean(event.data.active));
        return;
      }
      if (event.data?.type === 'ssx-business-picker-context') {
        const next = event.data.picker;
        setBusinessPicker(next === 'campus' || next === 'room' || next === 'student' || next === 'students' || next === 'teacher' || next === 'teachers' ? next : null);
        return;
      }
      if (event.data?.type === 'ssx-active-page-title') {
        if (typeof event.data.title === 'string' && event.data.title) {
          setActivePageTitle(event.data.title);
        }
        return;
      }
      if (event.data?.type !== 'ssx-teacher-app-context') return;
      const context = event.data.context;
      if (context === 'login' || context === 'workbench' || context === 'other') {
        setTeacherAppContext(context);
        if (context !== 'other') setActivePageTitle('');
      }
      if (typeof event.data.title === 'string' && event.data.title) {
        setTeacherAppTitle(event.data.title);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  const isTeacherHome = pageId === 'teacher-app' && teacherAppContext === 'workbench' && !rollCallActive && !rollCallListActive && !scheduleFormActive && !ocrUploadActive;
  const isTeacherLogin = pageId === 'teacher-app' && teacherAppContext === 'login';
  const showReportToggle = isTeacherHome && (workbenchVersion === 'v1' || workbenchVersion === 'v2');
  const showRollCallConfig = pageId === 'teacher-app' && rollCallActive;
  const showRollCallListConfig = pageId === 'teacher-app' && rollCallListActive && !rollCallActive;
  const showWorkStatsConfig = pageId === 'teacher-app' && workStatsActive;
  const showScheduleFormConfig = pageId === 'teacher-app' && scheduleFormActive;
  const showOcrUploadConfig = pageId === 'teacher-app' && ocrUploadActive;
  const singleVersionLabel =
    showRollCallListConfig ? '上课点名'
    : showWorkStatsConfig ? '工作统计'
    : showScheduleFormConfig ? '排课'
    : showOcrUploadConfig ? '新增学员'
    : pageId === 'teacher-app' ? (activePageTitle || teacherAppTitle)
    : (pageId === 'business-components' && businessPicker ? businessPickerLabels[businessPicker] : pageName) || '组件预览';
  const toneLabels: Record<string, string> = { brand: '正常', warning: '警示', danger: '危险' };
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
        </> : isTeacherLogin ? <>
          <select aria-label="页面版本" value={loginVersion} onChange={event => {
            if (isLoginVersion(event.target.value)) onLoginVersionChange?.(event.target.value);
          }}>
            {loginVersions.map(version => <option key={version} value={version}>登录 {version}</option>)}
          </select>
          <Icon name="down" size="xs" className="config-version-chevron" />
        </> : <span>{singleVersionLabel}</span>}
      </div>
    </div>
    {pageId === 'teacher-app' && airaPopupActive && (
      <div className="config-toggles">
        <div className="config-toggle-row">
          <span>权限：{airaPermission ? '开' : '关'}</span>
          <Toggle label="AIRA 弹窗权限" checked={airaPermission} onChange={setAiraPermission} />
        </div>
      </div>
    )}
    {showWorkStatsConfig && (
      <div className="config-toggles work-stats-config">
        <h3>指标进度</h3>
        <p className="work-stats-config-hint">拖动各指标的完成数，环色按达成率变化：低于 {Math.round(workStatsWarningRate * 100)}% 警示，低于 {Math.round(workStatsDangerRate * 100)}% 危险。</p>
        {workStatsMetrics.map((metric, index) => {
          const completed = Math.min(Math.max(workStatsCounts[index] ?? metric.completed, 0), metric.total);
          const ratio = completed / metric.total;
          const tone = workStatsTone(ratio);
          const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 }).format(ratio);
          return <div className="work-stats-config-row" key={metric.key}>
            <div className="work-stats-config-label">
              <span>{metric.label}</span>
              <span className="work-stats-config-readout" data-tone={tone}>{completed}/{metric.total} · {percent}<small>{toneLabels[tone]}</small></span>
            </div>
            <input type="range" min={0} max={metric.total} step={1} value={completed}
              aria-label={`${metric.label}完成数量`} aria-valuetext={`${completed}${metric.unit} / ${metric.total}${metric.unit}，${percent}`}
              onChange={event => {
                const next = workStatsMetrics.map((item, itemIndex) => itemIndex === index ? Number(event.target.value) : Math.min(Math.max(workStatsCounts[itemIndex] ?? item.completed, 0), item.total));
                onWorkStatsCountsChange?.(next);
              }} />
          </div>;
        })}
      </div>
    )}
    {showScheduleFormConfig && (
      <div className="config-toggles">
        <div className="config-toggle-row"><span>默认弹出排课冲突</span><Toggle label="默认弹出排课冲突" checked={scheduleConflict} onChange={onScheduleConflictChange} /></div>
        <p className="config-hint">开启后点「确定 / 保存」直接弹出「发现上课冲突」，用 3 条模拟数据展示冲突卡片（排课与日程，班级 / 教室 / 老师等冲突字段）。</p>
      </div>
    )}
    {showRollCallListConfig && (
      <div className="config-toggles">
        <div className="config-toggle-row"><span>显示空状态</span><Toggle label="显示空状态" checked={rollCallEmpty} onChange={onRollCallEmptyChange} /></div>
      </div>
    )}
    {showRollCallConfig && (
      <div className="config-toggles">
        <div className="config-toggle-row"><span>动态课消</span><Toggle label="动态课消" checked={dynamicCharge} onChange={onDynamicChargeChange} /></div>
        <div className="config-toggle-row"><span>手动分配课消订单</span><Toggle label="手动分配课消订单" checked={manualAllocation} onChange={onManualAllocationChange} /></div>
        <div className="config-toggle-row"><span>按天计费</span><Toggle label="按天计费" checked={dailyCharge} onChange={onDailyChargeChange} /></div>
        <div className="config-toggle-row"><span>学员标签</span><Toggle label="学员标签" checked={showStudentTags} onChange={onShowStudentTagsChange} /></div>
        <div className="config-toggle-row"><span>默认填入资料</span><Toggle label="默认填入资料" checked={rollCallDemoFill} onChange={onRollCallDemoFillChange} /></div>
        <div className="config-toggle-row"><span>显示空状态</span><Toggle label="显示空状态" checked={rollCallEmpty} onChange={onRollCallEmptyChange} /></div>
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
    {showOcrUploadConfig && (
      <div className="config-toggles">
        <div className="config-toggle-row">
          <span>使用示例图</span>
          <Button
            variant="text"
            size="sm"
            onClick={() => {
              document
                .querySelector<HTMLIFrameElement>('.device-frame iframe')
                ?.contentWindow?.postMessage({ type: 'ssx-ocr-add-example' }, window.location.origin);
            }}
          >
            使用
          </Button>
        </div>
      </div>
    )}
    {pageId === 'teacher-app' && teacherAppContext === 'login' && <TeacherLoginDemoConfig loginVersion={loginVersion} />}
  </section>;
}
