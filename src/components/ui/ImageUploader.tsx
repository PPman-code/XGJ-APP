import { Icon } from './Icon';
import { Loading } from './Loading';
import './ImageUploader.css';

export type UploadedImageStatus = 'done' | 'loading' | 're-upload' | 'error';

export interface UploadedImageItem {
  id: string;
  src: string;
  alt?: string;
  tag?: string;
  status?: UploadedImageStatus;
  progress?: number;
  statusText?: string;
}

export interface ImageUploaderProps {
  label?: string;
  items: readonly UploadedImageItem[];
  max?: number;
  addLabel?: string;
  disabled?: boolean;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onPreview?: (item: UploadedImageItem, index: number) => void;
  onRetry?: (item: UploadedImageItem, index: number) => void;
  className?: string;
}

/** Reusable thumbnail grid uploader supporting multiple uploads and loading/retry/error/disabled states. */
export function ImageUploader({
  label,
  items,
  max = 9,
  addLabel = '添加照片',
  disabled = false,
  onAdd,
  onRemove,
  onPreview,
  onRetry,
  className = '',
}: ImageUploaderProps) {
  return (
    <div
      className={['ssx-image-uploader', className].filter(Boolean).join(' ')}
      data-disabled={disabled || undefined}
    >
      {label && (
        <div className="ssx-image-uploader-head">
          <span className="ssx-image-uploader-label">
            {label}
            <span className="ssx-image-uploader-count">
              {items.length}/{max}
            </span>
          </span>
        </div>
      )}
      <div className="ssx-image-uploader-grid">
        {items.map((item, index) => {
          const status = item.status ?? 'done';
          const showOverlay = status !== 'done';
          const overlayLabel =
            item.statusText ??
            (status === 'loading'
              ? item.progress != null
                ? `${item.progress}%`
                : '上传中...'
              : status === 're-upload'
                ? '重新上传'
                : '上传失败');

          return (
            <div key={item.id} className="ssx-image-uploader-item" data-status={status}>
              {onPreview && !showOverlay ? (
                <button
                  type="button"
                  className="ssx-image-uploader-thumb"
                  disabled={disabled}
                  aria-label={item.alt ? `预览${item.alt}` : `预览第 ${index + 1} 张图片`}
                  onClick={() => onPreview(item, index)}
                >
                  <img src={item.src} alt={item.alt ?? `图片 ${index + 1}`} />
                </button>
              ) : (
                <img src={item.src} alt={item.alt ?? `图片 ${index + 1}`} />
              )}
              {showOverlay && (
                <button
                  type="button"
                  className="ssx-image-uploader-overlay"
                  disabled={disabled || status === 'loading' || !onRetry}
                  onClick={() => onRetry?.(item, index)}
                >
                  {status === 'loading' ? (
                    <Loading size="sm" />
                  ) : (
                    <Icon name={status === 're-upload' ? 'refresh' : 'close-circle'} size="md" />
                  )}
                  <span>{overlayLabel}</span>
                </button>
              )}
              {item.tag && !showOverlay && <span className="ssx-image-uploader-tag">{item.tag}</span>}
              {!disabled && (
                <button
                  type="button"
                  className="ssx-image-uploader-remove touch-target"
                  aria-label={`删除第 ${index + 1} 张图片`}
                  onClick={() => onRemove(index)}
                >
                  <Icon name="close-circle-fill" size="base" />
                </button>
              )}
            </div>
          );
        })}
        {items.length < max && (
          <button
            type="button"
            className="ssx-image-uploader-add"
            disabled={disabled}
            aria-label={addLabel}
            onClick={onAdd}
          >
            <Icon name="plus" size="md" />
            <span>{addLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
