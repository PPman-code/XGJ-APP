import { useId, type ReactNode, type Ref } from 'react';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { maskPhone, schoolStatusLabel, type DemoSchool } from './login-demo';
import './teacher-login.css';

export function SchoolSelection({ schools, phone, currentSchoolId, onSelect, onBindSchool, actionLabel = '绑定学校', headingRef, children }: {
  schools: readonly DemoSchool[];
  phone: string;
  currentSchoolId?: DemoSchool['id'];
  onSelect: (school: DemoSchool) => void;
  onBindSchool: () => void;
  actionLabel?: string;
  headingRef: Ref<HTMLHeadingElement>;
  children?: ReactNode;
}) {
  const titleId = useId();

  return <section className="teacher-login teacher-login-select-school" aria-labelledby={titleId}>
    <div className="teacher-login-intro">
      <h1 id={titleId} tabIndex={-1} ref={headingRef}>选择学校</h1>
      <p className="teacher-login-school-caption">
        {phone ? <><strong>{maskPhone(phone)}</strong> 关联的学校</> : '尚未绑定手机号'}
      </p>
    </div>
    <div className="teacher-login-schools" role="group" aria-label="学校与任职记录">
      {schools.map(school => {
        const current = school.id === currentSchoolId;
        return <Button key={school.id} className="teacher-login-school" variant="secondary"
          data-school-status={school.status} aria-current={current || undefined}
          disabled={school.status === 'inactive'} onClick={() => onSelect(school)}>
          <span className="teacher-login-school-avatar" aria-hidden="true">{Array.from(school.name.trim())[0]}</span>
          <span className="teacher-login-school-info">
            <strong>{school.name}</strong>
            <span className="teacher-login-school-meta"><span>{school.campus}</span><span className="teacher-login-school-status">{schoolStatusLabel[school.status]}</span></span>
          </span>
          {school.status !== 'inactive' && <Icon name={current ? 'check' : 'right'} size="base" />}
        </Button>;
      })}
    </div>
    {children}
    <Button className="teacher-login-school-help" variant="ghost" block onClick={onBindSchool}>{actionLabel}</Button>
  </section>;
}
