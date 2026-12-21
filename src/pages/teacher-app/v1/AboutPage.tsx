import { useEffect, useRef } from 'react';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import './teacher-settings.css';

// 截图上用红字改的口径：品牌名「校管家焕新版」、版本「V1.0.0」（原稿的「校管家•老师端」「0.2.3（5）•测试环境」已废弃）。
const aboutBrand = '校管家焕新版';
const aboutVersion = 'V1.0.0';
const aboutLinks = ['服务协议', '隐私政策'];

/** 关于校管家：设置里进入的独立页面，展示品牌 logo、产品名与版本，以及服务协议 / 隐私政策入口。 */
export function AboutPage({ preview, onBack }: { preview: boolean; onBack: () => void }) {
  const { showToast } = useToast();
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  // 协议正文页尚未接入，两个入口先统一给未接入提示。
  function openLink() {
    showToast({ message: '功能暂未接入' });
  }

  return <AppPage title="关于校管家" preview={preview} enterFromRight background="transparent" backLabel="返回设置" onBack={onBack} className="about-page"
    navTitle={<h1 className="app-page-title" tabIndex={-1} ref={titleRef}>关于校管家</h1>}>
    <div className="about-content">
      <header className="about-brand">
        <img className="about-logo" src={`${import.meta.env.BASE_URL}brand/xiaoguanjia-app-icon.png`} alt="校管家" width={68} height={68} />
        <h2 className="about-name">{aboutBrand}</h2>
        <p className="about-version">{aboutVersion}</p>
      </header>
      <div className="about-links">
        <CellGroup variant="card">
          {aboutLinks.map(label => <Cell key={label} label={label} arrow onClick={openLink} />)}
        </CellGroup>
      </div>
    </div>
  </AppPage>;
}
