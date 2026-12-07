import { resolvePreviewColor, type ColorMode, type PreviewBrand } from '../theme-preview';

export type SemanticToken = {
  name: string;
  sourcePath: string;
  source: 'common' | 'specialized';
  sourceOrder: number;
  cssVariable: string;
  description: string;
  lightReference: string;
  darkReference: string;
  lightResolved: string;
  darkResolved: string;
};

export function SemanticColorTable({ headingId, tokens, mode, brand, copied, onCopy }: {
  headingId: string;
  tokens: readonly SemanticToken[];
  mode: ColorMode;
  brand?: PreviewBrand;
  copied: string;
  onCopy: (variable: string) => void;
}) {
  const cleanRef = (reference: string) => reference.replace(/[{}]/g, '');
  return <table className="layer-table" aria-labelledby={headingId}>
    <colgroup><col className="layer-table-token" /><col /><col className="layer-table-color" /></colgroup>
    <thead><tr><th scope="col">Token</th><th scope="col">描述</th><th scope="col">颜色</th></tr></thead>
    <tbody>
      {tokens.map(token => {
        const reference = mode === 'light' ? token.lightReference : token.darkReference;
        const sourceColor = mode === 'light' ? token.lightResolved : token.darkResolved;
        const primary = (brand && resolvePreviewColor(reference, mode, brand)) ?? sourceColor;
        return <tr className="layer-token" key={token.name}>
          <th scope="row">
            <button type="button" className="layer-token-name" onClick={() => onCopy(token.cssVariable)} title="点击复制变量名">
              <code>{token.cssVariable}</code>
            </button>
            <code className="layer-token-path">{token.sourcePath}</code>
            {copied === token.cssVariable && <span className="layer-token-copied">已复制</span>}
          </th>
          <td>{token.description}</td>
          <td>
            <div className="layer-token-color">
              <span className={`layer-token-swatch${primary.length === 9 ? ' is-alpha' : ''}`} aria-hidden="true">
                <span style={{ backgroundColor: primary }} />
              </span>
              <div className="layer-token-values">
                <code className="layer-token-hex">{primary}</code>
                <span className="layer-token-ref">浅色 <code>{cleanRef(token.lightReference)}</code></span>
                <span className="layer-token-ref">深色 <code>{cleanRef(token.darkReference)}</code></span>
              </div>
            </div>
          </td>
        </tr>;
      })}
    </tbody>
  </table>;
}

