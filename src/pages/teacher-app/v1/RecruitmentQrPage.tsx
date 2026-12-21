import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';

export function RecruitmentQrPage({ preview, url, name, school, photo, onBack }: {
  preview: boolean;
  url: string;
  /** 顶部展示的老师与学校：头像取老师照片，圆形按学校名生成。 */
  name: string;
  school: string;
  photo: string;
  onBack: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const [qr, setQr] = useState('');
  const [failed, setFailed] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    let active = true;
    // 白边只留 1 个模块：默认 margin 4 会在码四周留出约 28px 白边，把下方「扫码填写学员信息」推远。
    QRCode.toDataURL(url, { width: 520, margin: 1, errorCorrectionLevel: 'M' })
      .then(image => { if (active) setQr(image); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [url]);

  function saveQr() {
    if (!qr) {
      showToast({ message: '招生码还在生成，请稍候再试' });
      return;
    }
    const link = document.createElement('a');
    link.href = qr;
    link.download = '我的招生码.png';
    link.click();
    showToast({ message: '招生码已保存', type: 'success' });
  }

  // 后续接入原生分享，这里先按未接入口径提示。
  function shareQr() {
    showToast({ message: '功能暂未接入' });
  }

  return <AppPage title="我的招生码" preview={preview} enterFromRight background="transparent" backLabel="返回我的" onBack={onBack}
    navTitle={<h1 className="app-page-title recruitment-qr-title" ref={title} tabIndex={-1}>我的招生码</h1>}>
    <div className="recruitment-qr">
      <header className="recruitment-qr-person">
        <Avatar className="recruitment-qr-avatar" name={name} identity={school || name} src={photo} />
        <div className="recruitment-qr-identity">
          <p className="recruitment-qr-name">{name}</p>
          {school && <p className="recruitment-qr-school">{school}</p>}
        </div>
      </header>
      <section className="recruitment-qr-card" aria-labelledby="recruitment-qr-caption">
        {qr ? <img className="recruitment-qr-image" src={qr} alt="我的招生码" width={260} height={260} />
          : <p className="recruitment-qr-state" role="status">{failed ? '二维码生成失败，请返回后重试' : '正在生成二维码…'}</p>}
        <p className="recruitment-qr-caption" id="recruitment-qr-caption">扫码填写学员信息</p>
        <div className="recruitment-qr-actions">
          <Button variant="text" icon="download" onClick={saveQr}>保存招生码</Button>
          <Button variant="text" icon="share-alt" onClick={shareQr}>分享给家长</Button>
        </div>
      </section>
      <p className="recruitment-qr-tip">
        <Icon name="info-circle" size="sm" className="recruitment-qr-tip-icon" />
        <span>家长扫码录入学员资料后，自动进入意向学员管理。</span>
      </p>
    </div>
  </AppPage>;
}
