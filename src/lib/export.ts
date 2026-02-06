import { format, addDays } from 'date-fns';
import type { TimetableBlock, Subject, SessionLog, StreakData } from '../types';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function exportTimetableAsText(blocks: TimetableBlock[], weekStart: Date): string {
  const lines: string[] = ['Smart Timetable — Weekly schedule', format(weekStart, 'd MMM yyyy') + ' – ' + format(addDays(weekStart, 7), 'd MMM yyyy'), ''];

  const byDay = new Map<number, TimetableBlock[]>();
  for (const b of blocks) {
    const list = byDay.get(b.day) ?? [];
    list.push(b);
    byDay.set(b.day, list);
  }
  for (let d = 0; d < 7; d++) {
    const dayBlocks = (byDay.get(d) ?? []).sort((a, b) => a.startMinutes - b.startMinutes);
    const dayDate = addDays(weekStart, d);
    lines.push(`${DAY_NAMES[d]} ${format(dayDate, 'd MMM')}`);
    if (dayBlocks.length === 0) {
      lines.push('  (no sessions)');
    } else {
      for (const b of dayBlocks) {
        const start = `${Math.floor(b.startMinutes / 60)}:${String(b.startMinutes % 60).padStart(2, '0')}`;
        const end = `${Math.floor(b.endMinutes / 60)}:${String(b.endMinutes % 60).padStart(2, '0')}`;
        if (b.isBreak) {
          lines.push(`  ${start} – ${end}  Break (${b.durationMinutes} min)`);
        } else {
          lines.push(`  ${start} – ${end}  ${b.subjectName}: ${b.topicName} (${b.sessionType}, ${b.durationMinutes} min)`);
        }
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

export function exportProgressSummary(
  subjects: Subject[],
  sessionLogs: SessionLog[],
  streak: StreakData
): string {
  const lines: string[] = ['Smart Timetable — Progress summary', format(new Date(), 'd MMM yyyy'), ''];

  lines.push('Streak: ' + streak.currentStreak + ' day(s) current, ' + streak.longestStreak + ' longest');
  if (streak.lastStudyDate) lines.push('Last study date: ' + streak.lastStudyDate);
  lines.push('');

  const completed = sessionLogs.filter((l) => l.status === 'completed' && l.actualMinutes);
  const totalMinutes = completed.reduce((a, l) => a + (l.actualMinutes ?? 0), 0);
  lines.push('Total study time: ' + (totalMinutes / 60).toFixed(1) + ' hours');
  lines.push('Sessions completed: ' + completed.length);
  lines.push('');

  lines.push('By subject:');
  for (const sub of subjects) {
    const subLogs = completed.filter((l) => l.subjectId === sub.id);
    const min = subLogs.reduce((a, l) => a + (l.actualMinutes ?? 0), 0);
    lines.push('  ' + sub.name + ': ' + (min / 60).toFixed(1) + ' h (' + subLogs.length + ' sessions)');
  }

  return lines.join('\n');
}

export function downloadAsFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
