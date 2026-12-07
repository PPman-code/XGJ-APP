import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Icon } from '../../../components/ui/Icon';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { BusinessDataAira } from './BusinessData';
import './charge-hub.css';

export function CollectionOnlyPage({ preview, onBack, onOpenAira }: {
  preview?: boolean;
  onBack: () => void;
  onOpenAira: () => void;
}) {
  const { showToast } = useToast();

  function showPending(label: string) {
    showToast({ message: `${label}暂未接入` });
  }

  return <AppPage title="仅收款" className="charge-hub-page" preview={preview} backIcon="left" backLabel="返回收费" onBack={onBack}
    scrollKey="charge-collection-only" footer={<BusinessDataAira onOpen={onOpenAira} />}>
    <div className="charge-hub">
      <section aria-label="仅收款方式">
        <CellGroup>
          <Cell label="收款码" leading={<Icon name="qrcode" size="md" />} arrow onClick={() => showPending('收款码')} />
          <Cell label="扫码收款" leading={<Icon name="scan" size="md" />} arrow onClick={() => showPending('扫码收款')} />
        </CellGroup>
      </section>

      <section className="charge-collection-guide" aria-label="仅收款说明">
        <h2>使用说明</h2>
        <div className="charge-collection-guide-block">
          <h3>1、什么是“仅收款”：</h3>
          <p>“仅收款”是快速收款方式，并不是学员正式的报名收费。</p>
          <p>“正式收费”请使用校管家系统内的【报名收费】或【新学员报名】功能。</p>
        </div>
        <div className="charge-collection-guide-block">
          <h3>2、“仅收款”后：</h3>
          <ul>
            <li>可以在【收费管家-订单中心】对账，但该笔收款信息不会同步至校管家系统。</li>
            <li>需通过【报名收费】或【新学员报名】完成报名流程后，才能进行上课、点名等后续操作。</li>
          </ul>
        </div>
      </section>
    </div>
  </AppPage>;
}

export function ChargeHubPage({ preview, backLabel = '返回首页', onBack, onOpenStudentCharge, onOpenQuickCharge, onOpenCollectionOnly, onOpenOrders, onOpenAira }: {
  preview?: boolean;
  backLabel?: string;
  onBack: () => void;
  onOpenStudentCharge: () => void;
  onOpenQuickCharge: () => void;
  onOpenCollectionOnly: () => void;
  onOpenOrders: () => void;
  onOpenAira: () => void;
}) {
  return <AppPage title="收费" className="charge-hub-page" preview={preview} backIcon="left" backLabel={backLabel} onBack={onBack}
    scrollKey="charge-hub"
    actions={
      <PopoverMenu
        label="更多操作"
        trigger={
          <button type="button" className="app-page-icon-button" aria-label="更多">
            <Icon name="more" size="md" />
          </button>
        }
        actions={[
          { key: 'collection-only', label: '仅收款', icon: 'charge-hub-collection', onSelect: onOpenCollectionOnly },
        ]}
      />
    }
    footer={<BusinessDataAira onOpen={onOpenAira} />}>
    <div className="charge-hub">
      <section className="charge-hub-hero-card" aria-label="主要收费方式">
        <button type="button" className="charge-hero-tile" onClick={onOpenStudentCharge}>
          <span className="charge-hero-tile-icon" aria-hidden="true"><Icon name="charge-hub-student" size="lg" /></span>
          <strong>报名收费</strong>
        </button>

        <button type="button" className="charge-hero-tile" onClick={onOpenQuickCharge}>
          <span className="charge-hero-tile-icon" aria-hidden="true"><Icon name="charge-hub-quick" size="lg" /></span>
          <strong>扫码收费</strong>
        </button>
      </section>

      <section aria-label="收费记录">
        <CellGroup>
          <Cell label="订单管理" leading={<Icon name="charge-hub-orders" size="md" />} arrow onClick={onOpenOrders} />
        </CellGroup>
      </section>
    </div>
  </AppPage>;
}
