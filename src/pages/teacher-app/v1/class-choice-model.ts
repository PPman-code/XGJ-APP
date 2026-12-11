import { courseAttrsOf, courseOption, type CourseAttrs } from './course-choice-model';

export type ClassType = '常规班级' | '补课班级' | '试听班级';

export const CLASS_TYPES: readonly ClassType[] = ['常规班级', '补课班级', '试听班级'];

/**
 * 授课形式：这个班按几个人上课来分。
 * 和班级类型（常规 / 补课 / 试听）是两个维度，筛选里各占一组。
 */
export type ClassForm = '一对一' | '一对多' | '集体班';

export const CLASS_FORMS: readonly ClassForm[] = ['一对一', '一对多', '集体班'];

export interface ClassChoiceOption {
  /** 班级名称，同时作为选中值。 */
  title: string;
  /** 所属课程；班级和课程解耦后，由选中的班级回填课程。 */
  course?: string;
  /** 所属校区，一般存内部 id，同时用作筛选值。 */
  campus?: string;
  /** 校区显示名：`campus` 存 id 时用它，不填就直接显示 `campus`。 */
  campusLabel?: string;
  /** 任课老师：一个班级就一位，和所属校区同一行显示。 */
  teacher?: string;
  /** 在读人数与容量，列表最后一行右端显示成「3/20」。 */
  students?: { enrolled: number; capacity: number };
  /** 班级类型，缺省按「常规班级」处理。 */
  type?: ClassType;
  /** 授课形式：一对一 / 一对多 / 集体班。 */
  form?: ClassForm;
  /** 已结业的班级默认不出现在列表里，除非筛选选了「含结业班级」。 */
  graduated?: boolean;
  /**
   * 所属课程的六维信息（年份、期段、年级、科目、类型、班型）。
   * 班级以课程为主，这六维跟着班级一起筛；不填就按 `course` 名字去课程档案里查。
   */
  courseAttrs?: CourseAttrs;
}

/** 班级的课程维度：优先用调用方给的，没给就按课程名查课程档案。 */
export function classCourseAttrs(item: ClassChoiceOption) {
  return item.courseAttrs ?? courseAttrsOf(courseOption(item.course ?? ''));
}
