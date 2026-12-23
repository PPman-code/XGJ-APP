import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { DateRangePickerSheet } from '../../../components/ui/DateRangePickerSheet';
import { EmptyStateIllustration } from '../../../components/ui/EmptyStateIllustration';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { ListEnd } from '../../../components/ui/ListEnd';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { Search } from '../../../components/ui/Search';
import { SheetActions, SheetSelectionList } from '../../../components/ui/SheetContent';
import { Tabs } from '../../../components/ui/Tabs';
import { Tag, type TagTone } from '../../../components/ui/Tag';
import { useToast } from '../../../components/ui/useToast';
import { campusLabelById } from '../../../mocks/campuses';
import { formatDateRange, type DateRange } from '../../../lib/date-range';
import { AppPage } from './AppPage';
import {
  defaultStudentDisplayFields,
  formatLessonCount,
  formatManagementMoney,
  formatManagementNumber,
  formatMonthDay,
  getAssignedStudentIds,
  getPrimaryClassName,
  getScopedStudents,
  getStudentAttentionTypes,
  isStudentFollowUpDue,
  MANAGEMENT_TODAY,
  STUDENT_ATTENTION_META,
  STUDENT_ATTENTION_ORDER,
  STUDENT_DISPLAY_FIELD_OPTIONS,
  type ManagementData,
  type ManagementStudent,
  type StudentAttentionType,
  type StudentDisplayFieldKey,
} from './management-data';
import type { ManagementScope } from './management-shared';
import { sampleCourses } from './SchedulePage';
import { SlidePageStack } from './SlidePageStack';
import { StudentWechatBindingSheet } from './StudentWechatBindingSheet';

type StudentProfileTab = 'courses' | 'schedule' | 'communication' | 'review';
type StudentSort = 'asc' | 'desc';
type StatusFilter = 'all' | ManagementStudent['status'];
const ALL_COURSES_LEDGER_ID = '__all-courses__';
const courseUnitByName: Record<string, string> = {
  少儿水彩: '课时',
  阅读写作: '次',
  素描基础: '小时',
  创意手工: '次',
  漫画创作: '课时',
};
const ledgerUnitLabels: Record<string, string> = {
  课时: '课时',
  次: '次数',
  小时: '小时',
  人天: '人天',
  期: '期数',
  月: '月数',
};
type StudentCourseConsumptionType = '正常的课消' | '调整的课消' | '退费冲销' | '结转冲销' | '转班冲销';
const studentCourseConsumptionTypeOptions = [
  { value: 'all', label: '不限' },
  { value: '正常的课消', label: '正常的课消' },
  { value: '调整的课消', label: '调整的课消' },
  { value: '退费冲销', label: '退费冲销' },
  { value: '结转冲销', label: '结转冲销' },
  { value: '转班冲销', label: '转班冲销' },
];
type StudentProfileCourse = {
  id: string;
  level: string;
  name: string;
  campus: string;
  teacher: string;
  unit: string;
  remaining: number;
  remainingValue: number;
  classId?: string;
  expiry?: string;
  unassigned?: boolean;
};
type StudentCourseLedgerRecord = {
  id: string;
  date: string;
  start: string;
  end: string;
  courseName: string;
  className: string;
  teacher: string;
  campus: string;
  unit: string;
  type: StudentCourseConsumptionType;
  qty: number;
  amount: number;
  status: '' | '新调' | '冲销' | '已冲销';
  attendance: '出勤' | '缺勤';
  room: string;
  duration: number;
  remainingAfter: number;
  sequence: number;
};

const studentStatuses = ['在读', '试听', '休学', '退学'] as const;
const statusTones: Record<string, TagTone> = { 在读: 'brand', 试听: 'warning', 休学: 'info', 退学: 'neutral' };
const coursePhaseLabels = { upcoming: '未上课', finished: '已上课', canceled: '已取消' } as const;
const attentionIcons: Record<StudentAttentionType, IconName> = {
  followUp: 'message',
  arrears: 'attention-arrears',
  profile: 'drive-file',
  unassigned: 'user-group',
  makeup: 'calendar',
  birthday: 'gift',
};
const attentionPageTitles: Record<StudentAttentionType, string> = {
  followUp: '待沟通学员',
  arrears: '欠费学员',
  profile: '资料待完善',
  unassigned: '待分班学员',
  makeup: '待补课学员',
  birthday: '近期生日',
};
const displayFieldLabels: Record<StudentDisplayFieldKey, string> = {
  tuition: '剩余',
  wallet: '钱包',
  quantity: '课时',
  arrears: '欠费',
  expiry: '到期',
  status: '状态',
  className: '班级',
};

type StudentProfileInfoGroupId = 'basic' | 'contact' | 'admissions';
type StudentProfileInfoField = {
  label: string;
  value: string;
};
type StudentProfileInfoGroup = {
  id: StudentProfileInfoGroupId;
  title: string;
  fields: StudentProfileInfoField[];
};

function createStudentProfileInfoGroups(student: ManagementStudent, data: ManagementData): StudentProfileInfoGroup[] {
  const index = Math.max(0, data.students.findIndex(item => item.id === student.id));
  const classes = data.classes.filter(item => item.memberIds.includes(student.id));
  const campus = campusLabelById(student.campus);
  const code = student.code ?? student.id.toUpperCase();
  const account = (student.account ?? code.toLowerCase()).replace(/@.*$/, '');
  const manager = classes[0]?.headteacher ?? ['李老师', '张老师', '王老师', '赵老师'][index % 4] ?? '未分配';
  const category = student.tags[0] ?? '普通会员';
  const labels = student.tags.slice(1).join('、') || '未填写';
  const birthday = student.birthday
    ?? `${2016 - Math.floor(index / 12)}-${String(((index + 4) % 12) + 1).padStart(2, '0')}-${String(((index * 2 + 17) % 28) + 1).padStart(2, '0')}`;
  const school = student.school ?? ['城东实验小学', '育才小学', '新城外国语小学', '明德小学'][index % 4];
  const grade = ['四年级', '五年级', '三年级', '六年级', '二年级'][index % 5];
  const surname = student.name.slice(0, 1) || '学';
  const fatherName = `${surname}${['明远', '建国', '志强', '海峰'][index % 4]}`;
  const motherName = `${['李', '王', '张', '刘', '陈', '周'][index % 6]}${['静怡', '慧敏', '晓燕', '雅琴'][index % 4]}`;
  const motherPhone = `139${String(80000200 + index * 1731).padStart(8, '0')}`;
  const address = student.address
    ?? `${campus}${['梧桐路', '书香路', '育才路'][index % 3]}${18 + index}号`;
  const enrollSource = ['家长推荐', '线上咨询', '到店咨询', '活动报名'][index % 4];
  const referrer = enrollSource === '家长推荐' ? `王女士（${student.name}家长）` : '未填写';
  const enrolledClasses = classes.map(item => item.name).join('、') || '未分班';

  return [
    {
      id: 'basic',
      title: '基本信息',
      fields: [
        { label: '姓名', value: student.name },
        { label: '性别', value: student.gender },
        { label: '学员标签', value: labels },
        { label: '手机号码', value: student.phone },
        { label: '师生信账号', value: `${account}@test` },
        { label: '英文名', value: '未填写' },
        { label: '所属校区', value: campus },
        { label: '学管师', value: manager },
        { label: '学员类别', value: category },
        { label: '年级', value: grade },
        { label: '公立学校', value: school },
        { label: '身份证号', value: student.idNumber ?? `320102********${String(1021 + index).slice(-4)}` },
        { label: '出生日期', value: birthday },
        { label: '就读班级', value: enrolledClasses },
        { label: '卡号', value: `CARD-${code}` },
        { label: '报名日期', value: student.joinedAt },
        { label: 'QQ号', value: String(126482000 + index * 137) },
        { label: '邮箱', value: `${code.toLowerCase()}@example.com` },
        { label: '自定义字段1', value: '未填写' },
        { label: '自定义字段2', value: '未填写' },
        { label: '自定义字段3', value: '未填写' },
        { label: '自定义字段4', value: '未填写' },
        { label: '自定义字段5', value: '未填写' },
      ],
    },
    {
      id: 'contact',
      title: '联系信息',
      fields: [
        { label: '父亲姓名', value: fatherName },
        { label: '父亲电话', value: student.phone },
        { label: '父亲职业', value: ['工程师', '个体经营', '企业职员', '医生'][index % 4] },
        { label: '父亲身份证号', value: `320102********${String(2011 + index).slice(-4)}` },
        { label: '母亲姓名', value: motherName },
        { label: '母亲电话', value: motherPhone },
        { label: '母亲职业', value: ['教师', '设计师', '财务', '自由职业'][index % 4] },
        { label: '母亲身份证号', value: `320102********${String(3011 + index).slice(-4)}` },
        { label: '其他联系方式', value: index % 2 === 0 ? `外婆：137${String(60000200 + index * 1531).padStart(8, '0')}` : '未填写' },
        { label: '家庭地址', value: address },
      ],
    },
    {
      id: 'admissions',
      title: '招生及其他信息',
      fields: [
        { label: '招生来源', value: enrollSource },
        { label: '招生人员', value: manager },
        { label: '介绍人', value: referrer },
      ],
    },
  ];
}

function shiftManagementDate(offset: number) {
  const date = new Date(`${MANAGEMENT_TODAY}T12:00:00+08:00`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function formatCourseLedgerWeekday(date: string) {
  return ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][
    new Date(`${date}T12:00:00+08:00`).getUTCDay()
  ];
}

function formatCourseLedgerTime(record: StudentCourseLedgerRecord, fullDate = false) {
  const time = `${record.start}–${record.end}`;
  return fullDate ? `${record.date} ${time}` : time;
}

function formatCourseLedgerDay(date: string) {
  return `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日 ${formatCourseLedgerWeekday(date)}`;
}

function formatCompactLedgerDate(date: string) {
  return date.startsWith(`${MANAGEMENT_TODAY.slice(0, 4)}-`)
    ? `${date.slice(5, 7)}/${date.slice(8, 10)}`
    : date.replaceAll('-', '/');
}

function formatCompactLedgerRange(startDate: string, endDate: string) {
  if (!startDate && !endDate) return '全部';
  if (startDate && endDate) return `${formatCompactLedgerDate(startDate)}–${formatCompactLedgerDate(endDate)}`;
  return startDate ? `${formatCompactLedgerDate(startDate)} 起` : `至 ${formatCompactLedgerDate(endDate)}`;
}

function buildStudentCourseLedger(course: StudentProfileCourse, index: number) {
  const price = course.remaining > 0
    ? course.remainingValue / course.remaining
    : [430, 150, 120, 180, 100][index % 5] ?? 100;
  const expired = index === 2 ? 2 : index === 3 ? 1 : 0;
  const remaining = course.remaining;
  const bought = Math.max(24, remaining + 16 + expired);
  const used = bought - expired - remaining;
  const quantities = [1, 1.5, 2, 1, 2.5, 2, 2, used - 12];
  const slots = [
    { offset: 2, start: '18:00', end: '19:00', duration: 1 },
    { offset: 2, start: '19:10', end: '20:10', duration: 1 },
    { offset: 6, start: '18:00', end: '19:00', duration: 1 },
    { offset: 12, start: '10:00', end: '11:30', duration: 1.5 },
    { offset: 18, start: '18:00', end: '19:00', duration: 1 },
    { offset: 25, start: '10:00', end: '11:30', duration: 1.5 },
    { offset: 34, start: '18:00', end: '19:00', duration: 1 },
    { offset: 60, start: '10:00', end: '11:30', duration: 1.5 },
  ];
  const records: StudentCourseLedgerRecord[] = slots
    .map((slot, recordIndex) => {
      const quantity = quantities[recordIndex] ?? 0;
      const qty = -quantity;
      return {
        id: `${course.id}-${recordIndex}`,
        date: shiftManagementDate(-slot.offset),
        start: slot.start,
        end: slot.end,
        courseName: course.name,
        className: course.name,
        teacher: course.teacher,
        campus: course.campus,
        unit: course.unit,
        type: '正常的课消' as const,
        qty,
        amount: Math.round(qty * price * 100) / 100,
        status: '' as const,
        attendance: recordIndex === 0 || recordIndex === 4 ? '缺勤' as const : '出勤' as const,
        room: ['美术教室', '综合教室', '创客教室', '语言教室', '舞蹈教室'][index % 5] ?? '综合教室',
        duration: slot.duration,
        remainingAfter: 0,
        sequence: recordIndex,
      };
    })
    .filter(record => record.qty < 0);
  const reversed = records[2];
  if (reversed) {
    const reversalType = (['退费冲销', '结转冲销', '转班冲销'] as const)[index % 3];
    records[2] = { ...reversed, status: '已冲销' };
    records.push(
      { ...reversed, id: `${reversed.id}-reverse`, type: reversalType, status: '冲销', qty: -reversed.qty, amount: -reversed.amount, sequence: 100 },
      { ...reversed, id: `${reversed.id}-adjust`, type: '调整的课消', status: '新调', sequence: 101 },
    );
  }
  const chronological = [...records].sort((a, b) => a.date.localeCompare(b.date) || a.sequence - b.sequence);
  let remainingAfter = bought - expired;
  for (const record of chronological) {
    remainingAfter += record.qty;
    record.remainingAfter = remainingAfter;
  }
  return {
    bought,
    used,
    expired,
    remaining,
    unit: course.unit,
    validUntil: course.expiry ?? '不限',
    records: chronological,
  };
}

function buildStudentAllCoursesLedger(courses: readonly StudentProfileCourse[]) {
  const courseTotals = courses.map((course, index) => ({
    course,
    ...buildStudentCourseLedger(course, index),
  }));
  return {
    courseTotals,
    records: courseTotals.flatMap(ledger => ledger.records),
  };
}

function displayFieldValue(student: ManagementStudent, key: StudentDisplayFieldKey, data: ManagementData) {
  switch (key) {
    case 'tuition':
      return { value: formatManagementMoney(student.tuition), negative: student.tuition < 0 };
    case 'wallet':
      return { value: formatManagementMoney(student.wallet), negative: student.wallet < 0 };
    case 'quantity':
      return { value: formatLessonCount(student.remainingLessons), negative: student.remainingLessons < 0 };
    case 'arrears':
      return { value: formatManagementMoney(student.arrears), negative: student.arrears > 0 };
    case 'expiry':
      return { value: student.expiry, negative: false };
    case 'status':
      return { value: student.status, negative: false };
    case 'className':
      return { value: getPrimaryClassName(data, student.id), negative: false };
  }
}

function studentSearchText(student: ManagementStudent, data: ManagementData) {
  return [
    student.name,
    student.phone,
    student.code ?? '',
    campusLabelById(student.campus),
    getPrimaryClassName(data, student.id),
  ].join(' ').toLowerCase();
}

export function StudentListView({
  active,
  data,
  scope,
  displayFields,
  onDisplayFieldsChange,
  onOpenStudent,
  onOpenAttention,
}: {
  active: boolean;
  data: ManagementData;
  scope: ManagementScope;
  displayFields: readonly StudentDisplayFieldKey[];
  onDisplayFieldsChange: (fields: readonly StudentDisplayFieldKey[]) => void;
  onOpenStudent: (studentId: string) => void;
  onOpenAttention: (type: StudentAttentionType) => void;
}) {
  const { showToast } = useToast();
  const attentionTrackRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<StudentSort>('asc');
  const [filterOpen, setFilterOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const scoped = getScopedStudents(data, scope);
  const assignedStudentIds = getAssignedStudentIds(data);
  const keyword = query.trim().toLowerCase();
  const attentionCounts = STUDENT_ATTENTION_ORDER
    .map(type => ({
      type,
      ...STUDENT_ATTENTION_META[type],
      count: scoped.filter(student => getStudentAttentionTypes(student, assignedStudentIds).includes(type)).length,
    }))
    .filter(item => item.count > 0);
  const visible = scoped
    .filter(student => (!keyword || studentSearchText(student, data).includes(keyword))
      && (statusFilter === 'all' || student.status === statusFilter))
    .sort((a, b) => {
      const attentionDifference = Number(getStudentAttentionTypes(b, assignedStudentIds).length > 0) - Number(getStudentAttentionTypes(a, assignedStudentIds).length > 0);
      if (attentionDifference) return attentionDifference;
      return (sort === 'asc' ? 1 : -1) * a.name.localeCompare(b.name, 'zh-CN');
    });
  const statusFilterActive = statusFilter !== 'all';

  useEffect(() => {
    const track = attentionTrackRef.current;
    if (!active || !track) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const distance = Math.min(maxScroll, 72);
    const delay = 260;
    const forward = 460;
    const hold = 100;
    const back = 460;
    const start = performance.now();
    const easeOut = (progress: number) => 1 - Math.pow(1 - progress, 3);
    let frame = 0;
    const stop = () => cancelAnimationFrame(frame);
    const tick = (now: number) => {
      const elapsed = now - start;
      let offset = 0;
      if (elapsed >= delay && elapsed < delay + forward) {
        offset = distance * easeOut((elapsed - delay) / forward);
      } else if (elapsed >= delay + forward && elapsed < delay + forward + hold) {
        offset = distance;
      } else if (elapsed >= delay + forward + hold && elapsed < delay + forward + hold + back) {
        offset = distance * (1 - easeOut((elapsed - delay - forward - hold) / back));
      } else if (elapsed >= delay + forward + hold + back) {
        track.scrollLeft = 0;
        return;
      }
      track.scrollLeft = offset;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    track.addEventListener('pointerdown', stop, { once: true });
    track.addEventListener('wheel', stop, { once: true });
    track.addEventListener('touchstart', stop, { once: true });
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener('pointerdown', stop);
      track.removeEventListener('wheel', stop);
      track.removeEventListener('touchstart', stop);
    };
  }, [active]);

  function toggleDisplayField(key: StudentDisplayFieldKey) {
    if (displayFields.includes(key)) {
      onDisplayFieldsChange(displayFields.filter(item => item !== key));
      return;
    }
    if (displayFields.length >= 3) {
      showToast({ message: '最多选择 3 个显示项' });
      return;
    }
    onDisplayFieldsChange([...displayFields, key]);
  }

  const filterButton = <button ref={filterButtonRef} type="button" className="icon-button management-tool-button" data-active={statusFilterActive || sort === 'desc' || undefined}
    aria-label="筛选学员" aria-haspopup="dialog" aria-expanded={filterOpen} onClick={() => setFilterOpen(true)}>
    <Icon name="list-filter" size="base" />
    {(statusFilterActive || sort === 'desc') && <span className="management-filter-dot" aria-hidden="true" />}
  </button>;
  const settingsButton = <button ref={settingsButtonRef} type="button" className="icon-button management-tool-button"
    aria-label="设置学员列表显示内容" aria-haspopup="dialog" aria-expanded={displayOpen} onClick={() => setDisplayOpen(true)}>
    <Icon name="settings" size="base" />
  </button>;

  return <>
    <div className="management-page">
      <section className="student-attention-section" aria-label="待关注学员">
        <div className="student-attention-heading">
          <h2>待关注学员</h2>
        </div>
        <div ref={attentionTrackRef} className="student-attention-chips">
          {attentionCounts.map((item, index) => <button key={`${scope}-${item.type}`} type="button" className="student-attention-chip" data-tone={item.type}
            style={{ '--management-scope-row-index': Math.min(index, 5) } as CSSProperties}
            aria-label={`${item.label} ${item.count} 位`} onClick={() => onOpenAttention(item.type)}>
            <Icon name={attentionIcons[item.type]} size="sm" />
            <span>{item.label}</span>
            <strong>{item.count}</strong>
          </button>)}
        </div>
      </section>
      <Search className="management-search" label="搜索学员" placeholder="姓名、手机号、学号" clearLabel="清除搜索"
        value={query} onValueChange={setQuery} actions={<>{filterButton}{settingsButton}</>} />
      <div className="management-list-heading student-list-heading">
        <strong>学员列表</strong>
        <span aria-live="polite">共 {visible.length} 位</span>
        {(keyword || statusFilterActive) && <button type="button" className="management-clear-filters"
          onClick={() => { setQuery(''); setStatusFilter('all'); }}>清除条件</button>}
      </div>
      <div className="management-scope-body" key={scope}>
        {visible.length > 0 ? <>
          <div className="management-list student-flat-list" role="list" aria-label="学员列表">
            {visible.map((student, index) => {
              const campus = campusLabelById(student.campus);
              return <article role="listitem" className="management-card" key={student.id}
                style={{ '--management-scope-row-index': Math.min(index, 7) } as CSSProperties}>
                <button type="button" className="management-student-row" aria-label={`查看${student.name}学员主页`} onClick={() => onOpenStudent(student.id)}>
                  <Avatar className="management-avatar" name={student.name} identity={student.id} src={student.avatar} />
                  <span className="management-student-copy">
                    <span className="management-student-title">
                      <strong>{student.name}</strong>
                      <span className={`management-gender management-gender--${student.gender === '女' ? 'female' : 'male'}`} aria-label={student.gender}>
                        <Icon name={student.gender === '女' ? 'woman' : 'man'} size="xs" />
                      </span>
                    </span>
                    <span className="management-student-meta">{campus}</span>
                    {displayFields.length > 0 && <span className="management-student-metrics">
                      {displayFields.map(key => {
                        const field = displayFieldValue(student, key, data);
                        return <span key={key}><small>{displayFieldLabels[key]}</small><strong className={field.negative ? 'is-negative' : undefined}>{field.value}</strong></span>;
                      })}
                    </span>}
                  </span>
                  <Icon name="right" size="md" className="management-row-arrow" />
                </button>
              </article>;
            })}
          </div>
          <ListEnd className="student-flat-end" />
        </> : <div className="management-empty" role="status">
          <EmptyStateIllustration />
          <h2>没有符合条件的学员</h2>
          <p>调整搜索关键词或筛选条件后再试</p>
          {(keyword || statusFilterActive) && <Button variant="text" onClick={() => { setQuery(''); setStatusFilter('all'); }}>清除条件</Button>}
        </div>}
      </div>
    </div>

    <BottomSheet open={filterOpen} onOpenChange={setFilterOpen} title="筛选学员" finalFocus={filterButtonRef}>
      <div className="student-filter-drawer">
        <section>
          <h3>姓名排序</h3>
          <div className="student-filter-options">
            {([['asc', '按姓名升序'], ['desc', '按姓名降序']] as const).map(([value, label]) => <button key={value} type="button"
              aria-pressed={sort === value} onClick={() => { setSort(value); setFilterOpen(false); }}>
              <span>{label}</span>{sort === value && <Icon name="check" size="sm" />}
            </button>)}
          </div>
        </section>
        <section>
          <h3>学员状态</h3>
          <div className="student-filter-options">
            {([['all', '全部学员'], ...studentStatuses.map(status => [status, `${status}学员`] as const)] as const).map(([value, label]) => <button key={value} type="button"
              aria-pressed={statusFilter === value} onClick={() => { setStatusFilter(value); setFilterOpen(false); }}>
              <span>{label}</span>{statusFilter === value && <Icon name="check" size="sm" />}
            </button>)}
          </div>
        </section>
      </div>
    </BottomSheet>

    <BottomSheet open={displayOpen} onOpenChange={setDisplayOpen} title="学员列表显示设置" finalFocus={settingsButtonRef}
      footer={<SheetActions secondary={{ label: '恢复默认', onClick: () => onDisplayFieldsChange([...defaultStudentDisplayFields]) }} primary={{ label: '完成', onClick: () => setDisplayOpen(false) }} />}>
      <div className="student-display-drawer">
        <div className="student-display-fixed"><span>固定显示</span><strong>姓名、性别、校区</strong></div>
        <div className="student-display-summary"><span>其他显示项</span><strong>已选 {displayFields.length}/3</strong></div>
        <div className="student-display-options">
          {STUDENT_DISPLAY_FIELD_OPTIONS.map(option => {
            const selected = displayFields.includes(option.key);
            const disabled = !selected && displayFields.length >= 3;
            return <button key={option.key} type="button" aria-pressed={selected} disabled={disabled} onClick={() => toggleDisplayField(option.key)}>
              <span><strong>{option.label}</strong><small>{option.description}</small></span>
              <i aria-hidden="true"><Icon name={selected ? 'check' : 'plus'} size="sm" /></i>
            </button>;
          })}
        </div>
      </div>
    </BottomSheet>
  </>;
}

export function StudentAttentionView({
  preview,
  data,
  scope,
  attentionType,
  onBack,
  onOpenStudent,
  onOpenCharge,
  onUpdateStudent,
}: {
  preview: boolean;
  data: ManagementData;
  scope: ManagementScope;
  attentionType: StudentAttentionType;
  onBack: () => void;
  onOpenStudent: (studentId: string, returnAttention: StudentAttentionType) => void;
  onOpenCharge: (student: ManagementStudent) => void;
  onUpdateStudent: (studentId: string, patch: Partial<ManagementStudent>) => void;
}) {
  const { showToast } = useToast();
  const meta = STUDENT_ATTENTION_META[attentionType];
  const assignedStudentIds = getAssignedStudentIds(data);
  const records = getScopedStudents(data, scope)
    .map(student => ({ student, attentionTypes: getStudentAttentionTypes(student, assignedStudentIds) }))
    .filter(record => record.attentionTypes.includes(attentionType))
    .sort((a, b) => Number(isStudentFollowUpDue(b.student)) - Number(isStudentFollowUpDue(a.student)));

  function resolve(student: ManagementStudent) {
    if (attentionType === 'followUp') {
      onUpdateStudent(student.id, { lastContact: MANAGEMENT_TODAY, nextFollowUp: '' });
      showToast({ message: `${student.name}已标记为已沟通` });
      return;
    }
    if (attentionType === 'profile') {
      onUpdateStudent(student.id, { profileIncomplete: false });
      showToast({ message: `${student.name}的资料已完善` });
      return;
    }
    if (attentionType === 'arrears') {
      onOpenCharge(student);
      return;
    }
    if (attentionType === 'unassigned') showToast({ message: `${student.name}的分班功能暂未接入` });
    if (attentionType === 'makeup') showToast({ message: `${student.name}的补课安排功能暂未接入` });
    if (attentionType === 'birthday') showToast({ message: `生日祝福功能暂未接入` });
  }

  const actionTone = attentionType === 'followUp' || attentionType === 'profile' ? 'primary' : 'soft';

  return <AppPage title={attentionPageTitles[attentionType]} preview={preview} backLabel="返回学员管理" onBack={onBack} scrollKey={`student-attention-${attentionType}`}>
    <div className="student-attention-page">
      <section className="student-attention-summary" aria-label="关注说明">
        <div><p>{meta.description}</p><small>按学员归并展示，处理完会自动从提醒中移除。</small></div>
        <strong>{records.length} 位</strong>
      </section>
      {records.length > 0 ? <div className="student-care-list" role="list" aria-label={`${meta.label}学员`}>
        {records.map(({ student, attentionTypes }) => <article role="listitem" className="student-care-card" key={student.id}>
          <button type="button" className="student-care-profile" aria-label={`查看${student.name}学员主页`} onClick={() => onOpenStudent(student.id, attentionType)}>
            <Avatar className="management-avatar" name={student.name} identity={student.id} src={student.avatar} />
            <span className="student-care-identity">
              <span><strong>{student.name}</strong><Tag size="sm" tone={statusTones[student.status] ?? 'neutral'}>{student.status}</Tag></span>
              <small>{student.phone} · {campusLabelById(student.campus)}</small>
            </span>
            <Icon name="right" size="sm" className="management-row-arrow" />
          </button>
          <div className="student-care-reasons">
            {attentionTypes.map(type => <span key={type} data-tone={type}>{STUDENT_ATTENTION_META[type].label}</span>)}
          </div>
          <div className="student-care-footer">
            <Button variant="ghost" size="sm" onClick={() => onOpenStudent(student.id, attentionType)}>查看学员</Button>
            <Button variant={actionTone} size="sm" onClick={() => resolve(student)}>{meta.actionLabel}</Button>
          </div>
        </article>)}
      </div> : <div className="student-attention-empty" role="status">
        <Icon name="check-circle" size="lg" />
        <strong>这批学员已处理完成</strong>
        <span>返回学员列表继续查看其他学员</span>
        <Button variant="soft" size="sm" onClick={onBack}>返回学员列表</Button>
      </div>}
    </div>
  </AppPage>;
}

function StudentProfileInfoView({ preview, student, data, onBack }: {
  preview: boolean;
  student: ManagementStudent;
  data: ManagementData;
  onBack: () => void;
}) {
  const groups = useMemo(() => createStudentProfileInfoGroups(student, data), [student, data]);
  const [activeGroup, setActiveGroup] = useState<StudentProfileInfoGroupId>('basic');
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    const scroll = nav?.closest<HTMLElement>('.product-scroll');
    if (!nav || !scroll) return;
    const update = () => {
      const threshold = scroll.getBoundingClientRect().top + nav.offsetHeight + 8;
      let current = groups[0]?.id ?? 'basic';
      for (const group of groups) {
        const section = document.getElementById(`student-profile-info-${group.id}`);
        if (section && section.getBoundingClientRect().top <= threshold) current = group.id;
      }
      setActiveGroup(current);
    };
    update();
    scroll.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      scroll.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [groups]);

  function scrollToGroup(groupId: StudentProfileInfoGroupId) {
    setActiveGroup(groupId);
    document.getElementById(`student-profile-info-${groupId}`)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  return <AppPage title="学员资料" preview={preview} className="student-profile-info-shell"
    backLabel="返回学员详情" onBack={onBack} scrollKey={`student-${student.id}-info`}>
    <div className="student-profile-info-page">
      <nav ref={navRef} className="student-profile-info-nav" aria-label="资料分组">
        {groups.map(group => <button type="button" key={group.id} aria-current={activeGroup === group.id ? 'true' : undefined}
          onClick={() => scrollToGroup(group.id)}>{group.title}</button>)}
      </nav>
      {groups.map(group => <section key={group.id} id={`student-profile-info-${group.id}`} className="student-profile-info-section" aria-labelledby={`student-profile-info-${group.id}-title`}>
        <h3 id={`student-profile-info-${group.id}-title`}>{group.title}</h3>
        <dl className="student-profile-info-card">
          {group.fields.map(field => <div className="student-profile-info-row" key={field.label}>
            <dt>{field.label}</dt>
            <dd data-unset={field.value === '未填写' || undefined}>{field.value}</dd>
          </div>)}
        </dl>
      </section>)}
    </div>
  </AppPage>;
}

export function StudentProfileView({ preview, student, data, backLabel, onBack, onOpenCharge, onOpenClass, removedWechatIds, onRemoveWechat }: {
  preview: boolean;
  student: ManagementStudent;
  data: ManagementData;
  backLabel: string;
  onBack: () => void;
  onOpenCharge: (student: ManagementStudent) => void;
  onOpenClass: (classId: string) => void;
  removedWechatIds: readonly string[];
  onRemoveWechat: (id: string) => void;
}) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<StudentProfileTab>('courses');
  const [moreOpen, setMoreOpen] = useState(false);
  const [courseMenuId, setCourseMenuId] = useState<string | null>(null);
  const [courseDetailId, setCourseDetailId] = useState<string | null>(null);
  const [profileInfoOpen, setProfileInfoOpen] = useState(false);
  const [wechatBindingOpen, setWechatBindingOpen] = useState(false);
  const wechatBindingTrigger = useRef<HTMLButtonElement>(null);
  const [tabsStuck, setTabsStuck] = useState(false);
  const profileTabsRef = useRef<HTMLDivElement>(null);
  const campus = campusLabelById(student.campus);
  const classes = data.classes.filter(item => item.memberIds.includes(student.id));
  const profileCourses: StudentProfileCourse[] = [
    ...classes.map(classItem => ({
      id: classItem.id,
      level: classItem.course.slice(0, 2),
      name: `${classItem.course}课`,
      campus: classItem.campus,
      teacher: classItem.teachers.join('、'),
      unit: courseUnitByName[classItem.course] ?? '课时',
      remaining: student.remainingLessons,
      remainingValue: Math.max(student.tuition, 0),
      classId: classItem.id,
    })),
    { id: `${student.id}-preschool`, level: '幼儿', name: '幼儿美术课', campus, teacher: '李老师', unit: '次', remaining: 48, remainingValue: 1280, expiry: '10天后过期' },
    { id: `${student.id}-primary`, level: '初级', name: '少儿美术课', campus, teacher: '王老师', unit: '小时', remaining: 48, remainingValue: 1280, unassigned: true },
    { id: `${student.id}-middle`, level: '中级', name: '创意美术课', campus, teacher: '周老师', unit: '课时', remaining: 32, remainingValue: 960 },
    { id: `${student.id}-advanced`, level: '进阶', name: '综合材料课', campus, teacher: '陈老师', unit: '人天', remaining: 24, remainingValue: 720 },
  ];
  const selectedCourseIndex = profileCourses.findIndex(course => course.id === courseDetailId);
  const selectedCourse = selectedCourseIndex >= 0 ? profileCourses[selectedCourseIndex] : undefined;
  const schedule = useMemo(() => {
    const titles = new Set(data.classes
      .filter(item => item.memberIds.includes(student.id))
      .map(item => item.scheduleTitle));
    return sampleCourses
      .filter(course => titles.has(course.title))
      .slice()
      .sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`))
      .slice(0, 6);
  }, [data.classes, student.id]);
  useEffect(() => {
    const tabs = profileTabsRef.current;
    const scroll = tabs?.closest<HTMLElement>('.product-scroll');
    if (!tabs || !scroll) return;
    const update = () => setTabsStuck(tabs.getBoundingClientRect().top <= scroll.getBoundingClientRect().top + 0.5);
    update();
    scroll.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      scroll.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [student.id, courseDetailId]);
  const tabs: readonly { value: StudentProfileTab; label: string; panelId: string }[] = [
    { value: 'courses', label: `报读课程(${profileCourses.length})`, panelId: 'student-profile-panel' },
    { value: 'schedule', label: '课表', panelId: 'student-profile-panel' },
    { value: 'communication', label: '沟通记录', panelId: 'student-profile-panel' },
    { value: 'review', label: '课堂点评', panelId: 'student-profile-panel' },
  ];

  const moreActions = [
    '调班',
    '结转',
    '转校',
    '发优惠券',
    '出勤明细',
    '课消明细',
    '请假',
    '退费',
    '试听',
  ].map(label => ({
    key: label,
    label,
    onSelect: label === '课消明细'
      ? () => setCourseDetailId(ALL_COURSES_LEDGER_ID)
      : () => showToast({ message: `${label}功能暂未接入` }),
  }));

  const profileInfo = profileInfoOpen && <StudentProfileInfoView preview={preview} student={student} data={data}
    onBack={() => setProfileInfoOpen(false)} />;
  const ledger = (courseDetailId === ALL_COURSES_LEDGER_ID || selectedCourse) && (
    <StudentCourseConsumptionView preview={preview} student={student} courses={profileCourses}
      courseIndex={selectedCourse ? selectedCourseIndex : undefined} onBack={() => setCourseDetailId(null)} />
  );

  const profilePage = (
    <AppPage title="学员详情" preview={preview} background="brand" className="student-profile-shell" backLabel={backLabel} onBack={onBack} scrollKey={`student-${student.id}`}
    navTitle={<strong className="app-page-title">{tabsStuck ? student.name : '学员详情'}</strong>}
    actions={<PopoverMenu label="学员更多操作" placement="bottom-end" open={moreOpen} onOpenChange={setMoreOpen}
      trigger={<button type="button" className="app-page-icon-button" aria-label="更多" aria-haspopup="menu" aria-expanded={moreOpen}><Icon name="more" size="md" /></button>}
      actions={moreActions} />}>
    <div className="student-profile-page">
      <section className="student-profile-hero" aria-label="学员信息">
        <div className="student-profile-identity">
          <button type="button" className="student-profile-avatar-wrap" aria-label={`查看${student.name}完整资料`}
            onClick={() => setProfileInfoOpen(true)}>
            <Avatar className="student-profile-avatar" name={student.name} identity={student.id} src={student.avatar} />
            <span className="student-profile-avatar-badge" aria-hidden="true"><Icon name="image" size="xs" /></span>
          </button>
          <div className="student-profile-copy">
            <div className="student-profile-name-row">
              <strong>{student.name}</strong>
              <Icon name={student.gender === '女' ? 'woman' : 'man'} size="sm" />
              <span>{student.code}</span>
              <Tag size="sm" tone={statusTones[student.status] ?? 'neutral'}>{student.status}</Tag>
            </div>
            <p>{campus} · {student.phone}</p>
            {classes.length > 0 && <button type="button" className="student-profile-class-link" onClick={() => onOpenClass(classes[0].id)}>
              <span>{classes[0].name}{classes.length > 1 ? ` 等${classes.length}个班` : ''}</span>
              <Icon name="right" size="xs" />
            </button>}
          </div>
          <button ref={wechatBindingTrigger} type="button" className="student-profile-chat" aria-label="打开师生信绑定"
            aria-haspopup="dialog" aria-expanded={wechatBindingOpen} onClick={() => setWechatBindingOpen(true)}>
            <Icon name="student-wechat" size="lg" />
          </button>
        </div>
        <div className="student-profile-tags" aria-label="学员标签">
          {student.tags.map(tag => <span key={tag}>{tag}</span>)}
          <button type="button" className="student-profile-tags-more" aria-label="更多学员标签" onClick={() => showToast({ message: '更多学员标签' })}>
            <Icon name="down" size="xs" />
          </button>
        </div>
        <dl className="student-profile-metrics">
          <div><dt>剩余学费</dt><dd>{formatManagementMoney(student.tuition)}</dd></div>
          <div><dt>电子钱包</dt><dd>{formatManagementNumber(student.wallet)}</dd></div>
          <div><dt>欠交金额</dt><dd>{formatManagementNumber(student.arrears)}</dd></div>
          <div><dt>积分</dt><dd>{student.points.toLocaleString('zh-CN')}</dd></div>
          <div><dt>优惠券</dt><dd>{student.coupons}</dd></div>
        </dl>
        <div className="student-profile-actions">
          <Button variant="soft" icon="student-charge-cart" onClick={() => onOpenCharge(student)}>报名收费</Button>
          <Button variant="soft" icon="phone" onClick={() => showToast({ message: `正在拨打 ${student.name} 家长电话：${student.phone}` })}>拨打电话</Button>
        </div>
      </section>

      <div ref={profileTabsRef} className="student-profile-tabs">
        <Tabs label="学员详情分类" items={tabs} value={tab} onValueChange={next => { setCourseMenuId(null); setTab(next); }} />
      </div>
      <section className="student-profile-panel" id="student-profile-panel" role="tabpanel" aria-label={tabs.find(item => item.value === tab)?.label}>
        {tab === 'courses' && (profileCourses.length > 0 ? <div className="student-profile-courses">
          {profileCourses.map(course => <article className="student-course-row" key={course.id}>
            <PopoverMenu label={`${course.name}更多操作`} placement="bottom-end"
              open={courseMenuId === course.id}
              onOpenChange={open => setCourseMenuId(current => open ? course.id : current === course.id ? null : current)}
              actions={[
                { key: 'renew', label: '续费', onSelect: () => showToast({ message: `${course.name}续费功能暂未接入` }) },
                { key: 'refund', label: '退费', onSelect: () => showToast({ message: `${course.name}退费功能暂未接入` }) },
              ]}
              trigger={<button type="button" className="student-course-more" aria-label={`${course.name}更多操作`}>
                <Icon name="more" size="md" />
              </button>} />
            <button type="button" className="student-course-trigger" aria-label={`${course.name}的课消明细`}
              onClick={() => { setCourseMenuId(null); setCourseDetailId(course.id); }}>
                <span className="student-course-mark" aria-hidden="true">{course.level}</span>
                <span className="student-course-copy">
                  <strong>{course.name}</strong>
                  <span className="student-course-meta">
                    <span>{course.campus} · {course.teacher}</span>
                    {course.unassigned && <em className="student-course-unassigned">未分班</em>}
                  </span>
                  <small>剩余：{formatLessonCount(course.remaining)} 课时 · 课程费用 {formatManagementMoney(course.remainingValue)}
                    {course.expiry && <em>{course.expiry}</em>}
                  </small>
                </span>
            </button>
          </article>)}
        </div> : <div className="student-profile-empty"><Icon name="course-book" size="lg" /><strong>暂未报读课程</strong><span>完成报名后，课程会显示在这里</span></div>)}

        {tab === 'schedule' && (schedule.length > 0 ? <div className="student-profile-records">
          {schedule.map(course => <article key={course.id}>
            <time>{course.date.slice(5)} {course.start}–{course.end}</time>
            <span><strong>{course.title}</strong><small>{course.campus} · {course.room} · {coursePhaseLabels[course.phase]}</small></span>
          </article>)}
        </div> : <div className="student-profile-empty"><Icon name="calendar" size="lg" /><strong>暂无课表</strong><span>排课后，这里会同步展示</span></div>)}

        {tab === 'communication' && <div className="student-profile-records">
          <article><time>{formatMonthDay(student.lastContact)}</time><span><strong>最近沟通</strong><small>{student.note}</small></span></article>
          {student.nextFollowUp && <article><time>{formatMonthDay(student.nextFollowUp)}</time><span><strong>下次跟进</strong><small>{isStudentFollowUpDue(student) ? '今天需要联系或完成沟通' : '按计划完成家长沟通'}</small></span></article>}
        </div>}

        {tab === 'review' && <div className="student-profile-records">
          <article><time>12/15</time><span><strong>课堂点评</strong><small>专注度很好，造型与配色进步明显。</small></span></article>
          <article><time>12/08</time><span><strong>阶段总结</strong><small>能够独立完成课堂作品，继续保持。</small></span></article>
        </div>}
      </section>
      </div>
    </AppPage>
  );

  return <>
    <SlidePageStack pages={[profilePage, profileInfo, ledger]} />
    <StudentWechatBindingSheet open={wechatBindingOpen} onOpenChange={setWechatBindingOpen} student={student}
      removedWechatIds={removedWechatIds} onRemoveWechat={onRemoveWechat} finalFocus={wechatBindingTrigger} />
  </>;
}

function StudentCourseConsumptionView({ preview, student, courses, courseIndex, onBack }: {
  preview: boolean;
  student: ManagementStudent;
  courses: readonly StudentProfileCourse[];
  courseIndex?: number;
  onBack: () => void;
}) {
  const { showToast } = useToast();
  const course = courseIndex === undefined ? undefined : courses[courseIndex];
  const allCourses = course === undefined;
  const singleLedger = course && courseIndex !== undefined ? buildStudentCourseLedger(course, courseIndex) : null;
  const allLedger = course ? null : buildStudentAllCoursesLedger(courses);
  const summaryUnits = allLedger ? [...new Set(allLedger.courseTotals.map(item => item.unit))] : [];
  const ledger = singleLedger ?? allLedger!;
  const unitName = course ? ledgerUnitLabels[course.unit] ?? course.unit : '';
  const ledgerTitle = course?.name ?? `全部报读课程（${courses.length}）`;
  const [detailRecord, setDetailRecord] = useState<StudentCourseLedgerRecord | null>(null);
  const [courseSummaryOpen, setCourseSummaryOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>(() => [shiftManagementDate(-29), MANAGEMENT_TODAY]);
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const [consumptionType, setConsumptionType] = useState<'all' | StudentCourseConsumptionType>('all');
  const [consumptionTypeOpen, setConsumptionTypeOpen] = useState(false);
  const [startDate, endDate] = dateRange;
  const statusOrder = { 新调: 0, 冲销: 1, 已冲销: 2, '': 3 } as const;
  const records = ledger.records
    .filter(record => (!startDate || record.date >= startDate) && (!endDate || record.date <= endDate))
    .filter(record => consumptionType === 'all' || record.type === consumptionType)
    .sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start) || statusOrder[a.status] - statusOrder[b.status]);
  const totalAmount = records.reduce((sum, record) => sum - record.amount, 0);
  const consumedByUnit = new Map<string, number>();
  for (const record of records) {
    consumedByUnit.set(record.unit, (consumedByUnit.get(record.unit) ?? 0) - record.qty);
  }
  const monthGroups = new Map<string, Map<string, StudentCourseLedgerRecord[]>>();
  for (const record of records) {
    const month = record.date.slice(0, 7);
    const days = monthGroups.get(month) ?? new Map<string, StudentCourseLedgerRecord[]>();
    days.set(record.date, [...(days.get(record.date) ?? []), record]);
    monthGroups.set(month, days);
  }
  return <>
    <AppPage title={`${student.name}的课消详情`} preview={preview} background="transparent" className="student-course-ledger-shell"
      backLabel="返回学员主页" onBack={onBack} scrollKey={`student-${student.id}-course-${course?.id ?? 'all'}`}>
      <div className="student-course-ledger-page">
        {allLedger ? <section className="student-ledger-card-stack" aria-label="全部报读课程课消概览">
          <button type="button" className="student-ledger-stack-card" aria-label={`查看 ${courses.length} 张课程卡`} onClick={() => setCourseSummaryOpen(true)}>
            <strong className="student-ledger-stack-title">全部报读课程（{courses.length}）</strong>
            <span className="student-ledger-stack-action" aria-hidden="true"><Icon name="right" size="xs" /></span>
          </button>
        </section> : <section className="student-ledger-hero" aria-label="课程课消概览">
          <div className="student-ledger-hero-top">
            <h2>{ledgerTitle}</h2>
            {course && <PopoverMenu label={`${course.name}更多操作`} placement="bottom-end"
              actions={[
                { key: 'renew', label: '续费', onSelect: () => showToast({ message: `${course.name}续费功能暂未接入` }) },
                { key: 'refund', label: '退费', onSelect: () => showToast({ message: `${course.name}退费功能暂未接入` }) },
              ]}
              trigger={<button type="button" className="student-ledger-more" aria-label={`${course.name}更多操作`}><Icon name="more" size="md" /></button>} />}
          </div>
          <>
            <div className="student-ledger-balance">
              <span>剩余{unitName}</span>
              <strong className={singleLedger!.remaining < 0 ? 'is-negative' : undefined}>{formatLessonCount(singleLedger!.remaining)}</strong>
            </div>
            <dl className="student-ledger-hero-stats">
              <div><dt>购买{unitName}</dt><dd>{formatLessonCount(singleLedger!.bought)}</dd></div>
              <div><dt>消耗{unitName}</dt><dd>{formatLessonCount(singleLedger!.used)}</dd></div>
              <div><dt>过期{unitName}</dt><dd>{formatLessonCount(singleLedger!.expired)}</dd></div>
            </dl>
          </>
          {course && <div className="student-ledger-validity">
            <span className="student-ledger-validity-chip"><span>有效期：</span><strong>{course.expiry ?? '不限'}</strong></span>
          </div>}
        </section>}

        <section className="student-ledger-filter" aria-label="课消筛选">
          <div className="student-ledger-filter-row">
            <button type="button" className="student-ledger-filter-trigger" aria-label={`时间区间，${formatDateRange(startDate, endDate) || '全部'}`}
              aria-haspopup="dialog" aria-expanded={dateRangeOpen} onClick={() => setDateRangeOpen(true)}>
              <span>日期</span>
              <strong>{formatCompactLedgerRange(startDate, endDate)}</strong>
              <Icon name="down" size="xs" />
            </button>
            <button type="button" className="student-ledger-filter-trigger"
              aria-label={`课消类型，${consumptionType === 'all' ? '不限' : consumptionType}`} aria-haspopup="dialog" aria-expanded={consumptionTypeOpen}
              onClick={() => setConsumptionTypeOpen(true)}>
              <span>类型</span>
              <strong>{consumptionType === 'all' ? '不限' : consumptionType}</strong>
              <Icon name="down" size="xs" />
            </button>
          </div>
          {allLedger ? <div className="student-ledger-summary">
            <span>当前筛选：共 {records.length} 条 · 课消金额 {formatManagementMoney(Math.abs(totalAmount))}</span>
            <span className="student-ledger-summary-units">
              {summaryUnits.map(unit => <span key={unit}>{formatLessonCount(Math.abs(consumedByUnit.get(unit) ?? 0))}{unit}</span>)}
            </span>
          </div> : <p className="student-ledger-summary">当前筛选：共 {records.length} 条 · 课消 {formatLessonCount(Math.abs(consumedByUnit.get(course!.unit) ?? 0))} {course!.unit} · {formatManagementMoney(Math.abs(totalAmount))}</p>}
        </section>

        {monthGroups.size > 0 ? <>
          <div className="student-ledger-list" aria-label="课消记录">
            {[...monthGroups].map(([month, days]) => <section className="student-ledger-month" key={month}>
              <h3>{month.replace('-', '年')}月</h3>
              {[...days].map(([date, items]) => <section className="student-ledger-day" key={date}>
                <h4>{formatCourseLedgerDay(date)}</h4>
                {items.map(record => {
                  const hideRepeatedTypeTag = (consumptionType === '调整的课消' && record.status === '新调')
                    || (['退费冲销', '结转冲销', '转班冲销'].includes(consumptionType) && record.status === '冲销');
                  return <button key={record.id} type="button" className="student-ledger-record"
                  aria-label={`查看${formatCourseLedgerTime(record, true)}课消详情`} onClick={() => setDetailRecord(record)}>
                  <span className="student-ledger-dot" aria-hidden="true" />
                  <span className="student-ledger-record-main">
                    <span className="student-ledger-record-heading">
                      <strong>{formatCourseLedgerTime(record)}</strong>
                      {record.status && !hideRepeatedTypeTag && <Tag size="sm" tone={record.status === '新调' ? 'brand' : record.status === '冲销' ? 'warning' : 'neutral'}>{record.status}</Tag>}
                    </span>
                    <span className={`student-ledger-record-context${allCourses ? ' is-all-courses' : ''}`}>
                      {allCourses && <Tag size="sm" tone="brand" className="student-ledger-course-tag">{record.courseName}</Tag>}
                      <span>{allCourses && record.className === record.courseName ? record.teacher : `${record.className} · ${record.teacher}`}</span>
                    </span>
                  </span>
                  <span className="student-ledger-record-side">
                    <span className="student-ledger-record-quantity">{formatLessonCount(record.qty)}{record.unit}</span>
                    <Icon name="right" size="sm" className="student-ledger-record-arrow" />
                    <Tag size="sm" tone={record.attendance === '缺勤' ? 'danger' : 'success'} className="student-ledger-record-attendance">{record.attendance}</Tag>
                  </span>
                </button>;
                })}
              </section>)}
            </section>)}
          </div>
          <ListEnd />
        </> : <div className="student-profile-empty" role="status">
          <Icon name="course-book" size="lg" />
          <strong>暂无课消记录</strong>
          <span>当前筛选条件暂无课消记录，可调整日期或课消类型</span>
        </div>}
      </div>
    </AppPage>

    <BottomSheet open={allCourses && courseSummaryOpen} onOpenChange={setCourseSummaryOpen} title={`全部报读课程（${courses.length}）`}>
      <div className="student-ledger-course-summary">
        {allLedger?.courseTotals.map(({ course: item, unit, remaining, bought, used, expired }) => {
          const itemUnitName = ledgerUnitLabels[unit] ?? unit;
          return <article key={item.id} className="student-ledger-course-summary-row" data-course={item.id}>
            <header>
              <strong>{item.name}</strong>
            </header>
            <dl>
              <div><dt>剩余{itemUnitName}</dt><dd>{formatLessonCount(remaining)}</dd></div>
              <div><dt>购买{itemUnitName}</dt><dd>{formatLessonCount(bought)}</dd></div>
              <div><dt>消耗{itemUnitName}</dt><dd>{formatLessonCount(used)}</dd></div>
              <div><dt>过期{itemUnitName}</dt><dd>{formatLessonCount(expired)}</dd></div>
            </dl>
            <div className="student-ledger-course-footer">
              <span>有效期：</span><strong>{item.expiry ?? '不限'}</strong>
            </div>
          </article>;
        })}
      </div>
    </BottomSheet>

    <BottomSheet open={detailRecord !== null} onOpenChange={open => { if (!open) setDetailRecord(null); }} title="上课详情">
      {detailRecord && <div className="student-ledger-detail">
        <h3><Icon name="course-book" size="sm" />{detailRecord.courseName}</h3>
        <dl className="class-detail-info-list">
          <div><dt>上课时间</dt><dd>{formatCourseLedgerTime(detailRecord, true)} {formatCourseLedgerWeekday(detailRecord.date)}</dd></div>
          <div><dt>所属校区</dt><dd>{detailRecord.campus}</dd></div>
          <div><dt>班级名称</dt><dd>{detailRecord.className}</dd></div>
          <div><dt>任课老师</dt><dd>{detailRecord.teacher}</dd></div>
          <div><dt>上课时长</dt><dd>{formatLessonCount(detailRecord.duration)}小时</dd></div>
          <div><dt>上课教室</dt><dd>{detailRecord.room}</dd></div>
          <div><dt>课消数量</dt><dd className={detailRecord.qty < 0 ? 'is-negative' : undefined}>{formatLessonCount(detailRecord.qty)}{detailRecord.unit}</dd></div>
          <div><dt>课消金额</dt><dd className={detailRecord.qty < 0 ? 'is-negative' : undefined}>{formatManagementMoney(detailRecord.amount)}</dd></div>
          <div><dt>出勤状态</dt><dd>{detailRecord.attendance}</dd></div>
          <div><dt>课消类型</dt><dd>{detailRecord.type}</dd></div>
          {detailRecord.status && <div><dt>课消状态</dt><dd>{detailRecord.status}</dd></div>}
          <div><dt>剩余课时</dt><dd>{formatLessonCount(detailRecord.remainingAfter)}课时</dd></div>
        </dl>
      </div>}
    </BottomSheet>
    <DateRangePickerSheet open={dateRangeOpen} onOpenChange={setDateRangeOpen} title="选择课消时间区间"
      today={MANAGEMENT_TODAY} value={dateRange} onConfirm={setDateRange} />
    <BottomSheet open={consumptionTypeOpen} onOpenChange={setConsumptionTypeOpen} title="课消类型">
      <SheetSelectionList label="课消类型" options={studentCourseConsumptionTypeOptions} value={consumptionType} indicator="list"
        onChange={value => {
          setConsumptionType(value as 'all' | StudentCourseConsumptionType);
          setConsumptionTypeOpen(false);
        }}
        onReselect={() => setConsumptionTypeOpen(false)} />
    </BottomSheet>
  </>;
}
