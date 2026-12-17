/**
 * 教室清单（演示数据）：新增排课的「选择上课教室」和修改排课的「上课教室」共用同一份，
 * 按校区过滤（城东校区 01 / 02 / 03 / 05 与在线课堂，城西校区 04 / 06）。
 */
export const scheduleRooms: readonly { campus: string; room: string }[] = [
  { campus: '城东校区', room: '教室 01' },
  { campus: '城东校区', room: '教室 03' },
  { campus: '城东校区', room: '教室 02' },
  { campus: '城西校区', room: '教室 04' },
  { campus: '城东校区', room: '在线课堂' },
  { campus: '城东校区', room: '教室 05' },
  { campus: '城西校区', room: '教室 06' },
];
