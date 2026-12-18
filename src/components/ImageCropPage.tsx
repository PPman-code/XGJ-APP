import { useEffect, useEffectEvent, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AppPage } from '../pages/teacher-app/v1/AppPage';
import { Button } from './ui/Button';
import { useToast } from './ui/useToast';
import './image-crop-page.css';

type Point = { x: number; y: number };
type Crop = Point & { zoom: number };
type ImageSize = { width: number; height: number };

const origin = { x: 0, y: 0 };
const initialCrop: Crop = { ...origin, zoom: 1 };
const maxZoom = 5;
const maxOutputSize = 512;
const frameMarkers = ['top-left', 'top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left'] as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function gesture(points: Map<number, Point>) {
  const [first, second] = points.values();
  if (!second) return { center: first, span: 0 };
  return {
    center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    span: Math.hypot(first.x - second.x, first.y - second.y),
  };
}

export function ImageCropPage({ src, preview, onCancel, onComplete }: {
  src: string;
  preview: boolean;
  onCancel: () => void;
  onComplete: (image: string) => void;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const points = useRef(new Map<number, Point>());
  const hintId = useId();
  const { showToast } = useToast();
  const [frameSize, setFrameSize] = useState(0);
  const [imageSize, setImageSize] = useState<ImageSize>();
  const [failed, setFailed] = useState(false);
  const [crop, setCrop] = useState(initialCrop);
  const [dragging, setDragging] = useState(false);
  const shortSide = imageSize ? Math.min(imageSize.width, imageSize.height) : 1;
  const widthRatio = imageSize ? imageSize.width / shortSide : 1;
  const heightRatio = imageSize ? imageSize.height / shortSide : 1;

  const zoomWithWheel = useEffectEvent((event: WheelEvent) => {
    if (!imageSize || !frameSize || !event.deltaY) return;
    event.preventDefault();
    const speed = event.deltaMode === 1 ? 0.07 : event.deltaMode === 2 ? 0.25 : 0.0025;
    adjustCrop(Math.exp(clamp(-event.deltaY * speed, -0.3, 0.3)), framePoint(event.clientX, event.clientY));
  });

  useEffect(() => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    if (!frame || !stage) return;
    stage.focus({ preventScroll: true });
    const observer = new ResizeObserver(([entry]) => setFrameSize(entry.contentRect.width));
    const handleWheel = (event: WheelEvent) => zoomWithWheel(event);
    observer.observe(frame);
    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      observer.disconnect();
      stage.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Store offsets in multiples of the frame width so resizing preserves the same source region.
  const adjustCrop = (factor: number, from: Point = origin, to: Point = from) => {
    setCrop(current => {
      const zoom = clamp(current.zoom * factor, 1, maxZoom);
      const change = zoom / current.zoom;
      const limitX = (widthRatio * zoom - 1) / 2;
      const limitY = (heightRatio * zoom - 1) / 2;
      return {
        zoom,
        x: clamp((current.x - from.x) * change + to.x, -limitX, limitX),
        y: clamp((current.y - from.y) * change + to.y, -limitY, limitY),
      };
    });
  };

  function framePoint(x: number, y: number) {
    const frame = frameRef.current!.getBoundingClientRect();
    return { x: (x - frame.left - frame.width / 2) / frame.width, y: (y - frame.top - frame.height / 2) / frame.height };
  }

  function moveImage(event: PointerEvent<HTMLDivElement>) {
    const active = points.current;
    if (!active.has(event.pointerId)) return;
    const before = gesture(active);
    active.set(event.pointerId, framePoint(event.clientX, event.clientY));
    const after = gesture(active);
    adjustCrop(before.span ? after.span / before.span : 1, before.center, after.center);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (points.current.delete(event.pointerId) && points.current.size === 0) setDragging(false);
  }

  function useKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const directions: Record<string, Point> = {
      ArrowLeft: { x: -0.04, y: 0 },
      ArrowRight: { x: 0.04, y: 0 },
      ArrowUp: { x: 0, y: -0.04 },
      ArrowDown: { x: 0, y: 0.04 },
    };
    if (event.key === 'Escape') {
      onCancel();
    } else if (imageSize && (event.key === '+' || event.key === '=' || event.key === '-')) {
      adjustCrop(event.key === '-' ? 1 / 1.15 : 1.15);
    } else if (imageSize && directions[event.key]) {
      adjustCrop(1, origin, directions[event.key]);
    } else return;
    event.preventDefault();
  }

  function complete() {
    const image = imageRef.current;
    if (!image || !imageSize) return;

    const side = shortSide / crop.zoom;
    const left = (imageSize.width - side) / 2 - crop.x * side;
    const top = (imageSize.height - side) / 2 - crop.y * side;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = clamp(Math.round(side), 1, maxOutputSize);
    try {
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.drawImage(image, left, top, side, side, 0, 0, canvas.width, canvas.height);
      onComplete(canvas.toDataURL('image/png'));
    } catch {
      showToast({ message: '无法裁切这张图片，请返回后重新选择' });
    }
  }

  return <AppPage title="裁切图片" preview={preview} enterFromRight showNavTitle={false} backIcon={null}
    onBack={onCancel} className="image-crop-page"
    footer={<footer className="image-crop-toolbar" onKeyDown={event => {
      if (event.key === 'Escape') onCancel();
    }}>
      <Button variant="ghost" onClick={onCancel}>取消</Button>
      <Button variant="ghost" onClick={complete} disabled={!imageSize || !frameSize || failed}>完成</Button>
    </footer>}>
    <div className="image-crop-stage" data-dragging={dragging || undefined}
      role="group" aria-label="正方形裁切区域" aria-describedby={hintId} tabIndex={0} ref={stageRef}
      onKeyDown={useKeyboard}
      onPointerDown={event => {
        if (!imageSize || !frameSize || event.button !== 0 || points.current.size === 2) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        points.current.set(event.pointerId, framePoint(event.clientX, event.clientY));
        setDragging(true);
      }}
      onPointerMove={moveImage}
      onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
      <img ref={imageRef} className="image-crop-source" src={src} alt="" draggable={false}
        style={{
          width: widthRatio * frameSize * crop.zoom,
          left: `calc(50% + ${crop.x * frameSize}px)`,
          top: `calc(50% + ${crop.y * frameSize}px)`,
        }}
        onLoad={event => {
          const { naturalWidth: width, naturalHeight: height } = event.currentTarget;
          if (width && height) setImageSize({ width, height });
          else setFailed(true);
        }}
        onError={() => setFailed(true)} />
      <div ref={frameRef} className="image-crop-frame" aria-hidden="true">
        {frameMarkers.map(marker => <span key={marker} className="image-crop-marker" data-position={marker} />)}
      </div>
      <p id={hintId} className="image-crop-hint" role="status">
        {failed ? '无法打开这张图片，请返回后重新选择' : imageSize ? <>
          拖动图片，双指缩放
          <span className="sr-only">。也可用方向键移动，加号或减号缩放。</span>
        </> : '正在读取图片…'}
      </p>
    </div>
  </AppPage>;
}
