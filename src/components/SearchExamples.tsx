import { AppSearch } from '../pages/teacher-app/v1/AppSearch';
import { Cell, CellGroup } from './ui/Cell';
import { useToast } from './ui/useToast';

const features = ['课表', '上课点评', '学员管理', '订单管理'];

export function SearchExamples({ preview }: { preview: boolean }) {
  const { showToast } = useToast();

  function renderResults(query: string, close: () => void) {
    const matches = query ? features.filter(feature => feature.includes(query)) : [];
    if (!matches.length) {
      return <p className="app-search-empty" role="status">
        {query ? '未找到相关功能' : '输入功能名称，例如「课表」或「学员」'}
      </p>;
    }

    return <CellGroup label="功能搜索结果" variant="block">
      {matches.map(feature => <Cell key={feature} label={feature} arrow onClick={() => {
        close();
        showToast({ message: `已选择${feature}` });
      }} />)}
    </CellGroup>;
  }

  return <>
    <section className="demo-section" aria-labelledby="search-entry-title">
      <div className="section-heading"><h2 id="search-entry-title">搜索框入口</h2></div>
      <div className="demo-card">
        <AppSearch label="搜索功能" placeholder="搜索功能名称" preview={preview}>{renderResults}</AppSearch>
      </div>
    </section>
    <section className="demo-section" aria-labelledby="search-nav-title">
      <div className="section-heading"><h2 id="search-nav-title">导航栏搜索入口</h2></div>
      <div className="demo-card search-example-nav">
        <div className="app-page-nav">
          <span aria-hidden="true" />
          <strong className="app-page-title">工作台</strong>
          <div className="app-page-nav-side app-page-nav-actions">
            <AppSearch label="搜索工作台功能" placeholder="搜索功能名称" iconOnly preview={preview}>{renderResults}</AppSearch>
          </div>
        </div>
      </div>
    </section>
  </>;
}
