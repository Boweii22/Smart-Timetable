import { useMemo } from 'react';
import { format, addDays, getDay } from 'date-fns';
import { DndContext, useDroppable } from '@dnd-kit/core';
import { type DragEndEvent } from '@dnd-kit/core';
import type { TimetableBlock } from '../../types';
import DraggableBlockCard from './DraggableBlockCard';

function DroppableDayColumn({
  dayNum,
  children,
}: {
  dayNum: number;
  date: Date;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${dayNum}` });
  return (
    <div
      ref={setNodeRef}
      className={`calendar-day-col ${isOver ? 'drop-over' : ''}`}
    >
      <div className="day-column" style={{ position: 'relative' }}>
        {children}
      </div>
    </div>
  );
}

export default function TimetableCalendar({
  weekStart,
  blocks,
  onMarkSkipped,
  onBlockMove,
}: {
  weekStart: Date;
  blocks: TimetableBlock[];
  onBlockUpdate?: (block: TimetableBlock) => void;
  onMarkSkipped?: (block: TimetableBlock) => void;
  onBlockMove?: (block: TimetableBlock, targetDayNum: number, targetDate: Date) => void;
}) {
  const days = useMemo(() => {
    return [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(weekStart, i));
  }, [weekStart]);

  const blocksByDay = useMemo(() => {
    const map = new Map<number, TimetableBlock[]>();
    for (const d of days) {
      const dayNum = getDay(d);
      map.set(dayNum, blocks.filter((b) => b.day === dayNum).sort((a, b) => a.startMinutes - b.startMinutes));
    }
    return map;
  }, [days, blocks]);

  const dayLabels = useMemo(() => {
    return days.map((d) => ({ date: d, dayNum: getDay(d) }));
  }, [days]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const overId = String(over?.id ?? '');
    if (!over || !overId.startsWith('day-')) return;
    const targetDayNum = parseInt(overId.replace('day-', ''), 10);
    const block = blocks.find((b) => b.id === active.id);
    if (!block || block.isBreak) return;
    const targetDate = days.find((d) => getDay(d) === targetDayNum);
    if (!targetDate) return;
    onBlockMove?.(block, targetDayNum, targetDate);
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="timetable-calendar">
        <div className="calendar-header">
          <div className="calendar-header-spacer" />
          {dayLabels.map(({ date, dayNum }) => (
            <div key={dayNum} className="calendar-day-col-header">
              <span className="day-name">{format(date, 'EEE')}</span>
              <span className="day-date">{format(date, 'd MMM')}</span>
            </div>
          ))}
        </div>
        <div className="calendar-body">
          <div className="calendar-time-col">
            {Array.from({ length: 14 }, (_, i) => 7 + i).map((h) => (
              <div key={h} className="time-label">
                {h}:00
              </div>
            ))}
          </div>
          {dayLabels.map(({ date, dayNum }) => (
            <DroppableDayColumn key={dayNum} dayNum={dayNum} date={date}>
              {blocksByDay.get(dayNum)?.map((block) => (
                <DraggableBlockCard
                  key={block.id}
                  block={block}
                  onMarkSkipped={onMarkSkipped}
                />
              ))}
            </DroppableDayColumn>
          ))}
        </div>
        <style>{`
          .timetable-calendar { background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border); overflow: hidden; box-shadow: var(--shadow-sm); }
          .calendar-header { display: grid; grid-template-columns: 48px repeat(7, 1fr); gap: 0; border-bottom: 1px solid var(--border); background: var(--bg-elevated); }
          .calendar-header-spacer { }
          .calendar-day-col-header { padding: 0.6rem; text-align: center; border-left: 1px solid var(--border); }
          .calendar-day-col-header .day-name { display: block; font-weight: 600; font-size: 0.85rem; }
          .calendar-day-col-header .day-date { font-size: 0.75rem; color: var(--ink-subtle); }
          .calendar-body { display: grid; grid-template-columns: 48px repeat(7, 1fr); min-height: 420px; }
          .calendar-time-col { border-right: 1px solid var(--border); }
          .time-label { height: 60px; font-size: 0.7rem; color: var(--ink-subtle); padding: 0.25rem 0.25rem 0 0; text-align: right; }
          .calendar-day-col { border-left: 1px solid var(--border); min-width: 0; transition: background var(--transition-fast); }
          .calendar-day-col.drop-over { background: var(--accent-soft); }
          .day-column { min-height: 840px; height: 100%; }
          .timetable-block.draggable { cursor: grab; }
          .timetable-block.draggable:active { cursor: grabbing; }
        `}</style>
      </div>
    </DndContext>
  );
}
