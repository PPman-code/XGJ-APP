/** 学员状态枚举；教师端 App 的学员选择等场景共用。 */
export const studentStatuses = ['在读', '试听', '休学', '退学'] as const;
export type StudentStatus = typeof studentStatuses[number];

/** 本节课的学员标签：一个学员最多挂一个，排课详情与点名页共用，角标按标签分色。 */
export const studentLessonTags = ['补课', '请假', '临调', '临加', '试听', '约课'] as const;
export type StudentLessonTag = typeof studentLessonTags[number];
