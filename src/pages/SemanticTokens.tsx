import { useState } from 'react';
import { Link } from 'react-router-dom';
import tokensUrl from '../../design-system/tokens/tokens.json?url&no-inline';
import specializedTokensUrl from '../../design-system/tokens/tokens-specialized.json?url&no-inline';
import { semanticColorCatalog, semanticTokenCatalog } from '../handoff/token-catalog.generated';
import { useToast } from '../components/ui/useToast';
import { SemanticColorTable, type SemanticToken } from './SemanticColorTable';
import { TOKEN_GROUP_ORDER, groupLabel, groupOf } from './token-groups';
import { componentNavGroups } from '../components/component-nav';
import { previewThemeQuery, type ColorMode, type PreviewBrand } from '../theme-preview';
import './palette.css';
import './token-layers.css';

const tokens: readonly SemanticToken[] = [...semanticColorCatalog].sort((a, b) => a.sourceOrder - b.sourceOrder);
const views = { common: '通用 Token', component: '组件 Token' } as const;
type View = keyof typeof views;

type NonColorToken = {
  name: string;
  sourcePath: string;
  cssVariable: string;
  type: string;
  description: string;
  value: string;
  lightResolved: string;
  darkResolved: string;
};
const nonColorTokens: readonly NonColorToken[] = semanticTokenCatalog;

const nonColorLabels: Record<string, string> = {
  typography: '文字排版',
  space: '间距',
  radius: '圆角',
  layout: '布局',
  elevation: '阴影尺寸',
  motion: '动效',
  zIndex: '层级',
  input: '输入框',
  cell: '单元格',
  sheet: '面板',
};

type TokenGroup = { key: string; label: string; colors: SemanticToken[]; values: NonColorToken[] };

function catalogGroups(view: View) {
  const groups = new Map<string, TokenGroup>();

  function groupFor(key: string) {
    let group = groups.get(key);
    if (!group) {
      group = { key, label: nonColorLabels[key] ?? groupLabel(key), colors: [], values: [] };
      groups.set(key, group);
    }
    return group;
  }

  for (const token of tokens) {
    if ((token.source === 'specialized') === (view === 'component')) {
      groupFor(groupOf(token.name)).colors.push(token);
    }
  }
  for (const token of nonColorTokens) {
    const [root, owner] = token.sourcePath.split('.');
    const isComponent = root === 'component';
    if (isComponent === (view === 'component')) groupFor(isComponent ? (owner ?? root) : root).values.push(token);
  }

  const order = [...TOKEN_GROUP_ORDER, ...Object.keys(nonColorLabels)];
  const rank = (key: string) => order.includes(key) ? order.indexOf(key) : order.length;
  return [...groups.values()].sort((a, b) => rank(a.key) - rank(b.key) || a.key.localeCompare(b.key));
}

const groupsByView = { common: catalogGroups('common'), component: catalogGroups('component') };
const groupCount = ({ colors, values }: TokenGroup) => colors.length + values.length;
const previewKeys = new Set(componentNavGroups.flatMap(group =>
  group.children.filter(item => item.implemented).map(item => item.key),
));

function NonColorTable({ label, mode, tokens: items, copied, onCopy }: {
  label: string;
  mode: 'light' | 'dark';
  tokens: readonly NonColorToken[];
  copied: string;
  onCopy: (variable: string) => void;
}) {
  return <table className="layer-table" aria-label={label}>
    <colgroup><col style={{ width: '26%' }} /><col style={{ width: '13%' }} /><col /><col style={{ width: '26%' }} /></colgroup>
    <thead><tr><th scope="col">Token</th><th scope="col">类型</th><th scope="col">描述</th><th scope="col">值</th></tr></thead>
    <tbody>
      {items.map(token => {
        const resolved = mode === 'light' ? token.lightResolved : token.darkResolved;
        return <tr className="layer-token" key={token.name}>
            <th scope="row">
              <button type="button" className="layer-token-name" onClick={() => onCopy(token.cssVariable)} title="点击复制变量名">
                <code>{token.cssVariable}</code>
              </button>
              <code className="layer-token-path">{token.sourcePath}</code>
              {copied === token.cssVariable && <span className="layer-token-copied">已复制</span>}
            </th>
            <td><code>{token.type}</code></td>
            <td>{token.description}</td>
            <td>
              <code className="layer-token-hex">{resolved}</code>
              {token.value !== resolved && <span className="layer-token-ref">原文 <code>{token.value}</code></span>}
            </td>
        </tr>;
      })}
    </tbody>
  </table>;
}

export function SemanticTokens({ mode, brand, unread, onViewRead }: {
  mode: ColorMode;
  brand?: PreviewBrand;
  unread: ReadonlySet<string>;
  onViewRead: (ids: readonly string[]) => void;
}) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState('');
  const [view, setView] = useState<View>('common');
  const [group, setGroup] = useState('');
  const groups = groupsByView[view];
  const visible = group ? groups.filter(entry => entry.key === group) : groups;

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      showToast({ message: `已复制 ${text}`, type: 'success' });
    } catch {
      showToast({ message: '复制失败，请手动选择', type: 'error' });
    }
  }

  return <div className="palette-page">
    <main className="palette-content">
      <h1>语义/Semantic</h1>
      <p className="lead">从源文件查看颜色、尺寸、排版和动效。点击变量名可复制。</p>

      <div className="layer-filter" role="group" aria-label="语义层分类">
        {(Object.keys(views) as View[]).map(key => {
          const unreadIds = groupsByView[key].flatMap(({ colors, values }) =>
            [...colors, ...values].map(token => token.cssVariable).filter(id => unread.has(id)));
          return <button key={key} type="button" className="layer-filter-btn" aria-pressed={view === key}
            aria-description={unreadIds.length ? '有新增 Token' : undefined}
            onClick={() => { setView(key); setGroup(''); if (unreadIds.length) onViewRead(unreadIds); }}>
            {views[key]}<span>{groupsByView[key].reduce((count, entry) => count + groupCount(entry), 0)}</span>
            {unreadIds.length > 0 && <i className="token-new-dot" aria-hidden="true" />}
          </button>;
        })}
      </div>

      <div className="palette-stats">
        {view === 'component' && <a className="text-link" href={specializedTokensUrl} target="_blank" rel="noreferrer">查看 tokens-specialized.json</a>}
        <a className="text-link" href={tokensUrl} target="_blank" rel="noreferrer">查看 tokens.json</a>
        <span>当前主题 <strong>{mode === 'light' ? '浅色' : '深色'}</strong></span>
        {brand && <span>主色预览 <strong>{brand.light.label.replace('（亮）', '')}</strong></span>}
      </div>

      <div className="layer-filter" role="group" aria-label="按分组筛选">
        <button type="button" className="layer-filter-btn" aria-pressed={!group} onClick={() => setGroup('')}>全部</button>
        {groups.map(entry => <button key={entry.key} type="button" className="layer-filter-btn"
          aria-pressed={group === entry.key} onClick={() => setGroup(entry.key)}>
          {entry.label}<span>{groupCount(entry)}</span>
        </button>)}
      </div>

      {visible.map(entry => <section className="palette-section" key={entry.key}>
        <div className="palette-section-head semantic-section-heading">
          <h2 id={`semantic-${entry.key}`}>{entry.label}</h2>
          {view === 'component' && previewKeys.has(entry.key) &&
            <Link className="text-link" to={`/?component=${entry.key}&${previewThemeQuery(mode, brand)}`}>预览{entry.label}组件</Link>}
        </div>
        {entry.colors.length > 0 &&
          <SemanticColorTable headingId={`semantic-${entry.key}`} tokens={entry.colors} mode={mode} brand={brand} copied={copied} onCopy={copy} />}
        {entry.values.length > 0 &&
          <NonColorTable label={entry.colors.length ? `${entry.label}尺寸与其他值` : entry.label} mode={mode} tokens={entry.values} copied={copied} onCopy={copy} />}
      </section>)}
    </main>
  </div>;
}
