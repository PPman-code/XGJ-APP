import specializedTokens from '../../design-system/tokens/tokens-specialized.json';
import { paletteCatalog } from '../handoff/token-catalog.generated';
import { Tag, type TagPaletteColor, type TagSize, type TagTone } from './ui/Tag';
import './TagExamples.css';

const sizes: { value: TagSize; label: string }[] = [
  { value: 'sm', label: '18px' },
  { value: 'md', label: '20px' },
  { value: 'lg', label: '24px' },
];
const functions: { tone: TagTone; label: string }[] = [
  { tone: 'neutral', label: '默认' },
  { tone: 'brand', label: '推荐' },
  { tone: 'success', label: '已完成' },
  { tone: 'warning', label: '待处理' },
  { tone: 'danger', label: '需重试' },
];
const paletteSamples = paletteCatalog.filter(family => !/^dark[A-Z]/.test(family.name))
  .map(family => ({
    color: family.name === 'purple' ? 'violet' : family.name,
    label: family.label.replace(/（亮）$/, ''),
  }))
  .filter((sample): sample is { color: TagPaletteColor; label: string } =>
    Object.hasOwn(specializedTokens.color.tag.category, sample.color),
  );

export function TagExamples() {
  const functionalTags = functions.map(({ tone, label }) => <Tag key={tone} tone={tone}>{label}</Tag>);

  return <section className="demo-section" aria-labelledby="tags-title">
    <div className="section-heading"><h2 id="tags-title">标签 Tag</h2><span>浅底 · 12px</span></div>
    <div className="demo-card tag-example">
      <section aria-labelledby="tag-function-title" className="tag-example-group">
        <h3 id="tag-function-title">功能标签</h3>
        <div className="tag-example-colors">{functionalTags}</div>
      </section>
      <section aria-labelledby="tag-inset-title" className="tag-example-group">
        <h3 id="tag-inset-title">浅灰容器</h3>
        <div className="tag-example-colors tag-example-inset">{functionalTags}</div>
      </section>
      <section aria-labelledby="tag-palette-title" className="tag-example-group">
        <h3 id="tag-palette-title">色板标签</h3>
        <div className="tag-example-colors">
          {paletteSamples.map(({ color, label }) => <Tag key={color} paletteColor={color}>{label}</Tag>)}
        </div>
      </section>
      <section aria-labelledby="tag-size-title" className="tag-example-group">
        <h3 id="tag-size-title">尺寸与圆角</h3>
        <div className="tag-example-colors">
          {sizes.map(({ value, label }) => <div className="tag-example-size" key={value}>
            <Tag size={value}>{label}</Tag><Tag size={value} round>{label}</Tag>
          </div>)}
        </div>
      </section>
    </div>
  </section>;
}
