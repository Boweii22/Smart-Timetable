import { useState } from 'react';
import type { UserPreferences, SessionLengthPreference, StudyStyle } from '../../types';
import { useStore } from '../../store';

const SESSION_LENGTHS: SessionLengthPreference[] = [25, 45, 60, 90];
const STUDY_STYLES: { value: StudyStyle; label: string }[] = [
  { value: 'short_bursts', label: 'Short bursts (e.g. 25 min focus, then break)' },
  { value: 'deep_focus', label: 'Deep focus (longer blocks, fewer breaks)' },
  { value: 'mixed', label: 'Mixed (adapt to the day)' },
];

export default function StepPreferences({
  onNext,
  onBack,
}: {
  onNext: (preferences: Partial<UserPreferences>) => void;
  onBack: () => void;
}) {
  const prefs = useStore((s) => s.preferences);
  const [sessionLength, setSessionLength] = useState<SessionLengthPreference>(prefs.sessionLength);
  const [shortBreak, setShortBreak] = useState(prefs.shortBreakMinutes);
  const [longBreak, setLongBreak] = useState(prefs.longBreakMinutes);
  const [studyStyle, setStudyStyle] = useState<StudyStyle>(prefs.studyStyle);
  const [pomodoroEnabled, setPomodoroEnabled] = useState(prefs.pomodoroEnabled);

  const handleNext = () => {
    onNext({
      sessionLength,
      shortBreakMinutes: shortBreak,
      longBreakMinutes: longBreak,
      studyStyle,
      pomodoroEnabled,
    });
  };

  return (
    <div className="step-prefs">
      <h2 className="step-title">Study preferences</h2>
      <p className="step-desc">
        How long you like to focus and how you prefer to take breaks.
      </p>

      <div className="pref-group">
        <label className="pref-label">Preferred session length</label>
        <div className="pref-options">
          {SESSION_LENGTHS.map((m) => (
            <button
              key={m}
              type="button"
              className={`pref-option ${sessionLength === m ? 'active' : ''}`}
              onClick={() => setSessionLength(m)}
            >
              {m} min
            </button>
          ))}
        </div>
      </div>

      <div className="pref-group">
        <label className="pref-label">Short break (between sessions)</label>
        <select
          value={shortBreak}
          onChange={(e) => setShortBreak(Number(e.target.value))}
          className="input"
        >
          {[5, 10, 15].map((m) => (
            <option key={m} value={m}>{m} min</option>
          ))}
        </select>
      </div>

      <div className="pref-group">
        <label className="pref-label">Long break (after 2–3 sessions)</label>
        <select
          value={longBreak}
          onChange={(e) => setLongBreak(Number(e.target.value))}
          className="input"
        >
          {[10, 15, 20, 30].map((m) => (
            <option key={m} value={m}>{m} min</option>
          ))}
        </select>
      </div>

      <div className="pref-group">
        <label className="pref-label">Study style</label>
        <div className="pref-options-col">
          {STUDY_STYLES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={`pref-option large ${studyStyle === s.value ? 'active' : ''}`}
              onClick={() => setStudyStyle(s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pref-group pref-toggle">
        <label className="pref-label">Use Pomodoro timer</label>
        <button
          type="button"
          role="switch"
          aria-checked={pomodoroEnabled}
          className={`toggle ${pomodoroEnabled ? 'on' : ''}`}
          onClick={() => setPomodoroEnabled((v) => !v)}
        >
          <span className="toggle-knob" />
        </button>
      </div>

      <div className="step-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn btn-primary" onClick={handleNext}>
          Continue
        </button>
      </div>

      <style>{`
        .step-prefs { display: flex; flex-direction: column; gap: 1.5rem; }
        .step-title { font-size: 1.35rem; font-weight: 600; margin: 0; }
        .step-desc { margin: 0; color: var(--ink-muted); font-size: 0.95rem; }
        .pref-group { display: flex; flex-direction: column; gap: 0.5rem; }
        .pref-label { font-weight: 500; font-size: 0.95rem; }
        .pref-options { display: flex; flex-wrap: wrap; gap: 0.5rem; }
        .pref-options-col { display: flex; flex-direction: column; gap: 0.5rem; }
        .pref-option {
          padding: 0.5rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border);
          background: var(--bg-card); color: var(--ink); font-size: 0.95rem;
        }
        .pref-option:hover { border-color: var(--border-strong); }
        .pref-option.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
        .pref-option.large { text-align: left; padding: 0.75rem 1rem; }
        .pref-toggle { flex-direction: row; align-items: center; justify-content: space-between; }
        .toggle {
          width: 44px; height: 24px; border-radius: 12px; border: none; background: var(--border);
          position: relative; transition: background var(--transition-fast);
        }
        .toggle.on { background: var(--accent); }
        .toggle-knob {
          position: absolute; width: 20px; height: 20px; border-radius: 50%; background: white;
          top: 2px; left: 2px; box-shadow: var(--shadow-sm); transition: transform var(--transition-fast);
        }
        .toggle.on .toggle-knob { transform: translateX(20px); }
        .input { padding: 0.5rem 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 1rem; max-width: 120px; }
        .step-actions { display: flex; justify-content: space-between; margin-top: 1rem; }
        .btn { padding: 0.65rem 1.25rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; }
        .btn-ghost { background: var(--bg-base); color: var(--ink-muted); }
        .btn-primary { background: var(--accent); color: white; }
      `}</style>
    </div>
  );
}
