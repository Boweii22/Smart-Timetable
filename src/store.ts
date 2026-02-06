import { create } from 'zustand';
import type { AppState, Subject, UserPreferences, TimetableBlock, SessionLog, StreakData, Topic } from './types';
import { loadState, saveState } from './lib/storage';

const defaultPreferences: UserPreferences = {
  sessionLength: 45,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  studyStyle: 'mixed',
  availability: {
    weeklySlots: [],
    restDays: [],
  },
  pomodoroEnabled: true,
  notificationsEnabled: true,
};

function getDefaultState(): AppState {
  return {
    onboardingComplete: false,
    subjects: [],
    preferences: defaultPreferences,
    timetable: [],
    sessionLogs: [],
    streak: { currentStreak: 0, longestStreak: 0 },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function parseStoredState(): Partial<AppState> | null {
  const raw = loadState();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Partial<AppState>;
  } catch {
    return null;
  }
}

export const useStore = create<AppState & {
  setOnboardingComplete: (v: boolean) => void;
  setSubjects: (s: Subject[]) => void;
  setPreferences: (p: Partial<UserPreferences>) => void;
  setTimetable: (t: TimetableBlock[]) => void;
  updateBlock: (blockId: string, patch: Partial<TimetableBlock>) => void;
  addSessionLog: (log: SessionLog) => void;
  setStreak: (s: Partial<StreakData>) => void;
  updateTopic: (subjectId: string, topicId: string, patch: Partial<Topic>) => void;
  reset: () => void;
  touch: () => void;
}>((set) => {
  const stored = parseStoredState();
  const state: AppState = {
    ...getDefaultState(),
    ...stored,
  };

  const persist = (partial: Partial<AppState>) => {
    set((s) => {
      const next = { ...s, ...partial, updatedAt: new Date().toISOString() };
      saveState(JSON.stringify({
        onboardingComplete: next.onboardingComplete,
        subjects: next.subjects,
        preferences: next.preferences,
        timetable: next.timetable,
        sessionLogs: next.sessionLogs,
        streak: next.streak,
        createdAt: next.createdAt,
        updatedAt: next.updatedAt,
      }));
      return next;
    });
  };

  return {
    ...state,
    setOnboardingComplete: (onboardingComplete) => persist({ onboardingComplete }),
    setSubjects: (subjects) => persist({ subjects }),
    setPreferences: (preferences) => set((s) => {
      const next = { ...s, preferences: { ...s.preferences, ...preferences }, updatedAt: new Date().toISOString() };
      saveState(JSON.stringify(next));
      return next;
    }),
    setTimetable: (timetable) => persist({ timetable }),
    updateBlock: (blockId, patch) => set((s) => {
      const timetable = s.timetable.map((b) =>
        b.id === blockId ? { ...b, ...patch } : b
      );
      const next = { ...s, timetable, updatedAt: new Date().toISOString() };
      saveState(JSON.stringify(next));
      return next;
    }),
    updateTopic: (subjectId, topicId, patch) => set((s) => {
      const subjects = s.subjects.map((sub) =>
        sub.id === subjectId
          ? {
              ...sub,
              topics: sub.topics.map((t) =>
                t.id === topicId ? { ...t, ...patch } : t
              ),
            }
          : sub
      );
      const next = { ...s, subjects, updatedAt: new Date().toISOString() };
      saveState(JSON.stringify(next));
      return next;
    }),
    addSessionLog: (log) => set((s) => {
      const sessionLogs = [...s.sessionLogs, log];
      saveState(JSON.stringify({ ...s, sessionLogs, updatedAt: new Date().toISOString() }));
      return { sessionLogs, updatedAt: new Date().toISOString() };
    }),
    setStreak: (streak) => set((s) => {
      const nextStreak = { ...s.streak, ...streak };
      const next = { ...s, streak: nextStreak, updatedAt: new Date().toISOString() };
      saveState(JSON.stringify(next));
      return next;
    }),
    reset: () => {
      const def = getDefaultState();
      set(def);
      saveState(JSON.stringify(def));
    },
    touch: () => set((s) => ({ ...s, updatedAt: new Date().toISOString() })),
  };
});
