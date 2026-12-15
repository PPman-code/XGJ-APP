import type { ComponentProps } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { SheetSelectionList } from '../../../components/ui/SheetContent';

const reasonOptions = ['事假', '病假', '未请假', '其他'].map(label => ({ value: label, label }));

/** 点名确认弹层与排课详情共用的缺勤原因单选弹层，选项和交互保持一处维护。 */
export function AbsenceReasonSheet({ name, title, value, stackLevel, finalFocus, onSelect, onClose }: {
  name: string;
  title?: string;
  value?: string;
  stackLevel?: number;
  finalFocus?: ComponentProps<typeof BottomSheet>['finalFocus'];
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  return <BottomSheet open stacked stackLevel={stackLevel} mode="selection" title={title ?? `${name}的缺勤原因`}
    onOpenChange={open => { if (!open) onClose(); }}
    finalFocus={finalFocus}>
    <SheetSelectionList label="缺勤原因" options={reasonOptions} value={value ?? ''}
      onChange={onSelect} onReselect={onSelect} />
  </BottomSheet>;
}
