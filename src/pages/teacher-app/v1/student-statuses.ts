/** 学员状态枚举；教师端 App 的学员选择等场景共用。 */
export const studentStatuses = ['在读', '试听', '休学', '退学'] as const;
export type StudentStatus = typeof studentStatuses[number];
