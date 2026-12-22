export const airaRecommendationGroups = [[
  { icon: '💰', title: '今日经营', description: '查看招生与实收情况' },
  { icon: '📊', title: '经营分析报告', description: '梳理趋势与经营建议' },
  { icon: '🔔', title: '续费风险', description: '识别需要优先跟进的学员' },
  { icon: '📞', title: '学员回访', description: '整理回访名单与建议' },
], [
  { icon: '🎯', title: '招生线索', description: '分析线索转换与跟进' },
  { icon: '💬', title: '沟通记录分析', description: '复盘沟通内容与机会' },
  { icon: '📝', title: '学情报告', description: '汇总学习表现与建议' },
  { icon: '🌱', title: '成长报告', description: '呈现进步与成长亮点' },
], [
  { icon: '📅', title: '排课查询', description: '查看课程与上课安排' },
  { icon: '🔍', title: '数据监控', description: '准备指标监控方案' },
  { icon: '🧩', title: '自建应用', description: '把工作需求变成应用' },
  { icon: '📋', title: '自定义报表', description: '按业务需求组织数据' },
]];

export type Recommendation = { icon?: string; title: string; description: string };
