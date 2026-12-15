import { useRef, useState } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { CellGroup } from '../../../components/ui/Cell';
import { Icon } from '../../../components/ui/Icon';
import { SheetActions } from '../../../components/ui/SheetContent';
import { AbsenceReasonSheet } from './AbsenceReasonSheet';
import { PersonPickerRow } from './PersonPickerRow';
import './rollcall-absence.css';

export function RollCallAbsenceSheet({
  students,
  presentCount,
  presentChargedCount,
  absentChargedCount,
  absentChargedStudents = [],
  presentUnchargedStudents = [],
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
  absentChargedStudents?: readonly { name: string; photo?: string; chargeUnits: number }[];
  presentUnchargedStudents?: readonly { name: string; photo?: string }[];
  trialCount: number;
  trialChargedCount: number;
  notifyParents?: boolean;
  initialReasons?: Readonly<Record<string, string>>;
  onCancel: () => void;
  onConfirm: (reasons: Record<string, string>) => void;
}) {
  const [reasons, setReasons] = useState(initialReasons ?? {});
  const [pickingReasonFor, setPickingReasonFor] = useState<string | null>(null);
  const [batchPickingReason, setBatchPickingReason] = useState(false);
  const reasonTrigger = useRef<HTMLButtonElement>(null);
  const chargedCount = presentChargedCount + absentChargedCount;
  const batchReason =
    students.length > 0 && reasons[students[0].name] && students.every(s => reasons[s.name] === reasons[students[0].name])
      ? reasons[students[0].name]
      : undefined;
  void trialChargedCount;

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

  const pickingAnyReason = Boolean(pickingReasonFor || batchPickingReason);

  return <>
    <BottomSheet open mode="selection" className="rollcall-absence-sheet" title="确认提交点名"
      description={notifyParents ? '提交后将向家长推送出勤结果' : undefined} descriptionPlacement="under-title"
      onOpenChange={open => { if (!open && !pickingAnyReason) onCancel(); }}
      onCloseRequest={() => { if (!pickingAnyReason) onCancel(); }}
      footer={<SheetActions secondary={{ label: '取消', onClick: onCancel }} primary={{ label: '确认提交', onClick: submit }} />}>
      <div className="rollcall-confirm-stats" role="group" aria-label="点名统计">
        <div className="rollcall-confirm-stat">
          <strong className="rollcall-confirm-stat-value">{presentCount}</strong>
          <span className="rollcall-confirm-stat-label">出勤</span>
        </div>
        <div className="rollcall-confirm-stat">
          <strong className="rollcall-confirm-stat-value">{students.length}</strong>
          <span className="rollcall-confirm-stat-label">缺勤</span>
        </div>
        <div className="rollcall-confirm-stat">
          <strong className="rollcall-confirm-stat-value">{chargedCount}</strong>
          <span className="rollcall-confirm-stat-label">计费</span>
        </div>
        <div className="rollcall-confirm-stat">
          <strong className="rollcall-confirm-stat-value">{trialCount}</strong>
          <span className="rollcall-confirm-stat-label">试听</span>
        </div>
      </div>
      {(presentUnchargedStudents.length > 0 || absentChargedStudents.length > 0) && (
        <div className="rollcall-confirm-anomalies">
          {presentUnchargedStudents.length > 0 && (
            <div className="rollcall-confirm-anomaly-group" role="group" aria-label="出勤未计费">
              <span className="rollcall-confirm-anomaly-label">出勤未计费：</span>
              <p className="rollcall-confirm-anomaly-names">
                {presentUnchargedStudents.map(({ name }) => name).join('、')}
              </p>
            </div>
          )}
          {absentChargedStudents.length > 0 && (
            <div className="rollcall-confirm-anomaly-group" role="group" aria-label="计费未出勤">
              <span className="rollcall-confirm-anomaly-label">计费未出勤：</span>
              <p className="rollcall-confirm-anomaly-names">
                {absentChargedStudents.map(({ name }) => name).join('、')}
              </p>
            </div>
          )}
        </div>
      )}
      {students.length > 0 && (
        <div className="rollcall-absence-list">
          <div className="rollcall-absence-header">
            <span className="rollcall-absence-title">缺勤学员</span>
            <button
              type="button"
              className="rollcall-absence-batch-btn"
              aria-label="批量设置缺勤原因"
              aria-haspopup="dialog"
              onClick={event => {
                reasonTrigger.current = event.currentTarget;
                setBatchPickingReason(true);
              }}
            >
              <span>{batchReason ?? '缺勤原因'}</span>
              <Icon name="down" size="xs" />
            </button>
          </div>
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
    </BottomSheet>
    {pickingReasonFor && <AbsenceReasonSheet name={pickingReasonFor} value={reasons[pickingReasonFor]} stackLevel={2}
      finalFocus={reasonTrigger} onSelect={selectReason} onClose={() => setPickingReasonFor(null)} />}
    {batchPickingReason && (
      <AbsenceReasonSheet
        name="全部缺勤学员"
        title="批量设置缺勤原因"
        value={batchReason}
        stackLevel={2}
        finalFocus={reasonTrigger}
        onSelect={value => {
          setReasons(Object.fromEntries(students.map(({ name }) => [name, value])));
          setBatchPickingReason(false);
        }}
        onClose={() => setBatchPickingReason(false)}
      />
    )}
  </>;
}
