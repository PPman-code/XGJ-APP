import type { RefObject } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { SearchSelectionSheet } from './SearchSelectionSheet';
import { ENROLLMENT_CAMPUSES } from './enrollment/enrollment-model';
import './CampusPickerSheet.css';

export interface CampusOption {
  id: string;
  label: string;
  location?: string;
}

export interface CampusPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  currentCampus: string;
  options?: readonly CampusOption[];
  showLocation?: boolean;
  onSelect: (id: string) => void;
  preview?: boolean;
  stacked?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}

/**
 * 通用业务组件：校区选择弹层。搜索交互与课程 / 班级选择完全一致——
 * 搜索就在弹层里完成，不跳全屏搜索页。
 */
export function CampusPickerSheet({
  open,
  onOpenChange,
  title = '选择校区',
  currentCampus,
  options = ENROLLMENT_CAMPUSES,
  showLocation = true,
  onSelect,
  preview = false,
  stacked,
  finalFocus,
}: CampusPickerSheetProps) {
  return <SearchSelectionSheet
    open={open}
    onOpenChange={onOpenChange}
    title={title}
    stacked={stacked}
    options={options.map(campus => ({
      value: campus.id,
      label: campus.label,
      description: showLocation && campus.location ? (
        <span className="campus-picker-location">
          <Icon name="location" size="xs" />
          <span>{campus.location}</span>
        </span>
      ) : undefined,
    }))}
    value={currentCampus}
    onSelect={onSelect}
    searchLabel={`搜索${title}`}
    searchPlaceholder="请输入校区名称搜索"
    emptyText="没有匹配的校区"
    preview={preview}
    finalFocus={finalFocus}
  />;
}
