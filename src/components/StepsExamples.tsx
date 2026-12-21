import { useState } from 'react';
import { Button } from './ui/Button';
import { Steps } from './ui/Steps';

export function StepsExamples() {
  const [active, setActive] = useState(2);

  return (
    <section className="demo-section" aria-labelledby="steps-title">
      <div className="section-heading">
        <h2 id="steps-title">步骤条 Steps</h2>
        <span>2 / 3 / 4 步 · 已完成 / 进行中 / 默认</span>
      </div>

      <div className="tabs-example">
        <h3>两步流程</h3>
        <div className="tabs-example-frame">
          <Steps items={['上传资料', '核对结果']} current={1} label="两步流程示例" />
        </div>
      </div>

      <div className="tabs-example">
        <h3>三步流程</h3>
        <div className="tabs-example-frame">
          <Steps items={['选择项目', '结算', '收款']} current={2} label="三步流程示例" />
        </div>
      </div>

      <div className="tabs-example">
        <h3>紧凑同行 · inline</h3>
        <div className="tabs-example-frame">
          <Steps variant="inline" items={['选择项目', '结算', '收款']} current={2} label="紧凑同行三步示例" />
        </div>
      </div>

      <div className="tabs-example">
        <h3>四步流程（可交互）</h3>
        <div className="tabs-example-frame">
          <Steps items={['基本信息', '选择课程', '核对优惠', '完成收款']} current={active} label="四步流程示例" />
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px' }}>
            <Button variant="soft" size="sm" disabled={active <= 1} onClick={() => setActive((v) => Math.max(1, v - 1))}>
              上一步
            </Button>
            <Button variant="primary" size="sm" disabled={active >= 4} onClick={() => setActive((v) => Math.min(4, v + 1))}>
              下一步
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
