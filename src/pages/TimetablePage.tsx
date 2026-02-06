import { useState, useMemo, useEffect } from 'react';
import { addWeeks, format, addMinutes } from 'date-fns';
import { useStore } from '../store';
import { getWeekStart } from '../lib/timetableGenerator';
import { generateAdaptedTimetable } from '../lib/adaptation';
import { exportTimetableAsText, downloadAsFile } from '../lib/export';
import TimetableCalendar from '../components/timetable/TimetableCalendar';
import TimetableList from '../components/timetable/TimetableList';
import SessionFeedback from '../components/study/SessionFeedback';
import type { ViewMode } from '../types';
import type { TimetableBlock } from '../types';

export default function TimetablePage() {
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [weekOffset, setWeekOffset] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackBlockId, setFeedbackBlockId] = useState<string | null>(null);
  const [feedbackDefaultStatus, setFeedbackDefaultStatus] = useState<'completed' | 'skipped' | 'interrupted' | 'overrun'>('completed');
  const timetable = useStore((s) => s.timetable);
  const sessionLogs = useStore((s) => s.sessionLogs);
  const subjects = useStore((s) => s.subjects);
  const preferences = useStore((s) => s.preferences);
  const setTimetable = useStore((s) => s.setTimetable);
  const updateBlock = useStore((s) => s.updateBlock);

  const weekStart = useMemo(() => {
    const base = getWeekStart(new Date());
    return weekOffset === 0 ? base : addWeeks(base, weekOffset);
  }, [weekOffset]);

  const blocksForWeek = useMemo(() => {
    const weekStartStr = format(weekStart, 'yyyy-MM-dd');
    const nextWeekStr = format(addWeeks(weekStart, 1), 'yyyy-MM-dd');
    return timetable.filter((b) => {
      const blockDate = b.scheduledAt.slice(0, 10);
      return blockDate >= weekStartStr && blockDate < nextWeekStr;
    });
  }, [timetable, weekStart]);

  // When navigating to a different week, ensure we have data for that week
  useEffect(() => {
    if (blocksForWeek.length === 0 && subjects.length > 0) {
      const newBlocks = generateAdaptedTimetable(subjects, preferences, weekStart, sessionLogs, timetable);
      setTimetable(newBlocks);
    }
  }, [weekStart, subjects.length, preferences, blocksForWeek.length, setTimetable]);

  const handleRegenerate = () => {
    const newBlocks = generateAdaptedTimetable(subjects, preferences, weekStart, sessionLogs, timetable);
    setTimetable(newBlocks);
  };

  const handleMarkSkipped = (block: TimetableBlock) => {
    setFeedbackBlockId(block.id);
    setFeedbackDefaultStatus('skipped');
    setShowFeedback(true);
  };

  const handleReorderDay = (_dayNum: number, date: Date, newOrder: TimetableBlock[]) => {
    const sessionMinutes = preferences.sessionLength;
    const shortBreak = preferences.shortBreakMinutes;
    let current = newOrder[0] ? Math.min(...newOrder.map((b) => b.startMinutes)) : 9 * 60;
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    for (const block of newOrder) {
      updateBlock(block.id, {
        startMinutes: current,
        endMinutes: current + sessionMinutes,
        scheduledAt: addMinutes(dayStart, current).toISOString(),
      });
      current += sessionMinutes + shortBreak;
    }
  };

  const handleBlockMove = (block: TimetableBlock, targetDayNum: number, targetDate: Date) => {
    const startMinutes = 9 * 60;
    const dayStart = new Date(targetDate);
    dayStart.setHours(0, 0, 0, 0);
    updateBlock(block.id, {
      day: targetDayNum,
      startMinutes,
      endMinutes: startMinutes + block.durationMinutes,
      scheduledAt: addMinutes(dayStart, startMinutes).toISOString(),
    });
  };

  return (
    <div className="timetable-page">
      <div className="page-header">
        <div className="page-title-row">
          <h1 className="page-title">Timetable</h1>
          <div className="view-toggle">
            <button
              type="button"
              className={viewMode === 'calendar' ? 'active' : ''}
              onClick={() => setViewMode('calendar')}
            >
              Week
            </button>
            <button
              type="button"
              className={viewMode === 'list' ? 'active' : ''}
              onClick={() => setViewMode('list')}
            >
              List
            </button>
          </div>
        </div>
        <div className="week-nav">
          <button
            type="button"
            className="btn-icon"
            onClick={() => setWeekOffset((o) => o - 1)}
            aria-label="Previous week"
          >
            ←
          </button>
          <span className="week-label">
            {format(weekStart, 'd MMM')} – {format(addWeeks(weekStart, 1), 'd MMM yyyy')}
          </span>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setWeekOffset((o) => o + 1)}
            aria-label="Next week"
          >
            →
          </button>
        </div>
        <button type="button" className="btn btn-secondary" onClick={handleRegenerate}>
          Regenerate week
        </button>
        <button
          type="button"
          className="btn btn-ghost-secondary"
          onClick={() => downloadAsFile(exportTimetableAsText(blocksForWeek, weekStart), `timetable-${format(weekStart, 'yyyy-MM-dd')}.txt`)}
        >
          Export week
        </button>
      </div>

      {viewMode === 'calendar' ? (
        <TimetableCalendar
          weekStart={weekStart}
          blocks={blocksForWeek}
          onMarkSkipped={handleMarkSkipped}
          onBlockMove={handleBlockMove}
        />
      ) : (
        <TimetableList
          weekStart={weekStart}
          blocks={blocksForWeek}
          onMarkSkipped={handleMarkSkipped}
          onReorderDay={handleReorderDay}
        />
      )}

      {showFeedback && feedbackBlockId && (
        <SessionFeedback
          blockId={feedbackBlockId}
          onClose={() => { setShowFeedback(false); setFeedbackBlockId(null); }}
          defaultStatus={feedbackDefaultStatus}
        />
      )}

      <style>{`
        .timetable-page { display: flex; flex-direction: column; gap: 1.25rem; }
        .page-header { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
        .page-title-row { display: flex; align-items: center; gap: 1rem; flex: 1; }
        .page-title { margin: 0; font-size: 1.5rem; font-weight: 600; }
        .view-toggle { display: flex; border: 1px solid var(--border); border-radius: var(--radius-sm); overflow: hidden; }
        .view-toggle button { padding: 0.4rem 0.75rem; border: none; background: var(--bg-card); color: var(--ink-muted); font-size: 0.9rem; }
        .view-toggle button.active { background: var(--accent-soft); color: var(--accent); font-weight: 500; }
        .week-nav { display: flex; align-items: center; gap: 0.5rem; }
        .week-label { font-size: 0.95rem; color: var(--ink-muted); min-width: 200px; text-align: center; }
        .btn-icon { width: 36px; height: 36px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-card); font-size: 1rem; cursor: pointer; }
        .btn-icon:hover { background: var(--bg-elevated); }
        .btn { padding: 0.5rem 1rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; font-size: 0.9rem; }
        .btn-secondary { background: var(--accent-soft); color: var(--accent); }
        .btn-ghost-secondary { background: transparent; color: var(--ink-muted); }
        .btn-ghost-secondary:hover { color: var(--accent); }
      `}</style>
    </div>
  );
}
