import { useEffect, useState, type RefObject } from 'react';
import QRCode from 'qrcode';
import { Icon } from '../../../components/ui/Icon';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { SheetActions } from '../../../components/ui/SheetContent';
import { useToast } from '../../../components/ui/useToast';
import { copyText } from '../../../lib/clipboard';

export function ScheduleLiveLinkSheet({ url, onClose, finalFocus }: {
  url: string;
  onClose: () => void;
  finalFocus: RefObject<HTMLButtonElement | null>;
}) {
  const [qr, setQr] = useState('');
  const [qrError, setQrError] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, { width: 360, margin: 2, errorCorrectionLevel: 'M' })
      .then(image => { if (active) setQr(image); })
      .catch(() => { if (active) setQrError(true); });
    return () => { active = false; };
  }, [url]);

  return <BottomSheet open onOpenChange={open => { if (!open) onClose(); }} title="查看直播链接" finalFocus={finalFocus}
    footer={<SheetActions
      secondary={{ label: '保存直播二维码', disabled: !qr, onClick: () => {
        const download = document.createElement('a');
        download.href = qr;
        download.download = '直播二维码.png';
        download.click();
      } }}
      primary={{ label: '复制直播链接', onClick: async () => {
        const copied = await copyText(url);
        showToast({ message: copied ? '链接已复制' : '复制失败，请长按链接复制', type: copied ? 'success' : 'error' });
      } }} />}>
    <div className="schedule-live-link">
      {qr ? <img src={qr} alt="直播二维码" width={180} height={180} />
        : <p className="schedule-live-qr-state" role="status">{qrError ? '二维码生成失败，可复制链接' : '正在生成二维码…'}</p>}
      <p className="schedule-live-url"><Icon name="live-link" /><span>{url}</span></p>
      <p>保存二维码或者复制链接发送给家长</p>
    </div>
  </BottomSheet>;
}
