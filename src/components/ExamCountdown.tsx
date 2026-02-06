import { useMemo } from 'react';
import { format, differenceInDays } from 'date-fns';
import { useStore } from '../store';

export default function ExamCountdown() {
  const subjects = useStore((s) => s.subjects);

  const upcoming = useMemo(() => {
    return subjects
      .filter((s) => s.examDate && new Date(s.examDate) >= new Date())
      .map((s) => ({
        name: s.name,
        date: s.examDate!,
        daysLeft: differenceInDays(new Date(s.examDate!), new Date()),
      }))
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 3);
  }, [subjects]);

  if (upcoming.length === 0) return null;

  return (
    <div className="exam-countdown" role="region" aria-label="Exam countdown">
      {upcoming.map((e) => (
        <div key={e.name} className="countdown-item">
          <span className="countdown-name">{e.name}</span>
          <span className="countdown-days">{e.daysLeft} day{e.daysLeft !== 1 ? 's' : ''}</span>
          <span className="countdown-date">{format(new Date(e.date), 'd MMM yyyy')}</span>
        </div>
      ))}
      <style>{`
        .exam-countdown { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
        .countdown-item {
          display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.35rem 0.65rem;
          background: var(--accent-soft); border-radius: var(--radius-md); font-size: 0.85rem;
        }
        .countdown-name { font-weight: 500; }
        .countdown-days { color: var(--accent); font-family: var(--font-mono); font-weight: 600; }
        .countdown-date { color: var(--ink-subtle); font-size: 0.8rem; }
      `}</style>
    </div>
  );
}
