import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { TimetableBlock } from '../../types';
import TimetableBlockCard from './TimetableBlockCard';

function SortableBlockItem({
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
    transition,
    isDragging,
  } = useSortable({ id: block.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`list-block-wrapper ${isDragging ? 'dragging' : ''}`}
      {...attributes}
      {...listeners}
    >
      <TimetableBlockCard block={block} onMarkSkipped={onMarkSkipped} />
    </div>
  );
}

export default function SortableBlockList({
  blocks,
  onReorder,
  onMarkSkipped,
}: {
  blocks: TimetableBlock[];
  onReorder: (newOrder: TimetableBlock[]) => void;
  onMarkSkipped?: (block: TimetableBlock) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = blocks.findIndex((b) => b.id === active.id);
    const newIndex = blocks.findIndex((b) => b.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const newOrder = arrayMove(blocks, oldIndex, newIndex);
    onReorder(newOrder);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
        {blocks.map((block) => (
          <SortableBlockItem key={block.id} block={block} onMarkSkipped={onMarkSkipped} />
        ))}
      </SortableContext>
      <style>{`
        .list-block-wrapper { cursor: grab; }
        .list-block-wrapper:active { cursor: grabbing; }
        .list-block-wrapper.dragging { opacity: 0.85; }
        .list-block-wrapper .timetable-block { position: static; height: auto; min-height: 52px; padding: 0.6rem 0.75rem; }
      `}</style>
    </DndContext>
  );
}
