import type { RefObject } from 'react';
import { BottomSheet } from './BottomSheet';
import { SheetActions } from './SheetContent';
import { WheelPicker, type WheelColumn } from './WheelPicker';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  columns: WheelColumn[];
  value: string[];
  onChange: (value: string[]) => void;
  onConfirm: () => void;
  confirmDisabled?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}

/** Classic picker composition. The caller owns draft state and cascading rules. */
export function Picker({ open, onOpenChange, title, columns, value, onChange, onConfirm, confirmDisabled, finalFocus }: Props) {
  return <BottomSheet
    open={open}
    onOpenChange={onOpenChange}
    title={title}
    className="picker-sheet"
    finalFocus={finalFocus}
    footer={<SheetActions
      secondary={{ label: '取消', onClick: () => onOpenChange(false) }}
      primary={{ label: '确定', disabled: confirmDisabled, onClick: () => { onConfirm(); onOpenChange(false); } }}
    />}
  >
    <WheelPicker label={title} columns={columns} value={value} onChange={onChange} />
  </BottomSheet>;
}
