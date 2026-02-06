// ─── Core domain types for Smart Timetable ───────────────────────────────────

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5; // 1 = easiest, 5 = hardest
export type ConfidenceLevel = 1 | 2 | 3 | 4 | 5; // 1 = no confidence, 5 = very confident
export type SessionLengthPreference = 25 | 45 | 60 | 90; // minutes
export type StudyStyle = 'short_bursts' | 'deep_focus' | 'mixed';

export type SessionType = 'learning' | 'practice' | 'revision' | 'break';

export interface Topic {
  id: string;
  name: string;
  subjectId: string;
  difficulty: DifficultyLevel;
  confidence: ConfidenceLevel;
  hoursStudied: number;
  lastStudiedAt?: string; // ISO date
  lastRevisionAt?: string; // ISO date for spaced repetition
}

export interface Subject {
  id: string;
  name: string;
  color: string; // hex
  examDate?: string; // ISO date
  deadlineLabel?: string;
  difficulty: DifficultyLevel;
  confidence: ConfidenceLevel;
  topics: Topic[];
  maxSessionsPerDay: number;
}

export interface TimeSlot {
  day: number; // 0 = Sunday, 1 = Monday, ...
  startMinutes: number; // minutes from midnight
  endMinutes: number;
}

export interface Availability {
  weeklySlots: TimeSlot[];
  restDays: number[]; // 0 = Sunday, ...
  peakStartMinutes?: number; // e.g. 9*60 = 9am
  peakEndMinutes?: number;   // e.g. 12*60 = noon
}

export interface UserPreferences {
  sessionLength: SessionLengthPreference;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  studyStyle: StudyStyle;
  availability: Availability;
  pomodoroEnabled: boolean;
  notificationsEnabled: boolean;
}

export interface TimetableBlock {
  id: string;
  subjectId: string;
  topicId: string;
  subjectName: string;
  topicName: string;
  day: number;
  startMinutes: number;
  endMinutes: number;
  durationMinutes: number;
  sessionType: SessionType;
  isBreak: boolean;
  color: string;
  orderIndex: number;
  scheduledAt: string; // ISO datetime
}

export interface SessionLog {
  id: string;
  blockId: string;
  subjectId: string;
  topicId: string;
  startedAt: string;
  completedAt?: string;
  plannedMinutes: number;
  actualMinutes?: number;
  status: 'completed' | 'skipped' | 'interrupted' | 'overrun';
  feedback?: 'too_easy' | 'okay' | 'too_hard';
  focusScore?: number; // 0-100 self-reported or inferred
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastStudyDate?: string; // ISO date
}

export interface OnboardingData {
  subjects?: Subject[];
  preferences?: Partial<UserPreferences>;
  completedAt?: string;
}

export interface AppState {
  onboardingComplete: boolean;
  subjects: Subject[];
  preferences: UserPreferences;
  timetable: TimetableBlock[];
  sessionLogs: SessionLog[];
  streak: StreakData;
  createdAt: string;
  updatedAt: string;
}

export type ViewMode = 'calendar' | 'list';
