import { useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { CellGroup } from '../../../components/ui/Cell';
import { Icon } from '../../../components/ui/Icon';
import { SheetActions, SheetSelectionList } from '../../../components/ui/SheetContent';
import { PersonPickerRow } from './PersonPickerRow';
import './rollcall-absence.css';

const reasonOptions = ['事假', '病假', '未请假', '其他'].map(label => ({ value: label, label }));

export function RollCallAbsenceSheet({
  students,
  presentCount,
  presentChargedCount,
  absentChargedCount,
  trialCount,
  trialChargedCount,
  notifyParents,
  initialReasons,
  onCancel,
  onConfirm,
}: {
  students: readonly { name: string; photo?: string }[];
  presentCount: number;
  presentChargedCount: number;
  absentChargedCount: number;
  trialCount: number;
  trialChargedCount: number;
  notifyParents?: boolean;
  initialReasons?: Readonly<Record<string, string>>;
  onCancel: () => void;
  onConfirm: (reasons: Record<string, string>) => void;
}) {
  const [reasons, setReasons] = useState(initialReasons ?? {});
  const [expanded, setExpanded] = useState(false);
  const [pickingReasonFor, setPickingReasonFor] = useState<string | null>(null);
  const reasonTrigger = useRef<HTMLButtonElement>(null);

  function selectReason(value: string) {
    if (!pickingReasonFor) return;
    setReasons(current => ({ ...current, [pickingReasonFor]: value }));
    setPickingReasonFor(null);
  }

  function submit() {
    onConfirm(
      Object.fromEntries(
        students.filter(({ name }) => Boolean(reasons[name])).map(({ name }) => [name, reasons[name]]),
      ),
    );
  }

  return <BottomSheet open mode="selection" className="rollcall-absence-sheet" title="确认提交点名"
    description={notifyParents ? '提交后将向家长推送出勤结果' : undefined} descriptionPlacement="under-title"
    onOpenChange={open => { if (!open) onCancel(); }}
    footer={<SheetActions secondary={{ label: '取消', onClick: onCancel }} primary={{ label: '确认提交', onClick: submit }} />}>
    <div className="rollcall-confirm-stats" role="group" aria-label="点名统计">
      <div className="rollcall-confirm-stat">
        <span className="rollcall-confirm-stat-sub">计费 {presentChargedCount}</span>
        <strong className="rollcall-confirm-stat-value">{presentCount}</strong>
        <span className="rollcall-confirm-stat-label">出勤</span>
      </div>
      {students.length > 0 ? (
        <button
          type="button"
          className="rollcall-confirm-stat rollcall-confirm-stat--interactive"
          aria-expanded={expanded}
          onClick={() => setExpanded(current => !current)}
        >
          <span className="rollcall-confirm-stat-sub">计费 {absentChargedCount}</span>
          <strong className="rollcall-confirm-stat-value">{students.length}</strong>
          <span className="rollcall-confirm-stat-label">
            <span>缺勤</span>
            <Icon name="down" size="xs" className="rollcall-confirm-stat-arrow" />
          </span>
        </button>
      ) : (
        <div className="rollcall-confirm-stat">
          <span className="rollcall-confirm-stat-sub">计费 0</span>
          <strong className="rollcall-confirm-stat-value">0</strong>
          <span className="rollcall-confirm-stat-label">缺勤</span>
        </div>
      )}
      <div className="rollcall-confirm-stat">
        <span className="rollcall-confirm-stat-sub">计费 {trialChargedCount}</span>
        <strong className="rollcall-confirm-stat-value">{trialCount}</strong>
        <span className="rollcall-confirm-stat-label">试听</span>
      </div>
    </div>
    {expanded && students.length > 0 && (
      <div className="rollcall-absence-list">
        <CellGroup variant="block" label="缺勤学员">
          {students.map(({ name, photo }) => <PersonPickerRow key={name} name={name} identity={name} photo={photo}
            selected={false} onSelect={() => setPickingReasonFor(name)}
            trailing={<Button variant="text" className="rollcall-absence-trigger"
              aria-label={`${name}的缺勤原因`} aria-haspopup="dialog"
              data-selected={Boolean(reasons[name]) || undefined}
              onClick={event => {
                reasonTrigger.current = event.currentTarget;
                setPickingReasonFor(name);
              }}>
              {reasons[name] ?? '选填'}<Icon name="right" size="sm" />
            </Button>} />)}
        </CellGroup>
      </div>
    )}
    {pickingReasonFor && <BottomSheet open stacked mode="selection" title={`${pickingReasonFor}的缺勤原因`}
      onOpenChange={open => { if (!open) setPickingReasonFor(null); }}
      onBack={() => setPickingReasonFor(null)} finalFocus={reasonTrigger}>
      <SheetSelectionList label="缺勤原因" options={reasonOptions} value={reasons[pickingReasonFor] ?? ''}
        onChange={selectReason} onReselect={selectReason} />
    </BottomSheet>}
  </BottomSheet>;
}
