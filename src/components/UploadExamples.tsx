import { useState } from 'react';
import { ImageUploader, type UploadedImageItem } from './ui/ImageUploader';

const demoSvg = (label: string, bg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144"><rect width="144" height="144" fill="${bg}"/><text x="72" y="78" font-family="sans-serif" font-size="18" fill="#4e5969" text-anchor="middle">${label}</text></svg>`,
  )}`;

const sample1 = demoSvg('示例 1', '#e8f3ff');
const sample2 = demoSvg('示例 2', '#f5f0ff');
const sample3 = demoSvg('示例 3', '#e8ffea');

export function UploadExamples() {
  const [items, setItems] = useState<UploadedImageItem[]>([
    { id: '1', src: sample1, alt: '示例 1' },
    { id: '2', src: sample2, alt: '示例 2' },
    { id: '3', src: sample3, alt: '示例 3' },
  ]);

  return (
    <section className="demo-section" aria-labelledby="upload-title">
      <div className="section-heading">
        <h2 id="upload-title">上传 Upload</h2>
        <span>多选 · 加载 · 重新上传 · 失败 · 禁用</span>
      </div>

      <div className="tabs-example">
        <h3>多选上传（可增删）</h3>
        <div className="tabs-example-frame" style={{ padding: '16px' }}>
          <ImageUploader
            label="上传图片"
            items={items}
            max={9}
            addLabel="添加照片"
            onAdd={() =>
              setItems((prev) =>
                prev.length >= 9
                  ? prev
                  : [
                      ...prev,
                      {
                        id: String(Date.now()),
                        src: [sample1, sample2, sample3][prev.length % 3],
                        alt: `示例 ${prev.length + 1}`,
                      },
                    ],
              )
            }
            onRemove={(index) => setItems((prev) => prev.filter((_, i) => i !== index))}
          />
        </div>
      </div>

      <div className="tabs-example">
        <h3>Loading 加载状态</h3>
        <div className="tabs-example-frame" style={{ padding: '16px' }}>
          <ImageUploader
            label="上传中"
            items={[
              { id: 'l1', src: sample1, status: 'loading' },
              { id: 'l2', src: sample2, status: 'loading', progress: 68 },
            ]}
            max={9}
            onAdd={() => {}}
            onRemove={() => {}}
          />
        </div>
      </div>

      <div className="tabs-example">
        <h3>Re-Upload 重新上传</h3>
        <div className="tabs-example-frame" style={{ padding: '16px' }}>
          <ImageUploader
            label="待重试"
            items={[{ id: 'r1', src: sample2, status: 're-upload' }]}
            max={9}
            onAdd={() => {}}
            onRemove={() => {}}
            onRetry={() => {}}
          />
        </div>
      </div>

      <div className="tabs-example">
        <h3>Error 上传失败</h3>
        <div className="tabs-example-frame" style={{ padding: '16px' }}>
          <ImageUploader
            label="上传失败"
            items={[{ id: 'e1', src: sample3, status: 'error' }]}
            max={9}
            onAdd={() => {}}
            onRemove={() => {}}
            onRetry={() => {}}
          />
        </div>
      </div>

      <div className="tabs-example">
        <h3>Disabled 禁用状态</h3>
        <div className="tabs-example-frame" style={{ padding: '16px' }}>
          <ImageUploader
            label="已禁用"
            items={[{ id: 'd1', src: sample1 }]}
            max={9}
            disabled
            onAdd={() => {}}
            onRemove={() => {}}
          />
        </div>
      </div>
    </section>
  );
}
