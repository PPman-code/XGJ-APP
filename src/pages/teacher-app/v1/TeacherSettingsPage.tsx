import { useRef, useState, type Ref } from 'react';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Dialog } from '../../../components/ui/Dialog';
import { useToast } from '../../../components/ui/useToast';
import './teacher-settings.css';

const appVersion = 'v1.0.0';

/** 设置页：沿用个人资料页的整宽 CellGroup 行排版；只保留通用功能与退出登录。 */
export function TeacherSettingsContent({ onLogout, onChangePassword, passwordRowRef }: {
  onLogout: () => void;
  /** 点「修改密码」跳到独立的修改密码页。 */
  onChangePassword: () => void;
  /** 供修改密码页返回时恢复焦点到该行。 */
  passwordRowRef?: Ref<HTMLButtonElement>;
}) {
  const { showToast } = useToast();
  const [dialog, setDialog] = useState<'cache' | 'about' | 'logout' | null>(null);
  const [cacheText, setCacheText] = useState('12.6 MB');
  const cacheRow = useRef<HTMLButtonElement>(null);
  const aboutRow = useRef<HTMLButtonElement>(null);
  const logoutRow = useRef<HTMLButtonElement>(null);

  return <>
    <div className="teacher-app-settings">
      <CellGroup variant="block" label="通用">
        <Cell label="修改密码" arrow buttonRef={passwordRowRef} onClick={onChangePassword} />
        <Cell label="清除缓存" value={cacheText} arrow buttonRef={cacheRow} onClick={() => setDialog('cache')} />
        <Cell label="关于校管家焕新版" value={appVersion} arrow buttonRef={aboutRow} onClick={() => setDialog('about')} />
      </CellGroup>
      <div className="teacher-settings-logout">
        <CellGroup variant="block">
          <Cell label="退出登录" buttonRef={logoutRow} onClick={() => setDialog('logout')} />
        </CellGroup>
      </div>
    </div>

    <Dialog open={dialog === 'cache'} onOpenChange={open => { if (!open) setDialog(null); }}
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

    <Dialog open={dialog === 'about'} onOpenChange={open => { if (!open) setDialog(null); }}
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
