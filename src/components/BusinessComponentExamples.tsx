import { useState } from 'react';
import { CampusPickerSheet } from '../pages/teacher-app/v1/CampusPickerSheet';
import { StudentPickerPage } from '../pages/teacher-app/v1/StudentPickerPage';
import { campusLabel, createSeedStudents, ENROLLMENT_CAMPUSES, type EnrollmentStudent } from '../pages/teacher-app/v1/enrollment/enrollment-model';
import { Cell, CellGroup } from './ui/Cell';

const DEMO_STUDENTS = createSeedStudents();

export function BusinessComponentExamples({ preview, only }: { preview: boolean; only?: 'campus' | 'student' }) {
  const [studentOpen, setStudentOpen] = useState(false);
  const [studentMultiOpen, setStudentMultiOpen] = useState(false);
  const [campusOpen, setCampusOpen] = useState(false);
  const [selected, setSelected] = useState<EnrollmentStudent>(DEMO_STUDENTS[0]);
  const [selectedMultiple, setSelectedMultiple] = useState<EnrollmentStudent[]>(() => DEMO_STUDENTS.slice(0, 2));
  const [campusId, setCampusId] = useState<string>(ENROLLMENT_CAMPUSES[0].id);

  if (studentOpen) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 'calc(var(--z-index-overlay) - 1)' }}>
        <StudentPickerPage
          preview={preview}
          students={DEMO_STUDENTS}
          selectedStudentId={selected.id}
          onSelect={(student) => {
            setSelected(student);
            setStudentOpen(false);
          }}
          onBack={() => setStudentOpen(false)}
        />
      </div>
    );
  }

  if (studentMultiOpen) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 'calc(var(--z-index-overlay) - 1)' }}>
        <StudentPickerPage
          preview={preview}
          title="选择学员"
          multiple
          students={DEMO_STUDENTS}
          selectedStudentIds={selectedMultiple.map((item) => item.id)}
          onConfirmMultiple={(students) => {
            setSelectedMultiple(students);
            setStudentMultiOpen(false);
          }}
          onBack={() => setStudentMultiOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="demo-section">
      <CellGroup label="业务选择">
        {only !== 'student' && <Cell
          label="选择校区"
          value={campusLabel(campusId)}
          arrow
          onClick={() => setCampusOpen(true)}
        />}
        {only !== 'campus' && <Cell
          label="选择学员"
          value={`${selected.name} · ${campusLabel(selected.campus)}`}
          arrow
          onClick={() => setStudentOpen(true)}
        />}
        {only !== 'campus' && <Cell
          label="选择学员（多选）"
          value={selectedMultiple.length ? `已选 ${selectedMultiple.length} 人` : '请选择'}
          arrow
          onClick={() => setStudentMultiOpen(true)}
        />}
      </CellGroup>
      <CampusPickerSheet
        open={campusOpen}
        onOpenChange={setCampusOpen}
        currentCampus={campusId}
        onSelect={setCampusId}
        preview={preview}
      />
    </div>
  );
}
