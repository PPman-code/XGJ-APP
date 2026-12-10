import { useState } from 'react';
import { Toggle } from '../../../components/ui/Toggle';
import { scheduleAvailabilityHint } from './PersonPickerAvailability';
import { SearchSelectionSheet, type SearchSelectionSheetProps } from './SearchSelectionSheet';

type Props = Omit<SearchSelectionSheetProps, 'searchPlaceholder' | 'emptyText' | 'countUnit' | 'hideSearch' |
  'showCampusFilter' | 'description' | 'campuses' | 'defaultCampus' | 'hintAccessory'> & (
  | { kind: 'course' | 'group'; campus?: never; showTimeHint?: never; hasAvailability?: never }
  | {
    kind: 'room';
    campus: { id: string; label: string };
    showTimeHint?: boolean;
    /** 有时段、能算出教室忙闲时才为 true；否则不给开关，避免开关点了没反应。 */
    hasAvailability?: boolean;
  }
);

export function ScheduleChoiceSheet({ kind, campus, options, showTimeHint, hasAvailability, ...props }: Props) {
  // 忙闲开关只在这一次打开里有效，弹层关闭即卸载，下次进来回到「显示」。
  const [showAvailability, setShowAvailability] = useState(true);
  const searchTarget = kind === 'course' ? '课程' : '班级';
  const availabilityToggle = kind === 'room' && hasAvailability;
  const visibleOptions = availabilityToggle && !showAvailability
    ? options.map(option => (typeof option === 'string' ? option : { ...option, trailing: undefined }))
    : options;
  return <SearchSelectionSheet
    {...props}
    options={campus ? visibleOptions.filter(option => typeof option !== 'string' && option.campus === campus.id) : visibleOptions}
    // 时段没选时，标题下面用小字提示「会按所选时段算忙闲」，和选择老师的提示同一规格。
    description={showTimeHint ? <span className="sheet-title-hint">{scheduleAvailabilityHint}</span> : undefined}
    // 教室受班级校区限制，这条约束单独占选项上方一整格，左对齐；忙闲开关跟在它右端。
    hint={campus ? `班级所在校区：${campus.label}` : undefined}
    hintAccessory={availabilityToggle ? <span className="sheet-list-hint-toggle">
      <span className="sheet-list-hint-toggle-text" aria-hidden="true">显示闲忙</span>
      <Toggle size="sm" label="显示教室忙闲" checked={showAvailability} onChange={setShowAvailability} />
    </span> : undefined}
    searchLabel={`搜索${searchTarget}`}
    searchPlaceholder={`搜索${searchTarget}名称`}
    emptyText={kind === 'room' ? '该校区暂无教室' : `没有匹配的${searchTarget}`}
    hideSearch={kind === 'room'}
  />;
}
