import { scheduleAvailabilityHint } from './PersonPickerAvailability';
import { SearchSelectionSheet, type SearchSelectionSheetProps } from './SearchSelectionSheet';

type Props = Omit<SearchSelectionSheetProps, 'searchPlaceholder' | 'emptyText' | 'countUnit' | 'hideSearch' |
  'showCampusFilter' | 'description' | 'campuses' | 'defaultCampus'> & (
  | { kind: 'course'; campus?: never; showTimeHint?: never }
  | {
    kind: 'room';
    campus: { id: string; label: string };
    showTimeHint?: boolean;
  }
);

/**
 * 课程 / 教室两个轻量列表。班级走 ClassChoiceSheet（带筛选），不在这里。
 * 忙闲只由入参决定，弹层里不放开关：正式业务按上课时段自动判断，预览里由右侧「页面配置」控制。
 */
export function ScheduleChoiceSheet({ kind, campus, options, showTimeHint, ...props }: Props) {
  return <SearchSelectionSheet
    {...props}
    options={campus ? options.filter(option => typeof option !== 'string' && option.campus === campus.id) : options}
    // 时段没选时，标题下面用小字提示「会按所选时段算忙闲」，和选择老师的提示同一规格。
    description={showTimeHint ? <span className="sheet-title-hint">{scheduleAvailabilityHint}</span> : undefined}
    // 教室受班级校区限制，这条约束单独占选项上方一整格，左对齐。
    hint={campus ? `班级所在校区：${campus.label}` : undefined}
    searchLabel={`搜索${kind === 'course' ? '课程' : '教室'}`}
    searchPlaceholder={`搜索${kind === 'course' ? '课程' : '教室'}名称`}
    emptyText={kind === 'room' ? '该校区暂无教室' : '没有匹配的课程'}
    hideSearch={kind === 'room'}
  />;
}
