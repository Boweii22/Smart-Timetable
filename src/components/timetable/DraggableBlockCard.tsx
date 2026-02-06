import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { useMemo } from 'react';
import type { TimetableBlock } from '../../types';

function minsToTime(m: number): string {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h}:${min.toString().padStart(2, '0')}`;
}

export default function DraggableBlockCard({
  block,
  onMarkSkipped,
}: {
  block: TimetableBlock;
  onMarkSkipped?: (block: TimetableBlock) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({ id: block.id, data: { block } });

  const style = useMemo(() => {
    const dayColHeight = 840;
    const minutesPerDay = 24 * 60;
    const top = (block.startMinutes / minutesPerDay) * dayColHeight;
    const height = (block.durationMinutes / minutesPerDay) * dayColHeight;
    return {
      top: `${top}px`,
      height: `${Math.max(height, 28)}px`,
      left: '4px',
      right: '4px',
      background: block.isBreak ? 'var(--break)' : block.color,
      transform: CSS.Translate.toString(transform),
      opacity: isDragging ? 0.8 : 1,
    };
  }, [block, transform, isDragging]);

  if (block.isBreak) {
    return (
      <div
        className="timetable-block break"
        style={{ ...style, position: 'absolute' as const }}
        role="article"
      >
        <span className="block-label">Break</span>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      className="timetable-block draggable"
      style={{ ...style, position: 'absolute' as const }}
      {...attributes}
      {...listeners}
      role="article"
    >
      <span className="block-subject">{block.subjectName}</span>
      <span className="block-topic">{block.topicName}</span>
      <span className="block-meta">
        {minsToTime(block.startMinutes)} – {minsToTime(block.endMinutes)} · {block.sessionType}
      </span>
      {onMarkSkipped && (
        <button
          type="button"
          className="block-skip-btn"
          onClick={(e) => { e.stopPropagation(); onMarkSkipped(block); }}
          aria-label="Mark as skipped"
        >
          Skip
        </button>
      )}
    </div>
  );
}
