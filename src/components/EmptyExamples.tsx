import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';
import { useToast } from './ui/useToast';

export function EmptyExamples() {
  const { showToast } = useToast();

  return (
    <section className="demo-section" aria-labelledby="empty-title">
      <div className="section-heading">
        <h2 id="empty-title">Empty 空状态</h2>
        <span>4 种基础组合</span>
      </div>

      <h3>图标 + 提示文案</h3>
      <div className="demo-card">
        <EmptyState message="暂无上课学员" />
      </div>

      <h3>图标 + 主标题 + 注释</h3>
      <div className="demo-card">
        <EmptyState
          message="暂无上课学员"
          description="当前班次尚未排入学员，可稍后再来查看。"
        />
      </div>

      <h3>图标 + 提示文案 + 按钮</h3>
      <div className="demo-card">
        <EmptyState
          message="暂无上课学员"
          action={<Button variant="text" size="sm" icon="plus" className="empty-state-action" onClick={() => showToast({ message: '触发添加学员' })}>添加学员</Button>}
        />
      </div>

      <h3>图标 + 主标题 + 注释 + 按钮</h3>
      <div className="demo-card">
        <EmptyState
          message="暂无上课学员"
          description="先添加上课学员后再进行点名和课消统计。"
          action={<Button variant="text" size="sm" icon="plus" className="empty-state-action" onClick={() => showToast({ message: '触发添加学员' })}>添加学员</Button>}
        />
      </div>
    </section>
  );
}
