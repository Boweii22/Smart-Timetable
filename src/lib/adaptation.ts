import { addMinutes } from 'date-fns';
import type { TimetableBlock, UserPreferences, SessionLog } from '../types';
import { generateTimetable } from './timetableGenerator';
import type { Subject } from '../types';

function buildMissedBlocksFromLogs(
  sessionLogs: SessionLog[],
  subjects: Subject[],
  cutoff: Date
): TimetableBlock[] {
  const skipped = sessionLogs.filter(
    (l) => l.status === 'skipped' && l.blockId && l.startedAt && new Date(l.startedAt) >= cutoff
  );
  const seen = new Set<string>();
  const blocks: TimetableBlock[] = [];
  for (const log of skipped) {
    const key = `${log.blockId}-${log.subjectId}-${log.topicId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const sub = subjects.find((s) => s.id === log.subjectId);
    const topic = sub?.topics.find((t) => t.id === log.topicId);
    if (!sub || !topic) continue;
    blocks.push({
      id: log.blockId,
      subjectId: sub.id,
      topicId: topic.id,
      subjectName: sub.name,
      topicName: topic.name,
      day: 0,
      startMinutes: 0,
      endMinutes: 0,
      durationMinutes: 0,
      sessionType: 'revision',
      isBreak: false,
      color: sub.color,
      orderIndex: 0,
      scheduledAt: new Date().toISOString(),
    });
  }
  return blocks;
}

/**
 * Reschedule missed (skipped) blocks into the given week's timetable.
 */
export function rescheduleMissedBlocks(
  timetable: TimetableBlock[],
  missed: TimetableBlock[],
  weekStart: Date,
  sessionMinutes: number,
  shortBreak: number,
  bufferMinutes: number = 5
): TimetableBlock[] {
  if (missed.length === 0) return timetable;

  const byDay = new Map<number, TimetableBlock[]>();
  for (const b of timetable) {
    const list = byDay.get(b.day) ?? [];
    list.push(b);
    byDay.set(b.day, list);
  }
  for (const day of byDay.keys()) {
    byDay.get(day)!.sort((a, b) => a.startMinutes - b.startMinutes);
  }

  const result = [...timetable];
  let orderIndex = Math.max(0, ...result.map((b) => b.orderIndex)) + 1;

  for (const block of missed) {
    let placed = false;
    for (let d = 0; d < 7 && !placed; d++) {
      const dayBlocks = byDay.get(d) ?? [];
      const dayDate = new Date(weekStart);
      dayDate.setDate(dayDate.getDate() + d);
      let slotStart = 8 * 60; // 8am default
      const slotEnd = 22 * 60; // 10pm
      for (const existing of dayBlocks) {
        const gapStart = slotStart;
        const gapEnd = existing.startMinutes;
        if (gapEnd - gapStart >= sessionMinutes + bufferMinutes) {
          const newBlock: TimetableBlock = {
            ...block,
            id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
            day: d,
            startMinutes: gapStart,
            endMinutes: gapStart + sessionMinutes,
            durationMinutes: sessionMinutes,
            orderIndex: orderIndex++,
            scheduledAt: addMinutes(new Date(dayDate), gapStart).toISOString(),
          };
          result.push(newBlock);
          dayBlocks.push(newBlock);
          dayBlocks.sort((a, b) => a.startMinutes - b.startMinutes);
          byDay.set(d, dayBlocks);
          placed = true;
          break;
        }
        slotStart = existing.endMinutes + shortBreak + bufferMinutes;
      }
      if (!placed && slotStart + sessionMinutes <= slotEnd) {
        const newBlock: TimetableBlock = {
          ...block,
          id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
          day: d,
          startMinutes: slotStart,
          endMinutes: slotStart + sessionMinutes,
          durationMinutes: sessionMinutes,
          orderIndex: orderIndex++,
          scheduledAt: addMinutes(new Date(dayDate), slotStart).toISOString(),
        };
        result.push(newBlock);
        const list = byDay.get(d) ?? [];
        list.push(newBlock);
        list.sort((a, b) => a.startMinutes - b.startMinutes);
        byDay.set(d, list);
        placed = true;
      }
    }
  }

  return result;
}

/**
 * Generate an adapted timetable: apply burnout reduction and reschedule missed blocks.
 */
export function generateAdaptedTimetable(
  subjects: Subject[],
  preferences: UserPreferences,
  weekStart: Date,
  sessionLogs: SessionLog[],
  _existingTimetable: TimetableBlock[]
): TimetableBlock[] {
  const base = generateTimetable(subjects, preferences, weekStart, {
    sessionLogs,
    applyBurnout: true,
  });
  const cutoff = new Date(weekStart);
  cutoff.setDate(cutoff.getDate() - 7);
  const missed = buildMissedBlocksFromLogs(sessionLogs, subjects, cutoff);
  return rescheduleMissedBlocks(
    base,
    missed,
    weekStart,
    preferences.sessionLength,
    preferences.shortBreakMinutes
  );
}
