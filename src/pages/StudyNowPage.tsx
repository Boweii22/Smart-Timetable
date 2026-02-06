import { useState, useEffect, useMemo } from 'react';
import { format, addWeeks } from 'date-fns';
import { useStore } from '../store';
import { getWeekStart } from '../lib/timetableGenerator';
import { getRecommendedNow, getNextUpcoming } from '../lib/recommendations';
import { requestNotificationPermission } from '../lib/notifications';
import PomodoroTimer from '../components/study/PomodoroTimer';
import SessionFeedback from '../components/study/SessionFeedback';

export default function StudyNowPage() {
  const timetable = useStore((s) => s.timetable);
  const preferences = useStore((s) => s.preferences);
  const streak = useStore((s) => s.streak);
  const [now, setNow] = useState(new Date());
  const [activeBlock, setActiveBlock] = useState<ReturnType<typeof getRecommendedNow>>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [completedBlockId, setCompletedBlockId] = useState<string | null>(null);
  const [notifAsked, setNotifAsked] = useState(false);

  useEffect(() => {
    if (notifAsked || !preferences.notificationsEnabled) return;
    requestNotificationPermission().then(() => setNotifAsked(true));
  }, [preferences.notificationsEnabled, notifAsked]);

  const blocksThisWeek = useMemo(() => {
    const weekStart = getWeekStart(new Date());
    const startStr = format(weekStart, 'yyyy-MM-dd');
    const endStr = format(addWeeks(weekStart, 1), 'yyyy-MM-dd');
    return timetable.filter((b) => {
      const d = b.scheduledAt.slice(0, 10);
      return d >= startStr && d < endStr;
    });
  }, [timetable]);

  useEffect(() => {
    const rec = getRecommendedNow(blocksThisWeek, now);
    const next = getNextUpcoming(blocksThisWeek, now);
    setActiveBlock(rec ?? next);
  }, [blocksThisWeek, now]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const handleSessionComplete = () => {
    setShowFeedback(true);
    if (activeBlock) setCompletedBlockId(activeBlock.id);
  };

  const handleFeedbackDone = () => {
    setShowFeedback(false);
    setCompletedBlockId(null);
    setNow(new Date());
  };

  return (
    <div className="study-now-page">
      <div className="streak-badge">
        <span className="streak-num">{streak.currentStreak}</span>
        <span className="streak-label">day streak</span>
      </div>

      <h1 className="page-title">What should I study now?</h1>

      {activeBlock ? (
        <div className="recommended-card">
          <div
            className="recommended-color"
            style={{ background: activeBlock.color }}
          />
          <div className="recommended-body">
            <span className="rec-subject">{activeBlock.subjectName}</span>
            <span className="rec-topic">{activeBlock.topicName}</span>
            <span className="rec-meta">
              {activeBlock.sessionType} · {activeBlock.durationMinutes} min
            </span>
          </div>
          {preferences.pomodoroEnabled && (
            <PomodoroTimer
              minutes={activeBlock.durationMinutes}
              onComplete={handleSessionComplete}
            />
          )}
          {!preferences.pomodoroEnabled && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSessionComplete}
            >
              Start session
            </button>
          )}
        </div>
      ) : (
        <div className="no-session">
          <p>No sessions scheduled for today. Check your timetable or add availability.</p>
        </div>
      )}

      {showFeedback && completedBlockId && (
        <SessionFeedback
          blockId={completedBlockId}
          onClose={handleFeedbackDone}
        />
      )}

      <style>{`
        .study-now-page { max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.5rem; }
        .streak-badge { display: inline-flex; align-items: baseline; gap: 0.35rem; padding: 0.35rem 0.75rem; background: var(--accent-warm-soft); border-radius: var(--radius-lg); width: fit-content; }
        .streak-num { font-size: 1.5rem; font-weight: 700; color: var(--accent-warm); font-family: var(--font-mono); }
        .streak-label { font-size: 0.9rem; color: var(--ink-muted); }
        .page-title { margin: 0; font-size: 1.5rem; font-weight: 600; }
        .recommended-card {
          background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg);
          overflow: hidden; box-shadow: var(--shadow-md); padding: 1.25rem;
        }
        .recommended-color { height: 4px; margin: -1.25rem -1.25rem 1rem -1.25rem; }
        .recommended-body { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 1rem; }
        .rec-subject { font-weight: 600; font-size: 1.1rem; }
        .rec-topic { color: var(--ink-muted); }
        .rec-meta { font-size: 0.85rem; color: var(--ink-subtle); }
        .no-session { padding: 1.5rem; background: var(--bg-card); border-radius: var(--radius-lg); color: var(--ink-muted); text-align: center; }
        .btn { padding: 0.65rem 1.25rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; }
        .btn-primary { background: var(--accent); color: white; }
      `}</style>
    </div>
  );
}
