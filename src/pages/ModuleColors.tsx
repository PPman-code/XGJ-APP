import { useState } from 'react';
import moduleColorsUrl from '../../design-system/tokens/module-colors.json?url&no-inline';
import { moduleColorCatalog } from '../handoff/token-catalog.generated';
import './palette.css';
import './token-layers.css';

type ModuleColor = { name: string; cssVariable: string; description: string; light: string; dark: string };

const colors = moduleColorCatalog as readonly ModuleColor[];

const GROUP_LABEL: Record<string, string> = {
  my: '我的页',
  appAira: 'AIRA',
  appTab: 'App 导航',
  workbench: '工作台',
  charge: '收费',
  studentManagement: '学员管理',
  appAmbient: 'App 氛围',
};

const groupOf = (name: string) => name.split('.')[0];
const groupOrder: readonly string[] = ['appAira', 'appTab', 'my', 'workbench', 'charge', 'studentManagement', 'appAmbient'];

function luminance(hex: string) {
  const raw = hex.replace('#', '').slice(0, 6);
  const channels = [0, 2, 4].map(index => parseInt(raw.substr(index, 2), 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
const onColor = (hex: string) => luminance(hex) > 0.55 ? '#000000E5' : '#FFFFFF';
const isAlpha = (value: string) => value.length >= 9;

export function ModuleColors({ mode }: { mode: 'light' | 'dark' }) {
  const [copied, setCopied] = useState('');
  const groups = [...new Set(colors.map(color => groupOf(color.name)))]
    .sort((a, b) => {
      const ia = groupOrder.indexOf(a);
      const ib = groupOrder.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
    } catch {
      /* 剪贴板不可用时静默忽略 */
    }
  }

  return <div className="palette-page">
    <main className="palette-content">
      <h1>模块专属色</h1>
      <p className="lead">AIRA、我的页、工作台与 App 氛围的专属色，浅色和深色值集中在 <code>module-colors.json</code>。</p>
      <div className="palette-stats">
        <a className="text-link" href={moduleColorsUrl} target="_blank" rel="noreferrer">查看 module-colors.json</a>
        <span><strong>{colors.length}</strong> 个颜色</span>
        <span><strong>{groups.length}</strong> 个模块</span>
      </div>

      {groups.map(group => <section className="palette-section" key={group}>
        <div className="palette-section-head">
          <h2>{GROUP_LABEL[group] ?? group}</h2>
          <p><code>{group}.*</code> · {colors.filter(color => groupOf(color.name) === group).length} 项</p>
        </div>
        <div className="module-grid">
          {colors.filter(color => groupOf(color.name) === group).map(color => {
            const primary = mode === 'light' ? color.light : color.dark;
            return <div className="module-color" key={color.name}>
              <div className="module-swatch" style={{ backgroundColor: `var(${color.cssVariable})`, color: onColor(primary) }}>
                <span className="module-swatch-light">{color.light.slice(0, 7)}</span>
                <span className="module-swatch-dark">{color.dark.slice(0, 7)}</span>
                {isAlpha(primary) && <em>alpha</em>}
                {copied === color.cssVariable && <b>已复制</b>}
              </div>
              <div className="module-color-body">
                <button type="button" className="layer-token-name" onClick={() => copy(color.cssVariable)} title="点击复制变量名">
                  <code>{color.cssVariable}</code>
                </button>
                <p className="layer-token-desc">{color.description}</p>
              </div>
            </div>;
          })}
        </div>
      </section>)}
    </main>
  </div>;
}
