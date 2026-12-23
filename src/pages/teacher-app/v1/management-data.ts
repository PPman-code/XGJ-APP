import { mockStudentPortraits } from '../../../mocks/student-avatars';
import { demoStudentProfileFields } from '../../../mocks/student-profile-fields';
import { createSeedStudents, type EnrollmentStudent } from './enrollment/enrollment-model';

export type ManagementClassType = '周末班' | '周中班' | '晚间班';
export type ManagementCourseType = '集体班' | '一对一' | '一对多' | '按天计费';
export type ManagementClassKind = '普通' | '补课' | '试听';

export const MANAGEMENT_TODAY = '2026-12-18';
export const MANAGEMENT_CLASS_TYPES: readonly ManagementClassType[] = ['周末班', '周中班', '晚间班'];
export const MANAGEMENT_COURSE_TYPES: readonly ManagementCourseType[] = ['集体班', '一对一', '一对多', '按天计费'];
export const MANAGEMENT_CLASS_KINDS: readonly ManagementClassKind[] = ['普通', '补课', '试听'];
export const MANAGEMENT_CAMPUSES = ['城东校区', '城西校区', '城北校区'] as const;

export type StudentAttentionType = 'followUp' | 'arrears' | 'profile' | 'unassigned' | 'makeup' | 'birthday';

export const STUDENT_ATTENTION_ORDER: readonly StudentAttentionType[] = ['followUp', 'arrears', 'profile', 'unassigned', 'makeup', 'birthday'];

export const STUDENT_ATTENTION_META: Record<StudentAttentionType, { label: string; description: string; actionLabel: string }> = {
  followUp: { label: '待沟通', description: '今天需要联系或完成沟通', actionLabel: '标记已沟通' },
  arrears: { label: '欠费', description: '当前存在欠费，建议尽快处理', actionLabel: '去收款' },
  profile: { label: '资料待完善', description: '资料尚未补充完整', actionLabel: '完善资料' },
  unassigned: { label: '待分班', description: '已报名但尚未完成分班', actionLabel: '去分班' },
  makeup: { label: '待补课', description: '近期需要安排补课', actionLabel: '安排补课' },
  birthday: { label: '生日', description: '近期即将过生日的学员', actionLabel: '送祝福' },
};

export const STUDENT_DISPLAY_FIELD_OPTIONS = [
  { key: 'tuition', label: '剩余学费', description: '当前剩余学费金额' },
  { key: 'wallet', label: '电子钱包', description: '电子钱包中的余额' },
  { key: 'quantity', label: '剩余课时', description: '尚未消耗的课时数量' },
  { key: 'arrears', label: '欠费金额', description: '当前欠费或欠交金额' },
  { key: 'expiry', label: '有效期至', description: '课程或费用有效期' },
  { key: 'status', label: '学员状态', description: '在读、试听、休学或退学状态' },
  { key: 'className', label: '所在班级', description: '学员当前主要班级' },
] as const;

export type StudentDisplayFieldKey = typeof STUDENT_DISPLAY_FIELD_OPTIONS[number]['key'];

export const defaultStudentDisplayFields: readonly StudentDisplayFieldKey[] = ['tuition', 'wallet'];

export const myStudentIds: ReadonlySet<string> = new Set(['u1', 'u2', 'u3', 'u4', 'u5', 'u7', 'u9', 'u10', 'u11', 'u12', 'u13', 'u14', 'u15', 'u18', 'u19', 'u20']);
export const makeupStudentIds: ReadonlySet<string> = new Set(['u6', 'u7', 'u8', 'u10', 'u18']);
export const birthdayStudentIds: ReadonlySet<string> = new Set(['u1', 'u8', 'u12', 'u13', 'u20']);
const profileIncompleteIds: ReadonlySet<string> = new Set(['u5', 'u7', 'u9', 'u16']);

export interface ManagementStudent extends EnrollmentStudent {
  gender: '男' | '女';
  tuition: number;
  remainingLessons: number;
  coupons: number;
  joinedAt: string;
  expiry: string;
  lastContact: string;
  nextFollowUp: string;
  profileIncomplete: boolean;
  note: string;
  mine: boolean;
  tags: readonly string[];
}

export interface ManagementClass {
  id: string;
  name: string;
  scheduleTitle: string;
  type: ManagementClassType;
  courseType: ManagementCourseType;
  classKind: ManagementClassKind;
  mine: boolean;
  campus: string;
  room: string;
  teachers: readonly string[];
  headteacher: string;
  assistant: string;
  course: string;
  availableCourses: readonly string[];
  tags: string;
  time: string;
  capacity: number;
  plannedLessons: number;
  scheduledLessons: number;
  memberIds: readonly string[];
  startDate: string;
  endDate: string;
  validity: number;
  graduated: boolean;
  note: string;
}

export interface ManagementData {
  students: ManagementStudent[];
  classes: ManagementClass[];
}

const tuitionValues = [6020, 8600, 0, 3280, 0, 4620, 0, -1290, 420, 4180, 3840, 0, 5260, 2960, 1680, 3280, 0, 5720, 0, -860];
const lessonValues = [48, 40, 0, 32, 0, 20, 0, -3, 1, 10, 9, 0, 12, 7, 4, 8, 0, 13, 0, -0.5];
const couponValues = [3, 2, 0, 1, 0, 1, 0, 0, 0, 2, 1, 0, 2, 1, 1, 1, 0, 0, 0, 0];
const arrearsValues = [0, 0, 0, 0, 1280, 0, 0, 680, 1280, 0, 0, 0, 0, 0, 0, 0, 0, 680, 0, 0];
const expiryValues = ['不限', '不限', '2027-08-31', '体验课', '2027-08-31', '2027-06-30', '体验课', '2027-03-31', '2027-06-30', '2027-09-30', '2027-08-31', '2027-01-31', '2027-07-31', '2027-05-31', '2027-04-30', '体验课', '2027-10-31', '2027-02-28', '2027-06-30', '2027-11-30'];
const lastContactValues = ['2026-12-09', '2026-12-08', '2026-12-06', '2026-12-07', '2026-12-04', '2026-11-28', '2026-12-08', '2026-11-25', '2026-12-08', '2026-12-12', '2026-12-11', '2026-12-05', '2026-12-10', '2026-12-09', '2026-12-07', '2026-12-13', '2026-12-12', '2026-12-04', '2026-12-03', '2026-12-11'];
const nextFollowUpValues = ['2026-12-10', '2026-12-10', '2026-12-09', '2026-12-10', '', '2026-12-12', '2026-12-11', '', '2026-12-10', '2026-12-19', '2026-12-22', '2026-12-10', '2026-12-20', '2026-12-22', '', '2026-12-19', '', '2026-12-10', '2026-12-20', ''];
const noteValues = [
  '已与家长沟通近期学习表现，建议继续保持练习。',
  '家长关注下期课程安排，计划下周确认续费。',
  '家长希望了解下期课程安排，已约定后续沟通时间。',
  '已参加试听，家长对班次时间仍有顾虑。',
  '本阶段作品进步明显，家长近期暂无额外问题。',
  '因学校课程冲突暂停，计划下月恢复。',
  '正在比较周末班时间，待确认试听。',
  '家庭出行暂停课程，剩余课时待后续安排。',
  '家长希望下阶段重新安排合适班次。',
  '课堂表现稳定，近期作品完成度较高。',
  '家长希望增加课后练习建议。',
  '需要确认下周是否调整上课时间。',
  '近期课堂专注度明显提升。',
  '家长关注课程进度和作品集整理。',
  '动手能力较强，可以尝试进阶课程。',
  '已试听，待家长确认报名班次。',
  '基础训练扎实，继续保持。',
  '家长需要了解下一阶段续费安排。',
  '待沟通近期学习状态与课程调整。',
  '课堂表现积极，作品完成度稳定。',
];

function createManagementStudents(): ManagementStudent[] {
  return createSeedStudents().map((student, index) => {
    const profile = demoStudentProfileFields[student.name];
    const gender = index < mockStudentPortraits.length
      ? (mockStudentPortraits[index].gender === 'female' ? '女' : '男')
      : (index % 2 === 0 ? '男' : '女');
    const tags = [profile?.category, ...(profile?.labels ?? [])].filter((tag): tag is string => Boolean(tag));
    return {
      ...student,
      gender,
      tuition: tuitionValues[index] ?? 0,
      remainingLessons: lessonValues[index] ?? 0,
      coupons: couponValues[index] ?? 0,
      arrears: arrearsValues[index] ?? 0,
      joinedAt: `2026-09-${String((index % 20) + 1).padStart(2, '0')}`,
      expiry: expiryValues[index] ?? '不限',
      lastContact: lastContactValues[index] ?? MANAGEMENT_TODAY,
      nextFollowUp: nextFollowUpValues[index] ?? '',
      profileIncomplete: profileIncompleteIds.has(student.id),
      note: noteValues[index] ?? '暂无补充说明。',
      mine: myStudentIds.has(student.id),
      tags,
    };
  });
}

const managementClasses: readonly ManagementClass[] = [
  {
    id: 'cl-water-a',
    name: '少儿水彩 · A 班',
    scheduleTitle: '少儿水彩 · A 班',
    type: '周末班',
    courseType: '集体班',
    classKind: '普通',
    mine: true,
    campus: '城东校区',
    room: '教室 01',
    teachers: ['李老师', '王老师'],
    headteacher: '李老师',
    assistant: '王老师',
    course: '少儿水彩',
    availableCourses: ['少儿水彩', '水彩进阶'],
    tags: '周末班、基础班',
    time: '周六 09:00–10:30',
    capacity: 12,
    plannedLessons: 32,
    scheduledLessons: 24,
    memberIds: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8'],
    startDate: '2026-09-01',
    endDate: '',
    validity: 30,
    graduated: false,
    note: '以色彩感知和水彩技法为主。',
  },
  {
    id: 'cl-writing-b',
    name: '阅读写作 · B 班',
    scheduleTitle: '阅读写作 · 青少年阅读理解与创意写作专项提升强化 B 班',
    type: '周末班',
    courseType: '一对多',
    classKind: '普通',
    mine: true,
    campus: '城东校区',
    room: '教室 02',
    teachers: ['周老师', '李老师'],
    headteacher: '周老师',
    assistant: '李老师',
    course: '阅读写作',
    availableCourses: ['阅读写作', '语文课'],
    tags: '周末班',
    time: '周六 10:40–12:10',
    capacity: 16,
    plannedLessons: 32,
    scheduledLessons: 20,
    memberIds: ['u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12', 'u13', 'u14', 'u15', 'u16'],
    startDate: '2026-09-03',
    endDate: '',
    validity: 30,
    graduated: false,
    note: '阅读理解和创意写作同步训练。',
  },
  {
    id: 'cl-sketch-c',
    name: '素描基础 · C 班',
    scheduleTitle: '素描基础 · C 班',
    type: '周中班',
    courseType: '一对一',
    classKind: '普通',
    mine: true,
    campus: '城东校区',
    room: '教室 03',
    teachers: ['王老师'],
    headteacher: '王老师',
    assistant: '—',
    course: '素描基础',
    availableCourses: ['素描基础', '漫画创作'],
    tags: '周中班、进阶班',
    time: '周三 18:30–20:00',
    capacity: 10,
    plannedLessons: 30,
    scheduledLessons: 22,
    memberIds: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u17', 'u18'],
    startDate: '2026-09-02',
    endDate: '2027-01-27',
    validity: 30,
    graduated: false,
    note: '基础造型与明暗关系训练。',
  },
  {
    id: 'cl-craft-a',
    name: '创意手工 · A 班',
    scheduleTitle: '创意手工 · A 班',
    type: '周中班',
    courseType: '集体班',
    classKind: '普通',
    mine: true,
    campus: '城西校区',
    room: '教室 04',
    teachers: ['李老师', '周老师'],
    headteacher: '李老师',
    assistant: '周老师',
    course: '创意手工',
    availableCourses: ['创意手工', '综合绘画'],
    tags: '周中班、基础班',
    time: '周三 18:30–20:00',
    capacity: 10,
    plannedLessons: 32,
    scheduledLessons: 18,
    memberIds: ['u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12'],
    startDate: '2026-09-05',
    endDate: '',
    validity: 30,
    graduated: false,
    note: '注重动手能力和材料探索。',
  },
  {
    id: 'cl-sketch-b',
    name: '素描基础班',
    scheduleTitle: '素描基础 · C 班',
    type: '周末班',
    courseType: '一对多',
    classKind: '补课',
    mine: false,
    campus: '城西校区',
    room: '素描教室 05',
    teachers: ['周老师'],
    headteacher: '周老师',
    assistant: '—',
    course: '素描基础',
    availableCourses: ['素描基础'],
    tags: '周末班、基础班',
    time: '周日 09:30–11:00',
    capacity: 16,
    plannedLessons: 32,
    scheduledLessons: 20,
    memberIds: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12'],
    startDate: '2026-09-06',
    endDate: '',
    validity: 30,
    graduated: false,
    note: '训练透视、结构与明暗关系。',
  },
  {
    id: 'cl-comic-a',
    name: '漫画创作班',
    scheduleTitle: '漫画创作 · A 班',
    type: '晚间班',
    courseType: '集体班',
    classKind: '普通',
    mine: false,
    campus: '城东校区',
    room: '漫画教室 06',
    teachers: ['陈老师', '王老师'],
    headteacher: '陈老师',
    assistant: '王老师',
    course: '漫画创作',
    availableCourses: ['漫画创作', '创意美术'],
    tags: '晚间班、进阶班',
    time: '周四 18:30–20:00',
    capacity: 18,
    plannedLessons: 32,
    scheduledLessons: 24,
    memberIds: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12', 'u13', 'u14', 'u15'],
    startDate: '2026-09-03',
    endDate: '',
    validity: 30,
    graduated: false,
    note: '侧重角色设定、分镜与故事表达。',
  },
  {
    id: 'cl-piano-b',
    name: '钢琴启蒙 · B 班',
    scheduleTitle: '钢琴启蒙 · B 班',
    type: '周末班',
    courseType: '一对一',
    classKind: '试听',
    mine: true,
    campus: '城东校区',
    room: '教室 05',
    teachers: ['陈老师'],
    headteacher: '陈老师',
    assistant: '—',
    course: '钢琴启蒙',
    availableCourses: ['钢琴启蒙', '音乐素养'],
    tags: '周末班、体验班',
    time: '周六 10:45–12:15',
    capacity: 8,
    plannedLessons: 24,
    scheduledLessons: 10,
    memberIds: ['u7', 'u8', 'u9', 'u10', 'u11', 'u12'],
    startDate: '2026-09-12',
    endDate: '',
    validity: 30,
    graduated: false,
    note: '以识谱、节奏和基础指法练习为主。',
  },
  {
    id: 'cl-comic-b',
    name: '漫画创作 · B 班',
    scheduleTitle: '漫画创作 · B 班',
    type: '周中班',
    courseType: '按天计费',
    classKind: '普通',
    mine: false,
    campus: '城西校区',
    room: '漫画教室 06',
    teachers: ['王老师'],
    headteacher: '王老师',
    assistant: '陈老师',
    course: '漫画创作',
    availableCourses: ['漫画创作', '创意美术'],
    tags: '周中班、基础班',
    time: '周二 18:30–20:00',
    capacity: 12,
    plannedLessons: 32,
    scheduledLessons: 16,
    memberIds: ['u13', 'u14', 'u15', 'u16', 'u17', 'u18', 'u19', 'u20'],
    startDate: '2026-09-08',
    endDate: '',
    validity: 30,
    graduated: false,
    note: '学习人物造型、场景构图与短篇故事创作。',
  },
];

export function createManagementData(): ManagementData {
  return {
    students: createManagementStudents(),
    classes: managementClasses.map(item => ({
      ...item,
      teachers: [...item.teachers],
      availableCourses: [...item.availableCourses],
      memberIds: [...item.memberIds],
    })),
  };
}

export function formatManagementMoney(value: number) {
  const amount = Math.abs(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${value < 0 ? '-¥' : '¥'}${amount}`;
}

export function formatLessonCount(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function formatManagementNumber(value: number) {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

export function isStudentFollowUpDue(student: ManagementStudent, today = MANAGEMENT_TODAY) {
  return Boolean(student.nextFollowUp && student.nextFollowUp <= today);
}

export function getStudentAttentionTypes(student: ManagementStudent, assignedStudentIds: ReadonlySet<string>, today = MANAGEMENT_TODAY): StudentAttentionType[] {
  return [
    isStudentFollowUpDue(student, today) && 'followUp',
    student.arrears > 0 && 'arrears',
    student.profileIncomplete && 'profile',
    !assignedStudentIds.has(student.id) && 'unassigned',
    makeupStudentIds.has(student.id) && 'makeup',
    birthdayStudentIds.has(student.id) && 'birthday',
  ].filter((type): type is StudentAttentionType => Boolean(type));
}

export function getScopedStudents(data: ManagementData, scope: 'mine' | 'all') {
  return scope === 'all' ? data.students : data.students.filter(student => student.mine);
}

export function getScopedClasses(data: ManagementData, scope: 'mine' | 'all') {
  return scope === 'all' ? data.classes : data.classes.filter(classItem => classItem.mine);
}

export function getAssignedStudentIds(data: ManagementData) {
  return new Set(data.classes.flatMap(classItem => classItem.memberIds));
}

export function getPrimaryClassName(data: ManagementData, studentId: string) {
  return data.classes.find(classItem => classItem.memberIds.includes(studentId))?.name ?? '未分班';
}

export function formatMonthDay(value: string) {
  return value ? value.slice(5).replace('-', '/') : '';
}
