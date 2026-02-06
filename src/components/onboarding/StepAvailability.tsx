import { useState } from 'react';
import type { UserPreferences, TimeSlot } from '../../types';
import { useStore } from '../../store';

const DAYS = [
  { id: 0, name: 'Sun' },
  { id: 1, name: 'Mon' },
  { id: 2, name: 'Tue' },
  { id: 3, name: 'Wed' },
  { id: 4, name: 'Thu' },
  { id: 5, name: 'Fri' },
  { id: 6, name: 'Sat' },
];

function minsToStr(m: number): string {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
}

function strToMins(s: string): number {
  const [h, m] = s.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

const DEFAULT_SLOTS: TimeSlot[] = [
  { day: 1, startMinutes: 9 * 60, endMinutes: 12 * 60 },
  { day: 1, startMinutes: 14 * 60, endMinutes: 17 * 60 },
  { day: 2, startMinutes: 9 * 60, endMinutes: 12 * 60 },
  { day: 2, startMinutes: 14 * 60, endMinutes: 17 * 60 },
  { day: 3, startMinutes: 9 * 60, endMinutes: 12 * 60 },
  { day: 3, startMinutes: 14 * 60, endMinutes: 17 * 60 },
  { day: 4, startMinutes: 9 * 60, endMinutes: 12 * 60 },
  { day: 4, startMinutes: 14 * 60, endMinutes: 17 * 60 },
  { day: 5, startMinutes: 9 * 60, endMinutes: 12 * 60 },
  { day: 5, startMinutes: 14 * 60, endMinutes: 17 * 60 },
];

export default function StepAvailability({
  onNext,
  onBack,
}: {
  onNext: (preferences: Partial<UserPreferences>) => void;
  onBack: () => void;
}) {
  const prefs = useStore((s) => s.preferences);
  const [restDays, setRestDays] = useState<number[]>(prefs.availability.restDays ?? [0, 6]);
  const [slots, setSlots] = useState<TimeSlot[]>(
    prefs.availability.weeklySlots?.length ? prefs.availability.weeklySlots : DEFAULT_SLOTS
  );
  const [peakStart, setPeakStart] = useState(
    prefs.availability.peakStartMinutes ?? 9 * 60
  );
  const [peakEnd, setPeakEnd] = useState(
    prefs.availability.peakEndMinutes ?? 12 * 60
  );

  const toggleRestDay = (day: number) => {
    setRestDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const updateSlot = (index: number, patch: Partial<TimeSlot>) => {
    setSlots((prev) =>
      prev.map((s, i) => (i === index ? { ...s, ...patch } : s))
    );
  };

  const addSlot = (day: number) => {
    setSlots((prev) => [...prev, { day, startMinutes: 9 * 60, endMinutes: 12 * 60 }]);
  };

  const removeSlot = (index: number) => {
    setSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleNext = () => {
    onNext({
      availability: {
        weeklySlots: slots,
        restDays,
        peakStartMinutes: peakStart,
        peakEndMinutes: peakEnd,
      },
    });
  };

  const slotsByDay = DAYS.map((d) => ({
    ...d,
    entries: slots
      .map((s, idx) => ({ slot: s, globalIndex: idx }))
      .filter((e) => e.slot.day === d.id),
  }));

  return (
    <div className="step-avail">
      <h2 className="step-title">When can you study?</h2>
      <p className="step-desc">
        Set your free time slots per day and which days you rest. We’ll put harder topics in your peak times when possible.
      </p>

      <div className="pref-group">
        <label className="pref-label">Rest days (no study)</label>
        <div className="rest-days">
          {DAYS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`rest-day-btn ${restDays.includes(d.id) ? 'rest' : ''}`}
              onClick={() => toggleRestDay(d.id)}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      <div className="pref-group">
        <label className="pref-label">Peak productivity time (optional)</label>
        <div className="peak-time">
          <input
            type="time"
            value={minsToStr(peakStart)}
            onChange={(e) => setPeakStart(strToMins(e.target.value))}
          />
          <span>to</span>
          <input
            type="time"
            value={minsToStr(peakEnd)}
            onChange={(e) => setPeakEnd(strToMins(e.target.value))}
          />
        </div>
      </div>

      <div className="pref-group">
        <label className="pref-label">Weekly time slots</label>
        <p className="pref-hint">For each day you study, add one or more time ranges.</p>
        <div className="slots-by-day">
          {slotsByDay.map(({ id, name, entries }) => (
            <div key={id} className="day-slots">
              <div className="day-name">{name}</div>
              {restDays.includes(id) ? (
                <span className="day-rest">Rest</span>
              ) : (
                <>
                  {entries.map(({ slot, globalIndex }) => (
                    <div key={globalIndex} className="slot-row">
                      <input
                        type="time"
                        value={minsToStr(slot.startMinutes)}
                        onChange={(e) =>
                          updateSlot(globalIndex, { startMinutes: strToMins(e.target.value) })
                        }
                      />
                      <span>–</span>
                      <input
                        type="time"
                        value={minsToStr(slot.endMinutes)}
                        onChange={(e) =>
                          updateSlot(globalIndex, { endMinutes: strToMins(e.target.value) })
                        }
                      />
                      <button
                        type="button"
                        className="btn-ghost btn-icon"
                        onClick={() => removeSlot(globalIndex)}
                        aria-label="Remove slot"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn-ghost add-slot"
                    onClick={() => addSlot(id)}
                  >
                    + Add slot
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="step-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn btn-primary" onClick={handleNext}>
          Generate my timetable
        </button>
      </div>

      <style>{`
        .step-avail { display: flex; flex-direction: column; gap: 1.5rem; }
        .step-title { font-size: 1.35rem; font-weight: 600; margin: 0; }
        .step-desc { margin: 0; color: var(--ink-muted); font-size: 0.95rem; }
        .pref-group { display: flex; flex-direction: column; gap: 0.5rem; }
        .pref-label { font-weight: 500; font-size: 0.95rem; }
        .pref-hint { margin: 0; font-size: 0.85rem; color: var(--ink-subtle); }
        .rest-days { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        .rest-day-btn {
          padding: 0.4rem 0.75rem; border-radius: var(--radius-sm); border: 1px solid var(--border);
          background: var(--bg-card); font-size: 0.9rem;
        }
        .rest-day-btn.rest { background: var(--accent-warm-soft); border-color: var(--accent-warm); color: var(--accent-warm); }
        .peak-time { display: flex; align-items: center; gap: 0.5rem; }
        .peak-time input { padding: 0.4rem; border: 1px solid var(--border); border-radius: var(--radius-sm); }
        .slots-by-day { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 0.75rem; }
        .day-slots { display: flex; flex-direction: column; gap: 0.35rem; }
        .day-name { font-weight: 500; font-size: 0.9rem; }
        .day-rest { font-size: 0.85rem; color: var(--ink-subtle); }
        .slot-row { display: flex; align-items: center; gap: 0.25rem; flex-wrap: wrap; }
        .slot-row input { width: 72px; padding: 0.3rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 0.85rem; }
        .add-slot { font-size: 0.8rem; color: var(--accent); padding: 0.2rem 0; }
        .btn-ghost { background: none; border: none; color: var(--ink-muted); cursor: pointer; }
        .btn-icon { font-size: 1.1rem; }
        .step-actions { display: flex; justify-content: space-between; margin-top: 1rem; }
        .btn { padding: 0.65rem 1.25rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; }
        .btn-ghost.btn { background: var(--bg-base); color: var(--ink-muted); }
        .btn-primary { background: var(--accent); color: white; }
      `}</style>
    </div>
  );
}
