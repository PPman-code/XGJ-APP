/** 项目只维护教师端 App；H5 业务页已移除。 */
export const teacherAppPages = [{
  id: 'teacher-app', name: '教师端-app', version: 'v1', status: '设计草稿', route: '/pages/teacher-app/v1',
  audience: '教师端 App', description: '教师端登录、工作台、排课点名、收费与经营数据；工作台支持 v1–v4 版本切换。', figmaUrl: '',
}] as const;

/** 从已移除的 H5 页面沉淀的通用交互，仅作设计参考。 */
export const samplePages = [{
  id: 'samples', name: '交互示例', version: 'v1', status: '设计参考', route: '/pages/samples/v1',
  audience: '设计 / 前端',
  description: '筛选面板（多分组多选、日期与数值区间）、加减积分（多层弹层与校验）、规格与选座（可缩放座位图）。均为本地模拟数据。',
  figmaUrl: '',
}] as const;

export const businessPages = [...teacherAppPages, ...samplePages] as const;
export const archivedBusinessPages = [] as const;
