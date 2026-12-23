import { useEffect, useId, useState, type RefObject } from 'react';
import QRCode from 'qrcode';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import { copyText } from '../../../lib/clipboard';
import type { ManagementStudent } from './management-data';
import './student-wechat-binding.css';

interface BoundWechat {
  id: string;
  name: string;
  avatar: string;
}

const initialBoundWechats: readonly BoundWechat[] = [
  { id: 'sunny', name: '晴天', avatar: 'avatar-sunny.jpg' },
  { id: 'xiaoman', name: '小满', avatar: 'avatar-xiaoman.jpg' },
  { id: 'sunflower', name: '向日葵', avatar: 'avatar-sunflower.jpg' },
  { id: 'wechat-4', name: '微信用户 4', avatar: 'avatar-wechat.jpg' },
];

const wechatAvatarAssets = `${import.meta.env.BASE_URL}mock/wechat/`;

export function StudentWechatBindingSheet({ open, onOpenChange, student, removedWechatIds, onRemoveWechat, finalFocus }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: ManagementStudent;
  removedWechatIds: readonly string[];
  onRemoveWechat: (id: string) => void;
  finalFocus: RefObject<HTMLButtonElement | null>;
}) {
  const { showToast } = useToast();
  const countTitleId = useId();
  const boundWechats = initialBoundWechats.filter(item => !removedWechatIds.includes(item.id));
  const [qr, setQr] = useState('');
  const [qrError, setQrError] = useState(false);
  const [expiresAt] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toLocaleDateString('sv-SE');
  });
  const studentCode = student.code ?? student.account ?? student.id;
  const bindingUrl = `https://xgj.example/student/wechat-bind?student=${encodeURIComponent(student.id)}&code=${encodeURIComponent(studentCode)}`;

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(bindingUrl, { width: 440, margin: 2, errorCorrectionLevel: 'M' })
      .then(image => {
        if (!active) return;
        setQr(image);
        setQrError(false);
      })
      .catch(() => { if (active) setQrError(true); });
    return () => { active = false; };
  }, [bindingUrl, open]);

  function saveQr() {
    if (!qr) return;
    const download = document.createElement('a');
    download.href = qr;
    download.download = `师生信绑定-${student.name}.png`;
    download.click();
    showToast({ message: '绑定二维码已保存', type: 'success' });
  }

  async function shareQr() {
    if (!qr) return;
    const fileName = `师生信绑定-${student.name}.png`;
    try {
      const blob = await fetch(qr).then(response => response.blob());
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: `${student.name}的师生信绑定`, text: '微信扫码，绑定该学员账号', files: [file] });
        showToast({ message: '绑定二维码已分享', type: 'success' });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    const copied = await copyText(bindingUrl);
    showToast({
      message: copied ? '绑定链接已复制，可发送给家长' : '分享失败，请保存二维码后发送',
      type: copied ? 'success' : 'error',
    });
  }

  function removeWechat(item: BoundWechat) {
    onRemoveWechat(item.id);
    showToast({ message: `已解除${item.name}的微信绑定` });
  }

  return <BottomSheet open={open} onOpenChange={onOpenChange} title="师生信绑定" finalFocus={finalFocus} className="wechat-binding-sheet"
    footer={<div className="wechat-binding-actions">
      <Button variant="soft" icon="download" block disabled={!qr} onClick={saveQr}>保存二维码</Button>
      <Button icon="upload" block disabled={!qr} onClick={shareQr}>分享二维码</Button>
    </div>}>
    <div className="student-wechat-binding">
      <section aria-labelledby={countTitleId}>
        <h3 id={countTitleId}>已绑定微信<strong>（{boundWechats.length}）</strong></h3>
        {boundWechats.length > 0 ? <ul className="wechat-binding-list" aria-label="已绑定微信">
          {boundWechats.map(item => <li key={item.id}>
            <span className="wechat-binding-avatar-wrap">
              <span className="wechat-binding-avatar"><img src={`${wechatAvatarAssets}${item.avatar}`} alt="" /></span>
              <button type="button" className="wechat-binding-remove" aria-label={`解除${item.name}微信绑定`} onClick={() => removeWechat(item)}>
                <span aria-hidden="true"><Icon name="close" size="xs" /></span>
              </button>
            </span>
            <span className="wechat-binding-name">{item.name}</span>
          </li>)}
        </ul> : <p className="wechat-binding-empty">暂未绑定微信，请让家长扫码绑定</p>}
      </section>

      <section className="wechat-binding-card" aria-label="师生信绑定二维码">
        <div className="wechat-binding-student">
          <Avatar className="wechat-binding-student-avatar" name={student.name} identity={student.id} src={student.avatar} />
          <div>
            <strong>{student.name}</strong>
            <span>学号：{studentCode}</span>
          </div>
        </div>
        <div className="wechat-binding-qr">
          {qr ? <img src={qr} alt="师生信绑定二维码" width={200} height={200} />
            : <p role="status">{qrError ? '二维码生成失败，请稍后重试' : '正在生成二维码…'}</p>}
        </div>
        <p className="wechat-binding-title">微信扫码，绑定该学员账号</p>
        <p className="wechat-binding-description">绑定后可查课表、在线报名、接收通知</p>
        <time className="wechat-binding-expiry" dateTime={expiresAt}>有效期至 {expiresAt}</time>
      </section>
    </div>
  </BottomSheet>;
}
