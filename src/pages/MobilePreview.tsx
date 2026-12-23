import { Stepper } from '../components/ui/Stepper';
import { TagExamples } from '../components/TagExamples';
import { TabsExamples } from '../components/TabsExamples';
import { StepsExamples } from '../components/StepsExamples';
import { UploadExamples } from '../components/UploadExamples';
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getPreviewBrand, previewThemeQuery } from '../theme-preview';
import { PreviewStatusBar } from '../components/ui/PreviewStatusBar';
import { SearchExamples } from '../components/SearchExamples';
import { Input } from '../components/ui/Input';
import { InputExamples } from '../components/InputExamples';
import { Button } from '../components/ui/Button';
import { BottomSheet } from '../components/ui/BottomSheet';
import { SheetActions } from '../components/ui/SheetContent';
import { Toggle } from '../components/ui/Toggle';
import { ToggleExamples } from '../components/ToggleExamples';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { CellExamples } from '../components/CellExamples';
import { PopoverExamples } from '../components/PopoverExamples';
import { PopoverMenuExamples } from '../components/PopoverMenuExamples';
import { Radio, RadioGroup } from '../components/ui/Radio';
import { CheckboxExamples } from '../components/CheckboxExamples';
import { RadioExamples } from '../components/RadioExamples';
import { LoadingExamples } from '../components/LoadingExamples';
import { EmptyExamples } from '../components/EmptyExamples';
import { ToastExamples } from '../components/ToastExamples';
import { BottomSheetExamples } from '../components/BottomSheetExamples';
import { CalendarExamples } from '../components/CalendarExamples';
import { WheelPickerExamples } from '../components/WheelPickerExamples';
import { ActionSheetExamples } from '../components/ActionSheetExamples';
import { DialogExamples } from '../components/DialogExamples';
import { CollapseExamples } from '../components/CollapseExamples';
import { ButtonExamples } from '../components/ButtonExamples';
import { IconExamples } from '../components/IconExamples';
import { BusinessComponentExamples } from '../components/BusinessComponentExamples';
import { Icon } from '../components/ui/Icon';
import { businessPreviewKey, businessPreviewLabels, componentNavGroups } from '../components/component-nav';

export function MobilePreview() {
  const [params] = useSearchParams();
  const themeQuery = previewThemeQuery(params.get('theme') === 'dark' ? 'dark' : 'light', getPreviewBrand(params.get('brand')));
  const previewStatus = params.get('chrome') === 'status';
  const component = params.get('component');
  const allItems = componentNavGroups.flatMap(group => group.children);
  const active = allItems.find(item => item.key === component);
  const businessLabel = component && Object.hasOwn(businessPreviewLabels, component) ? businessPreviewLabels[component] : undefined;
  const effectiveKey = (active?.implemented || businessLabel) && component ? component : 'button';
  const effectiveLabel = businessLabel ?? (active?.implemented ? active.label : 'Button 按钮');

  const [reminders, setReminders] = useState(true);
  const [badgeCount, setBadgeCount] = useState(2);
  const [stepperHours, setStepperHours] = useState('1.5');
  const [name, setName] = useState('');
  const [selection, setSelection] = useState('默认');
  const [draft, setDraft] = useState(selection);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function openSelection() { setDraft(selection); setOpen(true); }

  function renderComponent(key: string) {
    switch (key) {
      case 'button': return <ButtonExamples />;
      case 'icon': return <IconExamples />;
      case 'tabs': return <TabsExamples />;
      case 'steps': return <StepsExamples />;
      case 'upload': return <UploadExamples />;
      case 'search': return <SearchExamples preview={previewStatus} />;
      case 'stepper': return <section className="demo-section" aria-label="步进器">
        <div className="demo-card stack">
          <Stepper label="课消课时" value={stepperHours} onValueChange={setStepperHours} />
        </div>
      </section>;
      case 'input':
        return <>
          <InputExamples />
          <section aria-labelledby="form-title" className="demo-section">
            <div className="section-heading"><h2 id="form-title">输入与选择</h2><span>轻触体验</span></div>
            <div className="demo-card form-card">
              <Input label="名称" layout="external" value={name} onValueChange={setName} placeholder="输入名称，试试手感" autoComplete="off" description="输入字号 16px，标签保持可见" />
              <div className="cell"><div><span>接收提醒</span><small>体验开关的状态反馈</small></div><Toggle label="接收提醒" checked={reminders} onChange={setReminders} /></div>
              <button ref={trigger} className="cell cell-button" onClick={openSelection}><span>选择示例</span><span className="cell-value">{selection}<Icon name="right" /></span></button>
            </div>
          </section>
        </>;
      case 'switch':
        return <section aria-labelledby="switches-title" className="demo-section">
          <div className="section-heading"><h2 id="switches-title">开关</h2><span>24 / 28 / 32px · 40px 热区</span></div>
          <ToggleExamples />
        </section>;
      case 'radio': return <RadioExamples />;
      case 'checkbox': return <CheckboxExamples />;
      case 'picker': return <WheelPickerExamples />;
      case 'calendar': return <CalendarExamples />;
      case 'tag':
        return <>
          <TagExamples />
          <section aria-labelledby="states-title" className="demo-section">
            <div className="section-heading"><h2 id="states-title">状态表达</h2><span>颜色 + 文字</span></div>
            <div className="demo-card state-pills"><span className="state-pill success">已完成</span><span className="state-pill warning">待处理</span><span className="state-pill danger">需重试</span></div>
          </section>
        </>;
      case 'badge':
        return <section aria-labelledby="badges-title" className="demo-section">
          <div className="section-heading"><h2 id="badges-title">徽标</h2><span>红点 · 数字 · 描边</span></div>
          <div className="demo-card badge-examples">
            <div className="badge-samples"><span>默认</span><span>白色描边</span><Badge dot /><Badge dot bordered /><Badge count={2} /><Badge count={2} bordered /><Badge count={123} /><Badge count={123} bordered /></div>
            <div className="badge-attached"><Badge count={badgeCount} bordered><Button variant="soft" aria-label="消息" onClick={() => setBadgeCount(0)}><Icon name="chat-1-line" />消息</Button></Badge><Badge dot bordered><span className="badge-icon-sample"><Icon name="user-3-fill" size="lg" label="个人中心" /></span></Badge></div>
            <div className="badge-demo-actions"><Button variant="ghost" size="sm" onClick={() => setBadgeCount((count) => count + 1)}>增加数量</Button><Button variant="ghost" size="sm" onClick={() => setBadgeCount(100)}>超过上限</Button><Button variant="ghost" size="sm" onClick={() => setBadgeCount(0)}>清空数量</Button></div>
            <p className="badge-demo-note">点击消息清空未读数量，0 时隐藏徽标。</p>
          </div>
        </section>;
      case 'cell': return <CellExamples />;
      case 'empty': return <EmptyExamples />;
      case 'avatar': return <section aria-labelledby="avatar-title" className="demo-section">
        <div className="section-heading"><h2 id="avatar-title">头像示例</h2></div>
        <div className="demo-card avatar-demo">
          <div className="avatar-demo-row" role="group" aria-label="有照片">
            <Avatar identity="avatar-photo" name="陈小宇" src={`${import.meta.env.BASE_URL}mock/students/avatar-01.png`} />
          </div>
          <div className="avatar-demo-row" role="group" aria-label="无照片">
            {['陈', '周', '李', '林', '张', '黄', '吴', '赵'].map((name, index) =>
              <Avatar key={name} name={name} identity={String.fromCharCode(72 + index)} />)}
          </div>
        </div>
      </section>;
      case 'collapse': return <CollapseExamples />;
      case 'popover': return <PopoverExamples />;
      case 'dropdownmenu': return <PopoverMenuExamples />;
      case 'popup': return <BottomSheetExamples />;
      case 'actionsheet': return <ActionSheetExamples />;
      case 'dialog': return <DialogExamples />;
      case 'loading': return <LoadingExamples />;
      case 'toast': return <ToastExamples />;
      case businessPreviewKey: return <BusinessComponentExamples preview={previewStatus} initialAvailability={params.get('availability') !== '0'} initialCampusLocation={params.get('campusLocation') !== '0'} />;
      case 'student-picker': return <BusinessComponentExamples key={key} preview={previewStatus} only="student" initialAvailability={params.get('availability') !== '0'} />;
      case 'campus-picker': return <BusinessComponentExamples key={key} preview={previewStatus} only="campus" initialCampusLocation={params.get('campusLocation') !== '0'} />;
      default: return null;
    }
  }

  const pageClass = `mobile-page ${previewStatus ? 'with-component-status' : ''}`;
  const bottomSheet = <BottomSheet open={open} onOpenChange={setOpen} title="选择展示方式" description="取消会保留原选择，确认后更新页面。" finalFocus={trigger} footer={<SheetActions secondary={{ label: '取消', onClick: () => setOpen(false) }} primary={{ label: '确认', onClick: () => { setSelection(draft); setOpen(false); } }} />}>
    <RadioGroup className="radio-list" label="展示方式" name="density" value={draft} onChange={setDraft}>
      {['紧凑', '默认', '宽松'].map((option) => <Radio key={option} className="radio-option" value={option} label={option} />)}
    </RadioGroup>
  </BottomSheet>;

  return <div className={pageClass}>
    {previewStatus && <PreviewStatusBar />}
    <header className="mobile-header">
      <Link to={`/?${themeQuery}`} target="_top" className="icon-button" aria-label="返回工作区"><Icon name="left" size="lg" /></Link>
      <h1>{effectiveLabel}</h1>
      <span className="version-label">0.1</span>
    </header>
    <main className="mobile-content">
      {renderComponent(effectiveKey)}
      <p className="mobile-note">这是组件交互示例，输入与选择仅在当前页面保留。</p>
    </main>
    {bottomSheet}
  </div>;
}
