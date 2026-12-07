import { useState, type CSSProperties } from 'react';
import mainPalette from '../../design-system/tokens/palette.json';
import mainPaletteUrl from '../../design-system/tokens/palette.json?url&no-inline';
import { useToast } from '../components/ui/useToast';
import './palette.css';

type Family = { $label: string; $alpha?: boolean; $single?: boolean; values: Record<string, string> };
type FamilyEntry = [string, Family];
type Section = { title: string; note?: string; tone: string; entries: FamilyEntry[] };

const mainEntries: FamilyEntry[] = Object.entries(mainPalette.families);

const SINGLE_ORDER = ['black', 'white', 'wechatBlue', 'darkWechatBlue'];

const mainSections: Section[] = [
  { title: '亮色', tone: 'light', entries: mainEntries.filter(([name, family]) => !family.$alpha && !family.$single && !/^dark[A-Z]/.test(name)) },
  { title: '暗色', tone: 'dark', entries: mainEntries.filter(([name, family]) => !family.$alpha && !family.$single && /^dark[A-Z]/.test(name)) },
  {
    title: '单色',
    note: '固定单色，不派生色阶；透明度阶梯由角色层从黑/白派生。',
    tone: 'single',
    entries: mainEntries
      .filter(([, family]) => family.$single)
      .sort(([a], [b]) => {
        const ia = SINGLE_ORDER.indexOf(a), ib = SINGLE_ORDER.indexOf(b);
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      }),
  },
];

function luminance(hex: string) {
  const raw = hex.replace('#', '').slice(0, 6);
  const channels = [0, 2, 4].map(index => parseInt(raw.substr(index, 2), 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

const onColor = (hex: string) => luminance(hex) > 0.55 ? '#000000E5' : '#FFFFFF';

export function Palette() {
  const { showToast } = useToast();
  const [copied, setCopied] = useState('');
  const totalSteps = mainEntries.reduce((sum, [, family]) => sum + Object.keys(family.values).length, 0);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      showToast({ message: `已复制 ${text}`, type: 'success' });
    } catch {
      showToast({ message: '复制失败，请手动选择', type: 'error' });
    }
  }

  function renderRow([name, family]: FamilyEntry, tone: string) {
    const swatches = Object.entries(family.values);
    const variablePrefix = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    return <article className={`palette-row is-${tone}`} key={name}>
      <header className="palette-row-head">
        <h3>{family.$label}</h3>
        <code>{name}</code>
        <span>{swatches.length} 档</span>
      </header>
      <div className="palette-strip">
        {swatches.map(([step, value]) => {
          const cssVariable = `--palette-${variablePrefix}-${step}`;
          const displayStep = family.$alpha ? `${step}%` : step;
          return <button
            key={step}
            type="button"
            className={`palette-swatch${family.$alpha || value.length === 9 ? ' is-alpha' : ''}`}
            style={{ '--palette-preview-color': value, color: onColor(value) } as CSSProperties}
            onClick={() => copy(cssVariable)}
            title={`${cssVariable} · ${value}（点击复制变量名）`}
            aria-label={`${family.$label} ${displayStep}，${value}`}
          >
            <span className="palette-swatch-step">{displayStep}</span>
            <span className="palette-swatch-hex">{value}</span>
            {copied === cssVariable && <span className="palette-swatch-copied">已复制</span>}
          </button>;
        })}
      </div>
    </article>;
  }

  return <div className="palette-page">
    <main className="palette-content">
      <h1>色板</h1>
      <p className="lead">第一层物理色阶，基于 Arco Design 14 色系。新增基础色系须同时提供亮色、暗色各 10 档（100–1000）；纯黑、纯白为单色常量，透明度阶梯在角色层派生。点击色块可复制 CSS 变量名。</p>
      <div className="palette-stats">
        <a className="text-link" href={mainPaletteUrl} target="_blank" rel="noreferrer">查看 palette.json</a>
        <span><strong>{mainEntries.length}</strong> 个色族</span>
        <span><strong>{totalSteps}</strong> 个档位</span>
      </div>
      {mainSections.map(section => <section className="palette-section" key={section.title}>
        <div className="palette-section-head">
          <h2>{section.title}</h2>
          {section.note && <p>{section.note}</p>}
        </div>
        {section.entries.map(entry => renderRow(entry, section.tone))}
      </section>)}
    </main>
  </div>;
}
