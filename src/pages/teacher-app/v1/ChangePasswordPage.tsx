import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { demoPassword } from './login-demo';
import './teacher-settings.css';

interface PasswordErrors {
  old?: string;
  next?: string;
  confirm?: string;
}

/** 修改密码页：设置里点「修改密码」进入的独立页面，导航右侧「保存」，表单用 Input 组件搭建。 */
export function ChangePasswordPage({ preview, onBack }: { preview: boolean; onBack: () => void }) {
  const { showToast } = useToast();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<PasswordErrors>({});

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  function save() {
    // 校验顺序与原弹窗一致，单次只在对应字段下显示第一条错误。
    if (!oldPassword) return setErrors({ old: '请输入原密码' });
    if (oldPassword !== demoPassword) return setErrors({ old: '原密码不正确' });
    if (newPassword.length < 6) return setErrors({ next: '新密码至少 6 位' });
    if (newPassword === oldPassword) return setErrors({ next: '新密码不能与原密码相同' });
    if (newPassword !== confirmPassword) return setErrors({ confirm: '两次输入的新密码不一致' });
    showToast({ message: '密码已修改', type: 'success' });
    onBack();
  }

  return <AppPage title="修改密码" preview={preview} enterFromRight background="transparent" backLabel="返回设置" onBack={onBack} className="change-password-page"
    navTitle={<h1 className="app-page-title" tabIndex={-1} ref={titleRef}>修改密码</h1>}
    actions={<Button variant="ghost" className="change-password-save" onClick={save}>保存</Button>}>
    <form className="change-password-content" onSubmit={event => { event.preventDefault(); save(); }}>
      <div className="change-password-fields">
        <Input label="原密码" layout="horizontal" type="password" autoComplete="current-password" placeholder="请输入原密码"
          value={oldPassword} status={errors.old ? 'error' : 'default'} description={errors.old}
          onValueChange={value => { setOldPassword(value); setErrors(previous => ({ ...previous, old: undefined })); }} />
        <Input label="新密码" layout="horizontal" type="password" autoComplete="new-password" placeholder="请输入 6 位以上新密码"
          value={newPassword} status={errors.next ? 'error' : 'default'} description={errors.next}
          onValueChange={value => { setNewPassword(value); setErrors(previous => ({ ...previous, next: undefined })); }} />
        <Input label="确认新密码" layout="horizontal" type="password" autoComplete="new-password" placeholder="请再次输入新密码"
          value={confirmPassword} status={errors.confirm ? 'error' : 'default'} description={errors.confirm}
          onValueChange={value => { setConfirmPassword(value); setErrors(previous => ({ ...previous, confirm: undefined })); }} />
      </div>
    </form>
  </AppPage>;
}
