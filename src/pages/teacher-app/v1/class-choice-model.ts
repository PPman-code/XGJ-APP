export type ClassType = '常规班级' | '补课班级' | '试听班级';

export const CLASS_TYPES: readonly ClassType[] = ['常规班级', '补课班级', '试听班级'];

export interface ClassChoiceOption {
  /** 班级名称，同时作为选中值。 */
  title: string;
  /** 所属课程；班级和课程解耦后，由选中的班级回填课程。 */
  course?: string;
  campus?: string;
  /** 班级类型，缺省按「常规班级」处理。 */
  type?: ClassType;
  /** 已结业的班级默认不出现在列表里，除非筛选选了「含结业班级」。 */
  graduated?: boolean;
}
