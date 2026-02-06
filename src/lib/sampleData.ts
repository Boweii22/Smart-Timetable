import type { Subject, Topic, UserPreferences, TimeSlot } from '../types';

function id(): string {
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const SUBJECT_NAMES = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English Literature',
  'History',
  'Computer Science',
  'Economics',
];

const TOPICS_BY_SUBJECT: Record<string, string[]> = {
  Mathematics: ['Algebra', 'Calculus', 'Statistics', 'Trigonometry', 'Vectors'],
  Physics: ['Mechanics', 'Waves', 'Electricity', 'Thermodynamics', 'Optics'],
  Chemistry: ['Organic Chemistry', 'Inorganic', 'Physical Chemistry', 'Equilibrium'],
  Biology: ['Cell Biology', 'Genetics', 'Ecology', 'Human Physiology'],
  'English Literature': ['Poetry', 'Prose', 'Drama', 'Literary Devices'],
  History: ['World Wars', 'Cold War', 'Revolutions', 'Colonialism'],
  'Computer Science': ['Data Structures', 'Algorithms', 'Databases', 'Networking'],
  Economics: ['Microeconomics', 'Macroeconomics', 'Market Structures', 'International Trade'],
};

const COLORS = ['#2D5A5A', '#5B8A72', '#7A9E9E', '#8B7355', '#2D4A5A', '#5A5A2D', '#4A7C7C', '#6B9B6B'];

export function getSampleSubjects(): Subject[] {
  const count = 3 + Math.floor(Math.random() * 3); // 3–5 subjects
  const shuffled = [...SUBJECT_NAMES].sort(() => Math.random() - 0.5);
  const chosen = shuffled.slice(0, count);

  return chosen.map((name, i) => {
    const subjectId = id();
    const topicNames = TOPICS_BY_SUBJECT[name] ?? ['Topic 1', 'Topic 2', 'Topic 3'];
    const numTopics = 2 + Math.floor(Math.random() * Math.min(3, topicNames.length));
    const topics: Topic[] = topicNames.slice(0, numTopics).map((topicName) => ({
      id: id(),
      name: topicName,
      subjectId,
      difficulty: (1 + Math.floor(Math.random() * 5)) as 1 | 2 | 3 | 4 | 5,
      confidence: (1 + Math.floor(Math.random() * 5)) as 1 | 2 | 3 | 4 | 5,
      hoursStudied: Math.random() * 5,
    }));

    const examOffset = 14 + Math.floor(Math.random() * 60); // 2–10 weeks from now
    const examDate = new Date();
    examDate.setDate(examDate.getDate() + examOffset);

    return {
      id: subjectId,
      name,
      color: COLORS[i % COLORS.length],
      examDate: Math.random() > 0.2 ? examDate.toISOString().slice(0, 10) : undefined,
      difficulty: (1 + Math.floor(Math.random() * 5)) as 1 | 2 | 3 | 4 | 5,
      confidence: (1 + Math.floor(Math.random() * 5)) as 1 | 2 | 3 | 4 | 5,
      topics,
      maxSessionsPerDay: 2 + Math.floor(Math.random() * 2),
    };
  });
}

export function getSamplePreferences(): UserPreferences {
  const sessionLengths = [25, 45, 60, 90] as const;
  const sessionLength = sessionLengths[Math.floor(Math.random() * sessionLengths.length)];
  const studyStyles = ['short_bursts', 'deep_focus', 'mixed'] as const;
  const studyStyle = studyStyles[Math.floor(Math.random() * studyStyles.length)];

  // Rest days: often weekend
  const restDays = Math.random() > 0.3 ? [0, 6] : [0];

  // Peak: morning or afternoon
  const peakMorning = Math.random() > 0.5;
  const peakStartMinutes = peakMorning ? 8 * 60 : 14 * 60;
  const peakEndMinutes = peakMorning ? 12 * 60 : 18 * 60;

  // Weekly slots: Mon–Fri, 1–2 blocks per day
  const weeklySlots: TimeSlot[] = [];
  for (let day = 1; day <= 5; day++) {
    if (restDays.includes(day)) continue;
    weeklySlots.push({
      day,
      startMinutes: 9 * 60,
      endMinutes: 12 * 60,
    });
    if (Math.random() > 0.4) {
      weeklySlots.push({
        day,
        startMinutes: 14 * 60,
        endMinutes: 17 * 60,
      });
    }
  }

  return {
    sessionLength,
    shortBreakMinutes: [5, 10][Math.floor(Math.random() * 2)],
    longBreakMinutes: [15, 20, 30][Math.floor(Math.random() * 3)],
    studyStyle,
    availability: {
      weeklySlots,
      restDays,
      peakStartMinutes,
      peakEndMinutes,
    },
    pomodoroEnabled: Math.random() > 0.3,
    notificationsEnabled: true,
  };
}
