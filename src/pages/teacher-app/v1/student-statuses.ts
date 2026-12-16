/** 学员状态枚举；教师端 App 的学员选择等场景共用。 */
export const studentStatuses = ['在读', '试听', '休学', '退学'] as const;
export type StudentStatus = typeof studentStatuses[number];

/** 排课详情与点名页共用的本节课学员角标。 */
export const studentLessonTags = ['补课', '请假', '临调', '临加', '试听', '约课'] as const;
export type StudentLessonTag = typeof studentLessonTags[number];
export type StudentLessonMark = StudentLessonTag | readonly ['临加', '试听'];

export function hasLessonTrial(mark?: StudentLessonMark) {
  return mark === '试听' || typeof mark === 'object';
}

export function canSetLessonTrial(mark?: StudentLessonMark) {
  return mark === undefined || mark === '临加';
}
