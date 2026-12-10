export interface MockCampus {
  id: string;
  label: string;
  location?: string;
}

export const MOCK_CAMPUSES: readonly MockCampus[] = [
  { id: 'east', label: '城东校区', location: '麓山南路 288 号' },
  { id: 'south', label: '城南校区', location: '韶山中路 412 号' },
  { id: 'west', label: '城西校区', location: '枫林三路 168 号' },
  { id: 'north', label: '城北校区' },
  { id: 'center', label: '市中心校区', location: '五一大道 800 号' },
  { id: 'binjiang', label: '滨江校区', location: '湘江中路 36 号' },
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

const hunanCampusLabels: Record<string, string> = {
  east: '岳麓校区',
  south: '雨花校区',
  west: '梅溪湖校区',
  north: '开福校区',
  center: '芙蓉校区',
  binjiang: '天心校区',
  gaoxin: '望城校区',
  kaifa: '星沙校区',
  daxuecheng: '浏阳校区',
  xihu: '宁乡校区',
  jiangbei: '株洲校区',
  qiaoxi: '湘潭校区',
  fengtai: '衡阳校区',
  pudong: '岳阳校区',
  nanshan: '常德校区',
  tianhe: '益阳校区',
  wuhou: '娄底校区',
  yanta: '郴州校区',
  gulou: '永州校区',
  heping: '怀化校区',
};

export const HUNAN_CAMPUS_OPTIONS = MOCK_CAMPUSES.map(campus => ({
  ...campus,
  label: hunanCampusLabels[campus.id] ?? campus.label,
}));

export function campusLabelById(id: string): string {
  return MOCK_CAMPUSES.find((item) => item.id === id)?.label ?? '城东校区';
}
