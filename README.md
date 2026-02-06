# Smart Timetable

A **smart, adaptive Study Timetable Generator** that plans and adjusts your study schedule using your availability, exam deadlines, subject difficulty, and performance—not static manual input.

## Features

- **Guided onboarding** — Subjects, topics per subject, exam dates, difficulty & confidence, session length (25/45/60/90 min), daily/weekly availability, rest days, peak productivity times, study style (short bursts / deep focus).
- **Intelligent weekly timetable** — Priority scoring (urgency, difficulty, weakness, hours studied), balanced subject distribution, mandatory breaks, max sessions per subject per day, harder subjects earlier, spaced repetition cues, burnout-aware limits.
- **Calendar & list views** — Week view with time grid and a list view by day. Each block shows subject, topic, duration, session type (learning / practice / revision), and break indicators.
- **Study Now** — “What should I study now?” recommendation, optional Pomodoro timer, session completion and feedback (too easy / okay / too hard), streak tracking.
- **Analytics** — Study hours per subject, consistency and weekly trend, session feedback breakdown, exam readiness percentage.
- **Offline-first** — All data in `localStorage`; works without a network. Optional cloud sync can be added later.
- **Extensible** — Structure is ready for premium features (advanced analytics, unlimited subjects, AI planning, cross-device sync).

## Tech stack

- **Vite** + **React** + **TypeScript**
- **Zustand** (state) with localStorage persistence
- **React Router**, **date-fns**, **Framer Motion**, **@dnd-kit** (for future drag-and-drop)

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Complete onboarding to generate your first week; then use **Timetable**, **Study now**, and **Analytics** as needed.

## Build

```bash
npm run build
npm run preview
```

## Project structure

- `src/types.ts` — Core domain types (Subject, Topic, TimetableBlock, SessionLog, etc.)
- `src/store.ts` — Zustand store and persistence
- `src/lib/` — `storage`, `timetableGenerator`, `recommendations`, `notifications`
- `src/components/onboarding/` — Multi-step onboarding
- `src/components/timetable/` — Calendar and list views, block cards
- `src/components/study/` — Pomodoro timer, session feedback
- `src/pages/` — Timetable, Study Now, Analytics

## License

MIT
