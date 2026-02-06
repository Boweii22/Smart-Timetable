import { useState } from 'react';
import { useStore } from '../../store';
import type { SessionLog } from '../../types';
import { format } from 'date-fns';

function generateId(): string {
  return `log_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

type SessionStatus = 'completed' | 'skipped' | 'interrupted' | 'overrun';

export default function SessionFeedback({
  blockId,
  onClose,
  defaultStatus,
}: {
  blockId: string;
  onClose: () => void;
  defaultStatus?: SessionStatus;
}) {
  const [status, setStatus] = useState<SessionStatus>(defaultStatus ?? 'completed');
  const [feedback, setFeedback] = useState<'too_easy' | 'okay' | 'too_hard' | null>(null);
  const [actualMinutes, setActualMinutes] = useState<string>('');
  const [focusScore, setFocusScore] = useState<number>(70);
  const timetable = useStore((s) => s.timetable);
  const addSessionLog = useStore((s) => s.addSessionLog);
  const setStreak = useStore((s) => s.setStreak);
  const streak = useStore((s) => s.streak);
  const updateTopic = useStore((s) => s.updateTopic);

  const block = timetable.find((b) => b.id === blockId);

  const handleSubmit = () => {
    if (!block) return;
    const actual = status === 'overrun' && actualMinutes ? Math.max(0, parseInt(actualMinutes, 10) || block.durationMinutes) : block.durationMinutes;
    const log: SessionLog = {
      id: generateId(),
      blockId: block.id,
      subjectId: block.subjectId,
      topicId: block.topicId,
      startedAt: new Date(Date.now() - block.durationMinutes * 60 * 1000).toISOString(),
      completedAt: status === 'skipped' ? undefined : new Date().toISOString(),
      plannedMinutes: block.durationMinutes,
      actualMinutes: status === 'skipped' ? undefined : actual,
      status,
      feedback: status === 'completed' ? (feedback ?? undefined) : undefined,
      focusScore: status === 'completed' ? focusScore : undefined,
    };
    addSessionLog(log);

    if (status === 'completed' && actual > 0) {
      const sub = useStore.getState().subjects.find((s) => s.id === block.subjectId);
      const topic = sub?.topics.find((t) => t.id === block.topicId);
      if (topic) {
        updateTopic(block.subjectId, block.topicId, {
          hoursStudied: topic.hoursStudied + actual / 60,
          lastStudiedAt: new Date().toISOString(),
          lastRevisionAt: new Date().toISOString(),
        });
      }
    }

    if (status === 'completed') {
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
    }

    onClose();
  };

  return (
    <div className="session-feedback-overlay" role="dialog" aria-labelledby="feedback-title">
      <div className="session-feedback">
        <h2 id="feedback-title">Session outcome</h2>
        <div className="feedback-section">
          <label className="feedback-label">What happened?</label>
          <div className="status-options">
            {(['completed', 'skipped', 'interrupted', 'overrun'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                className={`feedback-btn ${status === opt ? 'active' : ''}`}
                onClick={() => setStatus(opt)}
              >
                {opt === 'completed' && 'Completed'}
                {opt === 'skipped' && 'Skipped'}
                {opt === 'interrupted' && 'Interrupted'}
                {opt === 'overrun' && 'Overrun'}
              </button>
            ))}
          </div>
        </div>

        {status === 'overrun' && (
          <div className="feedback-section">
            <label className="feedback-label">Actual minutes studied</label>
            <input
              type="number"
              min="1"
              max="180"
              value={actualMinutes}
              onChange={(e) => setActualMinutes(e.target.value)}
              placeholder={block ? String(block.durationMinutes) : ''}
              className="feedback-input"
            />
          </div>
        )}

        {status === 'completed' && (
          <>
            <div className="feedback-section">
              <label className="feedback-label">How did it feel?</label>
              <div className="feedback-options">
                {(['too_easy', 'okay', 'too_hard'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`feedback-btn small ${feedback === opt ? 'active' : ''}`}
                    onClick={() => setFeedback(opt)}
                  >
                    {opt === 'too_easy' && 'Too easy'}
                    {opt === 'okay' && 'Okay'}
                    {opt === 'too_hard' && 'Too hard'}
                  </button>
                ))}
              </div>
            </div>
            <div className="feedback-section">
              <label className="feedback-label">Focus score (0–100)</label>
              <div className="focus-row">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={focusScore}
                  onChange={(e) => setFocusScore(Number(e.target.value))}
                  className="focus-slider"
                />
                <span className="focus-value">{focusScore}</span>
              </div>
            </div>
          </>
        )}

        <div className="feedback-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {status === 'completed' ? 'Skip logging' : 'Cancel'}
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit}>
            Save
          </button>
        </div>
      </div>
      <style>{`
        .session-feedback-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 1rem; }
        .session-feedback { background: var(--bg-card); border-radius: var(--radius-lg); padding: 1.5rem; max-width: 380px; width: 100%; box-shadow: var(--shadow-lg); max-height: 90vh; overflow-y: auto; }
        .session-feedback h2 { margin: 0 0 1rem; font-size: 1.25rem; }
        .feedback-section { margin-bottom: 1.25rem; }
        .feedback-label { display: block; font-weight: 500; font-size: 0.9rem; margin-bottom: 0.5rem; }
        .status-options, .feedback-options { display: flex; flex-direction: column; gap: 0.5rem; }
        .feedback-btn { padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--bg-base); text-align: left; font-size: 1rem; }
        .feedback-btn.small { padding: 0.5rem; font-size: 0.9rem; }
        .feedback-btn.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
        .feedback-input { width: 100%; padding: 0.5rem 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 1rem; }
        .focus-row { display: flex; align-items: center; gap: 0.75rem; }
        .focus-slider { flex: 1; }
        .focus-value { font-family: var(--font-mono); font-weight: 500; min-width: 2rem; }
        .feedback-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1rem; }
        .btn { padding: 0.5rem 1rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; }
        .btn-ghost { background: transparent; color: var(--ink-muted); }
        .btn-primary { background: var(--accent); color: white; }
      `}</style>
    </div>
  );
}
