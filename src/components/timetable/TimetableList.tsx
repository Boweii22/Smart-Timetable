import { useMemo } from 'react';
import { format, addDays, getDay } from 'date-fns';
import type { TimetableBlock } from '../../types';
import SortableBlockList from './SortableBlockList';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function TimetableList({
  weekStart,
  blocks,
  onMarkSkipped,
  onReorderDay,
}: {
  weekStart: Date;
  blocks: TimetableBlock[];
  onMarkSkipped?: (block: TimetableBlock) => void;
  onReorderDay?: (dayNum: number, date: Date, newOrder: TimetableBlock[]) => void;
  sessionMinutes?: number;
  shortBreakMinutes?: number;
}) {
  const days = useMemo(() => {
    return [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(weekStart, i));
  }, [weekStart]);

  const blocksByDay = useMemo(() => {
    const map = new Map<number, TimetableBlock[]>();
    for (const d of days) {
      const dayNum = getDay(d);
      map.set(
        dayNum,
        blocks
          .filter((b) => b.day === dayNum && !b.isBreak)
          .sort((a, b) => a.startMinutes - b.startMinutes)
      );
    }
    return map;
  }, [days, blocks]);

  const handleReorder = (dayNum: number, date: Date) => (newOrder: TimetableBlock[]) => {
    onReorderDay?.(dayNum, date, newOrder);
  };

  return (
    <div className="timetable-list">
      {days.map((date) => {
        const dayNum = getDay(date);
        const dayBlocks = blocksByDay.get(dayNum) ?? [];
        return (
          <section key={dayNum} className="list-day">
            <h3 className="list-day-title">
              {DAY_NAMES[dayNum]} {format(date, 'd MMM')}
            </h3>
            <div className="list-day-blocks">
              {dayBlocks.length === 0 ? (
                <p className="list-day-empty">No sessions</p>
              ) : (
                <SortableBlockList
                  blocks={dayBlocks}
                  onReorder={handleReorder(dayNum, date)}
                  onMarkSkipped={onMarkSkipped}
                />
              )}
            </div>
          </section>
        );
      })}
      <style>{`
        .timetable-list { display: flex; flex-direction: column; gap: 1rem; }
        .list-day { background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border); overflow: hidden; }
        .list-day-title { margin: 0; padding: 0.75rem 1rem; font-size: 1rem; font-weight: 600; background: var(--bg-elevated); border-bottom: 1px solid var(--border); }
        .list-day-blocks { padding: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; }
        .list-day-empty { margin: 0; font-size: 0.9rem; color: var(--ink-subtle); padding: 0.5rem 0; }
      `}</style>
    </div>
  );
}
