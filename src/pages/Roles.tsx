import rolesUrl from '../../design-system/tokens/roles.json?url&no-inline';
import { paletteCatalog, roleCatalog, semanticColorCatalog } from '../handoff/token-catalog.generated';
import type { PreviewBrand } from '../theme-preview';
import './palette.css';
import './token-layers.css';

type Swatch = { step: string; cssVariable: string; value: string };
type Family = { name: string; label: string; swatches: readonly Swatch[] };
type Role = { name: string; label: string; group: string; lightFamily: string; darkFamily: string; alpha: boolean };

/** 透明角色的档位沿用 Arco 不透明度序列；100 为纯色。 */
const ALPHA_STEPS = ['2', '4', '6', '8', '10', '12', '16', '20', '25', '30', '36', '40', '45', '50', '55', '60', '65', '72', '80', '90', '100'];

const families = new Map<string, Family>(
  (paletteCatalog as readonly Family[]).map(family => [family.name, family]),
);

/** 从语义层反查每个 role 实际被用到的档位，用来在色阶上标注。 */
const usedSteps = new Map<string, { light: Set<string>; dark: Set<string> }>();
for (const token of semanticColorCatalog as readonly { lightReference: string; darkReference: string }[]) {
  for (const [mode, raw] of [['light', token.lightReference], ['dark', token.darkReference]] as const) {
    const match = raw.match(/^\{role\.([\w]+)\.([\w]+)\}$/);
    if (!match) continue;
    const [, roleName, step] = match;
    if (!usedSteps.has(roleName)) usedSteps.set(roleName, { light: new Set(), dark: new Set() });
    usedSteps.get(roleName)![mode].add(step);
  }
}

const mainGroups = [
  { key: 'brand', title: '品牌' },
  { key: 'status', title: '功能' },
  { key: 'link', title: '链接' },
  { key: 'neutral', title: '中性' },
];
const extraGroups = [
  { key: 'other', title: '其他角色' },
];
const roles: readonly Role[] = roleCatalog;

function luminance(hex: string) {
  const raw = hex.replace('#', '').slice(0, 6);
  const channels = [0, 2, 4].map(index => parseInt(raw.substr(index, 2), 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

const onColor = (hex: string) => luminance(hex) > 0.55 ? '#000000E5' : '#FFFFFF';
const byStep = (a: Swatch, b: Swatch) => Number(a.step) - Number(b.step);

export function Roles({ brand }: { brand?: PreviewBrand }) {
  function strip(familyName: string, mode: 'light' | 'dark', role: Role) {
    const family = families.get(familyName);
    if (!family) return <span className="layer-missing">未找到 {familyName}</span>;
    const used = usedSteps.get(role.name)?.[mode] ?? new Set<string>();
    const base = `--role-${role.name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;
    // 透明角色由黑白单色派生，直接读 role 变量；普通角色读 family 色阶。
    const chips: Swatch[] = role.alpha
      ? ALPHA_STEPS.map(step => ({ step, cssVariable: `${base}-${step}`, value: family.swatches[0]?.value ?? '' }))
      : [...family.swatches].sort(byStep);
    return <div className="layer-strip">
      {chips.map(chip => <span
        key={chip.step}
        className={`layer-chip${used.has(chip.step) ? ' is-used' : ''}${role.alpha ? ' is-alpha' : ''}`}
        style={{ color: role.alpha ? '#000000D9' : onColor(chip.value) }}
        title={`${base}-${chip.step} = ${role.alpha ? `var(${chip.cssVariable})` : `var(${chip.cssVariable}) ${chip.value}`}`}
      >
        <span className="layer-chip-fill" style={{ background: `var(${chip.cssVariable})` }} />
        <span className="layer-chip-label">{chip.step}</span>
      </span>)}
    </div>;
  }

  function renderRole(role: Role) {
    const varBase = `--role-${role.name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;
    const preview = role.name === 'brand' ? brand : undefined;
    const lightFamily = preview?.light.name ?? role.lightFamily;
    const darkFamily = preview?.dark.name ?? role.darkFamily;
    return <article className="layer-row" key={role.name} data-role={role.name}>
      <header className="layer-row-head">
        <h3>{role.label}</h3>
        <code>{varBase}-*</code>
      </header>
      <div className="layer-pair">
      <span className="layer-mode">Light</span>
      <span className="layer-family">{lightFamily}</span>
      {strip(lightFamily, 'light', role)}
      </div>
      <div className="layer-pair">
      <span className="layer-mode">Dark</span>
      <span className="layer-family">{darkFamily}</span>
      {strip(darkFamily, 'dark', role)}
      </div>
    </article>;
  }

  return <div className="palette-page">
    <main className="palette-content">
      <h1>角色/Roles</h1>
      <p className="lead">查看每个角色的浅色和深色色族。描边标出语义色已引用的档位。</p>
      <div className="palette-stats">
        <a className="text-link" href={rolesUrl} target="_blank" rel="noreferrer">查看 roles.json</a>
        {brand && <span>主色预览 <strong>{brand.light.label.replace('（亮）', '')}</strong></span>}
      </div>

      {mainGroups.map(group => <section className="palette-section" key={group.key}>
        <div className="palette-section-head"><h2>{group.title}</h2></div>
        {roles.filter(role => role.group === group.key).map(renderRole)}
      </section>)}

      {extraGroups.map(group => {
        const items = roles.filter(role => role.group === group.key);
        if (!items.length) return null;
        return <details className="palette-section layer-role-details" key={group.key}>
          <summary>{group.title}</summary>
          {items.map(renderRole)}
        </details>;
      })}
    </main>
  </div>;
}
