import { useRef, useState } from 'react';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Dialog } from '../../../components/ui/Dialog';
import { Input } from '../../../components/ui/Input';
import { useToast } from '../../../components/ui/useToast';
import { demoPassword } from './login-demo';
import './teacher-settings.css';

const appVersion = 'v1.0.0';

/** 设置页：沿用个人资料页的整宽 CellGroup 行排版；只保留通用功能与退出登录。 */
export function TeacherSettingsContent({ onLogout }: { onLogout: () => void }) {
  const { showToast } = useToast();
  const [dialog, setDialog] = useState<'password' | 'cache' | 'about' | 'logout' | null>(null);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [cacheText, setCacheText] = useState('12.6 MB');
  const passwordRow = useRef<HTMLButtonElement>(null);
  const cacheRow = useRef<HTMLButtonElement>(null);
  const aboutRow = useRef<HTMLButtonElement>(null);
  const logoutRow = useRef<HTMLButtonElement>(null);

  function resetPassword() {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
  }

  function closeDialog() {
    setDialog(null);
    resetPassword();
  }

  function savePassword() {
    if (!oldPassword) return setPasswordError('请输入原密码');
    if (oldPassword !== demoPassword) return setPasswordError('原密码不正确');
    if (newPassword.length < 6) return setPasswordError('新密码至少 6 位');
    if (newPassword === oldPassword) return setPasswordError('新密码不能与原密码相同');
    if (newPassword !== confirmPassword) return setPasswordError('两次输入的新密码不一致');
    setDialog(null);
    resetPassword();
    showToast({ message: '密码已修改', type: 'success' });
  }

  return <>
    <div className="teacher-app-settings">
      <CellGroup variant="block" label="通用">
        <Cell label="修改密码" arrow buttonRef={passwordRow} onClick={() => { resetPassword(); setDialog('password'); }} />
        <Cell label="清除缓存" value={cacheText} arrow buttonRef={cacheRow} onClick={() => setDialog('cache')} />
        <Cell label="关于校管家焕新版" value={appVersion} arrow buttonRef={aboutRow} onClick={() => setDialog('about')} />
      </CellGroup>
      <div className="teacher-settings-logout">
        <CellGroup variant="block">
          <Cell label="退出登录" buttonRef={logoutRow} onClick={() => setDialog('logout')} />
        </CellGroup>
      </div>
    </div>

    <Dialog open={dialog === 'password'} onOpenChange={open => { if (!open) closeDialog(); }}
      title="修改密码" finalFocus={passwordRow}
      actions={[{ label: '取消' }, { label: '保存', onSelect: savePassword, closeOnSelect: false }]}>
      <div className="teacher-settings-password">
        <Input label="原密码" layout="external" type="password" autoComplete="current-password" placeholder="请输入原密码"
          value={oldPassword} onValueChange={value => { setOldPassword(value); setPasswordError(''); }} />
        <Input label="新密码" layout="external" type="password" autoComplete="new-password" placeholder="请输入 6 位以上新密码"
          value={newPassword} onValueChange={value => { setNewPassword(value); setPasswordError(''); }} />
        <Input label="确认新密码" layout="external" type="password" autoComplete="new-password" placeholder="请再次输入新密码"
          value={confirmPassword} onValueChange={value => { setConfirmPassword(value); setPasswordError(''); }} />
        {passwordError && <p className="teacher-settings-error" role="alert">{passwordError}</p>}
        <p className="teacher-settings-hint">当前为设计预览，密码修改仅作流程演示，未接后台。</p>
      </div>
    </Dialog>

    <Dialog open={dialog === 'cache'} onOpenChange={open => { if (!open) closeDialog(); }}
      title="清除缓存" finalFocus={cacheRow}
      actions={[{ label: '取消' }, { label: '清除', onSelect: () => {
        setCacheText('0 KB');
        showToast({ message: '缓存已清除', type: 'success' });
      } }]}>
      <p className="teacher-settings-dialog-text">当前缓存 {cacheText}，清除后不会影响账号和课表数据。</p>
    </Dialog>

    <Dialog open={dialog === 'logout'} onOpenChange={open => { if (!open) setDialog(null); }}
      title="退出登录" finalFocus={logoutRow}
      actions={[{ label: '取消' }, { label: '退出登录', danger: true, onSelect: () => { setDialog(null); onLogout(); } }]}>
      <p className="teacher-settings-dialog-text">确定要退出当前账号吗？</p>
    </Dialog>

    <Dialog open={dialog === 'about'} onOpenChange={open => { if (!open) closeDialog(); }}
      title="关于校管家焕新版" finalFocus={aboutRow}>
      <div className="teacher-settings-about">
        <strong>校管家焕新版</strong>
        <span>教师端 · {appVersion}</span>
        <p>校管家焕新版教师端，帮助老师更高效地完成日常教学与校区工作。</p>
        <p className="teacher-settings-hint">当前为页面设计预览，暂未接入版本检查与更新。</p>
      </div>
    </Dialog>
  </>;
}
