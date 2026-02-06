import { useState, useEffect, useRef } from 'react';

export default function PomodoroTimer({
  minutes,
  onComplete,
}: {
  minutes: number;
  onComplete: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(minutes * 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running && secondsLeft > 0) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            onComplete();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, onComplete]);

  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;

  return (
    <div className="pomodoro">
      <div className="pomodoro-display" aria-live="polite">
        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </div>
      <div className="pomodoro-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setRunning((r) => !r)}
        >
          {running ? 'Pause' : 'Start'}
        </button>
      </div>
      <style>{`
        .pomodoro { display: flex; flex-direction: column; align-items: center; gap: 1rem; }
        .pomodoro-display { font-family: var(--font-mono); font-size: 2.5rem; font-weight: 500; color: var(--accent); }
        .pomodoro-actions .btn { padding: 0.5rem 1.25rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; }
        .btn-primary { background: var(--accent); color: white; }
      `}</style>
    </div>
  );
}
