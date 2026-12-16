type DemoStudentProfileFields = {
  category?: string;
  labels?: readonly string[];
};

/** 模拟学员档案中由用户维护的类别和标签。 */
export const demoStudentProfileFields: Readonly<Partial<Record<string, DemoStudentProfileFields>>> = {
  陈嘉: { category: '金卡', labels: ['一级活跃度', '可爱', '活泼', '开朗', '礼貌'] },
  陈小宇: { category: '银卡', labels: ['二级活跃度', '认真'] },
  曹宇轩: { category: '金卡', labels: ['一级活跃度', '专注', '积极', '礼貌'] },
  赵悦: { category: '普通会员' },
  宋雨: { labels: ['全勤之星', '开朗'] },
};
