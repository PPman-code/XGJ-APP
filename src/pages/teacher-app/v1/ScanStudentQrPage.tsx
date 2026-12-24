import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Icon } from '../../../components/ui/Icon';
import { SheetActions } from '../../../components/ui/SheetContent';
import { AppPage } from './AppPage';
import { maskPhone } from './login-demo';
import './scan-student-qr.css';

type CameraState = 'loading' | 'live' | 'unavailable';

/** 原型还没有真实二维码解码：扫到的学员先用这份演示数据。 */
export interface ScannedStudent {
  name: string;
  code: string;
  phone: string;
  campus: string;
}

const MOCK_SCANNED_STUDENT = { name: '苏念', code: 's023434', phone: '18600002222' } as const;
/** 原型里「扫描 10 秒」算扫到码：到点自动出添加成功。 */
const SCAN_AUTO_SUCCESS_MS = 10000;

/** 当前环境能不能调摄像头：没有 mediaDevices（非安全上下文、老浏览器）就不试。 */
function canUseCamera() {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices);
}

/** 优先使用后置摄像头，离开取景页时释放摄像头。 */
export function ScanStudentQrPage({ preview, onBack, campus = '城东校区', onScanned }: {
  preview?: boolean;
  onBack: () => void;
  /** 学员所属校区（取上课节所在校区），成功弹层里展示。 */
  campus?: string;
  /** 扫到学员时通知调用方（例如把学员加进选人列表并勾上）。 */
  onScanned?: (student: ScannedStudent) => void;
}) {
  const [camera, setCamera] = useState<CameraState>(() => (canUseCamera() ? 'loading' : 'unavailable'));
  const [scanned, setScanned] = useState<ScannedStudent | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const onScannedRef = useRef(onScanned);

  useEffect(() => {
    onScannedRef.current = onScanned;
  });

  const finishScan = useCallback(() => {
    const student: ScannedStudent = { ...MOCK_SCANNED_STUDENT, campus };
    setScanned(student);
    onScannedRef.current?.(student);
  }, [campus]);

  /** 继续扫描：关掉成功弹层，重新计 10 秒。 */
  function continueScan() {
    setScanned(null);
  }

  /** 完成返回：关掉成功弹层并退出取景页，回到添加学员选人页。 */
  function finish() {
    setScanned(null);
    onBack();
  }

  useEffect(() => {
    if (!canUseCamera()) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    const video = videoRef.current;
    navigator.mediaDevices
      .getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } })
      .then(opened => {
        if (cancelled) {
          opened.getTracks().forEach(track => track.stop());
          return;
        }
        stream = opened;
        if (video) {
          video.srcObject = opened;
          void video.play().catch(() => undefined);
        }
        setCamera('live');
      })
      .catch(() => {
        if (!cancelled) setCamera('unavailable');
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach(track => track.stop());
      if (video) video.srcObject = null;
    };
  }, []);

  useEffect(() => {
    if (scanned) return;
    const timer = window.setTimeout(finishScan, SCAN_AUTO_SUCCESS_MS);
    return () => window.clearTimeout(timer);
  }, [scanned, finishScan]);

  const cameraReady = camera !== 'unavailable';
  return (
    <>
      <AppPage
        title="扫描学员二维码"
        className="scan-student-qr-page"
        preview={preview}
        background="brand"
        backIcon="left"
        backLabel="返回"
        onBack={onBack}
        scrollKey="scan-student-qr"
        navTitle={
          // 顶部标题可点：原型里点一下直接触发扫描成功，省得等 10 秒。
          <button type="button" className="app-page-title scan-student-qr-title" onClick={finishScan}>
            扫描学员二维码
          </button>
        }
      >
        <div className="scan-student-qr-scene" data-camera={camera}>
          {cameraReady && (
            <video ref={videoRef} className="scan-student-qr-video" autoPlay playsInline muted />
          )}
          <span className="scan-student-qr-beam" aria-hidden="true" />
        </div>
      </AppPage>
      <BottomSheet
        open={scanned !== null}
        onOpenChange={open => {
          if (!open) continueScan();
        }}
        title="添加成功"
        className="scan-student-qr-success"
        header={
          <>
            <div className="sheet-handle" aria-hidden="true" />
            <div className="scan-student-qr-success-head">
              <span className="scan-student-qr-success-icon" aria-hidden="true">
                <Icon name="check-circle-fill" />
              </span>
              <h2 className="scan-student-qr-success-title" aria-hidden="true">添加成功</h2>
            </div>
          </>
        }
        footer={
          <SheetActions
            secondary={{ label: '继续扫描', onClick: continueScan }}
            primary={{ label: '完成返回', onClick: finish }}
          />
        }
      >
        {scanned && (
          <dl className="scan-student-qr-success-info">
            <div><dt>姓名</dt><dd>{scanned.name}</dd></div>
            <div><dt>学号</dt><dd>{scanned.code}</dd></div>
            <div><dt>电话</dt><dd>{maskPhone(scanned.phone)}</dd></div>
            <div><dt>校区</dt><dd>{scanned.campus}</dd></div>
          </dl>
        )}
      </BottomSheet>
    </>
  );
}
