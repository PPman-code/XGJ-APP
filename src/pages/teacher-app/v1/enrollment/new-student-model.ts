import { type EnrollmentCampusId, type EnrollmentStudent } from './enrollment-model';

export interface NewStudentDraftState {
  name: string;
  phone: string;
  account: string;
  accountAutoName: string;
  more: boolean;
  gender: string;
  birthday: string;
  idNumber: string;
  address: string;
  school: string;
}

export function createEmptyNewStudent(): NewStudentDraftState {
  return {
    name: '',
    phone: '',
    account: '',
    accountAutoName: '',
    more: false,
    gender: '',
    birthday: '',
    idNumber: '',
    address: '',
    school: '',
  };
}

export interface NewStudentPendingDraft {
  newStudent: NewStudentDraftState;
  campus: EnrollmentCampusId;
  savedAt: number;
}

const NEW_STUDENT_DRAFT_KEY = 'xgj-enrollment-draft:v1:new';

export function hasNewStudentContent(draft: NewStudentDraftState): boolean {
  return Boolean(
    draft.name.trim() ||
      draft.phone.trim() ||
      draft.account.trim() ||
      draft.gender.trim() ||
      draft.birthday.trim() ||
      draft.idNumber.trim() ||
      draft.address.trim() ||
      draft.school.trim(),
  );
}

export function readNewStudentDraft(): NewStudentPendingDraft | null {
  try {
    const raw = localStorage.getItem(NEW_STUDENT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: number; data?: NewStudentPendingDraft };
    if (parsed?.version !== 1 || !parsed.data?.newStudent) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeNewStudentDraft(data: NewStudentPendingDraft): void {
  try {
    localStorage.setItem(NEW_STUDENT_DRAFT_KEY, JSON.stringify({ version: 1, data, savedAt: data.savedAt }));
  } catch {
    // Ignore storage quota or private mode errors.
  }
}

export function clearNewStudentDraft(): void {
  try {
    localStorage.removeItem(NEW_STUDENT_DRAFT_KEY);
  } catch {
    // Ignore storage errors.
  }
}

const DUPLICATE_DEMO_STUDENTS: ReadonlyArray<EnrollmentStudent> = [
  {
    id: 'duplicate-demo-1',
    name: '周洪宇',
    phone: '18569059064',
    campus: 'east',
    status: '在读',
    wallet: 0,
    points: 0,
    arrears: 0,
    gender: '女',
    createdAt: '2026-01-28 10:40',
  },
  {
    id: 'duplicate-demo-2',
    name: '周鸿宇',
    phone: '18569059064',
    campus: 'east',
    status: '试听',
    wallet: 0,
    points: 0,
    arrears: 0,
    gender: '男',
    createdAt: '2026-03-16 09:20',
  },
];

export function findDuplicateStudents(
  students: EnrollmentStudent[],
  draft: NewStudentDraftState,
  field?: 'name' | 'phone',
): EnrollmentStudent[] {
  const name = draft.name.trim();
  const phone = draft.phone.trim();
  const candidates = [...students, ...DUPLICATE_DEMO_STUDENTS];
  return candidates.filter((student) => {
    if (field === 'name') return Boolean(name) && student.name === name;
    if (field === 'phone') return Boolean(phone) && student.phone === phone;
    return (Boolean(name) && student.name === name) || (Boolean(phone) && student.phone === phone);
  });
}

export function stripAccountSuffix(account: string): string {
  return account.replace(/@test$/i, '').trim();
}

export type OcrFieldKey = 'name' | 'phone' | 'gender' | 'birthday' | 'idNumber' | 'address' | 'school';

export const OCR_FIELD_LABELS: Record<OcrFieldKey, string> = {
  name: '姓名',
  phone: '手机号',
  gender: '性别',
  birthday: '出生日期',
  idNumber: '身份证号',
  address: '家庭住址',
  school: '就读学校',
};

export const OCR_SCHOOL_OPTIONS = ['育才小学', '城东实验小学', '星光小学', '青禾小学'] as const;

export interface OcrFileItem {
  name: string;
  url: string;
  kind: 'id' | 'document';
}

export interface OcrResultRow {
  key: OcrFieldKey;
  original: string;
  value: string;
  needsMatch: boolean;
  selected: boolean;
  previous: string;
  merge: 'keep' | 'replace';
}

export interface OcrSessionState {
  files: OcrFileItem[];
  rows: OcrResultRow[];
  busy: boolean;
  uploading: boolean;
  error: string;
  token: number;
}

export function createEmptyOcrSession(): OcrSessionState {
  return {
    files: [],
    rows: [],
    busy: false,
    uploading: false,
    error: '',
    token: 0,
  };
}

export function buildOcrDemoImage(kind: 'id' | 'document'): string {
  const rows =
    kind === 'id'
      ? ['身份证资料（示例）', '姓名：林晓禾', '性别：女', '出生：2003-08-16', '住址：示例市青禾区学苑路18号']
      : ['学员资料（示例）', '姓名：陈子墨', '手机号：13800001022', '性别：男', '就读学校：育才小学'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="300"><rect width="420" height="300" rx="20" fill="${
    kind === 'id' ? '#e9f2fb' : '#faf8ff'
  }"/>${rows
    .map(
      (line, index) =>
        `<text x="28" y="${48 + index * 48}" font-family="sans-serif" font-size="${index ? 19 : 23}" fill="${
          index ? '#62738c' : '#354c70'
        }">${line}</text>`,
    )
    .join('')}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
