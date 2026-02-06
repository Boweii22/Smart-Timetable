import { motion } from 'framer-motion';

export default function StepWelcome({
  onNext,
  onFillSample,
}: {
  onNext: () => void;
  onFillSample?: () => void;
}) {
  return (
    <div className="step-welcome">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <h1 className="step-title">Your study schedule, evolved</h1>
        <p className="step-desc">
          We’ll build a timetable that adapts to your exams, weak spots, and energy—not the other way around.
        </p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="step-welcome-features"
      >
        <span>Priority-based scheduling</span>
        <span>Spaced repetition</span>
        <span>Burnout-aware</span>
      </motion.div>
      <div className="step-welcome-actions">
        <motion.button
          type="button"
          className="btn btn-primary"
          onClick={onNext}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          Get started
        </motion.button>
        {onFillSample && (
          <motion.button
            type="button"
            className="btn btn-outline"
            onClick={onFillSample}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
          >
            Fill with sample data
          </motion.button>
        )}
      </div>
      <style>{`
        .step-welcome { display: flex; flex-direction: column; gap: 1.5rem; }
        .step-title { font-size: 1.75rem; font-weight: 600; margin: 0; color: var(--ink); letter-spacing: -0.02em; }
        .step-desc { margin: 0; color: var(--ink-muted); font-size: 1.05rem; line-height: 1.6; }
        .step-welcome-features {
          display: flex; flex-wrap: wrap; gap: 0.5rem 1rem;
          font-size: 0.9rem; color: var(--ink-subtle);
        }
        .step-welcome-features span::before { content: '✓ '; color: var(--success); }
        .step-welcome-actions { display: flex; flex-direction: column; gap: 0.75rem; }
        .btn { padding: 0.75rem 1.5rem; border-radius: var(--radius-md); font-weight: 500; font-size: 1rem; border: none; transition: transform var(--transition-fast), box-shadow var(--transition-fast); }
        .btn:hover { transform: translateY(-1px); box-shadow: var(--shadow-md); }
        .btn-primary { background: var(--accent); color: white; }
        .btn-outline { background: transparent; color: var(--accent); border: 1px solid var(--accent); }
        .btn-outline:hover { background: var(--accent-soft); }
      `}</style>
    </div>
  );
}
