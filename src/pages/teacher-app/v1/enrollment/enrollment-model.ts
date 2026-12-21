import { MOCK_CAMPUSES, campusLabelById, type MockCampusId } from '../../../../mocks/campuses';
import { mockStudentPortraits } from '../../../../mocks/student-avatars';

export type EnrollmentCampusId = MockCampusId;

export const ENROLLMENT_CAMPUSES = MOCK_CAMPUSES;

export const campusLabel = campusLabelById;

export type EnrollmentProjectKind = '课程' | '班级' | '套餐' | '物品' | '储值卡' | '收费模板';

export const ENROLLMENT_PROJECT_KINDS: readonly EnrollmentProjectKind[] = [
  '课程',
  '班级',
  '套餐',
  '物品',
  '储值卡',
  '收费模板',
];

export type DiscountMode = 'none' | 'rate' | 'cut' | 'amount';

export interface ItemDiscount {
  mode: DiscountMode;
  value: number;
  gift?: number;
  planId?: string;
  planName?: string;
}

export type ValidityMode = 'none' | 'date' | 'days' | 'firstLesson' | 'join';

export interface ItemValidity {
  mode: ValidityMode;
  date?: string;
  days?: number;
}

export const VALIDITY_MODES: ReadonlyArray<{ mode: ValidityMode; label: string }> = [
  { mode: 'none', label: '不限' },
  { mode: 'date', label: '指定日期' },
  { mode: 'days', label: '从收费当日起' },
  { mode: 'firstLesson', label: '从第一次课消日期起' },
  { mode: 'join', label: '从入班日期起' },
];

export function isRelativeValidity(mode: ValidityMode): boolean {
  return mode === 'days' || mode === 'firstLesson' || mode === 'join';
}

export interface PriceSpecOption {
  id: string;
  kind: 'hour' | 'period' | 'spec' | 'package';
  name: string;
  amountCents: number;
  quantity: number;
  unit: string;
  hours?: number;
}

export interface CatalogueEntry {
  id: string;
  type: EnrollmentProjectKind;
  name: string;
  price: number;
  unit: string;
  campus?: EnrollmentCampusId;
  registeredCampuses?: EnrollmentCampusId[];
  category: string;
  courseKind?: string;
  billingType?: string;
  form?: '集体班' | '一对一' | '一对多';
  course?: string;
  courseId?: string;
  count?: string;
  classTag?: string;
  headTeacher?: string;
  startDate?: string;
  schedule?: string;
  detail?: string;
  stock?: number;
  year?: string;
  period?: string;
  grade?: string;
  teacher?: string;
  subject?: string;
  periodHours?: number;
  priceSpecs?: Array<{ id: string; name: string; hours: number; amountCents: number }>;
  pricing?: PriceSpecOption;
  components?: Array<{
    id: string;
    qty?: number;
    amountCents?: number;
    gift?: number;
    discount?: ItemDiscount;
    pricingId?: string;
    classId?: string;
  }>;
}

export const ENROLLMENT_CATALOGUE: CatalogueEntry[] = [
  {
    id: 'c1',
    courseId: 'c1',
    type: '课程',
    name: '小学语文阅读写作精讲',
    price: 120,
    unit: '课时',
    billingType: '按课时计费',
    campus: 'east',
    category: '语文',
    courseKind: '常规课',
    form: '集体班',
    year: '2026',
    period: '秋季班',
    grade: '四年级',
    teacher: '李老师',
    subject: '语文',
  },
  {
    id: 'c2',
    courseId: 'c2',
    type: '课程',
    name: '初中数学逻辑思维培优',
    price: 260,
    unit: '课时',
    billingType: '按课时计费',
    campus: 'west',
    category: '数学',
    courseKind: '培优课',
    form: '一对一',
    year: '2026',
    period: '秋季班',
    grade: '初中',
    teacher: '王老师',
    subject: '数学',
  },
  {
    id: 'c3',
    courseId: 'c3',
    type: '课程',
    name: '少儿创意美术启蒙工坊',
    price: 150,
    unit: '次',
    billingType: '按次计费',
    campus: 'east',
    category: '美术',
    courseKind: '启蒙课',
    form: '一对多',
    year: '2026',
    period: '秋季班',
    grade: '1-3年级',
    teacher: '李老师',
    subject: '美术',
  },
  {
    id: 'c4',
    courseId: 'c4',
    type: '课程',
    name: '少儿声乐考级基础课程',
    price: 6000,
    unit: '期',
    billingType: '按期计费',
    periodHours: 20,
    campus: 'east',
    category: '声乐',
    courseKind: '考级课',
    form: '集体班',
    year: '2026',
    period: '秋季班',
    grade: '小学',
    subject: '声乐',
    priceSpecs: [
      { id: 'autumn', name: '秋季进阶包', hours: 30, amountCents: 400000 },
      { id: 'winter', name: '寒假集中训练包', hours: 20, amountCents: 350000 },
      { id: 'experience', name: '基础体验包', hours: 10, amountCents: 200000 },
    ],
    pricing: { id: 'period', kind: 'period', name: '按期购买', amountCents: 600000, quantity: 1, unit: '期', hours: 20 },
  },
  {
    id: 'c5',
    courseId: 'c5',
    type: '课程',
    name: '青少年机器人与Python编程',
    price: 3600,
    unit: '期',
    billingType: '按期计费',
    periodHours: 24,
    campus: 'east',
    category: '编程',
    courseKind: '集训课',
    form: '集体班',
    year: '2026',
    period: '秋季班',
    grade: '五年级',
    subject: '编程',
    priceSpecs: [
      { id: 'intro', name: '入门探索包', hours: 12, amountCents: 198000 },
      { id: 'foundation', name: '基础能力包', hours: 24, amountCents: 360000 },
      { id: 'advanced', name: '综合进阶包', hours: 48, amountCents: 648000 },
    ],
    pricing: { id: 'period', kind: 'period', name: '按期购买', amountCents: 360000, quantity: 1, unit: '期', hours: 24 },
  },
  {
    id: 'c6',
    courseId: 'c6',
    type: '课程',
    name: '新概念英语综合提升课',
    price: 140,
    unit: '课时',
    billingType: '按课时计费',
    campus: 'south',
    category: '英语',
    courseKind: '常规课',
    form: '集体班',
    year: '2026',
    period: '秋季班',
    grade: '五年级',
    teacher: '周老师',
    subject: '英语',
  },
  {
    id: 'c7',
    courseId: 'c7',
    type: '课程',
    name: '硬笔书法规范书写训练',
    price: 980,
    unit: '月',
    billingType: '按月计费',
    campus: 'south',
    category: '书法',
    courseKind: '基础课',
    form: '一对多',
    year: '2026',
    period: '秋季班',
    grade: '二年级',
    teacher: '陈老师',
    subject: '书法',
  },
  {
    id: 'b1',
    courseId: 'c1',
    type: '班级',
    name: '四年级语文阅读写作·秋A班',
    price: 120,
    unit: '课时',
    campus: 'east',
    category: '语文',
    form: '集体班',
    course: '小学语文阅读写作精讲',
    classTag: '满班预警',
    count: '8/10',
    startDate: '2026-09-05',
    schedule: '周六 09:00–10:30',
    year: '2026',
    period: '秋季班',
    grade: '四年级',
    teacher: '李明远',
    headTeacher: '周静',
    subject: '语文',
  },
  {
    id: 'b2',
    courseId: 'c2',
    type: '班级',
    name: '初中数学思维培优·周日班',
    price: 260,
    unit: '课时',
    campus: 'west',
    category: '数学',
    form: '集体班',
    course: '初中数学逻辑思维培优',
    classTag: '培优',
    count: '8/12',
    startDate: '2026-09-06',
    schedule: '周日 14:00–15:30',
    year: '2026',
    period: '秋季班',
    grade: '初中',
    teacher: '王建国',
    headTeacher: '刘芳',
    subject: '数学',
  },
  {
    id: 'b3',
    courseId: 'c3',
    type: '班级',
    name: '创意美术启蒙·周六1对6小班',
    price: 150,
    unit: '次',
    campus: 'east',
    category: '美术',
    form: '一对多',
    course: '少儿创意美术启蒙工坊',
    classTag: '新开班',
    count: '3/6',
    startDate: '2026-09-12',
    schedule: '周六 15:00–16:00',
    year: '2026',
    period: '秋季班',
    grade: '1-3年级',
    teacher: '周雨晴',
    headTeacher: '陈晓',
    subject: '美术',
  },
  {
    id: 'b4',
    courseId: 'c4',
    type: '班级',
    course: '少儿声乐考级基础课程',
    name: '少儿声乐考级·周六进阶班',
    campus: 'east',
    price: 6000,
    unit: '期',
    category: '声乐',
    form: '集体班',
    count: '6/10',
    startDate: '2026-09-05',
    schedule: '周六 10:00–11:30',
    year: '2026',
    period: '秋季班',
    grade: '小学',
    teacher: '李悦',
    headTeacher: '周静',
    subject: '声乐',
  },
  {
    id: 'b5',
    courseId: 'c5',
    type: '班级',
    course: '青少年机器人与Python编程',
    name: 'Python机器人编程·周日基础班',
    campus: 'east',
    price: 3600,
    unit: '期',
    category: '编程',
    form: '集体班',
    classTag: '试听可转',
    count: '8/12',
    startDate: '2026-09-06',
    schedule: '周日 14:00–16:00',
    year: '2026',
    period: '秋季班',
    grade: '五年级',
    teacher: '王凯',
    headTeacher: '刘芳',
    subject: '编程',
  },
  {
    id: 'p1',
    type: '套餐',
    name: '阅读写作 · 秋季基础套餐',
    price: 1800,
    unit: '套',
    campus: 'east',
    category: '体验套餐',
    detail: '阅读写作20课时＋配套教材1本；明细价格、数量固定。',
    components: [
      { id: 'c1', qty: 20, amountCents: 175200 },
      { id: 'g1', qty: 1, amountCents: 4800 },
    ],
  },
  {
    id: 'p2',
    type: '套餐',
    name: '创意美术 · 周末成长套餐',
    price: 1580,
    unit: '套',
    campus: 'west',
    category: '体验套餐',
    detail: '创意美术12次＋绘画工具1套；明细价格、数量固定。',
    components: [
      { id: 'c3', qty: 12, amountCents: 149400 },
      { id: 'g2', qty: 1, amountCents: 8600 },
    ],
  },
  {
    id: 'g1',
    type: '物品',
    name: '阅读配套教材',
    price: 48,
    unit: '本',
    registeredCampuses: ['east', 'west'],
    category: '教学物品',
    stock: 26,
  },
  {
    id: 'g2',
    type: '物品',
    name: '绘画工具套装',
    price: 86,
    unit: '套',
    registeredCampuses: ['west'],
    category: '耗材',
    stock: 0,
  },
  {
    id: 'g3',
    type: '物品',
    name: '练习本',
    price: 8,
    unit: '本',
    registeredCampuses: ['east'],
    category: '教学物品',
    stock: -2,
  },
  {
    id: 's1',
    type: '储值卡',
    name: '通用储值卡（示例）',
    price: 1000,
    unit: '张',
    campus: 'east',
    category: '储值卡',
    detail: '用于演示选择与结算，权益及使用规则待补充确认。',
  },
  {
    id: 't1',
    type: '收费模板',
    name: '阅读写作续费模板',
    price: 1248,
    unit: '份',
    campus: 'east',
    category: '收费模板',
    components: [
      { id: 'c1', qty: 10, gift: 2, discount: { mode: 'rate', value: 85, gift: 2 } },
      { id: 'g1', qty: 2 },
    ],
  },
  {
    id: 't2',
    type: '收费模板',
    name: '声乐秋季报名模板',
    price: 4048,
    unit: '份',
    campus: 'east',
    category: '报名模板',
    components: [
      { id: 'c4', pricingId: 'autumn', classId: 'b4' },
      { id: 'g1', qty: 1 },
    ],
  },
  {
    id: 't3',
    type: '收费模板',
    name: '美术周末报名模板',
    price: 1786,
    unit: '份',
    campus: 'east',
    category: '报名模板',
    components: [
      { id: 'c3', qty: 12, gift: 1, discount: { mode: 'cut', value: 100, gift: 1 }, classId: 'b3' },
      { id: 'g2', qty: 1 },
    ],
  },
];

export type EnrollmentStudentStatus = '在读' | '试听' | '休学' | '退学';

export interface EnrollmentStudent {
  id: string;
  name: string;
  phone: string;
  campus: EnrollmentCampusId;
  status: EnrollmentStudentStatus;
  avatar?: string;
  wallet: number;
  points: number;
  arrears: number;
  code?: string;
  account?: string;
  gender?: string;
  birthday?: string;
  idNumber?: string;
  address?: string;
  school?: string;
  createdAt?: string;
}

const SEED_STUDENT_ROWS: ReadonlyArray<{
  id: string;
  name: string;
  phone: string;
  status: EnrollmentStudentStatus;
  wallet: number;
  points: number;
  arrears: number;
  gender?: string;
  createdAt?: string;
}> = [
  { id: 'u1', name: '陈小宇', phone: '13800002051', status: '在读', wallet: 28875, points: 8200, arrears: 0, gender: '男', createdAt: '2026-01-15 14:20' },
  { id: 'u2', name: '周子涵', phone: '13800004519', status: '在读', wallet: 3200, points: 3600, arrears: 200, gender: '女', createdAt: '2026-02-03 10:15' },
  { id: 'u3', name: '王小米', phone: '13800003102', status: '试听', wallet: 0, points: 0, arrears: 0, gender: '女', createdAt: '2026-03-08 16:40' },
  { id: 'u4', name: '林晓晴', phone: '13700003921', status: '在读', wallet: 1200, points: 500, arrears: 0, gender: '女', createdAt: '2026-01-20 09:30' },
  { id: 'u5', name: '金子轩', phone: '13900001628', status: '休学', wallet: 0, points: 0, arrears: 0, gender: '男', createdAt: '2025-11-12 11:05' },
  { id: 'u6', name: '欧阳晨宇', phone: '13600008812', status: '退学', wallet: 0, points: 0, arrears: 0, gender: '男', createdAt: '2025-09-25 15:50' },
  { id: 'u7', name: '林可欣', phone: '13800001107', status: '在读', wallet: 800, points: 420, arrears: 0, gender: '女', createdAt: '2026-02-18 13:10' },
  { id: 'u8', name: '许子轩', phone: '13800001108', status: '在读', wallet: 0, points: 120, arrears: 0, gender: '男', createdAt: '2026-03-01 17:00' },
  { id: 'u9', name: '陈雨桐', phone: '13800001109', status: '试听', wallet: 0, points: 0, arrears: 0, gender: '女', createdAt: '2026-03-10 10:20' },
  { id: 'u10', name: '李沐阳', phone: '13800001110', status: '在读', wallet: 1500, points: 900, arrears: 0, gender: '男', createdAt: '2026-01-08 09:45' },
  { id: 'u11', name: '王欣然', phone: '13800001111', status: '在读', wallet: 600, points: 300, arrears: 0, gender: '女', createdAt: '2026-02-22 14:50' },
  { id: 'u12', name: '张子墨', phone: '13800001112', status: '休学', wallet: 0, points: 0, arrears: 0, gender: '男', createdAt: '2025-12-04 16:15' },
  { id: 'u13', name: '赵梓萱', phone: '13800001113', status: '在读', wallet: 2400, points: 1100, arrears: 0, gender: '女', createdAt: '2026-01-29 11:30' },
  { id: 'u14', name: '刘思远', phone: '13800001114', status: '在读', wallet: 0, points: 200, arrears: 0, gender: '男', createdAt: '2026-02-11 15:20' },
  { id: 'u15', name: '郑家禾', phone: '13800001115', status: '试听', wallet: 0, points: 0, arrears: 0, gender: '男', createdAt: '2026-03-14 09:10' },
  { id: 'u16', name: '徐嘉宁', phone: '13800001116', status: '在读', wallet: 500, points: 180, arrears: 0, gender: '女', createdAt: '2026-02-27 16:05' },
  { id: 'u17', name: '沈一诺', phone: '13800001117', status: '在读', wallet: 0, points: 0, arrears: 0, gender: '女', createdAt: '2026-03-05 13:40' },
  { id: 'u18', name: '陆星辰', phone: '13800001118', status: '在读', wallet: 920, points: 650, arrears: 0, gender: '男', createdAt: '2026-01-19 10:55' },
  { id: 'u19', name: '韩沐辰', phone: '13800001119', status: '退学', wallet: 0, points: 0, arrears: 0, gender: '男', createdAt: '2025-10-18 14:30' },
  { id: 'u20', name: '宋语桐', phone: '13800001120', status: '在读', wallet: 300, points: 150, arrears: 0, gender: '女', createdAt: '2026-03-12 11:25' },
];

export function createSeedStudents(defaultCampus: EnrollmentCampusId = 'east'): EnrollmentStudent[] {
  return SEED_STUDENT_ROWS.map((row, index) => ({
    ...row,
    campus: index === 0 ? defaultCampus : ENROLLMENT_CAMPUSES[index % ENROLLMENT_CAMPUSES.length].id,
    avatar: index < mockStudentPortraits.length ? mockStudentPortraits[index].avatar : undefined,
    code: `S${6801 + index}`,
  }));
}

export interface EnrollmentCartItem {
  id: string;
  catalogueId: string;
  type: EnrollmentProjectKind;
  name: string;
  price: number;
  unit: string;
  qty: number;
  gift: number;
  chargeType: '其他' | '新报' | '续费' | '杂费';
  className: string;
  joinDate: string;
  validity: ItemValidity;
  ticket: string;
  received: boolean;
  discount: ItemDiscount;
  courseId?: string;
  detail?: string;
  pricing?: PriceSpecOption;
  packageId?: string;
  packageName?: string;
  packageGroupId?: string;
  packageLocked?: boolean;
  packageLock?: { qty: number; amountCents: number; unit: string };
  templateId?: string;
  templateName?: string;
}

export interface ShippingAddress {
  id: string;
  studentId: string;
  name: string;
  phone: string;
  address: string;
  isDefault?: boolean;
}

export interface CouponFixture {
  id: string;
  kind: 'rate' | 'cut';
  name: string;
  rate?: number;
  amount?: number;
  threshold: number;
  start: string;
  end: string;
}

export interface OrderTotals {
  base: number;
  discounted: number;
  coupon: number;
  points: number;
  beforeRound: number;
  rounding: number;
  total: number;
}

export interface ProjectLedgerRow {
  id: string;
  name: string;
  type: EnrollmentProjectKind;
  due: number;
  paid: number;
}

export interface PaymentRecord {
  amount: number;
  wallet: number;
  walletCampuses: Record<string, number>;
  accounts: Array<{ name: string; amount: number }>;
  date: string;
  projectAllocations?: Array<{ id: string; name: string; amount: number; remaining: number }>;
  allocationMode?: 'default' | 'manual';
  nextPaymentDate?: string;
}

export interface OrderContractState {
  signed: boolean;
  saved: boolean;
  signature: string;
  source: 'direct' | 'scan' | '';
  signedAt: string;
  savedAt: string;
}

export interface EnrollmentOrder {
  id: string;
  student: EnrollmentStudent;
  campus: EnrollmentCampusId;
  wallet: boolean;
  items: EnrollmentCartItem[];
  total: number;
  totals: OrderTotals;
  roundingEnabled: boolean;
  paid: number;
  receipts: string[];
  payments: PaymentRecord[];
  owners: string[];
  ownerMode: 'ratio' | 'amount';
  ownerRoles: Record<string, string>;
  ownerAmounts: Record<string, number>;
  ownerRatios: Record<string, number>;
  performance: EnrollmentCampusId[];
  performanceSplits: Record<string, number>;
  couponId: string;
  publicNote: string;
  privateNote: string;
  photos: string[];
  receiptTag: string;
  shippingAddress: ShippingAddress | null;
  allocationIds: string[] | null;
  nextPaymentDate: string;
  pushStatus: string;
  createdAt: string;
  creator: string;
  contract?: OrderContractState;
  projectReceivables?: ProjectLedgerRow[];
}

export const STAFF_CHOICES = ['李老师', '王老师', '周老师', '陈老师'] as const;
export const SALES_ROLES = ['主责任人', '副责任人', '签单CC', '指导师（转介绍）', '班主任（转介绍）', '学管师', '课程顾问'] as const;
export const RECEIPT_TAGS = ['线下录入', '线上报名', '现场报名'] as const;
export const RECEIPT_ACCOUNTS = ['现金', '微信（线下）', '支付宝（线下）', '银行转账', '备用金'] as const;
export const TICKET_OPTIONS = ['不使用', '课时券（演示，赠送1课时）'] as const;
export const CHARGE_TYPES: ReadonlyArray<EnrollmentCartItem['chargeType']> = ['其他', '新报', '续费', '杂费'];

export function todayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function tomorrowDateString(): string {
  const d = new Date(`${todayDateString()}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function toCents(yuan: number | string | undefined): number {
  return Math.round((Number(yuan) || 0) * 100);
}

export function formatMoney(yuan: number | string | undefined): string {
  return (Number(yuan) || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatCents(cents: number): string {
  return formatMoney(cents / 100);
}

export function courseForEntry(entry: Pick<CatalogueEntry, 'type' | 'courseId' | 'course' | 'id' | 'name'>): CatalogueEntry | undefined {
  return ENROLLMENT_CATALOGUE.find(
    (c) =>
      c.type === '课程' &&
      (entry.courseId
        ? c.id === entry.courseId
        : entry.type === '班级'
          ? c.name === entry.course
          : c.id === entry.id || c.name === entry.name),
  );
}

export function classesForCourse(item: Pick<CatalogueEntry, 'type' | 'courseId' | 'course' | 'id' | 'name'>): CatalogueEntry[] {
  const course = courseForEntry(item);
  if (!course) return [];
  return ENROLLMENT_CATALOGUE.filter((e) => e.type === '班级' && e.courseId === course.id);
}

export function pricingUnit(option: PriceSpecOption): number {
  return option.amountCents / 100 / option.quantity;
}

export function pricingOptionsForItem(item: Pick<CatalogueEntry, 'type' | 'courseId' | 'course' | 'id' | 'name'>): PriceSpecOption[] {
  const course = courseForEntry(item);
  if (!course?.periodHours) return [];
  return [
    {
      id: 'hour',
      kind: 'hour',
      name: '标准单价（按小时）',
      amountCents: toCents(course.price),
      quantity: course.periodHours,
      unit: '小时',
      hours: 1,
    },
    {
      id: 'period',
      kind: 'period',
      name: '按期购买',
      amountCents: toCents(course.price),
      quantity: 1,
      unit: '期',
      hours: course.periodHours,
    },
    ...(course.priceSpecs ?? []).map((spec) => ({
      id: spec.id,
      kind: 'spec' as const,
      name: spec.name,
      amountCents: spec.amountCents,
      quantity: spec.hours,
      unit: '小时',
      hours: spec.hours,
    })),
  ];
}

export function pricingSummary(item: Pick<EnrollmentCartItem, 'pricing' | 'packageName'>): string {
  const p = item.pricing;
  if (!p) return '';
  if (p.kind === 'package') return `套餐：${item.packageName ?? ''}`;
  if (p.kind === 'spec') return `${p.name} · ¥${formatCents(p.amountCents)} / ${p.quantity}小时`;
  if (p.kind === 'period') return `按期购买 · ${p.hours ?? 0}小时/期`;
  return '按小时购买';
}

export function calcBaseCents(item: Pick<EnrollmentCartItem, 'qty' | 'price' | 'pricing'>): number {
  const q = Number(item.qty);
  const p = item.pricing;
  if (!p) return Math.round(toCents(item.price) * q);
  if (!Number.isFinite(q) || !p.quantity) return 0;
  if (Number.isSafeInteger(q) && Number.isSafeInteger(p.amountCents) && Number.isSafeInteger(p.quantity)) {
    const n = BigInt(p.amountCents) * BigInt(q);
    const d = BigInt(p.quantity);
    return Number((n + d / 2n) / d);
  }
  return Math.round((p.amountCents * q) / p.quantity);
}

export function calcDiscountCents(baseCents: number, discount?: ItemDiscount): number {
  if (!discount) return baseCents;
  if (discount.mode === 'rate') return Math.round((baseCents * Number(discount.value)) / 100);
  if (discount.mode === 'cut') return Math.max(0, baseCents - toCents(discount.value));
  if (discount.mode === 'amount') return toCents(discount.value);
  return baseCents;
}

export function calcItemCents(item: EnrollmentCartItem): number {
  return calcDiscountCents(calcBaseCents(item), item.discount);
}

export function giftUnit(item: Pick<EnrollmentCartItem, 'unit'>): string {
  if (item.unit === '次') return '次';
  if (item.unit === '课时') return '课时';
  return '小时';
}

export function discountLabel(discount?: ItemDiscount): string {
  if (!discount || discount.mode === 'none') return '不使用优惠';
  const giftText = Number(discount.gift) ? ` · 赠送${discount.gift}` : '';
  if (discount.mode === 'rate') return `${Number(discount.value) / 10}折${giftText}`;
  if (discount.mode === 'cut') return `直减 ¥${formatMoney(discount.value)}${giftText}`;
  return `购买金额 ¥${formatMoney(discount.value)}`;
}

export function validityLabel(item: Pick<EnrollmentCartItem, 'validity'>): string {
  const v = item.validity;
  if (!v || v.mode === 'none') return '不限';
  if (v.mode === 'date') return v.date || '不限';
  const modeLabel = VALIDITY_MODES.find((m) => m.mode === v.mode)?.label ?? '从收费当日起';
  return `${modeLabel} ${v.days ?? 0} 天内有效`;
}

export function couponFixturesForStudent(student: EnrollmentStudent | null): CouponFixture[] {
  if (!student || !['u1', 'u2'].includes(student.id)) return [];
  const today = todayDateString();
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() + 180);
  const end = d.toISOString().slice(0, 10);
  return [
    { id: 'rate80', kind: 'rate', name: '秋季续费8折券', rate: 80, threshold: 0, start: today, end },
    { id: 'cut200', kind: 'cut', name: '报名满减礼券', amount: 200, threshold: 2000, start: today, end },
    { id: 'cut100', kind: 'cut', name: '成长课程优惠券', amount: 100, threshold: 1000, start: today, end },
  ];
}

export function isCouponEligible(coupon: CouponFixture, discountedCents: number): boolean {
  const today = todayDateString();
  return discountedCents >= toCents(coupon.threshold) && today >= coupon.start && today <= coupon.end;
}

export function calcCouponDeduction(coupon: CouponFixture | undefined, discountedCents: number): number {
  if (!coupon || !isCouponEligible(coupon, discountedCents)) return 0;
  if (coupon.kind === 'rate') return Math.round((discountedCents * (100 - (coupon.rate ?? 100))) / 100);
  return Math.min(discountedCents, toCents(coupon.amount ?? 0));
}

export function pointsAvailableCents(student: EnrollmentStudent | null): number {
  return Math.floor((Math.max(0, Number(student?.points) || 0) / 100) * 100);
}

export function calcOrderTotals(params: {
  walletMode: boolean;
  depositAmount: string;
  items: EnrollmentCartItem[];
  orderDiscount: ItemDiscount;
  student: EnrollmentStudent | null;
  couponId: string;
  pointsEnabled: boolean;
  roundingEnabled: boolean;
}): OrderTotals {
  const base = params.walletMode
    ? toCents(params.depositAmount)
    : params.items.reduce((sum, item) => sum + calcItemCents(item), 0);
  const discounted = params.walletMode ? base : calcDiscountCents(base, params.orderDiscount);
  const selectedCoupon = couponFixturesForStudent(params.student).find((c) => c.id === params.couponId);
  const coupon = !params.walletMode && params.couponId ? calcCouponDeduction(selectedCoupon, discounted) : 0;
  const points =
    !params.walletMode && params.pointsEnabled
      ? Math.min(pointsAvailableCents(params.student), Math.max(0, discounted - coupon))
      : 0;
  const beforeRound = Math.max(0, discounted - coupon - points);
  const rounding = params.roundingEnabled ? beforeRound % 100 : 0;
  return { base, discounted, coupon, points, beforeRound, rounding, total: beforeRound - rounding };
}

export function validateItemOffer(item: EnrollmentCartItem, discount: ItemDiscount = item.discount): string {
  if (item.packageLocked && item.packageLock) {
    const lock = item.packageLock;
    if (
      Number(item.qty) !== lock.qty ||
      calcBaseCents(item) !== lock.amountCents ||
      item.unit !== lock.unit ||
      discount.mode !== 'none' ||
      Number(item.gift || 0) !== 0 ||
      (item.ticket && item.ticket !== '不使用')
    ) {
      return '套餐明细的价格、数量和单项优惠不可单独修改。';
    }
  }
  const base = calcBaseCents(item);
  if (!Number.isInteger(Number(item.qty)) || Number(item.qty) < 1) return '购买数量须为大于0的整数。';
  if (discount.mode !== 'none' && (!Number.isFinite(Number(discount.value)) || Number(discount.value) < 0)) {
    return '请输入有效的非负优惠数值。';
  }
  if (discount.mode === 'rate' && Number(discount.value) > 100) return '折扣应在0至10折之间。';
  if ((discount.mode === 'cut' || discount.mode === 'amount') && toCents(discount.value) > base) {
    return '优惠或购买金额不能超过项目原金额。';
  }
  if (!Number.isFinite(Number(item.gift || 0)) || Number(item.gift || 0) < 0) return '赠送数量不能小于0。';
  if (['课程', '班级'].includes(item.type) && item.className && !classesForCourse(item).some((c) => c.name === item.className)) {
    return '上课班级须属于当前收费课程，请重新选择。';
  }
  return '';
}

export function buildCartItemFromEntry(entry: CatalogueEntry, idNum: number, overrides?: Partial<EnrollmentCartItem>): EnrollmentCartItem {
  const course = courseForEntry(entry);
  const isClass = entry.type === '班级';
  const baseCourse = isClass && course ? course : entry;
  const item: EnrollmentCartItem = {
    id: `item-${idNum}`,
    catalogueId: entry.id,
    type: isClass ? '课程' : entry.type,
    name: baseCourse.name,
    price: baseCourse.price,
    unit: baseCourse.unit,
    qty: 1,
    gift: 0,
    chargeType: '其他',
    className: isClass ? entry.name : '',
    joinDate: isClass ? todayDateString() : '',
    validity: { mode: 'none' },
    ticket: '不使用',
    received: false,
    discount: { mode: 'none', value: 0, gift: 0 },
    courseId: course?.id ?? entry.courseId,
    detail: baseCourse.detail ?? entry.detail,
    pricing: baseCourse.pricing ? { ...baseCourse.pricing } : undefined,
    ...overrides,
  };
  return item;
}

export function buildPackageItems(pkg: CatalogueEntry, startId: number): EnrollmentCartItem[] {
  const groupId = `package-${startId}`;
  return (pkg.components ?? []).map((comp, idx) => {
    const source = ENROLLMENT_CATALOGUE.find((e) => e.id === comp.id) ?? ENROLLMENT_CATALOGUE[0];
    const qty = comp.qty ?? 1;
    const amountCents = comp.amountCents ?? toCents(source.price) * qty;
    const item = buildCartItemFromEntry(source, startId + idx + 1, {
      qty,
      packageId: pkg.id,
      packageName: pkg.name,
      packageGroupId: groupId,
      packageLocked: true,
      packageLock: { qty, amountCents, unit: source.unit },
      pricing: {
        id: `package-${pkg.id}`,
        kind: 'package',
        name: pkg.name,
        amountCents,
        quantity: qty,
        unit: source.unit,
      },
      price: amountCents / 100 / qty,
    });
    return item;
  });
}

export function buildTemplateItems(tpl: CatalogueEntry, startId: number): EnrollmentCartItem[] {
  return (tpl.components ?? []).map((comp, idx) => {
    const source = ENROLLMENT_CATALOGUE.find((e) => e.id === comp.id) ?? ENROLLMENT_CATALOGUE[0];
    const item = buildCartItemFromEntry(source, startId + idx + 1, {
      qty: comp.qty ?? 1,
      gift: comp.gift ?? 0,
      discount: comp.discount ? { ...comp.discount } : { mode: 'none', value: 0, gift: comp.gift ?? 0 },
      templateId: tpl.id,
      templateName: tpl.name,
    });
    if (comp.pricingId) {
      const opt = pricingOptionsForItem(item).find((p) => p.id === comp.pricingId);
      if (opt) {
        item.pricing = { ...opt };
        item.price = pricingUnit(opt);
        item.unit = opt.unit;
        item.qty = opt.kind === 'spec' ? opt.quantity : 1;
      }
    }
    if (comp.classId) {
      const cls = ENROLLMENT_CATALOGUE.find((c) => c.id === comp.classId && c.courseId === item.courseId);
      if (cls) {
        item.className = cls.name;
        item.joinDate = todayDateString();
      }
    }
    return item;
  });
}

export function calcAllocationStatus(values: Array<number | string | undefined>, mode: 'ratio' | 'amount', totalCents: number) {
  const assigned = values.reduce<number>(
    (sum, v) => sum + (mode === 'ratio' ? Math.round((Number(v) || 0) * 100) : toCents(v)),
    0,
  );
  const limit = mode === 'ratio' ? 10000 : totalCents;
  const delta = limit - assigned;
  const fmt = (n: number) => (mode === 'ratio' ? `${(n / 100).toFixed(2)}%` : `¥${formatCents(n)}`);
  return {
    assigned,
    over: delta < 0,
    text: delta < 0 ? `超过${fmt(-delta)}` : delta > 0 ? `还剩${fmt(delta)}` : '已分配完成',
    summary: `已分配 ${fmt(assigned)} · ${delta < 0 ? `超过${fmt(-delta)}` : delta > 0 ? `还剩${fmt(delta)}` : '分配完成'}`,
  };
}

export function weightedReceipt(total: number, weights: number[], caps: number[] = weights.map(() => total)): number[] {
  const out = weights.map(() => 0);
  let rest = Math.max(0, Math.min(Math.round(total), caps.reduce((n, v) => n + v, 0)));
  let active = weights.map((_, i) => i).filter((i) => caps[i] > 0);
  while (rest > 0 && active.length) {
    const useOriginal = active.some((i) => weights[i] > 0);
    const w = (i: number) => BigInt(Math.max(0, Math.round(useOriginal ? weights[i] : caps[i] - out[i])));
    const den = active.reduce((n, i) => n + w(i), 0n);
    if (!den) break;
    const capped = active.filter((i) => BigInt(rest) * w(i) >= BigInt(caps[i] - out[i]) * den);
    if (capped.length) {
      for (const i of capped) {
        const n = caps[i] - out[i];
        out[i] += n;
        rest -= n;
      }
      active = active.filter((i) => !capped.includes(i));
      continue;
    }
    const parts = active.map((i) => {
      const num = BigInt(rest) * w(i);
      return { i, n: Number(num / den), r: num % den };
    });
    let used = 0;
    for (const p of parts) {
      out[p.i] += p.n;
      used += p.n;
    }
    let cents = rest - used;
    parts.sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
    for (const p of parts) {
      if (cents <= 0) break;
      if (out[p.i] < caps[p.i]) {
        out[p.i] += 1;
        cents -= 1;
      }
    }
    rest = cents;
    if (!rest) break;
  }
  return out;
}

export function calcProjectLedger(order: EnrollmentOrder): ProjectLedgerRow[] {
  if (order.projectReceivables) return order.projectReceivables;
  const items = order.items;
  const raw = items.map((x) => Math.max(0, calcItemCents(x)));
  let due = [...raw];
  const whole = Math.max(0, (order.totals.base ?? raw.reduce((n, v) => n + v, 0)) - (order.totals.discounted ?? raw.reduce((n, v) => n + v, 0)));
  const eligible = items
    .map((x, i) => (!order.allocationIds?.length || order.allocationIds.includes(x.id) ? i : -1))
    .filter((i) => i >= 0);
  const take = (amount: number, indices: number[]) => {
    const shares = weightedReceipt(
      amount,
      indices.map((i) => due[i]),
      indices.map((i) => due[i]),
    );
    shares.forEach((v, j) => {
      due[indices[j]] -= v;
    });
    return shares.reduce((n, v) => n + v, 0);
  };
  const removed = take(whole, eligible);
  if (removed < whole) take(whole - removed, items.map((_, i) => i));
  const delta = due.reduce((n, v) => n + v, 0) - order.total;
  if (delta > 0) take(delta, items.map((_, i) => i));
  else if (delta < 0) {
    const add = weightedReceipt(-delta, raw);
    due = due.map((n, i) => n + add[i]);
  }
  const oldPaid = weightedReceipt(order.paid || 0, due, due);
  return items.map((x, i) => ({
    id: x.id,
    name: x.name,
    type: x.type,
    due: due[i],
    paid: oldPaid[i],
  }));
}

export function calcReceiptSplitDefault(order: EnrollmentOrder, amountCents: number): number[] {
  const rows = calcProjectLedger(order);
  const caps = rows.map((r) => Math.max(0, r.due - r.paid));
  return weightedReceipt(
    amountCents,
    rows.map((r) => r.due),
    caps,
  );
}

export function validateReceiptSplit(order: EnrollmentOrder, values: number[], amountCents: number): string {
  const rows = calcProjectLedger(order);
  if (values.some((n, i) => !Number.isSafeInteger(n) || n < 0 || n > rows[i].due - rows[i].paid)) {
    return '项目分摊金额须为非负数，且不能超过该项目的剩余欠交。';
  }
  const sum = values.reduce((n, v) => n + v, 0);
  if (sum !== amountCents) {
    return `分摊合计须等于本次交费金额，${sum < amountCents ? `还需分配 ¥${formatCents(amountCents - sum)}` : `超出 ¥${formatCents(sum - amountCents)}`}。`;
  }
  return '';
}

export function validateNextPaymentDate(value: string): boolean {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < tomorrowDateString()) return false;
  const d = new Date(`${value}T12:00:00`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function avatarToneClass(name: string): string {
  const tones = ['tone-orange', 'tone-teal', 'tone-blue', 'tone-pink', 'tone-purple'];
  const code = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return tones[code % tones.length];
}
