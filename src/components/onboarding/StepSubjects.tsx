import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Subject, Topic, DifficultyLevel, ConfidenceLevel } from '../../types';
import { useStore } from '../../store';

const COLORS = ['#2D5A5A', '#5B8A72', '#7A9E9E', '#8B7355', '#2D4A5A', '#5A5A2D'];

function generateId(): string {
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const difficultyLabels: Record<DifficultyLevel, string> = {
  1: 'Very easy',
  2: 'Easy',
  3: 'Medium',
  4: 'Hard',
  5: 'Very hard',
};

const confidenceLabels: Record<ConfidenceLevel, string> = {
  1: 'Not at all',
  2: 'A little',
  3: 'Somewhat',
  4: 'Confident',
  5: 'Very confident',
};

export default function StepSubjects({
  onNext,
  onBack,
}: {
  onNext: (subjects: Subject[]) => void;
  onBack: () => void;
}) {
  const storedSubjects = useStore((s) => s.subjects);
  const [subjects, setSubjects] = useState<Subject[]>(
    storedSubjects.length > 0
      ? storedSubjects
      : [
          {
            id: generateId(),
            name: '',
            color: COLORS[0],
            difficulty: 3,
            confidence: 3,
            topics: [{ id: generateId(), name: '', subjectId: '', difficulty: 3, confidence: 3, hoursStudied: 0 }],
            maxSessionsPerDay: 2,
          },
        ]
  );

  const addSubject = () => {
    const subjectId = generateId();
    setSubjects((prev) => [
      ...prev,
      {
        id: subjectId,
        name: '',
        color: COLORS[prev.length % COLORS.length],
        difficulty: 3,
        confidence: 3,
        topics: [
          {
            id: generateId(),
            name: '',
            subjectId,
            difficulty: 3,
            confidence: 3,
            hoursStudied: 0,
          },
        ],
        maxSessionsPerDay: 2,
      },
    ]);
  };

  const updateSubject = (id: string, patch: Partial<Subject>) => {
    setSubjects((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const removeSubject = (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const addTopic = (subjectId: string) => {
    const subject = subjects.find((s) => s.id === subjectId);
    if (!subject) return;
    const topic: Topic = {
      id: generateId(),
      name: '',
      subjectId,
      difficulty: subject.difficulty,
      confidence: subject.confidence,
      hoursStudied: 0,
    };
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId ? { ...s, topics: [...s.topics, topic] } : s
      )
    );
  };

  const updateTopic = (subjectId: string, topicId: string, patch: Partial<Topic>) => {
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t) =>
                t.id === topicId ? { ...t, ...patch } : t
              ),
            }
          : s
      )
    );
  };

  const removeTopic = (subjectId: string, topicId: string) => {
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) }
          : s
      )
    );
  };

  const valid = subjects.every(
    (s) =>
      s.name.trim() &&
      s.topics.length > 0 &&
      s.topics.every((t) => t.name.trim())
  );
  const handleNext = () => {
    const withSubjectIds = subjects.map((s) => ({
      ...s,
      topics: s.topics.map((t) => ({ ...t, subjectId: s.id })),
    }));
    onNext(withSubjectIds);
  };

  return (
    <div className="step-subjects">
      <h2 className="step-title">Subjects & topics</h2>
      <p className="step-desc">
        Add each subject and the topics you need to cover. Set difficulty and how confident you feel.
      </p>

      <div className="subjects-list">
        {subjects.map((subject) => (
          <motion.div
            key={subject.id}
            layout
            className="subject-card"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="subject-header">
              <input
                type="text"
                placeholder="Subject name (e.g. Mathematics)"
                value={subject.name}
                onChange={(e) => updateSubject(subject.id, { name: e.target.value })}
                className="input subject-name"
              />
              <input
                type="color"
                value={subject.color}
                onChange={(e) => updateSubject(subject.id, { color: e.target.value })}
                className="subject-color"
                title="Color"
              />
              {subjects.length > 1 && (
                <button
                  type="button"
                  className="btn-ghost btn-icon"
                  onClick={() => removeSubject(subject.id)}
                  aria-label="Remove subject"
                >
                  ×
                </button>
              )}
            </div>
            <div className="subject-meta">
              <label>
                <span>Difficulty</span>
                <select
                  value={subject.difficulty}
                  onChange={(e) =>
                    updateSubject(subject.id, {
                      difficulty: Number(e.target.value) as DifficultyLevel,
                    })
                  }
                >
                  {([1, 2, 3, 4, 5] as DifficultyLevel[]).map((k) => (
                    <option key={k} value={k}>{difficultyLabels[k]}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Confidence</span>
                <select
                  value={subject.confidence}
                  onChange={(e) =>
                    updateSubject(subject.id, {
                      confidence: Number(e.target.value) as ConfidenceLevel,
                    })
                  }
                >
                  {([1, 2, 3, 4, 5] as ConfidenceLevel[]).map((k) => (
                    <option key={k} value={k}>{confidenceLabels[k]}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Exam date</span>
                <input
                  type="date"
                  value={subject.examDate ?? ''}
                  onChange={(e) =>
                    updateSubject(subject.id, {
                      examDate: e.target.value || undefined,
                    })
                  }
                />
              </label>
            </div>
            <div className="topics-section">
              <span className="topics-label">Topics</span>
              <div className="topic-row topic-row-header">
                <span className="topic-input-label">Topic name</span>
                <span className="topic-diff-label">Difficulty</span>
                <span className="topic-conf-label">Confidence</span>
              </div>
              {subject.topics.map((topic) => (
                <div key={topic.id} className="topic-row">
                  <input
                    type="text"
                    placeholder="Topic name"
                    value={topic.name}
                    onChange={(e) =>
                      updateTopic(subject.id, topic.id, { name: e.target.value })
                    }
                    className="input topic-input"
                  />
                  <select
                    value={topic.difficulty}
                    onChange={(e) =>
                      updateTopic(subject.id, topic.id, {
                        difficulty: Number(e.target.value) as DifficultyLevel,
                      })
                    }
                    className="topic-diff"
                    title="Difficulty"
                  >
                    {([1, 2, 3, 4, 5] as DifficultyLevel[]).map((k) => (
                      <option key={k} value={k}>{difficultyLabels[k]}</option>
                    ))}
                  </select>
                  <select
                    value={topic.confidence}
                    onChange={(e) =>
                      updateTopic(subject.id, topic.id, {
                        confidence: Number(e.target.value) as ConfidenceLevel,
                      })
                    }
                    className="topic-conf"
                    title="Confidence"
                  >
                    {([1, 2, 3, 4, 5] as ConfidenceLevel[]).map((k) => (
                      <option key={k} value={k}>{confidenceLabels[k]}</option>
                    ))}
                  </select>
                  {subject.topics.length > 1 && (
                    <button
                      type="button"
                      className="btn-ghost btn-icon"
                      onClick={() => removeTopic(subject.id, topic.id)}
                      aria-label="Remove topic"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                className="btn-ghost add-topic"
                onClick={() => addTopic(subject.id)}
              >
                + Add topic
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <button type="button" className="btn-ghost add-subject" onClick={addSubject}>
        + Add subject
      </button>

      <div className="step-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleNext}
          disabled={!valid}
        >
          Continue
        </button>
      </div>

      <style>{`
        .step-subjects { display: flex; flex-direction: column; gap: 1.25rem; }
        .step-title { font-size: 1.35rem; font-weight: 600; margin: 0; }
        .step-desc { margin: 0; color: var(--ink-muted); font-size: 0.95rem; }
        .subjects-list { display: flex; flex-direction: column; gap: 1rem; }
        .subject-card {
          background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg);
          padding: 1.25rem; box-shadow: var(--shadow-sm);
        }
        .subject-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem; }
        .subject-name { flex: 1; padding: 0.5rem 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 1rem; }
        .subject-color { width: 36px; height: 36px; border: none; border-radius: var(--radius-sm); cursor: pointer; padding: 2px; }
        .subject-meta { display: flex; flex-wrap: wrap; gap: 0.75rem 1rem; margin-bottom: 1rem; font-size: 0.9rem; }
        .subject-meta label { display: flex; align-items: center; gap: 0.35rem; }
        .subject-meta select, .subject-meta input[type=date] { padding: 0.35rem 0.5rem; border-radius: var(--radius-sm); border: 1px solid var(--border); }
        .topics-section { display: flex; flex-direction: column; gap: 0.5rem; }
        .topics-label { font-size: 0.85rem; font-weight: 500; color: var(--ink-muted); }
        .topic-row { display: flex; align-items: center; gap: 0.5rem; }
        .topic-row-header { font-size: 0.75rem; color: var(--ink-subtle); margin-bottom: 0.25rem; }
        .topic-row-header .topic-input-label { flex: 1; }
        .topic-row-header .topic-diff-label { min-width: 6rem; }
        .topic-row-header .topic-conf-label { min-width: 6rem; }
        .topic-input { flex: 1; padding: 0.4rem 0.6rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 0.9rem; }
        .topic-diff, .topic-conf { min-width: 6rem; padding: 0.4rem 0.5rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 0.8rem; }
        .btn-ghost { background: none; border: none; color: var(--ink-muted); font-size: 0.9rem; padding: 0.25rem 0.5rem; }
        .btn-ghost:hover { color: var(--ink); }
        .btn-icon { font-size: 1.25rem; line-height: 1; }
        .add-topic, .add-subject { align-self: flex-start; color: var(--accent); }
        .add-subject { margin-top: 0.25rem; }
        .step-actions { display: flex; justify-content: space-between; margin-top: 1.5rem; }
        .btn { padding: 0.65rem 1.25rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; }
        .btn-ghost.btn { background: var(--bg-base); color: var(--ink-muted); }
        .btn-primary { background: var(--accent); color: white; }
      `}</style>
    </div>
  );
}
