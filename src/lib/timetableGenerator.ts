import {
  addDays,
  addMinutes,
  differenceInDays,
  getDay,
  startOfWeek,
} from 'date-fns';
import type {
  Subject,
  TimetableBlock,
  UserPreferences,
  Topic,
} from '../types';

const BLOCK_COLORS = [
  '#2D5A5A', '#4A7C7C', '#5B8A72', '#6B9B6B', '#7A9E9E',
  '#8B7355', '#9B8B6B', '#2D4A5A', '#5A5A2D',
];

function generateId(): string {
  return `blk_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getSubjectColor(_subjectId: string, index: number): string {
  return BLOCK_COLORS[index % BLOCK_COLORS.length];
}

// Priority score: higher = schedule earlier / more often
function topicPriority(
  topic: Topic,
  subject: Subject,
  today: Date
): number {
  let score = 0;
  const daysUntilExam = subject.examDate
    ? differenceInDays(new Date(subject.examDate), today)
    : 999;
  // Urgency: sooner exam = higher priority
  if (daysUntilExam <= 7) score += 80;
  else if (daysUntilExam <= 14) score += 50;
  else if (daysUntilExam <= 30) score += 30;
  score += Math.max(0, 20 - daysUntilExam * 0.5);

  // Difficulty: harder = more priority (schedule more)
  score += topic.difficulty * 8;

  // Weakness: lower confidence = more priority
  score += (5 - topic.confidence) * 6;

  // Already studied: reduce priority slightly for variety
  score -= Math.min(topic.hoursStudied * 2, 20);

  // Spaced repetition: if last studied > 6 days ago, boost
  if (topic.lastStudiedAt) {
    const daysSince = differenceInDays(today, new Date(topic.lastStudiedAt));
    if (daysSince >= 6) score += 25;
    else if (daysSince >= 1) score += 5;
  }

  return Math.max(0, score);
}

// Get all (subject, topic) pairs sorted by priority for a given day
function getScheduledCandidates(
  subjects: Subject[],
  dayStart: Date
): Array<{ subject: Subject; topic: Topic; priority: number }> {
  const out: Array<{ subject: Subject; topic: Topic; priority: number }> = [];
  for (const subject of subjects) {
    for (const topic of subject.topics) {
      const priority = topicPriority(topic, subject, dayStart);
      out.push({ subject, topic, priority });
    }
  }
  out.sort((a, b) => b.priority - a.priority);
  return out;
}

// Build weekly timetable: one week from weekStart
export function generateTimetable(
  subjects: Subject[],
  preferences: UserPreferences,
  weekStart: Date
): TimetableBlock[] {
  const blocks: TimetableBlock[] = [];
  const sessionMinutes = preferences.sessionLength;
  const shortBreak = preferences.shortBreakMinutes;
  const longBreak = preferences.longBreakMinutes;
  const restDays = new Set(preferences.availability.restDays ?? []);
  const slots = preferences.availability.weeklySlots ?? [];

  // Group slots by day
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
    const dayOfWeek = getDay(dayDate); // 0 Sun, 1 Mon, ...
    if (restDays.has(dayOfWeek)) continue;

    const daySlots = slotsByDay.get(dayOfWeek);
    if (!daySlots?.length) continue;

    const candidates = getScheduledCandidates(subjects, dayDate);
    const subjectSessionCount = new Map<string, number>();
    const maxPerSubject = Math.max(3, Math.ceil(daySlots.length * 0.4));

    for (const range of daySlots) {
      let current = range.start;
      let sessionInBlock = 0;

      while (current + sessionMinutes <= range.end && candidates.length > 0) {
        // Pick best candidate that hasn't exceeded max sessions today
        const candidate = candidates.find((c) => {
          const count = subjectSessionCount.get(c.subject.id) ?? 0;
          return count < Math.min(c.subject.maxSessionsPerDay ?? 3, maxPerSubject);
        });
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
          sessionType: candidate.topic.lastStudiedAt ? 'revision' : 'learning',
          isBreak: false,
          color,
          orderIndex: orderIndex++,
          scheduledAt: startDate.toISOString(),
        });

        subjectSessionCount.set(
          candidate.subject.id,
          (subjectSessionCount.get(candidate.subject.id) ?? 0) + 1
        );
        current += sessionMinutes;
        sessionInBlock++;

        // Short break after session
        current += shortBreak;
        if (sessionInBlock >= 2) {
          current += longBreak - shortBreak;
          sessionInBlock = 0;
        }

        // Remove this candidate from front so we rotate (optional: could re-sort)
        const idx = candidates.indexOf(candidate);
        if (idx !== -1) candidates.splice(idx, 1);
      }
    }
  }

  return blocks;
}

export function getWeekStart(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1 }); // Monday
}
