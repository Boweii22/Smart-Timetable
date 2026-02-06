import { format } from 'date-fns';
import type { TimetableBlock } from '../types';

export function getRecommendedNow(
  blocks: TimetableBlock[],
  now: Date
): TimetableBlock | null {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayStr = format(now, 'yyyy-MM-dd');

  const todayBlocks = blocks
    .filter((b) => !b.isBreak && b.scheduledAt.slice(0, 10) === todayStr)
    .sort((a, b) => a.startMinutes - b.startMinutes);

  for (const block of todayBlocks) {
    if (nowMinutes >= block.startMinutes && nowMinutes < block.endMinutes)
      return block;
    if (nowMinutes < block.startMinutes) return block;
  }
  return todayBlocks[0] ?? null;
}

export function getNextUpcoming(
  blocks: TimetableBlock[],
  now: Date
): TimetableBlock | null {
  const rec = getRecommendedNow(blocks, now);
  if (rec) return rec;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayStr = format(now, 'yyyy-MM-dd');

  const todayBlocks = blocks
    .filter((b) => !b.isBreak && b.scheduledAt.slice(0, 10) === todayStr)
    .sort((a, b) => a.startMinutes - b.startMinutes);

  return todayBlocks.find((b) => b.startMinutes > nowMinutes) ?? todayBlocks[0] ?? null;
}
