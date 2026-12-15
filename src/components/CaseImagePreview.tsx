import { useLayoutEffect, useRef, useState } from 'react';
import { AppPage } from '../pages/teacher-app/v1/AppPage';
import { Dialog } from './ui/Dialog';
import { Icon, type IconName } from './ui/Icon';
import { useToast } from './ui/useToast';
import './case-image-preview.css';

/** 底部工具栏项：调用方按需追加，默认只放一个居中的「下载图片」。 */
export type CasePreviewTool = {
  key: string;
  label: string;
  icon: IconName;
  onClick: () => void;
};

type CaseImage = { id: string; week: number; label: string; src?: string };

/** 退案材料模拟图：一周一图，用来演示「第几张 / 共几张」和切换、删除。 */
const DEFAULT_CASE_IMAGES: readonly CaseImage[] = [
  { id: 'case-1', week: 1, label: '退案申请单' },
  { id: 'case-2', week: 2, label: '缴费凭证' },
  { id: 'case-3', week: 3, label: '沟通记录' },
  { id: 'case-4', week: 4, label: '课时明细' },
  { id: 'case-5', week: 5, label: '退案申请单' },
  { id: 'case-6', week: 6, label: '缴费凭证' },
  { id: 'case-7', week: 7, label: '沟通记录' },
  { id: 'case-8', week: 8, label: '课时明细' },
];

export function CaseImagePreview({ preview, initialIndex = 1, tools, photos, title = '退案预览', deletable = true, onBack }: {
  preview?: boolean;
  /** 打开时停在第几张（0 起），业务组件示例默认第 2 张，导航显示 2/8。 */
  initialIndex?: number;
  /** 工具栏可拓展：不传就只有居中一个「下载图片」。 */
  tools?: readonly CasePreviewTool[];
  /** 传入真实图片时按 src 渲染；不传则用示例的 8 张退案材料模拟图。 */
  photos?: readonly string[];
  title?: string;
  /** 顶部右侧「删除图片」是否显示；点名页照片预览只要下载。 */
  deletable?: boolean;
  onBack: () => void;
}) {
  const { showToast } = useToast();
  const [images, setImages] = useState<readonly CaseImage[]>(() =>
    photos
      ? photos.map((src, i) => ({ id: `photo-${i}`, week: i + 1, label: `第 ${i + 1} 张`, src }))
      : DEFAULT_CASE_IMAGES,
  );
  const [index, setIndex] = useState(initialIndex);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const current = images[index];
  // 一张一屏、scroll-snap 对齐；滑动定位与删除后重新对齐都按「卡片宽 + 间距」算。
  const step = () => {
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    return first ? first.getBoundingClientRect().width + 12 : 0;
  };
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollLeft = index * step();
    // 只在图片数量变化（删除）时重新对齐，滑动中的位置由 onScroll 自己管。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images.length]);
  const toolbar = tools ?? [{
    key: 'download', label: '下载图片', icon: 'download' as const,
    onClick: () => showToast({ message: '图片已下载' }),
  }];

  function removeCurrent() {
    const next = images.filter(image => image.id !== current.id);
    if (next.length === 0) {
      showToast({ message: '图片已删除' });
      onBack();
      return;
    }
    setImages(next);
    setIndex(Math.min(index, next.length - 1));
    showToast({ message: '图片已删除' });
  }

  return <>
    <AppPage
      preview={preview}
      title={title}
      className="case-preview-page"
      background="transparent"
      backLabel="返回"
      onBack={onBack}
      navTitle={<span className="case-preview-counter" aria-label={`第 ${index + 1} 张，共 ${images.length} 张`}>{index + 1}/{images.length}</span>}
      actions={deletable ? <button type="button" className="app-page-icon-button" aria-label="删除图片"
        onClick={() => setConfirmOpen(true)}><Icon name="a-delete-oneshanchu1" /></button> : undefined}
      footer={<div className="case-preview-toolbar" role="toolbar" aria-label="图片工具栏">
        {toolbar.map(tool => <button key={tool.key} type="button" className="case-preview-tool" onClick={tool.onClick}>
          <Icon name={tool.icon} size="md" /><span>{tool.label}</span>
        </button>)}
      </div>}
    >
      <div className="case-preview-stage">
        <div ref={trackRef} className="case-preview-track" role="group" aria-label="退案图片，可左右滑动"
          onScroll={event => {
            const track = event.currentTarget;
            const width = step();
            if (!width) return;
            const next = Math.max(0, Math.min(images.length - 1, Math.round(track.scrollLeft / width)));
            setIndex(value => value === next ? value : next);
          }}>
          {images.map(image => <figure key={image.id} className="case-preview-image"
            data-tone={image.src ? undefined : image.week % 4} data-photo={image.src ? '' : undefined}>
            {image.src
              ? <img className="case-preview-image-photo" src={image.src} alt={image.label} />
              : <>
                  <Icon name="image" size="lg" className="case-preview-image-glyph" />
                  <figcaption>第 {image.week} 周 · {image.label}</figcaption>
                </>}
          </figure>)}
        </div>
      </div>
    </AppPage>

    {deletable && <Dialog open={confirmOpen} onOpenChange={setConfirmOpen} title="删除图片"
      actions={[{ label: '取消' }, { label: '确定', danger: true, onSelect: removeCurrent }]}>
      确定删除第 {index + 1} 张图片吗？删除后不可恢复。
    </Dialog>}
  </>;
}
