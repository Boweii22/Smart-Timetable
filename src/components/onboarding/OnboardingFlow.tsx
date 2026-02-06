import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../../store';
import type { OnboardingData } from '../../types';
import { generateTimetable, getWeekStart } from '../../lib/timetableGenerator';
import { getSampleSubjects, getSamplePreferences } from '../../lib/sampleData';
import StepWelcome from './StepWelcome';
import StepSubjects from './StepSubjects';
import StepPreferences from './StepPreferences';
import StepAvailability from './StepAvailability';
import StepComplete from './StepComplete';

const STEPS = [
  { id: 'welcome', title: 'Welcome' },
  { id: 'subjects', title: 'Subjects & topics' },
  { id: 'preferences', title: 'Study preferences' },
  { id: 'availability', title: 'Availability' },
  { id: 'complete', title: "You're set" },
];

export default function OnboardingFlow() {
  const [stepIndex, setStepIndex] = useState(0);
  const setOnboardingComplete = useStore((s) => s.setOnboardingComplete);
  const setSubjects = useStore((s) => s.setSubjects);
  const setPreferences = useStore((s) => s.setPreferences);
  const setTimetable = useStore((s) => s.setTimetable);

  const stepId = STEPS[stepIndex].id;

  const goNext = (data?: Partial<OnboardingData>) => {
    if (data?.subjects?.length) setSubjects(data.subjects);
    if (data?.preferences) setPreferences(data.preferences);

    if (stepId === 'complete') {
      const state = useStore.getState();
      const subjects = data?.subjects?.length ? data.subjects : state.subjects;
      const preferences = { ...state.preferences, ...data?.preferences };
      const weekStart = getWeekStart(new Date());
      const timetable = generateTimetable(subjects, preferences, weekStart);
      setTimetable(timetable);
      setOnboardingComplete(true);
      return;
    }

    if (stepIndex < STEPS.length - 1) setStepIndex(stepIndex + 1);
  };

  const goBack = () => {
    if (stepIndex > 0) setStepIndex(stepIndex - 1);
  };

  const fillWithSampleData = () => {
    const subjects = getSampleSubjects();
    const preferences = getSamplePreferences();
    setSubjects(subjects);
    setPreferences(preferences);
    setStepIndex(1);
  };

  return (
    <div className="onboarding">
      <div className="onboarding-progress">
        {STEPS.map((step, i) => (
          <button
            key={step.id}
            type="button"
            className={`onboarding-dot ${i <= stepIndex ? 'active' : ''}`}
            onClick={() => setStepIndex(Math.min(i, stepIndex))}
            aria-label={`Step ${i + 1}: ${step.title}`}
            aria-current={i === stepIndex ? 'step' : undefined}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={stepId}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.25 }}
          className="onboarding-content"
        >
          {stepId === 'welcome' && (
            <StepWelcome
              onNext={() => goNext()}
              onFillSample={fillWithSampleData}
            />
          )}
          {stepId === 'subjects' && (
            <StepSubjects
              onNext={(subjects) => goNext({ subjects })}
              onBack={goBack}
            />
          )}
          {stepId === 'preferences' && (
            <StepPreferences
              onNext={(prefs) => goNext({ preferences: prefs })}
              onBack={goBack}
            />
          )}
          {stepId === 'availability' && (
            <StepAvailability
              onNext={(prefs) => goNext({ preferences: prefs })}
              onBack={goBack}
            />
          )}
          {stepId === 'complete' && (
            <StepComplete onFinish={() => goNext()} />
          )}
        </motion.div>
      </AnimatePresence>

      <style>{`
        .onboarding {
          max-width: 560px;
          margin: 0 auto;
          padding: 2rem 1.5rem 4rem;
        }
        .onboarding-progress {
          display: flex;
          justify-content: center;
          gap: 0.5rem;
          margin-bottom: 2rem;
        }
        .onboarding-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          border: none;
          background: var(--border);
          transition: background var(--transition-normal);
        }
        .onboarding-dot.active {
          background: var(--accent);
          width: 24px;
          border-radius: 4px;
        }
        .onboarding-content {
          min-height: 320px;
        }
      `}</style>
    </div>
  );
}
