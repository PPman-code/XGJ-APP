import type { IconName } from '../../../../components/ui/Icon';
import type { EnrollmentProjectKind } from './enrollment-model';

/**
 * 收费项目类型图标：用用户 iconfont 里的专用图标（保留原始颜色）。
 * 课程→选课 xuanke1、班级→选班 xuanban1、套餐→电子钱包 dianziqianbao、
 * 物品→选物 xuanwu、储值卡→储存卡 chucunka；收费模板没有专用图标，沿用文档类图标。
 */
export const KIND_ICON_MAP: Record<EnrollmentProjectKind, IconName> = {
  课程: 'xuanke1',
  班级: 'xuanban1',
  套餐: 'dianziqianbao',
  物品: 'xuanwu',
  储值卡: 'chucunka',
  收费模板: 'file-copy-line',
};
