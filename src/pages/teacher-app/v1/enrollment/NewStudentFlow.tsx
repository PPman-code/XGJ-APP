import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Avatar } from '../../../../components/ui/Avatar';
import { BottomSheet } from '../../../../components/ui/BottomSheet';
import { Button } from '../../../../components/ui/Button';
import { Cell, CellGroup } from '../../../../components/ui/Cell';
import { Checkbox } from '../../../../components/ui/Checkbox';
import { Icon } from '../../../../components/ui/Icon';
import { Input } from '../../../../components/ui/Input';
import { Radio, RadioGroup } from '../../../../components/ui/Radio';
import { SearchSelectionSheet } from '../SearchSelectionSheet';
import { SheetActions } from '../../../../components/ui/SheetContent';
import { Tag } from '../../../../components/ui/Tag';
import { WheelPicker, type WheelColumn } from '../../../../components/ui/WheelPicker';
import {
  campusLabel,
  type EnrollmentCampusId,
  type EnrollmentStudent,
  type EnrollmentStudentStatus,
} from './enrollment-model';
import {
  OCR_FIELD_LABELS,
  OCR_SCHOOL_OPTIONS,
  buildOcrDemoImage,
  stripAccountSuffix,
  type NewStudentDraftState,
  type OcrFieldKey,
  type OcrFileItem,
  type OcrResultRow,
  type OcrSessionState,
} from './new-student-model';

function statusTagTone(status: EnrollmentStudentStatus): 'brand' | 'warning' | 'info' | 'neutral' {
  if (status === '在读') return 'brand';
  if (status === '试听') return 'warning';
  if (status === '休学') return 'info';
  return 'neutral';
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function parseBirthdayParts(birthday: string): [string, string, string] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday);
  if (match) return [match[1], match[2], match[3]];
  return ['2016', '01', '01'];
}

export function NewStudentFormView({
  formRef,
  newStudent,
  campus,
  onChange,
  onCheckDuplicate,
  onOpenCampusPicker,
  onOpenOcr,
}: {
  formRef: React.Ref<HTMLDivElement>;
  newStudent: NewStudentDraftState;
  campus: EnrollmentCampusId;
  onChange: (next: NewStudentDraftState) => void;
  onCheckDuplicate: (field: 'name' | 'phone', draftOverride?: NewStudentDraftState) => void;
  onOpenCampusPicker: () => void;
  onOpenOcr: () => void;
}) {
  const phoneTimerRef = useRef<number | null>(null);
  const [birthdayOpen, setBirthdayOpen] = useState(false);
  const [birthdayDraft, setBirthdayDraft] = useState<[string, string, string]>(() =>
    parseBirthdayParts(newStudent.birthday),
  );

  const [draftYear, draftMonth] = birthdayDraft;
  const maxDay = daysInMonth(Number(draftYear), Number(draftMonth));
  const birthdayColumns: WheelColumn[] = [
    {
      key: 'year',
      label: '年',
      options: Array.from({ length: 2026 - 1990 + 1 }, (_, index) => {
        const value = String(1990 + index);
        return { value, label: `${value}年` };
      }),
    },
    {
      key: 'month',
      label: '月',
      options: Array.from({ length: 12 }, (_, index) => {
        const value = String(index + 1).padStart(2, '0');
        return { value, label: `${value}月` };
      }),
    },
    {
      key: 'day',
      label: '日',
      options: Array.from({ length: maxDay }, (_, index) => {
        const value = String(index + 1).padStart(2, '0');
        return { value, label: `${value}日` };
      }),
    },
  ];

  useEffect(() => {
    return () => {
      if (phoneTimerRef.current !== null) {
        window.clearTimeout(phoneTimerRef.current);
      }
    };
  }, []);

  function handleNameChange(name: string) {
    const trimmed = name.trim();
    const shouldSyncAccount =
      !newStudent.account ||
      newStudent.account === newStudent.accountAutoName ||
      newStudent.account === 'duplicate_demo';
    onChange({
      ...newStudent,
      name,
      account: shouldSyncAccount ? trimmed : newStudent.account,
      accountAutoName: shouldSyncAccount ? trimmed : newStudent.accountAutoName,
    });
  }

  function handlePhoneChange(phone: string) {
    const next = { ...newStudent, phone };
    onChange(next);
    if (phoneTimerRef.current !== null) {
      window.clearTimeout(phoneTimerRef.current);
    }
    if (/^1\d{10}$/.test(phone.trim())) {
      phoneTimerRef.current = window.setTimeout(() => {
        onCheckDuplicate('phone', next);
      }, 400);
    }
  }

  return (
    <div ref={formRef} className="ce-content ce-new-student-page">
      <div className="ce-student-heading">
        <h2 className="ce-section-title">学员基本信息</h2>
        <button type="button" className="ce-ai-entry-btn" aria-label="AI识别录入" onClick={onOpenOcr}>
          <Icon name="ai-ocr-spark" size="base" />
          <span>AI识别</span>
        </button>
      </div>

      <CellGroup>
        <Input
          label="姓名"
          name="name"
          required
          value={newStudent.name}
          onValueChange={handleNameChange}
          onBlur={() => onCheckDuplicate('name')}
          placeholder="请输入"
          autoComplete="name"
        />
        <Input
          label="手机号"
          name="phone"
          required
          type="tel"
          inputMode="numeric"
          maxLength={11}
          value={newStudent.phone}
          onValueChange={handlePhoneChange}
          onBlur={() => onCheckDuplicate('phone')}
          placeholder="请输入"
        />
        <Input
          label="师生信账号"
          name="account"
          required
          value={newStudent.account}
          onValueChange={(account) =>
            onChange({
              ...newStudent,
              account: stripAccountSuffix(account),
              accountAutoName: '',
            })
          }
          placeholder="请输入"
          autoComplete="off"
          suffix={<span className="ce-institution-suffix">@test</span>}
        />
        <Cell
          label="报名校区"
          required
          value={<span className="ce-cell-value-selected">{campusLabel(campus)}</span>}
          arrow
          onClick={onOpenCampusPicker}
        />
      </CellGroup>

      {!newStudent.more && (
        <Button
          variant="text"
          size="sm"
          className="ce-new-more-btn"
          aria-expanded={false}
          onClick={() => onChange({ ...newStudent, more: true })}
        >
          <span>填写更多信息</span>
          <Icon name="down" size="sm" />
        </Button>
      )}

      {newStudent.more && (
        <div className="ce-new-more-section">
          <CellGroup>
            <div className="ce-new-gender-field field-divider">
              <span className="ce-new-gender-label">性别</span>
              <RadioGroup
                label="性别"
                value={newStudent.gender}
                onChange={(gender) => onChange({ ...newStudent, gender })}
                className="ce-new-gender-options"
              >
                <Radio value="男" label="男" />
                <Radio value="女" label="女" />
              </RadioGroup>
            </div>
            <Cell
              label="出生日期"
              value={
                <span className={newStudent.birthday ? 'ce-cell-value-selected' : 'ce-cell-value-placeholder'}>
                  {newStudent.birthday || '请选择'}
                </span>
              }
              arrow
              onClick={() => {
                setBirthdayDraft(parseBirthdayParts(newStudent.birthday));
                setBirthdayOpen(true);
              }}
            />
            <Input
              label="身份证号"
              value={newStudent.idNumber}
              onValueChange={(idNumber) => onChange({ ...newStudent, idNumber })}
              placeholder="请输入"
            />
            <Input
              label="家庭住址"
              value={newStudent.address}
              onValueChange={(address) => onChange({ ...newStudent, address })}
              placeholder="请输入"
            />
            <Input
              label="就读学校"
              value={newStudent.school}
              onValueChange={(school) => onChange({ ...newStudent, school })}
              placeholder="请输入"
            />
          </CellGroup>
          <p className="ce-new-more-hint">更多信息暂以常见字段示例展示，正式字段以机构配置为准。</p>
        </div>
      )}

      <BottomSheet
        open={birthdayOpen}
        onOpenChange={setBirthdayOpen}
        title="选择出生日期"
        footer={
          <SheetActions
            secondary={{ label: '取消', onClick: () => setBirthdayOpen(false) }}
            primary={{
              label: '确定',
              onClick: () => {
                onChange({ ...newStudent, birthday: birthdayDraft.join('-') });
                setBirthdayOpen(false);
              },
            }}
          />
        }
      >
        <WheelPicker
          label="选择出生日期"
          columns={birthdayColumns}
          value={birthdayDraft}
          onChange={([year, month, day]) => {
            const limit = daysInMonth(Number(year), Number(month));
            const clampedDay = String(Math.min(Number(day), limit)).padStart(2, '0');
            setBirthdayDraft([year, month, clampedDay]);
          }}
        />
      </BottomSheet>
    </div>
  );
}

export function DuplicateStudentsView({
  matches,
  onSelectStudent,
}: {
  matches: EnrollmentStudent[];
  onSelectStudent: (student: EnrollmentStudent) => void;
}) {
  return (
    <div className="ce-content ce-nd-page">
      <p className="ce-nd-caption">发现 {matches.length} 名可能重复的学员，请确认是否为同一人</p>
      <div className="ce-nd-list">
        {matches.map((item) => (
          <article key={item.id} className="ce-card ce-nd-card">
            <div className="ce-nd-person-info">
              <div className="ce-person">
                <Avatar name={item.name} identity={item.id} src={item.avatar} />
                <div className="ce-person-copy">
                  <div className="ce-nd-person-name">
                    <strong>{item.name}</strong>
                    <Tag tone={statusTagTone(item.status)} size="sm">
                      {item.status}
                    </Tag>
                  </div>
                  <small>
                    {item.phone} · {item.gender || '未填写性别'}
                  </small>
                </div>
              </div>
              <p className="ce-nd-meta">
                <span>录入时间：</span>
                <strong>{item.createdAt || '—'}</strong>
              </p>
              <p className="ce-nd-meta">
                <span>报名校区：</span>
                <strong>{campusLabel(item.campus)}</strong>
              </p>
            </div>
            <Button variant="soft" className="ce-nd-use-btn" onClick={() => onSelectStudent(item)}>
              和{item.gender === '女' ? '她' : '他'}是同一人，去收费
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
}

export function OcrEntrySheet({
  open,
  onOpenChange,
  onFilesReady,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFilesReady: (files: OcrFileItem[]) => void;
}) {
  const albumInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleUseExample = useCallback(() => {
    onOpenChange(false);
    onFilesReady([
      {
        name: '学员资料示例.png',
        kind: 'document',
        url: buildOcrDemoImage('document'),
      },
    ]);
  }, [onFilesReady, onOpenChange]);

  useEffect(() => {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'ssx-ocr-upload-context', active: true }, window.location.origin);
    }
    return () => {
      if (window.parent !== window) {
        window.parent.postMessage({ type: 'ssx-ocr-upload-context', active: false }, window.location.origin);
      }
    };
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type === 'ssx-ocr-add-example') {
        handleUseExample();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handleUseExample]);

  async function handleFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const fileList = Array.from(event.target.files ?? []).slice(0, 9);
    event.target.value = '';
    if (!fileList.length) return;

    const added: OcrFileItem[] = [];
    for (const file of fileList) {
      if (!/\.(jpe?g|png|bmp)$/i.test(file.name) || file.size > 10 * 1024 * 1024) continue;
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });
      added.push({
        name: file.name,
        url,
        kind: /身份证|identity|(?:^|[-_])id(?:[-_.]|$)/i.test(file.name) ? 'id' : 'document',
      });
    }
    if (!added.length) return;
    onOpenChange(false);
    onFilesReady(added);
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="上传学员资料或身份证"
      description="识别后核对信息，确认填入表单"
      descriptionPlacement="under-title"
      className="ce-ocr-entry-sheet"
      footer={
        <div className="sheet-actions">
          <Button variant="soft" icon="file-image-fill" onClick={() => albumInputRef.current?.click()}>上传</Button>
          <Button variant="primary" icon="photo-checkin-fill" onClick={() => cameraInputRef.current?.click()}>拍照</Button>
        </div>
      }>
      <div className="ce-ocr-sheet">
        <div className="ce-ocr-sheet-examples" role="group" aria-label="示例图">
          <figure className="ce-ocr-sheet-preview">
            <img src={`${import.meta.env.BASE_URL}illustrations/student-ocr/gallery-upload.webp`}
              alt="从相册选择资料照片并上传" />
            <figcaption>上传</figcaption>
          </figure>
          <figure className="ce-ocr-sheet-preview">
            <img src={`${import.meta.env.BASE_URL}illustrations/student-ocr/document-capture.webp`}
              alt="将学员资料和身份证放在一起拍摄" />
            <figcaption>拍摄</figcaption>
          </figure>
        </div>
        <section className="ce-ocr-sheet-notes" aria-label="注意事项">
          <strong>注意事项</strong>
          <ol>
            <li>每次录入一名学员，可同时上传其家长或监护人资料</li>
            <li>最多上传 9 张照片</li>
            <li>可把资料放一起拍摄</li>
          </ol>
        </section>
      </div>

      <input
        ref={albumInputRef}
        type="file"
        accept="image/jpeg,image/png,image/bmp,.jpg,.jpeg,.png,.bmp"
        multiple
        hidden
        onChange={handleFilesSelected}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/bmp"
        capture="environment"
        hidden
        onChange={handleFilesSelected}
      />
    </BottomSheet>
  );
}

export function OcrReviewView({
  session,
  onChangeSession,
}: {
  session: OcrSessionState;
  onChangeSession: (updater: (prev: OcrSessionState) => OcrSessionState) => void;
}) {
  const [schoolSheetOpen, setSchoolSheetOpen] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const originalRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (showOriginal) originalRef.current?.scrollIntoView({ block: 'nearest' });
  }, [showOriginal]);

  const rows = session.rows;
  const pendingRows = rows.filter(row => !row.value.trim() || (row.key === 'phone' && !/^1\d{10}$/.test(row.value.trim())));

  function updateRow(key: OcrFieldKey, patch: Partial<OcrResultRow>) {
    onChangeSession((prev) => ({
      ...prev,
      error: '',
      rows: prev.rows.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    }));
  }

  return (
    <div className="ce-ocr-page">
      <div className="ce-content">
        <p className="ce-ocr-summary" role="status">
          识别到 <strong>{rows.length}</strong> 项信息，<strong className={pendingRows.length ? 'is-pending' : undefined}>{pendingRows.length}</strong> 项待核对
        </p>
        {rows.map((row) => {
          const label = OCR_FIELD_LABELS[row.key];
          const pending = pendingRows.includes(row);
          return (
            <section key={row.key} className="ce-card ce-ocr-result-item" aria-label={label}>
              <div className="ce-ocr-result-main">
                <Checkbox
                  label={label}
                  ariaLabel={`填入${label}`}
                  variant="circle"
                  checked={row.selected}
                  onChange={(selected) => updateRow(row.key, { selected })}
                />
                <Tag tone={pending ? 'warning' : 'success'}>{pending ? '待核对' : '可填入'}</Tag>
              </div>
              <p className="ce-ocr-source">识别内容：{row.original}</p>
              <div className="ce-ocr-result-control">
                {row.key === 'school' ? (
                  <button
                    type="button"
                    className={`ce-ocr-school-btn${!row.value ? ' is-placeholder' : ''}`}
                    onClick={() => {
                      setSchoolSheetOpen(true);
                    }}
                  >
                    <span>{row.value || '请选择'}</span>
                    <Icon name="right" size="sm" />
                  </button>
                ) : row.key === 'gender' ? (
                  <RadioGroup
                    label="识别的性别"
                    value={row.value}
                    onChange={(value) => updateRow('gender', { value })}
                    className="ce-new-gender-options"
                  >
                    <Radio value="男" label="男" />
                    <Radio value="女" label="女" />
                  </RadioGroup>
                ) : (
                  <Input
                    label={OCR_FIELD_LABELS[row.key]}
                    hideLabel
                    layout="external"
                    multiline={row.key === 'address'}
                    type={row.key === 'birthday' ? 'date' : row.key === 'phone' ? 'tel' : 'text'}
                    value={row.value}
                    onValueChange={(value) => updateRow(row.key, { value })}
                  />
                )}
              </div>

              {row.previous && row.previous !== row.value && (
                <div className="ce-ocr-conflict">
                  <span>当前已填：{row.previous}</span>
                  <div className="ce-ocr-conflict-actions">
                    <Button
                      variant={row.merge === 'keep' ? 'primary' : 'soft'}
                      size="sm"
                      onClick={() => updateRow(row.key, { merge: 'keep' })}
                    >
                      保留原填写
                    </Button>
                    <Button
                      variant={row.merge === 'replace' ? 'primary' : 'soft'}
                      size="sm"
                      onClick={() => updateRow(row.key, { merge: 'replace' })}
                    >
                      使用识别内容
                    </Button>
                  </div>
                </div>
              )}
            </section>
          );
        })}

        {!showOriginal ? (
          <Button
            variant="text"
            size="sm"
            className="ce-new-more-btn"
            onClick={() => setShowOriginal(true)}
          >
            <span>查看识别原文</span>
            <Icon name="down" size="sm" />
          </Button>
        ) : (
          <section ref={originalRef} className="ce-card ce-ocr-original-card" aria-label="识别原文">
            <dl className="ce-ocr-original-list">
              {rows.map(row => (
                <div key={row.key} className="ce-ocr-original-row">
                  <dt>{OCR_FIELD_LABELS[row.key]}</dt>
                  <dd>{row.original}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {session.error && (
          <p className="ce-ocr-error" role="alert">
            {session.error}
          </p>
        )}
      </div>

      <SearchSelectionSheet
        open={schoolSheetOpen}
        onOpenChange={setSchoolSheetOpen}
        title="选择就读学校"
        searchLabel="搜索学校"
        searchPlaceholder="请输入学校名称搜索"
        emptyText="没有匹配的学校"
        options={OCR_SCHOOL_OPTIONS.map(name => ({ value: name, label: name }))}
        value={rows.find(row => row.key === 'school')?.value ?? ''}
        onSelect={value => updateRow('school', { value, selected: true })}
      />
    </div>
  );
}
