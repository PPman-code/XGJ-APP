import { useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { SideDrawer } from '../../../components/ui/SideDrawer';
import { useToast } from '../../../components/ui/useToast';
import { simulateRefresh } from '../../../preview/simulateRefresh';
import { MyPageContent } from '../../my/v1/MyPage';
import { allDemoSchools, demoAccountSchools, demoSchools, maskPhone, onboardingPhone, type DemoAccountSchool, type DemoSchool } from './login-demo';
import { loginSessionKey, readLoginSession, writeLoginSession, type LoginSession } from './login-session';
import { AppPage } from './AppPage';
import { AiraChat } from './AiraChat';
import { ApprovalPage } from './ApprovalPage';
import { BusinessData, BusinessDataAira, BusinessDataTabs, type BusinessTab } from './BusinessData';
import { ChargeHubPage, CollectionOnlyPage } from './ChargeHubPage';
import { EnrollmentFlowPage } from './enrollment/EnrollmentFlowPage';
import { CustomerPage } from '../../prospective-students/v1/CustomerPage';
import { EnrollmentChargePage } from '../../enrollment-charge/v1/EnrollmentChargePage';
import { OrderManagementPage } from './OrderManagementPage';
import { RollCallPage } from './RollCallPage';
import { SchedulePage, type ScheduleData, type ScheduleScope } from './SchedulePage';
import { TeacherLogin, TeacherLoginPreviewStatus, type LoginStep, type SmsChallenge } from './TeacherLogin';
import { TeacherWorkbench } from './TeacherWorkbench';
import { TeacherWorkbenchModules, type WorkbenchModuleDestination } from './TeacherWorkbenchModules';
import { WorkbenchShortcutsEditorPage } from './WorkbenchShortcutsEditorPage';
import { defaultShortcutIds } from './workbench-shortcuts';
import { TeacherFeaturesView, TeacherWorkbenchV2, WorkbenchTodoTabs, type TodoTab } from './TeacherWorkbenchV2';
import { TeacherWorkbenchV3, WorkbenchTodoTabsV3 } from './TeacherWorkbenchV3';
import { AiraBottomDock, AiraV3Footer, AiraV3View, type AiraContext, type AiraShortcutTarget, type AiraV3Message } from './AiraV3View';
import { WorkbenchNavigation, type WorkbenchView } from './WorkbenchNavigation';
import { resolveWorkbenchVersion } from './workbench-version';
import './teacher-mine.css';
import './workbench-v3.css';

const smsCooldownMs = 60_000;

export function TeacherAppPage() {
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const [session, setSession] = useState(readLoginSession);
  const [step, setStep] = useState<LoginStep>(() => session.schoolId ? 'signed-in' : 'phone');
  const [workbenchView, setWorkbenchView] = useState<WorkbenchView>('home');
  const [v3Tab, setV3Tab] = useState<'home' | 'data' | 'aira'>('home');
  const [v3DrawerOpen, setV3DrawerOpen] = useState(false);
  const [airaContext, setAiraContext] = useState<AiraContext>('home');
  const [airaMessages, setAiraMessages] = useState<AiraV3Message[]>([]);
  const [airaPendingReply, setAiraPendingReply] = useState<string | null>(null);
  const v3DrawerTriggerRef = useRef<HTMLButtonElement>(null);
  const [todoTab, setTodoTab] = useState<TodoTab>('today-courses');
  const [tabsStuck, setTabsStuck] = useState(false);
  const [tabScrollLeft, setTabScrollLeft] = useState(0);
  const [airaOpen, setAiraOpen] = useState(false);
  const [settingsSource, setSettingsSource] = useState<'mine' | 'drawer' | 'workbench' | null>(null);
  const settingsOpen = settingsSource !== null;
  const [businessDataOpen, setBusinessDataOpen] = useState(false);
  const followUpOpen = params.get('appPage') === 'customers';
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [studentChargeOpen, setStudentChargeOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [quickChargeOpen, setQuickChargeOpen] = useState(false);
  const [collectionOnlyOpen, setCollectionOnlyOpen] = useState(false);
  const [rollCallOpen, setRollCallOpen] = useState(false);
  const [rollCallInitialTeachers, setRollCallInitialTeachers] = useState<string[]>([]);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleData, setScheduleData] = useState<ScheduleData>({});
  const nextScheduleId = useRef(0);
  const [scheduleInitialScope, setScheduleInitialScope] = useState<ScheduleScope>('mine');
  const [shortcutsEditorOpen, setShortcutsEditorOpen] = useState(false);
  const [shortcutIds, setShortcutIds] = useState<string[]>(() => [...defaultShortcutIds]);
  const [businessTab, setBusinessTab] = useState<BusinessTab>('board');
  const businessDataId = useId();
  const settingsRef = useRef<HTMLButtonElement>(null);
  const reportRef = useRef<HTMLButtonElement>(null);
  const restoreReportFocus = useRef(false);
  const restoreSettingsFocus = useRef(false);
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [sms, setSms] = useState<SmsChallenge>();
  const [agreementChecked, setAgreementChecked] = useState(false);
  const currentSchool = allDemoSchools.find(school => school.id === session.schoolId);
  const boundPhone = session.bindings.find(binding => binding.schoolId === session.schoolId)?.phone ?? '';
  const matchedBindings = session.bindings.filter(binding => binding.phone === verifiedPhone);
  const hasBoundChoices = matchedBindings.length > 1;
  const schoolChoices = hasBoundChoices
    ? allDemoSchools.filter(school => matchedBindings.some(binding => binding.schoolId === school.id))
    : demoSchools;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const atLogin = step === 'phone' || step === 'account';
  const screen = atLogin ? 'login' : step;
  const signedIn = step === 'signed-in';
  const workbenchVersion = resolveWorkbenchVersion(params.get('workbenchVersion'));
  const usesTabbedWorkbench = workbenchVersion === 'v3';
  const sectionBackLabel = workbenchVersion === 'v4' && workbenchView === 'features' ? '返回工作台' : '返回首页';
  const showBusinessData = signedIn && businessDataOpen;
  const showFollowUp = signedIn && followUpOpen && !showBusinessData;
  const showApproval = signedIn && approvalOpen && !showBusinessData && !showFollowUp;
  const showFeatures = signedIn && workbenchVersion !== 'v1' && workbenchView === 'features' && !settingsOpen && !showBusinessData && !showFollowUp && !showApproval;
  const showV4Features = showFeatures && workbenchVersion === 'v4';
  const showWorkbench = signedIn && (workbenchView === 'home' || (workbenchVersion === 'v1' && workbenchView === 'features')) && !settingsOpen && !showBusinessData && !showFollowUp && !showApproval;
  const showMine = signedIn && workbenchView === 'mine' && !settingsOpen && !showBusinessData && !showFollowUp && !showApproval;
  const showSettings = signedIn && settingsOpen && !showBusinessData && !showFollowUp && !showApproval;
  const workspaceConfigContext = !signedIn
    ? 'login'
    : showWorkbench && !rollCallOpen && !scheduleOpen && !quickChargeOpen && !ordersOpen && !chargeOpen && !airaOpen
      ? 'workbench'
      : 'other';
  const workspaceConfigTitle = !signedIn
    ? '登录'
    : showFollowUp
      ? '意向客户'
      : showApproval
        ? '审批'
        : rollCallOpen
          ? '上课点名'
          : scheduleOpen
            ? '课表'
            : studentChargeOpen
              ? '报名收费'
              : quickChargeOpen
              ? '快速收费'
              : ordersOpen
                ? '订单管理'
                : collectionOnlyOpen
                  ? '仅收款'
                  : chargeOpen
                    ? '收费'
                  : airaOpen
                    ? 'AIRA'
                    : showBusinessData
                      ? '经营数据专区'
                      : showSettings
                        ? '设置'
                        : showFeatures
                          ? '工作台'
                          : showMine
                            ? '我的'
                            : '首页';

  useEffect(() => {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'ssx-teacher-app-context', context: workspaceConfigContext, title: workspaceConfigTitle }, window.location.origin);
    }
  }, [workspaceConfigContext, workspaceConfigTitle]);
  const previousScreen = useRef({ step, workbenchView, settingsOpen, businessDataOpen, followUpOpen });

  useEffect(() => {
    const previous = previousScreen.current;
    if (previous.step !== step || previous.workbenchView !== workbenchView || previous.settingsOpen !== settingsOpen || previous.businessDataOpen !== businessDataOpen || previous.followUpOpen !== followUpOpen) {
      if (restoreSettingsFocus.current && (showMine || showV4Features)) {
        settingsRef.current?.focus();
        restoreSettingsFocus.current = false;
      } else if (restoreReportFocus.current && (showWorkbench || showV4Features)) {
        reportRef.current?.focus({ preventScroll: true });
        restoreReportFocus.current = false;
      } else headingRef.current?.focus();
    }
    previousScreen.current = { step, workbenchView, settingsOpen, businessDataOpen, followUpOpen };
  }, [step, workbenchView, settingsOpen, businessDataOpen, followUpOpen, showMine, showWorkbench, showV4Features]);

  useEffect(() => {
    function syncSession(event: StorageEvent) {
      if (event.key !== loginSessionKey && event.key !== null) return;
      const stored = readLoginSession();
      setSession(stored);
      setVerifiedPhone('');
      setSms(undefined);
      setAgreementChecked(false);
      setWorkbenchView('home');
      setAiraOpen(false);
      setSettingsSource(null);
      setBusinessDataOpen(false);
      setApprovalOpen(false);
      setStep(stored.schoolId ? 'signed-in' : 'phone');
    }
    window.addEventListener('storage', syncSession);
    return () => window.removeEventListener('storage', syncSession);
  }, []);

  function saveSession(next: LoginSession) {
    if (next.schoolId !== session.schoolId) setScheduleData({});
    setSession(next);
    writeLoginSession(next);
  }

  function restart() {
    setSettingsSource(null);
    setBusinessDataOpen(false);
    if (followUpOpen) setFollowUpOpen(false);
    setApprovalOpen(false);
    setChargeOpen(false);
    setStudentChargeOpen(false);
    setOrdersOpen(false);
    setQuickChargeOpen(false);
    setCollectionOnlyOpen(false);
    setRollCallOpen(false);
    setScheduleOpen(false);
    setAiraOpen(false);
    setWorkbenchView('home');
    setVerifiedPhone('');
    setSms(undefined);
    setStep('phone');
  }

  function backToLogin() {
    if (showBusinessData) {
      restoreReportFocus.current = true;
      setBusinessDataOpen(false);
      return;
    }
    if (showSettings) {
      setSettingsSource(null);
      if (settingsSource === 'drawer' && usesTabbedWorkbench) setV3DrawerOpen(true);
      else restoreSettingsFocus.current = settingsSource === 'mine' || settingsSource === 'workbench';
      return;
    }
    if (step === 'verify-phone' && sms) setStep(sms.origin);
    else if (step === 'bind-phone' || step === 'unbind-phone') {
      setSms(undefined);
      setStep('signed-in');
    }
    else if (step === 'bind-account' && (verifiedPhone === onboardingPhone || hasBoundChoices)) setStep('select-school');
    else restart();
  }

  function bindAndSignIn(school: DemoSchool, phone: string) {
    const existing = session.bindings.find(binding => binding.schoolId === school.id);
    if (existing && existing.phone !== phone) {
      return `该工作账号已绑定 ${maskPhone(existing.phone)}。请先用原手机号登录并解绑，再用当前手机号重试。无法使用原手机号时，请联系学校管理员。`;
    }
    saveSession({
      schoolId: school.id,
      bindings: [{ schoolId: school.id, phone }, ...session.bindings.filter(binding => binding.schoolId !== school.id)],
    });
    setVerifiedPhone('');
    setSms(undefined);
    setSettingsSource(null);
    setStep('signed-in');
  }

  function sendCode(phone: string, origin: SmsChallenge['origin']) {
    setSms({ phone, origin, resendAt: Date.now() + smsCooldownMs });
    toast.showToast({ message: '验证码已发送', type: 'success' });
  }

  function requestCode(phone: string) {
    if (step !== 'phone' && step !== 'bind-phone' && step !== 'unbind-phone') return;
    if (sms?.phone !== phone || sms.origin !== step || sms.resendAt <= Date.now()) sendCode(phone, step);
    setStep('verify-phone');
  }

  function resendCode() {
    if (step !== 'verify-phone' || !sms || sms.resendAt > Date.now()) return;
    sendCode(sms.phone, sms.origin);
  }

  function phoneVerified() {
    if (step !== 'verify-phone' || !sms) return '请返回后重新获取验证码。';
    const { phone, origin } = sms;
    if (origin === 'bind-phone' && currentSchool) return bindAndSignIn(currentSchool, phone);
    if (origin === 'unbind-phone') {
      if (!boundPhone || phone !== boundPhone) return '绑定信息已变化，请返回后重试。';
      saveSession({ ...session, bindings: session.bindings.filter(binding => binding.schoolId !== session.schoolId) });
      setSms(undefined);
      setSettingsSource(null);
      setStep('signed-in');
      return;
    }

    const matches = session.bindings.filter(binding => binding.phone === phone);
    setSms(undefined);
    if (matches.length === 1 && phone !== onboardingPhone) {
      saveSession({ ...session, schoolId: matches[0].schoolId });
      setStep('signed-in');
      return;
    }
    setVerifiedPhone(phone);
    setStep(matches.length > 1 || phone === onboardingPhone ? 'select-school' : 'bind-account');
  }

  function accountVerified(school: DemoAccountSchool) {
    setSms(undefined);
    if (step === 'bind-account') return bindAndSignIn(school, verifiedPhone);
    saveSession({ ...session, schoolId: school.id });
    setStep(session.bindings.some(binding => binding.schoolId === school.id) ? 'signed-in' : 'bind-phone');
  }

  function enterSchool(schoolId: string) {
    const school = schoolChoices.find(item => item.id === schoolId && item.status !== 'inactive');
    if (!school) return '请选择可进入的学校。';
    return bindAndSignIn(school, verifiedPhone);
  }

  function changeStep(next: LoginStep) {
    if (next === 'signed-in') setSms(undefined);
    if (next === 'phone' && step === 'signed-in') {
      setAgreementChecked(false);
      saveSession({ ...session, schoolId: null });
    }
    if (next === 'phone' && !atLogin) restart();
    else setStep(next);
  }

  const background = params.get('appNav');
  const back = params.get('appBack');
  const preview = params.get('chrome') === 'app';
  function showUnavailable() {
    toast.showToast({ message: '功能暂未接入' });
  }

  /** 打开课表；从首页待办「待点名」进来时直接落到点名课表。 */
  function openSchedule(scope: ScheduleScope = 'mine') {
    setScheduleInitialScope(scope);
    setScheduleOpen(true);
  }

  /** 课表里卡片上的「点名」：打开上课点名页（原来的首页入口）。 */
  function openMyRollCall() {
    setRollCallInitialTeachers(['李老师']);
    setRollCallOpen(true);
  }

  function setFollowUpOpen(open: boolean) {
    const next = new URLSearchParams(params);
    if (open) next.set('appPage', 'customers');
    else next.delete('appPage');
    setParams(next, { replace: true });
  }

  function openWorkbenchModule(destination?: WorkbenchModuleDestination) {
    switch (destination) {
      case 'schedule': openSchedule('mine'); break;
      case 'followUp': setFollowUpOpen(true); break;
      case 'charge': setChargeOpen(true); break;
      case 'orders': setOrdersOpen(true); break;
      default: showUnavailable();
    }
  }

  function openBusinessOverview() {
    setBusinessTab('board');
    setBusinessDataOpen(true);
  }

  function openV3Shortcut(target: AiraShortcutTarget) {
    if (target === 'schedule') {
      openSchedule('mine');
    } else if (target === 'charge') {
      setChargeOpen(true);
    } else {
      showUnavailable();
    }
  }

  function openV3Aira(context: AiraContext) {
    setRollCallOpen(false);
    setScheduleOpen(false);
    setChargeOpen(false);
    setStudentChargeOpen(false);
    setOrdersOpen(false);
    setApprovalOpen(false);
    setBusinessDataOpen(false);
    setAiraContext(context);
    setV3Tab('aira');
  }

  useEffect(() => {
    if (airaPendingReply === null) return;
    const timer = window.setTimeout(() => {
      setAiraMessages(prev => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: airaPendingReply, time: new Date(), rating: null },
      ]);
      setAiraPendingReply(null);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [airaPendingReply]);

  function sendV3AiraMessage(text: string, sourceContext?: AiraContext) {
    if (sourceContext) setAiraContext(sourceContext);
    setV3Tab('aira');
    const userId = `u-${Date.now()}`;
    const replyText = /^(你好|您好)[！!。？?]*$/.test(text)
      ? '你好呀李老师，今天想查看课表、点名还是经营数据？'
      : `收到「${text}」——已结合当前${sourceContext === 'data' ? '经营数据' : '工作台'}上下文为你整理，你可以继续追问或切换上方「首页」「数据」查看详情。`;
    setAiraMessages(prev => [...prev, { id: userId, role: 'user', text }]);
    setAiraPendingReply(replyText);
  }

  function renderPage() {
    if (showFollowUp) {
      return <CustomerPage appShell={{ title: '意向客户', backLabel: sectionBackLabel, onBack: () => setFollowUpOpen(false), preview, defaultScope: 'self' }} />;
    }
    if (showApproval) {
      return <ApprovalPage preview={preview} onBack={() => setApprovalOpen(false)} />;
    }
    if (signedIn && rollCallOpen) {
      return <RollCallPage preview={preview} backLabel={sectionBackLabel} initialTeachers={rollCallInitialTeachers} onBack={() => setRollCallOpen(false)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('roll-call') : setAiraOpen(true)} />;
    }
    if (signedIn && scheduleOpen) {
      return <SchedulePage preview={preview} backLabel={sectionBackLabel} initialScope={scheduleInitialScope}
        data={scheduleData} setData={setScheduleData} nextScheduleId={nextScheduleId} onBack={() => setScheduleOpen(false)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('schedule') : setAiraOpen(true)} />;
    }
    if (signedIn && shortcutsEditorOpen) {
      return <WorkbenchShortcutsEditorPage preview={preview} shortcutIds={shortcutIds} onChangeShortcuts={setShortcutIds} onBack={() => setShortcutsEditorOpen(false)} />;
    }
    if (signedIn && studentChargeOpen) {
      return <EnrollmentFlowPage preview={preview} onBack={() => setStudentChargeOpen(false)} onOpenOrders={() => { setStudentChargeOpen(false); setOrdersOpen(true); }} />;
    }
    if (signedIn && quickChargeOpen) {
      return <EnrollmentChargePage appShell={{ title: '扫码收费', backLabel: '返回收费', onBack: () => setQuickChargeOpen(false), preview }} />;
    }
    if (signedIn && collectionOnlyOpen) {
      return <CollectionOnlyPage preview={preview} onBack={() => setCollectionOnlyOpen(false)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('charge') : setAiraOpen(true)} />;
    }
    if (signedIn && ordersOpen) {
      return <OrderManagementPage preview={preview} backLabel={chargeOpen ? '返回收费' : sectionBackLabel}
        onBack={() => setOrdersOpen(false)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('orders') : setAiraOpen(true)} />;
    }
    if (signedIn && chargeOpen) {
      return <ChargeHubPage preview={preview} backLabel={sectionBackLabel} onBack={() => setChargeOpen(false)} onOpenStudentCharge={() => setStudentChargeOpen(true)} onOpenQuickCharge={() => setQuickChargeOpen(true)} onOpenCollectionOnly={() => setCollectionOnlyOpen(true)} onOpenOrders={() => setOrdersOpen(true)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('charge') : setAiraOpen(true)} />;
    }

    const isV3Shell = signedIn && usesTabbedWorkbench && !showSettings && !showBusinessData && !showFeatures;
    const isV3Home = isV3Shell && v3Tab === 'home';
    const isV3Data = isV3Shell && v3Tab === 'data';
    const isV3Aira = isV3Shell && v3Tab === 'aira';

    const v3NavAssets = `${import.meta.env.BASE_URL}pages/teacher-app/v1/home/nav-v3/`;

    return <>
      <AppPage title="教师端-app"
        className={isV3Shell ? 'teacher-app--v3' : showV4Features ? 'teacher-app--v4-features' : undefined}
        showNavTitle={!atLogin && step !== 'verify-phone' && step !== 'select-school' && !showMine} preview={preview}
        previewStatus={step === 'phone' ? <TeacherLoginPreviewStatus /> : undefined}
        solidNavOnScroll={!isV3Shell && (showWorkbench || showBusinessData || showV4Features)}
        navFadeDistance={showBusinessData ? 160 : undefined}
        headerExtra={showWorkbench && (workbenchVersion === 'v2' || usesTabbedWorkbench) && tabsStuck && (!isV3Shell || isV3Home)
          ? (usesTabbedWorkbench
            ? <WorkbenchTodoTabsV3 todoTab={todoTab} onSelect={setTodoTab} scrollLeft={tabScrollLeft} onScrollLeftChange={setTabScrollLeft} inHeader />
            : <WorkbenchTodoTabs todoTab={todoTab} onSelect={setTodoTab} scrollLeft={tabScrollLeft} onScrollLeftChange={setTabScrollLeft} inHeader />)
          : undefined}
        navLeading={isV3Shell
          ? <button ref={v3DrawerTriggerRef} type="button" className="v3-nav-drawer-btn" aria-label="我的与校区" onClick={() => setV3DrawerOpen(true)}>
              <img src={`${v3NavAssets}menu-04.svg`} width="20" height="20" alt="" />
            </button>
          : showWorkbench ? <button type="button" className="workbench-campus-switch" aria-label={`当前校区：${currentSchool?.name ?? '星禾艺术学校'}`} onClick={showUnavailable}><span>{currentSchool?.name ?? '星禾艺术学校'}</span><Icon name="school-chevron" size="md" /></button> : undefined}
        navTitle={signedIn ? <>
          <h1 className={showWorkbench || showBusinessData || isV3Shell ? 'sr-only' : 'app-page-title workbench-heading'} ref={headingRef} tabIndex={-1}>{showBusinessData ? '经营数据专区' : isV3Data ? '数据' : isV3Aira ? 'AIRA' : showSettings ? '设置' : '工作台'}</h1>
          {isV3Shell ? (
            <div className="v3-top-tabs" role="tablist" aria-label="工作台视图">
              {([['home', '首页'], ['data', '数据'], ['aira', 'AIRA']] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={v3Tab === id}
                  aria-label={label}
                  className={`v3-top-tab${v3Tab === id ? ' is-active' : ''}`}
                  onClick={() => {
                    if (id === 'aira' && v3Tab !== 'aira') {
                      setAiraContext(v3Tab === 'data' ? 'data' : 'home');
                    }
                    setV3Tab(id);
                  }}
                >
                  {id === 'aira' ? (
                    <span className="v3-top-tab-aira" aria-hidden="true">
                      <img src={`${v3NavAssets}aira-wordmark.svg`} width="48" height="12" alt="" className="v3-top-tab-aira-wordmark" />
                    </span>
                  ) : label}
                </button>
              ))}
            </div>
          ) : showBusinessData && <BusinessDataTabs id={businessDataId} tab={businessTab} onChange={setBusinessTab} />}
        </> : undefined}
        background={background === 'brand' || background === 'transparent' ? background : 'surface'}
        backIcon={isV3Shell ? null : showBusinessData || showSettings || step === 'account' ? 'left' : step === 'phone' || step === 'signed-in' || back === 'none' ? null : back === 'close' ? 'close' : 'left'}
        backLabel={showBusinessData ? sectionBackLabel : showSettings ? (settingsSource === 'workbench' ? '返回工作台' : '返回我的') : step === 'account' ? '返回手机号登录' : undefined}
        onBack={backToLogin}
        onRefresh={signedIn && !showSettings && !showBusinessData && !isV3Aira ? simulateRefresh : undefined}
        scrollKey={showBusinessData ? 'business-data' : isV3Shell ? `v3-${v3Tab}` : showV4Features ? 'v4-features' : undefined}
        actions={isV3Shell
          ? <button type="button" className="v3-nav-drawer-btn" aria-label="通知" onClick={showUnavailable}>
              <img src={`${v3NavAssets}notification.svg`} width="20" height="20" alt="" />
            </button>
          : showWorkbench ? <button type="button" className="app-page-icon-button" aria-label="通知" onClick={showUnavailable}><Icon name="home-notification" size="md" /></button>
          : showV4Features ? <PopoverMenu
              label="工作台更多操作"
              placement="bottom-end"
              trigger={<button type="button" className="app-page-icon-button" aria-label="更多"><Icon name="more" size="md" /></button>}
              actions={[
                { key: 'edit-home-entry', label: '设置首页入口', icon: 'pen', onSelect: () => setShortcutsEditorOpen(true) },
                { key: 'reset-default', label: '恢复默认', icon: 'refresh', onSelect: () => { setShortcutIds([...defaultShortcutIds]); toast.showToast({ message: '已恢复默认常用功能' }); } },
              ]}
            />
          : params.get('appAction') === 'more' ? <button type="button" className="app-page-icon-button" aria-label="App 更多" onClick={showUnavailable}><Icon name="more" /></button> : undefined}
        footer={isV3Shell
          ? (isV3Aira
            ? <AiraV3Footer responding={airaPendingReply !== null} onStop={() => setAiraPendingReply(null)} onSend={text => sendV3AiraMessage(text)} />
            : <AiraBottomDock
                context={isV3Data ? 'data' : 'home'}
                onOpenAira={() => openV3Aira(isV3Data ? 'data' : 'home')}
                onSendPrompt={text => sendV3AiraMessage(text, isV3Data ? 'data' : 'home')}
                onShortcut={isV3Home ? openV3Shortcut : undefined}
                onReportShortcut={isV3Data ? () => toast.showToast({ message: '功能未接入' }) : undefined}
              />)
          : showBusinessData ? <BusinessDataAira onOpen={() => setAiraOpen(true)} />
          : signedIn && !showSettings ? <WorkbenchNavigation version={workbenchVersion} view={workbenchView} onChange={setWorkbenchView} onAira={() => setAiraOpen(true)} /> : undefined}>
        {step === 'signed-in' ? showBusinessData
          ? <BusinessData id={businessDataId} tab={businessTab} />
          : isV3Data
          ? <div className="v3-data-panel">
              <BusinessData id={businessDataId} glassCards />
            </div>
          : isV3Aira
          ? <AiraV3View
              context={airaContext}
              messages={airaMessages}
              responding={airaPendingReply !== null}
              onSend={text => sendV3AiraMessage(text)}
              onRate={(id, rating) => {
                const target = airaMessages.find(msg => msg.id === id && msg.role === 'assistant');
                const nextRating = target && target.role === 'assistant' && target.rating === rating ? null : rating;
                setAiraMessages(prev => prev.map(msg => msg.id === id && msg.role === 'assistant' ? { ...msg, rating: nextRating } : msg));
                if (nextRating !== null) toast.showToast({ message: '谢谢你的反馈，我们会继续努力' });
              }}
            />
          : showV4Features
          ? <TeacherWorkbenchModules openModule={openWorkbenchModule} openReport={openBusinessOverview} reportRef={reportRef} />
          : showFeatures
          ? <TeacherFeaturesView onOpenEntry={showUnavailable} onOpenCharge={() => setChargeOpen(true)} onOpenSchedule={() => openSchedule('mine')} onOpenOrders={() => setOrdersOpen(true)} onOpenFollowUp={() => setFollowUpOpen(true)} onOpenApproval={() => setApprovalOpen(true)} onOpenReport={() => { setBusinessTab('board'); setBusinessDataOpen(true); }} />
          : showWorkbench
          ? (workbenchVersion === 'v1'
            ? <TeacherWorkbench onOpenEntry={showUnavailable} onOpenCharge={() => setChargeOpen(true)} onOpenSchedule={() => openSchedule('mine')} onOpenMyRollCall={openMyRollCall} onOpenPendingRollCall={() => openSchedule('rollcall')} onOpenOrders={() => setOrdersOpen(true)} onOpenFollowUp={() => setFollowUpOpen(true)} onOpenApproval={() => setApprovalOpen(true)} onOpenReport={() => { setBusinessTab('board'); setBusinessDataOpen(true); }} reportRef={reportRef} showReport={params.get('workbenchReport') !== 'hidden'} />
            : !usesTabbedWorkbench
            ? <TeacherWorkbenchV2 compactHome={workbenchVersion === 'v4'} shortcutIds={shortcutIds} onOpenOrders={() => setOrdersOpen(true)} todoTab={todoTab} onTodoTabChange={setTodoTab} tabsStuck={tabsStuck} onTabsStuckChange={setTabsStuck} tabScrollLeft={tabScrollLeft} onTabScrollLeftChange={setTabScrollLeft} onOpenWorkbench={() => setWorkbenchView('features')} onOpenEntry={showUnavailable} onOpenCharge={() => setChargeOpen(true)} onOpenSchedule={() => openSchedule('mine')} onOpenMyRollCall={openMyRollCall} onOpenPendingRollCall={() => openSchedule('rollcall')} onOpenFollowUp={() => setFollowUpOpen(true)} onOpenApproval={() => setApprovalOpen(true)} onOpenReport={() => { setBusinessTab('board'); setBusinessDataOpen(true); }} reportRef={reportRef} showReport={params.get('workbenchReport') !== 'hidden'} />
            : <TeacherWorkbenchV3 todoTab={todoTab} onTodoTabChange={setTodoTab} tabsStuck={tabsStuck} onTabsStuckChange={setTabsStuck} tabScrollLeft={tabScrollLeft} onTabScrollLeftChange={setTabScrollLeft} onOpenWorkbench={() => setWorkbenchView('features')} onOpenEntry={showUnavailable} onOpenCharge={() => setChargeOpen(true)} onOpenSchedule={() => openSchedule('mine')} onOpenMyRollCall={openMyRollCall} onOpenPendingRollCall={() => openSchedule('rollcall')} onOpenOrders={() => setOrdersOpen(true)} onOpenFollowUp={() => setFollowUpOpen(true)} onOpenApproval={() => setApprovalOpen(true)} onOpenReport={() => setV3Tab('data')} reportRef={reportRef} showReport={params.get('workbenchReport') !== 'hidden'} />)
        : showSettings ? <div className="teacher-app-settings">
          <section className="my-menu teacher-app-account" aria-label="账号管理">
            <h2>账号管理</h2>
            <dl>
              {currentSchool && <>
                <dt>当前学校</dt><dd><span>{currentSchool.name}</span><small>{currentSchool.campus} · {currentSchool.role}</small></dd>
                {'account' in currentSchool && <><dt>工作账号</dt><dd>{currentSchool.account}</dd></>}
              </>}
              <dt>手机号</dt><dd>{boundPhone ? `已绑定 ${maskPhone(boundPhone)}` : '尚未绑定'}</dd>
            </dl>
            <Button variant={boundPhone ? 'ghost' : 'soft'} block onClick={() => changeStep(boundPhone ? 'unbind-phone' : 'bind-phone')}>
              {boundPhone ? '解绑手机号' : '去绑定手机号'}
            </Button>
            <Button variant="text" block onClick={() => changeStep('phone')}>退出登录</Button>
          </section>
        </div> : <>
          <h1 className="sr-only" ref={headingRef} tabIndex={-1}>我的</h1>
          <MyPageContent iosDialogs onUnavailableEntry={showUnavailable} app={{ schoolName: currentSchool?.name ?? '', onSettings: () => setSettingsSource('mine'), settingsRef }} />
        </>
        : <TeacherLogin key={screen} step={step} changeStep={changeStep} headingRef={headingRef} boundPhone={boundPhone} verifiedPhone={verifiedPhone}
        agreementChecked={agreementChecked} onAgreementChange={setAgreementChecked} onOpenAgreement={showUnavailable}
        sms={sms} onRequestCode={requestCode} onResendCode={resendCode}
        schoolChoices={schoolChoices} hasBoundChoices={hasBoundChoices}
        reservedPhone={demoAccountSchools.some(school => school.id === currentSchool?.id) ? onboardingPhone : ''}
        currentSchool={currentSchool} onPhoneVerified={phoneVerified} onAccountVerified={accountVerified} onEnterSchool={enterSchool} />}
    </AppPage>
    <SideDrawer open={v3DrawerOpen} onOpenChange={setV3DrawerOpen} title="我的与校区" side="left" hideHeader finalFocus={v3DrawerTriggerRef}>
      <div className="v3-drawer-body">
        <MyPageContent
          iosDialogs
          onUnavailableEntry={showUnavailable}
          app={{
            schoolName: currentSchool?.name ?? '',
            profileName: '李老师',
            settingsRef,
            onSettings: () => { setV3DrawerOpen(false); setSettingsSource('drawer'); },
            schoolSwitcher: (
              <div className="v3-drawer-campus">
                <select
                  className="v3-drawer-campus-select"
                  aria-label="切换学校"
                  value={currentSchool?.id ?? demoSchools[0].id}
                  onChange={event => {
                    const school = demoSchools.find(option => option.id === event.target.value);
                    if (!school) return;
                    saveSession({ ...session, schoolId: school.id });
                    toast.showToast({ message: `已切换至 ${school.name}` });
                  }}
                >
                  {currentSchool && !demoSchools.some(school => school.id === currentSchool.id) &&
                    <option value={currentSchool.id}>{currentSchool.name}</option>}
                  {demoSchools.map(school => <option key={school.id} value={school.id}>{school.name}</option>)}
                </select>
                <Icon name="school-chevron" size="base" />
              </div>
            ),
          }}
        />
      </div>
    </SideDrawer>
    </>;
  }

  return <>
    {renderPage()}
    {signedIn && <AiraChat key={session.schoolId} open={airaOpen} onOpenChange={setAiraOpen} preview={preview} glassStyle={workbenchVersion === 'v4'} />}
  </>;
}
