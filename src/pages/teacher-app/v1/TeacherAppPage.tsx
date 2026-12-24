import { RecruitmentQrPage } from './RecruitmentQrPage';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { SideDrawer } from '../../../components/ui/SideDrawer';
import { useToast } from '../../../components/ui/useToast';
import { simulateRefresh } from '../../../preview/simulateRefresh';
import { MyPageContent } from '../../my/v1/MyPage';
import { AppProfilePage, appProfileDefaultAvatar } from './AppProfilePage';
import { TeacherSettingsContent } from './TeacherSettingsPage';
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
import { SystemMessagesPage } from './SystemMessagesPage';
import { PayrollDetailPage } from './PayrollDetailPage';
import { PayrollListPage } from './PayrollListPage';
import { ChangePasswordPage } from './ChangePasswordPage';
import { AboutPage } from './AboutPage';
import { WorkStatsPage } from './WorkStatsPage';
import { parseWorkStatsCounts } from './work-stats-config';
import { RollCallPage, type RollCallStatusTab } from './RollCallPage';
import { SchedulePage, type ScheduleData, type ScheduleScope } from './SchedulePage';
import { SlidePageStack } from './SlidePageStack';
import { ManagementPage, type ManagementEntry } from './ManagementPage';
import { createManagementData, type ManagementStudent } from './management-data';
import { type WorkbenchCourse } from './workbench-courses';
import { getTodayWorkbenchCourses } from './workbench-today-courses';
import { SchoolSelection } from './SchoolSelection';
import { TeacherLogin, TeacherLoginPreviewStatus, type LoginStep, type SmsChallenge } from './TeacherLogin';
import { resolveLoginVersion } from './login-version';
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
  const [airaContextPage, setAiraContextPage] = useState<string | null>(null);
  function openAiraFromPage(pageName?: string) {
    setAiraContextPage(pageName ?? null);
    setAiraOpen(true);
  }
  const [settingsSource, setSettingsSource] = useState<'mine' | 'drawer' | 'workbench' | null>(null);
  const settingsOpen = settingsSource !== null;
  const [profileSource, setProfileSource] = useState<'mine' | 'drawer' | null>(null);
  const [schoolPickerSource, setSchoolPickerSource] = useState<'profile' | 'home' | null>(null);
  const [schoolSelectionError, setSchoolSelectionError] = useState('');
  const profileSchoolRowRef = useRef<HTMLButtonElement>(null);
  const homeSchoolButtonRef = useRef<HTMLButtonElement>(null);
  const restoreSchoolFocus = useRef<typeof schoolPickerSource>(null);
  const [profileName, setProfileName] = useState('李老师');
  const [profilePhoto, setProfilePhoto] = useState(appProfileDefaultAvatar);
  const profileRef = useRef<HTMLButtonElement>(null);
  const restoreProfileFocus = useRef(false);
  const [businessDataOpen, setBusinessDataOpen] = useState(false);
  const followUpOpen = params.get('appPage') === 'customers';
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [managementEntry, setManagementEntry] = useState<ManagementEntry | null>(null);
  const [managementData, setManagementData] = useState(createManagementData);
  const [chargeStudent, setChargeStudent] = useState<ManagementStudent | null>(null);
  const [studentChargeOpen, setStudentChargeOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [quickChargeOpen, setQuickChargeOpen] = useState(false);
  const [collectionOnlyOpen, setCollectionOnlyOpen] = useState(false);
  const [rollCallOpen, setRollCallOpen] = useState(false);
  const [rollCallInitialTeachers, setRollCallInitialTeachers] = useState<string[]>([]);
  const [payrollOpen, setPayrollOpen] = useState(false);
  const [payrollMonthKey, setPayrollMonthKey] = useState<string | null>(null);
  const [payrollYear, setPayrollYear] = useState('2026');
  const [recruitmentSource, setRecruitmentSource] = useState<'mine' | 'drawer' | null>(null);
  const recruitmentRef = useRef<HTMLButtonElement>(null);
  const restoreRecruitmentFocus = useRef(false);
  const [drawerFocusesRecruitment, setDrawerFocusesRecruitment] = useState(false);
  const [workStatsSource, setWorkStatsSource] = useState<'mine' | 'drawer' | null>(null);
  const workStatsRef = useRef<HTMLButtonElement>(null);
  const restoreWorkStatsFocus = useRef(false);
  // 设置 → 修改密码：跳到独立页面（导航右侧「保存」），返回时焦点回到设置里的「修改密码」行。
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const settingsPasswordRowRef = useRef<HTMLButtonElement>(null);
  const restorePasswordRowFocus = useRef(false);
  // 设置 → 关于校管家：独立页面，返回时焦点回到设置里的「关于校管家焕新版」行。
  const [aboutOpen, setAboutOpen] = useState(false);
  const settingsAboutRowRef = useRef<HTMLButtonElement>(null);
  const restoreAboutRowFocus = useRef(false);
  const [drawerFocusesWorkStats, setDrawerFocusesWorkStats] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleData, setScheduleData] = useState<ScheduleData>({});
  const nextScheduleId = useRef(0);
  const [scheduleInitialScope, setScheduleInitialScope] = useState<ScheduleScope>('mine');
  const [scheduleInitialDetailCourseId, setScheduleInitialDetailCourseId] = useState<string>();
  const [scheduleInitialRollCallCourseId, setScheduleInitialRollCallCourseId] = useState<string>();
  const [scheduleInitialFormOpen, setScheduleInitialFormOpen] = useState(false);
  const [scheduleRollCallMineOnly, setScheduleRollCallMineOnly] = useState(false);
  const [scheduleInitialRollCallTab, setScheduleInitialRollCallTab] = useState<RollCallStatusTab>('all');
  // 首页「今日上课 / 今日课程」与「我的课表」同源：课表数据变了，首页标题、时间、出勤一起跟着变。
  const todayCourses = useMemo(() => getTodayWorkbenchCourses(scheduleData), [scheduleData]);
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
  const managingProfilePhone = Boolean(profileSource) && (
    step === 'bind-phone' ||
    step === 'unbind-phone' ||
    (step === 'verify-phone' && (sms?.origin === 'bind-phone' || sms?.origin === 'unbind-phone'))
  );
  const signedIn = step === 'signed-in' || managingProfilePhone;
  const loginVersion = resolveLoginVersion(params.get('loginVersion'));
  const isLoginV2 = loginVersion === 'v2';
  const workbenchVersion = resolveWorkbenchVersion(params.get('workbenchVersion'));
  const usesTabbedWorkbench = workbenchVersion === 'v3';
  const sectionBackLabel = workbenchVersion === 'v4' && workbenchView === 'features' ? '返回工作台' : '返回首页';
  const showBusinessData = signedIn && businessDataOpen;
  const showFollowUp = signedIn && followUpOpen;
  const showApproval = signedIn && approvalOpen && !showFollowUp;
  const showFeatures = signedIn && workbenchVersion !== 'v1' && workbenchView === 'features' && !showFollowUp && !showApproval;
  const showV4Features = showFeatures && workbenchVersion === 'v4';
  const showWorkbench = signedIn && (workbenchView === 'home' || (workbenchVersion === 'v1' && workbenchView === 'features')) && !showFollowUp && !showApproval;
  const showMine = signedIn && workbenchView === 'mine' && !showFollowUp && !showApproval;
  const showSettings = signedIn && settingsOpen && !showFollowUp && !showApproval;
  const workspaceConfigContext = !signedIn
    ? 'login'
    : !schoolPickerSource && !profileSource && showWorkbench && !rollCallOpen && !scheduleOpen && !quickChargeOpen && !ordersOpen && !chargeOpen && !airaOpen && !payrollOpen && !payrollMonthKey && !workStatsSource && !recruitmentSource && !changePasswordOpen && !aboutOpen
      ? 'workbench'
      : 'other';
  const workspaceConfigTitle = !signedIn
    ? '登录'
    : changePasswordOpen ? '修改密码'
    : aboutOpen ? '关于校管家'
    : recruitmentSource ? '我的招生码'
    : workStatsSource ? '工作统计'
    : payrollMonthKey
      ? '工资明细'
      : payrollOpen
        ? '我的工资条'
        : schoolPickerSource
          ? '选择学校'
          : profileSource
            ? '个人资料'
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
  useEffect(() => {
    if (window.parent === window) return;
    const postActiveTitle = () => {
      const mains = Array.from(document.querySelectorAll<HTMLElement>('.app-page:not([data-exiting]) > .product-scroll[aria-label]'));
      const visibleMains = mains.filter((el) => !el.closest('[aria-hidden="true"]'));
      const topMain = visibleMains[visibleMains.length - 1];
      const title = topMain?.getAttribute('aria-label');
      if (title && title !== '教师端-app') {
        window.parent.postMessage({ type: 'ssx-active-page-title', title }, window.location.origin);
      }
    };
    postActiveTitle();
    const observer = new MutationObserver(postActiveTitle);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-hidden', 'aria-label', 'data-exiting'],
    });
    return () => observer.disconnect();
  }, []);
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
    if (!profileSource && restoreProfileFocus.current) {
      profileRef.current?.focus({ preventScroll: true });
      restoreProfileFocus.current = false;
    }
  }, [profileSource]);

  useEffect(() => {
    if (schoolPickerSource) {
      headingRef.current?.focus();
    } else if (restoreSchoolFocus.current) {
      const trigger = restoreSchoolFocus.current === 'profile' ? profileSchoolRowRef : homeSchoolButtonRef;
      trigger.current?.focus({ preventScroll: true });
      restoreSchoolFocus.current = null;
    }
  }, [schoolPickerSource]);

  useEffect(() => {
    if (!recruitmentSource && restoreRecruitmentFocus.current) {
      recruitmentRef.current?.focus({ preventScroll: true });
      restoreRecruitmentFocus.current = false;
    }
  }, [recruitmentSource]);

  useEffect(() => {
    if (!workStatsSource && restoreWorkStatsFocus.current) {
      workStatsRef.current?.focus({ preventScroll: true });
      restoreWorkStatsFocus.current = false;
    }
  }, [workStatsSource]);

  useEffect(() => {
    if (!changePasswordOpen && restorePasswordRowFocus.current && showSettings) {
      settingsPasswordRowRef.current?.focus({ preventScroll: true });
      restorePasswordRowFocus.current = false;
    }
  }, [changePasswordOpen, showSettings]);

  useEffect(() => {
    if (!aboutOpen && restoreAboutRowFocus.current && showSettings) {
      settingsAboutRowRef.current?.focus({ preventScroll: true });
      restoreAboutRowFocus.current = false;
    }
  }, [aboutOpen, showSettings]);

  useEffect(() => {
    function syncSession(event: StorageEvent) {
      if (event.key !== loginSessionKey && event.key !== null) return;
      const stored = readLoginSession();
      setManagementEntry(null);
      setManagementData(createManagementData());
      setChargeStudent(null);
      setStudentChargeOpen(false);
      setSchoolPickerSource(null);
      setProfileSource(null);
      setRecruitmentSource(null);
      setDrawerFocusesRecruitment(false);
      setWorkStatsSource(null);
      setDrawerFocusesWorkStats(false);
      setProfileName('李老师');
      setProfilePhoto(appProfileDefaultAvatar);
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

  function saveSession(next: LoginSession, { keepProfileOpen = false } = {}) {
    if (next.schoolId !== session.schoolId) {
      setScheduleData({});
      setManagementEntry(null);
      setManagementData(createManagementData());
      setChargeStudent(null);
      setStudentChargeOpen(false);
      if (!keepProfileOpen) setProfileSource(null);
      setProfileName('李老师');
      setProfilePhoto(appProfileDefaultAvatar);
    }
    setSession(next);
    writeLoginSession(next);
  }

  function restart() {
    setProfileSource(null);
    setSchoolPickerSource(null);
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
    setRecruitmentSource(null);
    setDrawerFocusesRecruitment(false);
    setPayrollOpen(false);
    setWorkStatsSource(null);
    setDrawerFocusesWorkStats(false);
    setPayrollMonthKey(null);
    setPayrollYear('2026');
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
    else if (schoolPickerSource) returnToSchoolSelection();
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
    }, { keepProfileOpen: Boolean(schoolPickerSource) });
    if (schoolPickerSource && step === 'verify-phone') {
      setSms(undefined);
      setVerifiedPhone(phone);
      setStep('bind-account');
      return;
    }
    setVerifiedPhone('');
    setSms(undefined);
    setSettingsSource(null);
    setStep('signed-in');
    if (schoolPickerSource) {
      closeSchoolPicker();
      toast.showToast({ message: `已切换至 ${school.name}` });
    }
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
    if (isLoginV2) {
      setStep('select-school');
      return;
    }
    setStep(matches.length > 1 || phone === onboardingPhone ? 'select-school' : 'bind-account');
  }

  function accountVerified(school: DemoAccountSchool) {
    setSms(undefined);
    if (isLoginV2) {
      saveSession({ ...session, schoolId: school.id });
      setStep('signed-in');
      return;
    }
    if (step === 'bind-account') return bindAndSignIn(school, verifiedPhone);
    saveSession({ ...session, schoolId: school.id });
    setStep(session.bindings.some(binding => binding.schoolId === school.id) ? 'signed-in' : 'bind-phone');
  }

  function enterSchool(schoolId: string) {
    const school = schoolChoices.find(item => item.id === schoolId && item.status !== 'inactive');
    if (!school) return '请选择可进入的学校。';
    if (isLoginV2) {
      saveSession({ ...session, schoolId: school.id }, { keepProfileOpen: Boolean(schoolPickerSource) });
      setVerifiedPhone('');
      setSms(undefined);
      setSettingsSource(null);
      setStep('signed-in');
      if (schoolPickerSource) {
        closeSchoolPicker();
        toast.showToast({ message: `已切换至 ${school.name}` });
      }
      return;
    }
    return bindAndSignIn(school, verifiedPhone);
  }

  function closeSchoolPicker() {
    restoreSchoolFocus.current = schoolPickerSource;
    setSchoolSelectionError('');
    setSchoolPickerSource(null);
  }

  function returnToSchoolSelection() {
    setVerifiedPhone('');
    setSms(undefined);
    setStep('signed-in');
  }

  function bindSchoolFromSelection() {
    setSchoolSelectionError('');
    setVerifiedPhone(boundPhone);
    setStep(boundPhone ? 'bind-account' : 'bind-phone');
  }

  function switchSchool(school: DemoSchool) {
    if (school.status === 'inactive') return;
    if (school.id !== session.schoolId && boundPhone) {
      setSchoolSelectionError(bindAndSignIn(school, boundPhone) ?? '');
      return;
    }
    if (school.id !== session.schoolId) {
      saveSession({ ...session, schoolId: school.id }, { keepProfileOpen: true });
      toast.showToast({ message: `已切换至 ${school.name}` });
    }
    closeSchoolPicker();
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

  /** 打开课表；从首页待办「待点名」进来时直接落到点名课表的「未点名」页签。 */
  function openSchedule(scope: ScheduleScope = 'mine', rollCallTab: RollCallStatusTab = 'all', mineOnly = false) {
    setScheduleInitialScope(scope);
    setScheduleInitialRollCallTab(rollCallTab);
    setScheduleRollCallMineOnly(mineOnly);
    setScheduleInitialDetailCourseId(undefined);
    setScheduleInitialRollCallCourseId(undefined);
    setScheduleInitialFormOpen(false);
    setScheduleOpen(true);
  }

  /** 工作台课表模块的「排课」快捷：直接打开「新增排课」表单页（底下压着课表层，返回回课表）。 */
  function openNewSchedule() {
    openSchedule('mine');
    setScheduleInitialFormOpen(true);
  }

  /** 首页某节课的课程卡片：直接落到课表里这一节课的排课详情页（含完整点名与更多操作）。 */
  function openCourseDetail(course: WorkbenchCourse) {
    if (!course.id) { showUnavailable(); return; }
    setScheduleInitialScope('mine');
    setScheduleRollCallMineOnly(false);
    setScheduleInitialRollCallCourseId(undefined);
    setScheduleInitialFormOpen(false);
    setScheduleInitialDetailCourseId(course.id);
    setScheduleOpen(true);
  }

  /** 首页某节课的「点名 / 修改点名」：直接落到课表里这一节课的上课点名页。 */
  function openCourseRollCall(course: WorkbenchCourse) {
    if (!course.id) { showUnavailable(); return; }
    setScheduleInitialScope('mine');
    setScheduleRollCallMineOnly(false);
    setScheduleInitialDetailCourseId(undefined);
    setScheduleInitialFormOpen(false);
    setScheduleInitialRollCallCourseId(course.id);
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
      // 课表模块里的「排课」快捷直接进新增排课页。
      case 'newSchedule': openNewSchedule(); break;
      case 'students':
      case 'classes':
      case 'createClass': setManagementEntry(destination); break;
      // 点名复用课表里的「上课点名」场景（同一页，可切范围、返回课表），不另开独立上课点名页。
      case 'rollCall': openSchedule('rollcall'); break;
      case 'followUp': setFollowUpOpen(true); break;
      case 'charge': setChargeOpen(true); break;
      case 'studentCharge': setStudentChargeOpen(true); break;
      case 'quickCharge': setQuickChargeOpen(true); break;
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
    const schoolPickerPage = signedIn && schoolPickerSource ? (() => {
      const schools = allDemoSchools.filter(school =>
        school.id === session.schoolId ||
        demoSchools.some(option => option.id === school.id) ||
        (boundPhone && session.bindings.some(binding => binding.phone === boundPhone && binding.schoolId === school.id))
      );
      return <AppPage title="选择学校" showNavTitle={false} preview={preview}
        backLabel={schoolPickerSource === 'profile' ? '返回个人资料' : '返回首页'} onBack={closeSchoolPicker}>
          <SchoolSelection schools={schools} phone={boundPhone} currentSchoolId={session.schoolId ?? undefined}
            headingRef={headingRef} onSelect={switchSchool} onBindSchool={bindSchoolFromSelection}>
            {schoolSelectionError && <p className="teacher-login-error" role="alert">{schoolSelectionError}</p>}
          </SchoolSelection>
      </AppPage>;
    })() : null;

    const profilePage = signedIn && profileSource ? (
      <AppProfilePage preview={preview} name={profileName} photo={profilePhoto} phone={boundPhone}
        schoolName={currentSchool?.name ?? ''} schoolRowRef={profileSchoolRowRef} onSelectSchool={() => setSchoolPickerSource('profile')}
        onChangeName={setProfileName} onChangePhoto={setProfilePhoto}
        onBack={() => {
          restoreProfileFocus.current = profileSource === 'mine';
          if (profileSource === 'drawer') setV3DrawerOpen(true);
          setProfileSource(null);
        }} />
    ) : null;

    const managePhonePage = managingProfilePhone ? (
      <AppPage
        title="教师端-app"
        showNavTitle
        preview={preview}
        background={background === 'transparent' ? 'transparent' : background === 'brand' ? 'brand' : 'surface'}
        backIcon="left"
        backLabel={step === 'verify-phone' ? '返回绑定手机号' : '返回个人资料'}
        onBack={backToLogin}
      >
        <TeacherLogin key={screen} version={loginVersion} step={step} changeStep={changeStep} headingRef={headingRef} boundPhone={boundPhone} verifiedPhone={verifiedPhone}
          canPhoneLogin={phone => phone === onboardingPhone || session.bindings.some(binding => binding.schoolId !== undefined && binding.phone === phone)}
          agreementChecked={agreementChecked} onAgreementChange={setAgreementChecked} onOpenAgreement={showUnavailable}
          sms={sms} onRequestCode={requestCode} onResendCode={resendCode}
          schoolChoices={schoolChoices} onBackToSchoolSelection={schoolPickerSource ? returnToSchoolSelection : undefined}
          reservedPhone={demoAccountSchools.some(school => school.id === currentSchool?.id) ? onboardingPhone : ''}
          currentSchool={currentSchool} onPhoneVerified={phoneVerified} onAccountVerified={accountVerified} onEnterSchool={enterSchool} />
      </AppPage>
    ) : null;

    const recruitmentPage = signedIn && recruitmentSource ? (() => {
      // Production supplies the recruitment URL for the active school.
      const url = `https://example.com/enrollment/${encodeURIComponent(session.schoolId ?? '')}`;
      return <RecruitmentQrPage preview={preview} url={url} name={profileName} school={currentSchool?.name ?? ''} photo={profilePhoto} onBack={() => {
        if (recruitmentSource === 'drawer') {
          setDrawerFocusesWorkStats(false);
          setDrawerFocusesRecruitment(true);
          setV3DrawerOpen(true);
        } else {
          restoreRecruitmentFocus.current = true;
        }
        setRecruitmentSource(null);
      }} />;
    })() : null;

    const workStatsPage = signedIn && workStatsSource ? (
      <WorkStatsPage preview={preview} name={profileName} school={currentSchool?.name ?? ''} photo={profilePhoto}
        counts={parseWorkStatsCounts(params.get('workStats')) ?? undefined}
        onBack={() => {
          if (workStatsSource === 'drawer') {
            setDrawerFocusesRecruitment(false);
            setDrawerFocusesWorkStats(true);
            setV3DrawerOpen(true);
          } else {
            restoreWorkStatsFocus.current = true;
          }
          setWorkStatsSource(null);
        }} />
    ) : null;

    const changePasswordPage = signedIn && changePasswordOpen ? (
      <ChangePasswordPage preview={preview} onBack={() => {
        restorePasswordRowFocus.current = true;
        setChangePasswordOpen(false);
      }} />
    ) : null;

    const aboutPage = signedIn && aboutOpen ? (
      <AboutPage preview={preview} onBack={() => {
        restoreAboutRowFocus.current = true;
        setAboutOpen(false);
      }} />
    ) : null;

    const payrollDetailPage = signedIn && payrollMonthKey ? (
      <PayrollDetailPage preview={preview} monthKey={payrollMonthKey} onBack={() => setPayrollMonthKey(null)} />
    ) : null;

    const payrollListPage = signedIn && payrollOpen ? (
      <PayrollListPage preview={preview} year={payrollYear} onYearChange={setPayrollYear} onBack={() => setPayrollOpen(false)} onOpenMonth={setPayrollMonthKey} />
    ) : null;

    const followUpPage = showFollowUp ? (
      <CustomerPage appShell={{ title: '意向客户', backLabel: sectionBackLabel, onBack: () => setFollowUpOpen(false), preview, defaultScope: 'self' }} />
    ) : null;

    const approvalPage = showApproval ? (
      <ApprovalPage preview={preview} onBack={() => setApprovalOpen(false)} />
    ) : null;

    const messagesPage = signedIn && messagesOpen ? (
      <SystemMessagesPage preview={preview} onBack={() => setMessagesOpen(false)} />
    ) : null;

    const rollCallPage = signedIn && rollCallOpen ? (
      <RollCallPage preview={preview} backLabel={sectionBackLabel} initialTeachers={rollCallInitialTeachers} mockEmpty={params.get('rollCallEmpty') === '1'} onBack={() => setRollCallOpen(false)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('roll-call') : openAiraFromPage('点名')} />
    ) : null;

    const schedulePage = signedIn && scheduleOpen ? (
      <SchedulePage preview={preview} backLabel={sectionBackLabel} initialScope={scheduleInitialScope}
        initialDetailCourseId={scheduleInitialDetailCourseId}
        initialRollCallCourseId={scheduleInitialRollCallCourseId}
        initialRollCallTab={scheduleInitialRollCallTab}
        initialRollCallMineOnly={scheduleRollCallMineOnly}
        initialScheduleFormOpen={scheduleInitialFormOpen}
        mockScheduleConflict={params.get('scheduleConflict') === '1'}
        data={scheduleData} setData={setScheduleData} nextScheduleId={nextScheduleId}
        onBack={() => { setScheduleOpen(false); setScheduleInitialFormOpen(false); setScheduleInitialDetailCourseId(undefined); setScheduleInitialRollCallCourseId(undefined); }} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('schedule') : openAiraFromPage('课表')} />
    ) : null;

    const shortcutsEditorPage = signedIn && shortcutsEditorOpen ? (
      <WorkbenchShortcutsEditorPage preview={preview} shortcutIds={shortcutIds} onChangeShortcuts={setShortcutIds} onBack={() => setShortcutsEditorOpen(false)} />
    ) : null;

    const managementPage = signedIn && managementEntry ? (
      <ManagementPage entry={managementEntry} preview={preview} data={managementData} setData={setManagementData} scheduleData={scheduleData} backLabel={sectionBackLabel}
        onBack={() => setManagementEntry(null)}
        onOpenCharge={student => {
          setChargeStudent(student);
          setStudentChargeOpen(true);
        }} />
    ) : null;

    function closeStudentCharge() {
      setChargeStudent(null);
      setStudentChargeOpen(false);
    }

    const studentChargePage = signedIn && studentChargeOpen ? (
      <EnrollmentFlowPage preview={preview} initialStudent={chargeStudent ?? undefined} onBack={closeStudentCharge}
        onOpenOrders={() => { closeStudentCharge(); setOrdersOpen(true); }} />
    ) : null;

    const quickChargePage = signedIn && quickChargeOpen ? (
      <EnrollmentChargePage appShell={{ title: '扫码收费', backLabel: chargeOpen ? '返回收费' : sectionBackLabel, onBack: () => setQuickChargeOpen(false), preview }} />
    ) : null;

    const collectionOnlyPage = signedIn && collectionOnlyOpen ? (
      <CollectionOnlyPage preview={preview} onBack={() => setCollectionOnlyOpen(false)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('charge') : openAiraFromPage('收款')} />
    ) : null;

    const ordersPage = signedIn && ordersOpen ? (
      <OrderManagementPage preview={preview} backLabel={chargeOpen ? '返回收费' : managementEntry ? '返回上一页' : sectionBackLabel}
        onBack={() => setOrdersOpen(false)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('orders') : openAiraFromPage('订单')}
        onOpenStudentCharge={() => setStudentChargeOpen(true)} />
    ) : null;

    const chargePage = signedIn && chargeOpen ? (
      <ChargeHubPage preview={preview} backLabel={sectionBackLabel} onBack={() => setChargeOpen(false)} onOpenStudentCharge={() => setStudentChargeOpen(true)} onOpenQuickCharge={() => setQuickChargeOpen(true)} onOpenCollectionOnly={() => setCollectionOnlyOpen(true)} onOpenOrders={() => setOrdersOpen(true)} onOpenAira={() => usesTabbedWorkbench ? openV3Aira('charge') : openAiraFromPage('收费')} />
    ) : null;

    const settingsPage = showSettings ? (
      <AppPage
        title="设置"
        preview={preview}
        background="transparent"
        backIcon="left"
        backLabel={settingsSource === 'workbench' ? '返回工作台' : '返回我的'}
        onBack={() => {
          setSettingsSource(null);
          if (settingsSource === 'drawer' && usesTabbedWorkbench) setV3DrawerOpen(true);
          else restoreSettingsFocus.current = settingsSource === 'mine' || settingsSource === 'workbench';
        }}
      >
        <TeacherSettingsContent
          onLogout={() => {
            setSettingsSource(null);
            changeStep('phone');
          }}
          onChangePassword={() => setChangePasswordOpen(true)}
          onOpenAbout={() => setAboutOpen(true)}
          passwordRowRef={settingsPasswordRowRef}
          aboutRowRef={settingsAboutRowRef}
        />
      </AppPage>
    ) : null;

    const businessDataPage = showBusinessData ? (
      <AppPage
        title="经营数据专区"
        preview={preview}
        solidNavOnScroll
        navFadeDistance={160}
        navTitle={<>
          <h1 className="sr-only">经营数据专区</h1>
          <BusinessDataTabs id={businessDataId} tab={businessTab} onChange={setBusinessTab} />
        </>}
        background={background === 'transparent' ? 'transparent' : background === 'brand' ? 'brand' : 'surface'}
        backIcon="left"
        backLabel={sectionBackLabel}
        onBack={() => {
          restoreReportFocus.current = true;
          setBusinessDataOpen(false);
        }}
        scrollKey="business-data"
        footer={<BusinessDataAira onOpen={() => openAiraFromPage('经营数据')} />}
      >
        <BusinessData id={businessDataId} tab={businessTab} />
      </AppPage>
    ) : null;

    const isV3Shell = signedIn && usesTabbedWorkbench && !showFeatures;
    const isV3Home = isV3Shell && v3Tab === 'home';
    const isV3Data = isV3Shell && v3Tab === 'data';
    const isV3Aira = isV3Shell && v3Tab === 'aira';

    const v3NavAssets = `${import.meta.env.BASE_URL}pages/teacher-app/v1/home/nav-v3/`;

    const mainShell = <>
      <AppPage title="教师端-app"
        className={isV3Shell ? 'teacher-app--v3' : showV4Features ? 'teacher-app--v4-features' : undefined}
        showNavTitle={signedIn && !showMine} preview={preview}
        previewStatus={(isLoginV2 ? atLogin : step === 'phone') ? <TeacherLoginPreviewStatus /> : undefined}
        solidNavOnScroll={!isV3Shell && (showWorkbench || showV4Features)}
        headerExtra={showWorkbench && (workbenchVersion === 'v2' || usesTabbedWorkbench) && tabsStuck && (!isV3Shell || isV3Home)
          ? (usesTabbedWorkbench
            ? <WorkbenchTodoTabsV3 todoTab={todoTab} onSelect={setTodoTab} scrollLeft={tabScrollLeft} onScrollLeftChange={setTabScrollLeft} inHeader todayCount={todayCourses.length} />
            : <WorkbenchTodoTabs todoTab={todoTab} onSelect={setTodoTab} scrollLeft={tabScrollLeft} onScrollLeftChange={setTabScrollLeft} inHeader todayCount={todayCourses.length} />)
          : undefined}
        navLeading={isV3Shell
          ? <button ref={v3DrawerTriggerRef} type="button" className="v3-nav-drawer-btn" aria-label="我的与校区" onClick={() => {
            setDrawerFocusesWorkStats(false);
            setDrawerFocusesRecruitment(false);
            setV3DrawerOpen(true);
          }}>
              <img src={`${v3NavAssets}menu-04.svg`} width="20" height="20" alt="" />
            </button>
          : showWorkbench ? <button ref={homeSchoolButtonRef} type="button" className="workbench-campus-switch" aria-label={`当前校区：${currentSchool?.name ?? '星禾艺术学校'}`} onClick={() => setSchoolPickerSource('home')}><span>{currentSchool?.name ?? '星禾艺术学校'}</span><Icon name="school-chevron" size="md" /></button> : undefined}
        navTitle={signedIn ? <>
          <h1 className={showWorkbench || isV3Shell ? 'sr-only' : 'app-page-title workbench-heading'} ref={headingRef} tabIndex={-1}>{isV3Data ? '数据' : isV3Aira ? 'AIRA' : '工作台'}</h1>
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
          ) : null}
        </> : undefined}
        background={background === 'transparent' ? 'transparent' : background === 'brand' ? 'brand' : 'surface'}
        backIcon={isV3Shell ? null : schoolPickerSource || (!signedIn && profileSource) ? 'left' : (isLoginV2 ? atLogin : step === 'phone') || step === 'signed-in' || back === 'none' ? null : step === 'account' ? 'left' : back === 'close' ? 'close' : 'left'}
        backLabel={schoolPickerSource
          ? step === 'verify-phone' ? '返回绑定手机号' : '返回选择学校'
          : !signedIn && profileSource ? '返回个人资料' : !isLoginV2 && step === 'account' ? '返回手机号登录' : undefined}
        onBack={backToLogin}
        onRefresh={signedIn && !isV3Aira ? simulateRefresh : undefined}
        scrollKey={isV3Shell ? `v3-${v3Tab}` : showV4Features ? 'v4-features' : undefined}
        actions={isV3Shell
          ? <button type="button" className="v3-nav-drawer-btn" aria-label="通知" onClick={showUnavailable}>
              <img src={`${v3NavAssets}notification.svg`} width="20" height="20" alt="" />
            </button>
          : showWorkbench ? <button type="button" className="app-page-icon-button" aria-label="通知" onClick={() => setMessagesOpen(true)}><Icon name="home-notification" size="md" /></button>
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
          : signedIn ? <WorkbenchNavigation version={workbenchVersion} view={workbenchView} onChange={setWorkbenchView} onAira={() => openAiraFromPage()} /> : undefined}>
        {signedIn ? isV3Data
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
            ? <TeacherWorkbench onOpenTodayCourses={() => openSchedule('rollcall', 'all', true)} onOpenCourseRollCall={openCourseRollCall} courses={todayCourses} onOpenEntry={showUnavailable} onOpenCharge={() => setChargeOpen(true)} onOpenSchedule={() => openSchedule('mine')} onOpenMyRollCall={openMyRollCall} onOpenPendingRollCall={() => openSchedule('rollcall', 'unrecorded')} onOpenCourseDetail={openCourseDetail} onOpenOrders={() => setOrdersOpen(true)} onOpenFollowUp={() => setFollowUpOpen(true)} onOpenApproval={() => setApprovalOpen(true)} onOpenReport={() => { setBusinessTab('board'); setBusinessDataOpen(true); }} reportRef={reportRef} showReport={params.get('workbenchReport') !== 'hidden'} />
            : !usesTabbedWorkbench
            ? <TeacherWorkbenchV2 onOpenTodayCourses={() => openSchedule('rollcall', 'all', true)} onOpenCourseRollCall={openCourseRollCall} courses={todayCourses} compactHome={workbenchVersion === 'v4'} shortcutIds={shortcutIds} onOpenStudents={() => openWorkbenchModule('students')} onOpenOrders={() => setOrdersOpen(true)} todoTab={todoTab} onTodoTabChange={setTodoTab} tabsStuck={tabsStuck} onTabsStuckChange={setTabsStuck} tabScrollLeft={tabScrollLeft} onTabScrollLeftChange={setTabScrollLeft} onOpenWorkbench={() => setWorkbenchView('features')} onOpenEntry={showUnavailable} onOpenCharge={() => setChargeOpen(true)} onOpenSchedule={() => openSchedule('mine')} onOpenMyRollCall={openMyRollCall} onOpenPendingRollCall={() => openSchedule('rollcall', 'unrecorded')} onOpenCourseDetail={openCourseDetail} onOpenFollowUp={() => setFollowUpOpen(true)} onOpenApproval={() => setApprovalOpen(true)} onOpenReport={() => { setBusinessTab('board'); setBusinessDataOpen(true); }} reportRef={reportRef} showReport={params.get('workbenchReport') !== 'hidden'} />
            : <TeacherWorkbenchV3 onOpenCourseRollCall={openCourseRollCall} courses={todayCourses} todoTab={todoTab} onTodoTabChange={setTodoTab} tabsStuck={tabsStuck} onTabsStuckChange={setTabsStuck} tabScrollLeft={tabScrollLeft} onTabScrollLeftChange={setTabScrollLeft} onOpenWorkbench={() => setWorkbenchView('features')} onOpenEntry={showUnavailable} onOpenCharge={() => setChargeOpen(true)} onOpenSchedule={() => openSchedule('mine')} onOpenMyRollCall={openMyRollCall} onOpenPendingRollCall={() => openSchedule('rollcall', 'unrecorded')} onOpenCourseDetail={openCourseDetail} onOpenOrders={() => setOrdersOpen(true)} onOpenFollowUp={() => setFollowUpOpen(true)} onOpenApproval={() => setApprovalOpen(true)} onOpenReport={() => setV3Tab('data')} reportRef={reportRef} showReport={params.get('workbenchReport') !== 'hidden'} />)
        : <>
          <h1 className="sr-only" ref={headingRef} tabIndex={-1}>我的</h1>
          <MyPageContent iosDialogs onUnavailableEntry={showUnavailable} onOpenPayroll={() => setPayrollOpen(true)}
            onOpenWorkStats={() => setWorkStatsSource('mine')} workStatsRef={workStatsRef}
            onOpenRecruitment={() => setRecruitmentSource('mine')} recruitmentRef={recruitmentRef}
            profileRef={profileRef} settingsRef={settingsRef} app={{ schoolName: currentSchool?.name ?? '', profileName, profilePhoto, onProfile: () => setProfileSource('mine'), onSettings: () => setSettingsSource('mine') }} />
        </>
        : <TeacherLogin key={screen} version={loginVersion} step={step} changeStep={changeStep} headingRef={headingRef} boundPhone={boundPhone} verifiedPhone={verifiedPhone}
        canPhoneLogin={phone => phone === onboardingPhone || session.bindings.some(binding => binding.schoolId !== undefined && binding.phone === phone)}
        agreementChecked={agreementChecked} onAgreementChange={setAgreementChecked} onOpenAgreement={showUnavailable}
        sms={sms} onRequestCode={requestCode} onResendCode={resendCode}
        schoolChoices={schoolChoices} onBackToSchoolSelection={schoolPickerSource ? returnToSchoolSelection : undefined}
        reservedPhone={demoAccountSchools.some(school => school.id === currentSchool?.id) ? onboardingPhone : ''}
        currentSchool={currentSchool} onPhoneVerified={phoneVerified} onAccountVerified={accountVerified} onEnterSchool={enterSchool} />}
    </AppPage>
    <SideDrawer open={v3DrawerOpen} onOpenChange={setV3DrawerOpen} title="我的与校区" side="left" hideHeader
      initialFocus={drawerFocusesRecruitment ? recruitmentRef : drawerFocusesWorkStats ? workStatsRef : profileRef} finalFocus={v3DrawerTriggerRef}>
      <div className="v3-drawer-body">
        <MyPageContent
          iosDialogs
          onUnavailableEntry={showUnavailable}
          onOpenPayroll={() => { setV3DrawerOpen(false); setPayrollOpen(true); }}
          onOpenWorkStats={() => {
            setDrawerFocusesWorkStats(false);
            setV3DrawerOpen(false);
            setWorkStatsSource('drawer');
          }}
          onOpenRecruitment={() => {
            setV3DrawerOpen(false);
            setRecruitmentSource('drawer');
          }}
          recruitmentRef={recruitmentRef}
          workStatsRef={workStatsRef}
          profileRef={profileRef}
          settingsRef={settingsRef}
          app={{
            schoolName: currentSchool?.name ?? '',
            profileName,
            profilePhoto,
            onProfile: () => { setV3DrawerOpen(false); setProfileSource('drawer'); },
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

    if (!signedIn) return mainShell;

    // 保留底层主页面与一级子页在 SlidePageStack 中不卸载：上层右滑退出时底下那一页留在原地，避免双重滑入动画。
    return <SlidePageStack pages={[
      mainShell,
      businessDataPage,
      messagesPage,
      rollCallPage,
      schedulePage,
      shortcutsEditorPage,
      followUpPage,
      approvalPage,
      workStatsPage,
      recruitmentPage,
      settingsPage,
      changePasswordPage,
      aboutPage,
      payrollListPage,
      payrollDetailPage,
      chargePage,
      managementPage,
      ordersPage,
      studentChargePage,
      quickChargePage,
      collectionOnlyPage,
      profilePage,
      managePhonePage,
      schoolPickerPage,
    ]} />;
  }

  return <>
    {renderPage()}
    {signedIn && <AiraChat key={session.schoolId} open={airaOpen} onOpenChange={nextOpen => {
      setAiraOpen(nextOpen);
      if (!nextOpen) setAiraContextPage(null);
    }} preview={preview} glassStyle={workbenchVersion === 'v4'} initialPageMention={airaContextPage}
      profileName={profileName} profilePhoto={profilePhoto} schoolName={currentSchool?.name ?? ''} />}
  </>;
}
