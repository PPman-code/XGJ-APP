import { useId, useState, type Dispatch, type SetStateAction } from 'react';
import { ClassDetailView, ClassListView } from './ClassManagementPage';
import {
  defaultStudentDisplayFields,
  type ManagementClass,
  type ManagementData,
  type ManagementStudent,
  type StudentAttentionType,
  type StudentDisplayFieldKey,
} from './management-data';
import { Tabs } from '../../../components/ui/Tabs';
import { simulateRefresh } from '../../../preview/simulateRefresh';
import { AppPage } from './AppPage';
import { ManagementScopeToggle, type ManagementMode, type ManagementScope } from './management-shared';
import type { ScheduleData } from './SchedulePage';
import { SlidePageStack } from './SlidePageStack';
import { StudentAttentionView, StudentListView, StudentProfileView } from './StudentManagementPage';
import './management.css';

export type ManagementEntry = ManagementMode | 'createClass';
type ManagementDetail = { kind: 'student' | 'class'; id: string };

export function ManagementPage({ entry, preview, data, setData, scheduleData, backLabel, onBack, onOpenCharge }: {
  entry: ManagementEntry;
  preview: boolean;
  data: ManagementData;
  setData: Dispatch<SetStateAction<ManagementData>>;
  scheduleData: ScheduleData;
  backLabel: string;
  onBack: () => void;
  onOpenCharge: (student: ManagementStudent) => void;
}) {
  const tabsId = useId();
  const [mode, setMode] = useState<ManagementMode>(entry === 'students' ? 'students' : 'classes');
  const [scope, setScope] = useState<ManagementScope>('mine');
  const [creating, setCreating] = useState(entry === 'createClass');
  const [displayFields, setDisplayFields] = useState<readonly StudentDisplayFieldKey[]>(defaultStudentDisplayFields);
  const [attention, setAttention] = useState<StudentAttentionType | null>(null);
  const [details, setDetails] = useState<ManagementDetail[]>([]);
  const [removedWechatIds, setRemovedWechatIds] = useState<Record<string, readonly string[]>>({});

  function openDetail(kind: ManagementDetail['kind'], id: string) {
    setDetails(current => {
      const existing = current.findIndex(detail => detail.kind === kind && detail.id === id);
      return existing >= 0 ? current.slice(0, existing + 1) : [...current, { kind, id }];
    });
  }

  function closeDetail() {
    setDetails(current => current.slice(0, -1));
  }

  function saveClass(next: ManagementClass) {
    setData(current => ({
      ...current,
      classes: current.classes.some(item => item.id === next.id)
        ? current.classes.map(item => item.id === next.id ? next : item)
        : [...current.classes, next],
    }));
  }

  const studentTab = { value: 'students', label: '学员', id: `${tabsId}-student-tab`, panelId: `${tabsId}-student-panel` } as const;
  const classTab = { value: 'classes', label: '班级', id: `${tabsId}-class-tab`, panelId: `${tabsId}-class-panel` } as const;
  const list = (
    <AppPage title={mode === 'students' ? '学员管理' : '班级管理'} preview={preview} background="brand"
      backLabel={backLabel} onBack={onBack} onRefresh={simulateRefresh} scrollKey={mode}
      navTitle={<Tabs<ManagementMode> className="management-tabs" label="管理类型" value={mode}
        onValueChange={setMode} indicator="label" items={[studentTab, classTab]} />}
      actions={<ManagementScopeToggle scope={scope} onChange={setScope} />}>
      <div id={studentTab.panelId} role="tabpanel" aria-labelledby={studentTab.id} hidden={mode !== 'students'}>
        <StudentListView active={mode === 'students'} data={data} scope={scope} displayFields={displayFields}
          onDisplayFieldsChange={setDisplayFields} onOpenStudent={id => openDetail('student', id)} onOpenAttention={setAttention} />
      </div>
      <div id={classTab.panelId} role="tabpanel" aria-labelledby={classTab.id} hidden={mode !== 'classes'}>
        <ClassListView data={data} scope={scope} creating={creating} onCreatingChange={setCreating}
          onOpenClass={id => openDetail('class', id)} onSaveClass={saveClass} />
      </div>
    </AppPage>
  );

  const attentionPage = attention && (
    <StudentAttentionView preview={preview} data={data} scope={scope} attentionType={attention}
      onBack={() => setAttention(null)} onOpenStudent={id => openDetail('student', id)} onOpenCharge={onOpenCharge}
      onUpdateStudent={(id, patch) => setData(current => ({
        ...current,
        students: current.students.map(item => item.id === id ? { ...item, ...patch } : item),
      }))} />
  );

  const detailPages = details.map((detail, index) => {
    const previous = details[index - 1]?.kind;
    const returnLabel = previous === 'class' ? '返回班级详情'
      : previous === 'student' ? '返回学员详情'
      : attention ? '返回待关注学员'
      : mode === 'classes' ? '返回班级管理' : '返回学员列表';
    if (detail.kind === 'student') {
      const student = data.students.find(item => item.id === detail.id);
      return student && <StudentProfileView key={student.id} preview={preview} student={student} data={data}
        backLabel={returnLabel} onBack={closeDetail} onOpenCharge={onOpenCharge}
        onOpenClass={id => openDetail('class', id)}
        removedWechatIds={removedWechatIds[student.id] ?? []}
        onRemoveWechat={id => setRemovedWechatIds(current => ({
          ...current,
          [student.id]: [...(current[student.id] ?? []), id],
        }))} />;
    }
    const classItem = data.classes.find(item => item.id === detail.id);
    return classItem && <ClassDetailView key={classItem.id} preview={preview} classItem={classItem} data={data}
      backLabel={returnLabel} onBack={closeDetail} scheduleData={scheduleData} onSaveClass={saveClass}
      onOpenStudent={id => openDetail('student', id)}
      onDeleteClass={id => setData(current => ({ ...current, classes: current.classes.filter(item => item.id !== id) }))} />;
  });

  return <SlidePageStack pages={[list, attentionPage, ...detailPages]} />;
}
