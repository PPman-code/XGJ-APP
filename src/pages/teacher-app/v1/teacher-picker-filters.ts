import type { TeacherPickerOption } from './teacher-organization';

/**
 * 老师筛选的两个维度（演示数据）。真实业务里科目和年级由园所自定义，
 * 这里给一套常见选项；老师的归属按下表稳定分配，不随渲染变化。
 */
export const TEACHER_SUBJECT_OPTIONS = ['美术', '音乐', '舞蹈', '书法', '语文', '数学', '英语', '编程'] as const;
export const TEACHER_GRADE_OPTIONS = ['幼儿', '小学低年级', '小学高年级', '初中', '高中'] as const;

export type TeacherSubject = typeof TEACHER_SUBJECT_OPTIONS[number];
export type TeacherGrade = typeof TEACHER_GRADE_OPTIONS[number];

export type TeacherFilter = {
  /** 空数组 = 这一维「全部」，不加限制。 */
  subjects: string[];
  grades: string[];
};

export const emptyTeacherFilter: TeacherFilter = { subjects: [], grades: [] };

export function hasTeacherFilter(filter: TeacherFilter) {
  return filter.subjects.length > 0 || filter.grades.length > 0;
}

/** 拿 id 算一个小整数：同一个老师每次算出来一样，列表不会每次刷新换科目。 */
function stableSeed(id: string) {
  let seed = 7;
  for (const char of id) seed = (seed * 31 + char.codePointAt(0)!) % 9973;
  return seed;
}

/** 多数老师带一个科目，每三个里有一个兼第二个科目（跨学科教学的常见情况）。 */
export function teacherSubjectsOf(teacher: TeacherPickerOption): readonly string[] {
  const seed = stableSeed(teacher.id);
  const primary = TEACHER_SUBJECT_OPTIONS[seed % TEACHER_SUBJECT_OPTIONS.length];
  if (seed % 3 !== 0) return [primary];
  const secondary = TEACHER_SUBJECT_OPTIONS[(seed + 3) % TEACHER_SUBJECT_OPTIONS.length];
  return secondary === primary ? [primary] : [primary, secondary];
}

/** 年级同理：一个主带年级，个别老师跨两个年级。 */
export function teacherGradesOf(teacher: TeacherPickerOption): readonly string[] {
  const seed = stableSeed(teacher.id);
  const primary = TEACHER_GRADE_OPTIONS[seed % TEACHER_GRADE_OPTIONS.length];
  if (seed % 4 !== 0) return [primary];
  const secondary = TEACHER_GRADE_OPTIONS[(seed + 2) % TEACHER_GRADE_OPTIONS.length];
  return secondary === primary ? [primary] : [primary, secondary];
}

/** 两个维度之间取交集：科目命中任一已选科目、年级命中任一已选年级都算符合。 */
export function matchesTeacherFilter(teacher: TeacherPickerOption, filter: TeacherFilter) {
  if (filter.subjects.length && !teacherSubjectsOf(teacher).some(subject => filter.subjects.includes(subject))) return false;
  if (filter.grades.length && !teacherGradesOf(teacher).some(grade => filter.grades.includes(grade))) return false;
  return true;
}
