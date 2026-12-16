import type { StudentLessonMark } from './student-statuses';

export function StudentLessonBadges({ mark, className }: { mark?: StudentLessonMark; className: string }) {
  if (!mark) return null;
  const tags = typeof mark === 'string' ? [mark] : mark;

  return (
    <span className="student-lesson-badges">
      {tags.map(tag => <span key={tag} className={className} data-tag={tag}>{tag}</span>)}
    </span>
  );
}
