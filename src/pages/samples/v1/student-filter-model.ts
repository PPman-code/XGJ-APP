/** 筛选示例使用的本地模型；只保留筛选面板需要的类型与默认值。 */
export const studentStatuses = ['在读', '试听', '休学', '退学'] as const;
export type StudentStatus = typeof studentStatuses[number];
export type StudentFilters = {
  scope: 'all' | 'self'; campuses: string[]; classes: string[]; teachers: string[];
  gender: '' | 'male' | 'female'; statuses: string[]; periods: string[]; courseTypes: string[];
  quantityRange: [string, string]; tuitionRange: [string, string];
  lastDate: [string, string]; birthDate: [string, string]; birthday: [string, string];
};
export const defaultFilters = (): StudentFilters => ({ scope: 'all', campuses: [], classes: [], teachers: [], gender: '', statuses: [], periods: [], courseTypes: [], quantityRange: ['', ''], tuitionRange: ['', ''], lastDate: ['', ''], birthDate: ['', ''], birthday: ['', ''] });
