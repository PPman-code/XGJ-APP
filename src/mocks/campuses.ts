export interface MockCampus {
  id: string;
  label: string;
}

export const MOCK_CAMPUSES: readonly MockCampus[] = [
  { id: 'east', label: '城东校区' },
  { id: 'south', label: '城南校区' },
  { id: 'west', label: '城西校区' },
  { id: 'north', label: '城北校区' },
  { id: 'center', label: '市中心校区' },
  { id: 'binjiang', label: '滨江校区' },
  { id: 'gaoxin', label: '高新校区' },
  { id: 'kaifa', label: '开发区校区' },
  { id: 'daxuecheng', label: '大学城校区' },
  { id: 'xihu', label: '西湖校区' },
  { id: 'jiangbei', label: '江北校区' },
  { id: 'qiaoxi', label: '桥西校区' },
  { id: 'fengtai', label: '丰台校区' },
  { id: 'pudong', label: '浦东校区' },
  { id: 'nanshan', label: '南山校区' },
  { id: 'tianhe', label: '天河校区' },
  { id: 'wuhou', label: '武侯校区' },
  { id: 'yanta', label: '雁塔校区' },
  { id: 'gulou', label: '鼓楼校区' },
  { id: 'heping', label: '和平校区' },
] as const;

export type MockCampusId = (typeof MOCK_CAMPUSES)[number]['id'];

export function campusLabelById(id: string): string {
  return MOCK_CAMPUSES.find((item) => item.id === id)?.label ?? '城东校区';
}
