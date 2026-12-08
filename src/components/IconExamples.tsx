import { useState } from 'react';
import { currentIconfontNames, iconCatalogSize, localImageIconEntries, localSvgIcons } from '../handoff/icon-catalog';
import { Icon } from './ui/Icon';
import { Search } from './ui/Search';
import { Tag } from './ui/Tag';
import './IconExamples.css';

const lightGlyphs = new Set([
  'home-prospective', 'home-students', 'home-enrollment', 'home-orders',
  'home-timetable', 'home-roll-call', 'home-classes',
]);

export function IconExamples() {
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLowerCase();
  const matches = (terms: readonly string[]) =>
    !keyword || terms.some(term => term.toLowerCase().includes(keyword));

  const iconfontList = currentIconfontNames.filter(name => matches([name]));
  const svgList = localSvgIcons.filter(({ name, path, aliases = [] }) => matches([name, path, ...aliases]));
  const imageList = localImageIconEntries.filter(({ name, path }) => matches([name, path]));
  const totalMatched = iconfontList.length + svgList.length + imageList.length;

  return (
    <div className="icon-examples">
      <div className="icon-examples-search">
        <Search
          label="搜索项目图标"
          placeholder="搜索名称或路径"
          value={query}
          onValueChange={setQuery}
        />
      </div>

      <section className="demo-section" aria-labelledby="icon-summary-title">
        <div className="section-heading">
          <h2 id="icon-summary-title">图标总览</h2>
          <span>{totalMatched} / {iconCatalogSize}</span>
        </div>

        {iconfontList.length > 0 && (
          <div className="icon-examples-group">
            <div className="icon-examples-group-head">
              <h3>Iconfont 图标</h3>
              <Tag size="sm" tone="brand">{iconfontList.length} 个</Tag>
            </div>
            <ul className="icon-examples-grid">
              {iconfontList.map(name => (
                <li className="icon-examples-tile" key={name}>
                  <span className="icon-examples-preview">
                    <Icon name={name} source="iconfont" size="lg" />
                  </span>
                  <code>{name}</code>
                </li>
              ))}
            </ul>
          </div>
        )}

        {svgList.length > 0 && (
          <div className="icon-examples-group">
            <div className="icon-examples-group-head">
              <h3>本地 SVG</h3>
              <Tag size="sm" tone="success">{svgList.length} 个</Tag>
            </div>
            <ul className="icon-examples-grid">
              {svgList.map(({ name, path, icon }) => (
                <li className="icon-examples-tile" key={path}>
                  <span className="icon-examples-preview" data-light-glyph={lightGlyphs.has(name) || undefined}>
                    {icon ? (
                      <Icon name={icon} size="lg" />
                    ) : (
                      <img src={`${import.meta.env.BASE_URL}${path}`} className="icon-examples-img" alt="" loading="lazy" />
                    )}
                  </span>
                  <code>{name}</code>
                  <small>{path}</small>
                </li>
              ))}
            </ul>
          </div>
        )}

        {imageList.length > 0 && (
          <div className="icon-examples-group">
            <div className="icon-examples-group-head">
              <h3>非 SVG（位图与空状态插画）</h3>
              <Tag size="sm" tone="warning">{imageList.length} 个</Tag>
            </div>
            <ul className="icon-examples-grid icon-examples-grid--wide">
              {imageList.map(({ name, path }) => (
                <li className="icon-examples-tile" key={path}>
                  <span className="icon-examples-preview icon-examples-preview--wide">
                    <img src={`${import.meta.env.BASE_URL}${path}`} className="icon-examples-img" alt="" loading="lazy" />
                  </span>
                  <code>{name}</code>
                  <small>{path}</small>
                </li>
              ))}
            </ul>
          </div>
        )}

        {totalMatched === 0 && (
          <p className="icon-examples-empty">没有匹配的图标，试试其他关键词。</p>
        )}
      </section>
    </div>
  );
}
