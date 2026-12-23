import { useRef, useState, type Ref } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Dialog } from '../../../components/ui/Dialog';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { useToast } from '../../../components/ui/useToast';
import { defaultBrandName, previewBrands } from '../../../theme-preview';
import './teacher-settings.css';

const appVersion = 'v1.0.0';
const appearances = [
  { key: 'light', label: '浅色' },
  { key: 'dark', label: '深色' },
  { key: 'system', label: '跟随系统' },
];
const themeColors = previewBrands.map(({ light, dark }) => ({
  key: light.name,
  label: light.name === defaultBrandName ? '焕新紫-默认' : light.label.replace('（亮）', ''),
  swatch: {
    light: `var(${light.swatches.find(swatch => swatch.step === '600')!.cssVariable})`,
    dark: `var(${dark.swatches.find(swatch => swatch.step === '500')!.cssVariable})`,
  },
})).sort((a, b) => Number(b.key === defaultBrandName) - Number(a.key === defaultBrandName));

function dropdownAnchor(row: HTMLButtonElement | null) {
  const chevron = row?.querySelector('.base-cell-arrow');
  if (!row || !chevron) return null;
  return {
    contextElement: row,
    getBoundingClientRect() {
      const rowRect = row.getBoundingClientRect();
      const iconRect = chevron.getBoundingClientRect();
      // Align horizontally to the chevron and open below the entire row.
      return new DOMRect(iconRect.x, rowRect.y, iconRect.width, rowRect.height);
    },
  };
}

/** 设置页沿用个人资料页的整宽 CellGroup 行排版。 */
export function TeacherSettingsContent({ onLogout, onChangePassword, onOpenAbout, passwordRowRef, aboutRowRef }: {
  onLogout: () => void;
  /** 点「修改密码」跳到独立的修改密码页。 */
  onChangePassword: () => void;
  /** 点「关于校管家焕新版」跳到独立的关于页。 */
  onOpenAbout: () => void;
  /** 供修改密码页返回时恢复焦点到该行。 */
  passwordRowRef?: Ref<HTMLButtonElement>;
  /** 供关于页返回时恢复焦点到该行。 */
  aboutRowRef?: Ref<HTMLButtonElement>;
}) {
  const { showToast } = useToast();
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState<'cache' | 'logout' | null>(null);
  const [cacheText, setCacheText] = useState('12.6 MB');
  const cacheRow = useRef<HTMLButtonElement>(null);
  const logoutRow = useRef<HTMLButtonElement>(null);
  const appearanceRow = useRef<HTMLButtonElement>(null);
  const themeColorRow = useRef<HTMLButtonElement>(null);

  function updateTheme(key: 'theme' | 'brand', value: string) {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (key === 'brand' && value === defaultBrandName) next.delete(key);
      else next.set(key, value);
      return next;
    }, { replace: true });
  }

  const displaySettings = [
    { key: 'theme', label: '外观', options: appearances, fallback: 'light', row: appearanceRow },
    { key: 'brand', label: '主题色', options: themeColors, fallback: defaultBrandName, row: themeColorRow },
  ] as const;

  return <>
    <div className="teacher-app-settings">
      <CellGroup variant="block" label="显示">
        {displaySettings.map(({ key, label, options, fallback, row }) => {
          const current = options.find(option => option.key === params.get(key))
            ?? options.find(option => option.key === fallback);
          // 外观 / 主题色行沿用列表规范箭头：向右，不用下拉箭头。
          return <Cell key={key} label={label} value={current?.label} arrow buttonRef={row} renderButton={button =>
            <PopoverMenu label={label} arrow={false} trigger={button} anchor={() => dropdownAnchor(row.current)} actions={options.filter(option => option.key !== 'gray').map(option => ({
              ...option,
              checked: option.key === current?.key,
              onSelect: () => updateTheme(key, option.key),
            }))} />
          } />;
        })}
      </CellGroup>
      <CellGroup variant="block" label="通用">
        <Cell label="修改密码" arrow buttonRef={passwordRowRef} onClick={onChangePassword} />
        <Cell label="清除缓存" value={cacheText} arrow buttonRef={cacheRow} onClick={() => setDialog('cache')} />
        <Cell label="关于校管家焕新版" value={appVersion} arrow buttonRef={aboutRowRef} onClick={onOpenAbout} />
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
  </>;
}
