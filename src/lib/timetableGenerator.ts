import {
  addDays,
  addMinutes,
  differenceInDays,
  differenceInHours,
  getDay,
  startOfWeek,
} from 'date-fns';
import type {
  Subject,
  TimetableBlock,
  UserPreferences,
  Topic,
} from '../types';
import type { SessionLog } from '../types';

const BLOCK_COLORS = [
  '#2D5A5A', '#4A7C7C', '#5B8A72', '#6B9B6B', '#7A9E9E',
  '#8B7355', '#9B8B6B', '#2D4A5A', '#5A5A2D',
];

const BUFFER_MINUTES = 5;

function generateId(): string {
  return `blk_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getSubjectColor(_subjectId: string, index: number): string {
  return BLOCK_COLORS[index % BLOCK_COLORS.length];
}

// Spaced repetition: 24h (≈1 day) and 7d intervals
function getSpacedRepetitionBoost(topic: Topic, dayStart: Date): { score: number; isRevision: boolean } {
  if (!topic.lastStudiedAt) return { score: 0, isRevision: false };
  const studied = new Date(topic.lastStudiedAt);
  const hoursSince = differenceInHours(dayStart, studied);
  const daysSince = differenceInDays(dayStart, studied);
  // 24h review: 20–28 hours ago
  if (hoursSince >= 20 && hoursSince <= 28) return { score: 40, isRevision: true };
  // 7-day review: 6–8 days ago
  if (daysSince >= 6 && daysSince <= 8) return { score: 35, isRevision: true };
  if (daysSince >= 6) return { score: 25, isRevision: true };
  if (daysSince >= 1) return { score: 5, isRevision: false };
  return { score: 0, isRevision: false };
}

// Priority score: higher = schedule earlier / more often
function topicPriority(
  topic: Topic,
  subject: Subject,
  dayStart: Date,
  isPeakSlot: boolean
): number {
  let score = 0;
  const daysUntilExam = subject.examDate
    ? differenceInDays(new Date(subject.examDate), dayStart)
    : 999;
  if (daysUntilExam <= 7) score += 80;
  else if (daysUntilExam <= 14) score += 50;
  else if (daysUntilExam <= 30) score += 30;
  score += Math.max(0, 20 - daysUntilExam * 0.5);

  score += topic.difficulty * 8;
  score += (5 - topic.confidence) * 6;
  score -= Math.min(topic.hoursStudied * 2, 20);

  const { score: spacedScore, isRevision: _ } = getSpacedRepetitionBoost(topic, dayStart);
  score += spacedScore;

  // Peak slot: prefer harder subjects
  if (isPeakSlot) score += topic.difficulty * 6;

  return Math.max(0, score);
}

function getScheduledCandidates(
  subjects: Subject[],
  dayStart: Date,
  slotStartMinutes: number,
  peakStartMinutes: number | undefined,
  peakEndMinutes: number | undefined
): Array<{ subject: Subject; topic: Topic; priority: number; sessionType: 'learning' | 'practice' | 'revision' }> {
  const isPeakSlot =
    peakStartMinutes != null &&
    peakEndMinutes != null &&
    slotStartMinutes >= peakStartMinutes &&
    slotStartMinutes < peakEndMinutes;

  const out: Array<{ subject: Subject; topic: Topic; priority: number; sessionType: 'learning' | 'practice' | 'revision' }> = [];
  for (const subject of subjects) {
    for (const topic of subject.topics) {
      const priority = topicPriority(topic, subject, dayStart, isPeakSlot);
      const { isRevision } = getSpacedRepetitionBoost(topic, dayStart);
      const sessionType = isRevision ? 'revision' : (topic.lastStudiedAt ? 'revision' : 'learning');
      out.push({ subject, topic, priority, sessionType });
    }
  }
  out.sort((a, b) => b.priority - a.priority);
  return out;
}

// Burnout: if many skipped or "too hard" in last 7 days, reduce load
export function getBurnoutReduction(sessionLogs: SessionLog[], windowDays = 7): number {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - windowDays);
  const recent = sessionLogs.filter((l) => l.startedAt && new Date(l.startedAt) >= cutoff);
  const skipped = recent.filter((l) => l.status === 'skipped').length;
  const tooHard = recent.filter((l) => l.feedback === 'too_hard').length;
  const total = recent.length;
  if (total === 0) return 0;
  const ratio = (skipped + tooHard) / total;
  if (ratio >= 0.5) return 0.4; // reduce 40%
  if (ratio >= 0.35) return 0.25;
  if (ratio >= 0.2) return 0.1;
  return 0;
}

export function generateTimetable(
  subjects: Subject[],
  preferences: UserPreferences,
  weekStart: Date,
  options?: { sessionLogs?: SessionLog[]; applyBurnout?: boolean }
): TimetableBlock[] {
  const blocks: TimetableBlock[] = [];
  const sessionMinutes = preferences.sessionLength;
  const shortBreak = preferences.shortBreakMinutes;
  const longBreak = preferences.longBreakMinutes;
  const bufferMinutes = BUFFER_MINUTES;
  const restDays = new Set(preferences.availability.restDays ?? []);
  const slots = preferences.availability.weeklySlots ?? [];
  const peakStart = preferences.availability.peakStartMinutes ?? 9 * 60;
  const peakEnd = preferences.availability.peakEndMinutes ?? 12 * 60;

  let burnoutMultiplier = 1;
  if (options?.applyBurnout !== false && options?.sessionLogs?.length) {
    const reduction = getBurnoutReduction(options.sessionLogs);
    burnoutMultiplier = 1 - reduction;
  }

  const slotsByDay = new Map<number, { start: number; end: number }[]>();
  for (const slot of slots) {
    if (restDays.has(slot.day)) continue;
    const list = slotsByDay.get(slot.day) ?? [];
    list.push({ start: slot.startMinutes, end: slot.endMinutes });
    slotsByDay.set(slot.day, list);
  }

  const subjectColors = new Map<string, string>();
  subjects.forEach((s, i) => subjectColors.set(s.id, getSubjectColor(s.id, i)));

  let orderIndex = 0;

  for (let d = 0; d < 7; d++) {
    const dayDate = addDays(weekStart, d);
    const dayOfWeek = getDay(dayDate);
    if (restDays.has(dayOfWeek)) continue;

    const daySlots = slotsByDay.get(dayOfWeek);
    if (!daySlots?.length) continue;

    const maxPerSubjectRaw = Math.max(2, Math.ceil(daySlots.length * 0.4));
    const maxPerSubject = Math.max(1, Math.floor(maxPerSubjectRaw * burnoutMultiplier));
    const scheduledToday = new Set<string>();

    for (const range of daySlots) {
      let current = range.start;
      let sessionInBlock = 0;

      while (current + sessionMinutes <= range.end) {
        const candidates = getScheduledCandidates(
          subjects,
          dayDate,
          current,
          peakStart,
          peakEnd
        ).filter(
          (c) =>
            !scheduledToday.has(`${c.subject.id}-${c.topic.id}`) &&
            (blocks.filter((b) => b.day === dayOfWeek && b.subjectId === c.subject.id && !b.isBreak).length < Math.min(c.subject.maxSessionsPerDay ?? 3, maxPerSubject))
        );
        const candidate = candidates[0];
        if (!candidate) break;

        const color = subjectColors.get(candidate.subject.id) ?? BLOCK_COLORS[0];
        const scheduledAt = new Date(dayDate);
        scheduledAt.setHours(0, 0, 0, 0);
        const startDate = addMinutes(scheduledAt, current);

        blocks.push({
          id: generateId(),
          subjectId: candidate.subject.id,
          topicId: candidate.topic.id,
          subjectName: candidate.subject.name,
          topicName: candidate.topic.name,
          day: dayOfWeek,
          startMinutes: current,
          endMinutes: current + sessionMinutes,
          durationMinutes: sessionMinutes,
          sessionType: candidate.sessionType,
          isBreak: false,
          color,
          orderIndex: orderIndex++,
          scheduledAt: startDate.toISOString(),
        });

        scheduledToday.add(`${candidate.subject.id}-${candidate.topic.id}`);
        current += sessionMinutes;
        sessionInBlock++;

        // Buffer time between sessions
        current += bufferMinutes;
        // Short break
        current += shortBreak;
        if (sessionInBlock >= 2) {
          current += longBreak - shortBreak;
          sessionInBlock = 0;
        }
      }
    }
  }

  return blocks;
}

export function getWeekStart(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1 });
}
