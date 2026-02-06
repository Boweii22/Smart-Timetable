import { useState } from 'react';
import { useStore } from '../../store';
import type { SessionLog } from '../../types';
import { format } from 'date-fns';

function generateId(): string {
  return `log_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function SessionFeedback({
  blockId,
  onClose,
}: {
  blockId: string;
  onClose: () => void;
}) {
  const [feedback, setFeedback] = useState<'too_easy' | 'okay' | 'too_hard' | null>(null);
  const timetable = useStore((s) => s.timetable);
  const addSessionLog = useStore((s) => s.addSessionLog);
  const setStreak = useStore((s) => s.setStreak);
  const streak = useStore((s) => s.streak);

  const block = timetable.find((b) => b.id === blockId);

  const handleSubmit = () => {
    if (!block) return;
    const log: SessionLog = {
      id: generateId(),
      blockId: block.id,
      subjectId: block.subjectId,
      topicId: block.topicId,
      startedAt: new Date(Date.now() - block.durationMinutes * 60 * 1000).toISOString(),
      completedAt: new Date().toISOString(),
      plannedMinutes: block.durationMinutes,
      actualMinutes: block.durationMinutes,
      status: 'completed',
      feedback: feedback ?? undefined,
    };
    addSessionLog(log);

    const today = format(new Date(), 'yyyy-MM-dd');
    const last = streak.lastStudyDate;
    let newStreak = streak.currentStreak;
    if (last) {
      const yesterday = format(new Date(Date.now() - 864e5), 'yyyy-MM-dd');
      if (last === today) newStreak = streak.currentStreak;
      else if (last === yesterday) newStreak = streak.currentStreak + 1;
      else newStreak = 1;
    } else {
      newStreak = 1;
    }
    setStreak({
      currentStreak: newStreak,
      longestStreak: Math.max(streak.longestStreak, newStreak),
      lastStudyDate: today,
    });

    onClose();
  };

  return (
    <div className="session-feedback-overlay" role="dialog" aria-labelledby="feedback-title">
      <div className="session-feedback">
        <h2 id="feedback-title">How was that session?</h2>
        <div className="feedback-options">
          {(['too_easy', 'okay', 'too_hard'] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              className={`feedback-btn ${feedback === opt ? 'active' : ''}`}
              onClick={() => setFeedback(opt)}
            >
              {opt === 'too_easy' && 'Too easy'}
              {opt === 'okay' && 'Okay'}
              {opt === 'too_hard' && 'Too hard'}
            </button>
          ))}
        </div>
        <div className="feedback-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Skip
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
          >
            Done
          </button>
        </div>
      </div>
      <style>{`
        .session-feedback-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 1rem; }
        .session-feedback { background: var(--bg-card); border-radius: var(--radius-lg); padding: 1.5rem; max-width: 360px; width: 100%; box-shadow: var(--shadow-lg); }
        .session-feedback h2 { margin: 0 0 1rem; font-size: 1.25rem; }
        .feedback-options { display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1.25rem; }
        .feedback-btn { padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--bg-base); text-align: left; font-size: 1rem; }
        .feedback-btn.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
        .feedback-actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
        .btn { padding: 0.5rem 1rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; }
        .btn-ghost { background: transparent; color: var(--ink-muted); }
        .btn-primary { background: var(--accent); color: white; }
      `}</style>
    </div>
  );
}
