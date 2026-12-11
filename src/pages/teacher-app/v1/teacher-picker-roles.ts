/**
 * 课节里老师的分工角色。
 *
 * 多选老师时逐个指定，也可以先不指定；不指定的人不写进 roles，
 * 已选里这一行显示「选择角色」，之后随时可以改。
 */
export const teacherPickerRoles = ['主讲', '助教', '听课', '巡课'] as const;
export type TeacherPickerRole = typeof teacherPickerRoles[number];
