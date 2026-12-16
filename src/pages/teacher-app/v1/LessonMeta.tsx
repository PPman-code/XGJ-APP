import { useState } from 'react';
import { CaseImagePreview } from '../../../components/CaseImagePreview';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Dialog } from '../../../components/ui/Dialog';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import './lesson-meta.css';

/** 一节课的课程资料：点名页和排课详情共用同一套「内容 / 备注 / 照片 / 课件」四行。 */
export type LessonMetaData = {
  chapterTitle?: string;
  content?: string;
  note?: string;
  photos?: readonly string[];
  courseware?: string;
};

const getFileExt = (name: string) => {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index + 1).trim().toLowerCase() : '';
};

const getCoursewareIcon = (ext: string): IconName => {
  if (ext === 'ppt' || ext === 'pptx') return 'ppt';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'doc' || ext === 'docx') return 'word';
  if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') return 'excel';
  if (ext === 'txt') return 'txt';
  if (ext === 'mp4' || ext === 'mov' || ext === 'avi' || ext === 'webm') return 'shipin1';
  if (ext === 'mp3' || ext === 'wav' || ext === 'm4a' || ext === 'aac') return 'yuyin';
  if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp' || ext === 'gif') return 'tupian1';
  return 'wenjian1';
};

export function LessonMeta({ chapterTitle, content, note, photos = [], courseware, preview }: LessonMetaData & { preview?: boolean }) {
  const { showToast } = useToast();
  const coursewareFiles = courseware ? courseware.split('、').map(item => item.trim()).filter(Boolean) : [];
  // 「内容」回显按章节在前、内容在后的顺序拼，不直接只显示内容。
  const metaContent = [chapterTitle, content?.trim()].filter(Boolean).join(' · ');
  const visiblePhotoCount = photos.length > 3 ? 2 : 3;
  const visibleCoursewareCount = coursewareFiles.length > 3 ? 2 : 3;
  const [metaPreview, setMetaPreview] = useState<{ title: string; chapter?: string; text: string } | null>(null);
  const [coursewareSheetOpen, setCoursewareSheetOpen] = useState(false);
  const [photoPreviewIndex, setPhotoPreviewIndex] = useState<number | null>(null);

  return (
    <>
      <div className="rollcall-lesson-meta">
        <div className="rollcall-lesson-meta-row">
          <span className="rollcall-lesson-meta-label">内容：</span>
          {metaContent ? (
            <button
              type="button"
              className="rollcall-lesson-meta-btn"
              onClick={() => setMetaPreview({
                title: '上课内容',
                chapter: chapterTitle,
                text: content?.trim() ?? '',
              })}
            >
              <span className="rollcall-lesson-meta-value">{metaContent}</span>
            </button>
          ) : (
            <span className="rollcall-lesson-meta-value" data-empty>-</span>
          )}
        </div>
        <div className="rollcall-lesson-meta-row">
          <span className="rollcall-lesson-meta-label">备注：</span>
          {note?.trim() ? (
            <button
              type="button"
              className="rollcall-lesson-meta-btn"
              onClick={() => setMetaPreview({ title: '备注', text: note.trim() })}
            >
              <span className="rollcall-lesson-meta-value">{note.trim()}</span>
            </button>
          ) : (
            <span className="rollcall-lesson-meta-value" data-empty>-</span>
          )}
        </div>
        <div className="rollcall-lesson-meta-row">
          <span className="rollcall-lesson-meta-label">照片：</span>
          {photos.length ? (
            <div className="rollcall-lesson-meta-photos">
              {photos.slice(0, visiblePhotoCount).map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  className="rollcall-lesson-meta-photo-btn"
                  aria-label={`预览第 ${index + 1} 张上课照片`}
                  onClick={() => setPhotoPreviewIndex(index)}
                >
                  <img src={src} alt={`上课照片 ${index + 1}`} />
                </button>
              ))}
              {photos.length > visiblePhotoCount && (
                <button
                  type="button"
                  className="rollcall-lesson-meta-more"
                  aria-label="预览更多上课照片"
                  onClick={() => setPhotoPreviewIndex(visiblePhotoCount)}
                >
                  +{photos.length - visiblePhotoCount}
                </button>
              )}
            </div>
          ) : (
            <span className="rollcall-lesson-meta-value" data-empty>-</span>
          )}
        </div>
        <div className="rollcall-lesson-meta-row">
          <span className="rollcall-lesson-meta-label">课件：</span>
          {coursewareFiles.length > 0 ? (
            <div className="rollcall-lesson-meta-files">
              {coursewareFiles.slice(0, visibleCoursewareCount).map((file, index) => {
                const ext = getFileExt(file);
                return (
                  <button
                    key={`${file}-${index}`}
                    type="button"
                    className="rollcall-lesson-meta-file-btn"
                    title={file}
                    aria-label={file}
                    onClick={() => setCoursewareSheetOpen(true)}
                  >
                    <Icon name={getCoursewareIcon(ext)} className="rollcall-lesson-meta-file-icon" />
                  </button>
                );
              })}
              {coursewareFiles.length > visibleCoursewareCount && (
                <button
                  type="button"
                  className="rollcall-lesson-meta-more"
                  aria-label="查看全部课件"
                  onClick={() => setCoursewareSheetOpen(true)}
                >
                  +{coursewareFiles.length - visibleCoursewareCount}
                </button>
              )}
            </div>
          ) : (
            <span className="rollcall-lesson-meta-value" data-empty>-</span>
          )}
        </div>
      </div>
      {metaPreview && (
        <Dialog
          open
          title={metaPreview.title}
          onOpenChange={open => { if (!open) setMetaPreview(null); }}
          actions={[{ label: '我知道了' }]}
        >
          {metaPreview.chapter && <p className="rollcall-meta-dialog-chapter">{metaPreview.chapter}</p>}
          {metaPreview.text && <p className="rollcall-meta-dialog-text">{metaPreview.text}</p>}
        </Dialog>
      )}
      <BottomSheet
        open={coursewareSheetOpen}
        onOpenChange={setCoursewareSheetOpen}
        title={`上课课件（${coursewareFiles.length}）`}
        className="rollcall-courseware-sheet"
      >
        <CellGroup flush>
          {coursewareFiles.map((file, index) => (
            <Cell
              key={`${file}-${index}`}
              label={file}
              leading={<Icon name={getCoursewareIcon(getFileExt(file))} className="rollcall-courseware-sheet-icon" />}
              arrow
              onClick={() => showToast({ message: '课件暂未接入' })}
            />
          ))}
        </CellGroup>
      </BottomSheet>
      {photoPreviewIndex !== null && photos.length > 0 ? (
        <div style={{ position: 'fixed', inset: 0, zIndex: 'calc(var(--z-index-overlay) - 1)' }}>
          <CaseImagePreview
            preview={preview}
            photos={photos}
            initialIndex={photoPreviewIndex}
            title="照片预览"
            deletable={false}
            onBack={() => setPhotoPreviewIndex(null)}
          />
        </div>
      ) : null}
    </>
  );
}
