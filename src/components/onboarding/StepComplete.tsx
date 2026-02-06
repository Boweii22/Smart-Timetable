import { motion } from 'framer-motion';

export default function StepComplete({ onFinish }: { onFinish: () => void }) {
  return (
    <div className="step-complete">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="complete-icon"
      >
        ✓
      </motion.div>
      <h2 className="step-title">You’re all set</h2>
      <p className="step-desc">
        Your first week is generated. You can edit blocks by dragging, log sessions, and we’ll adapt the next schedule from your feedback.
      </p>
      <motion.button
        type="button"
        className="btn btn-primary btn-large"
        onClick={onFinish}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        View my timetable
      </motion.button>
      <style>{`
        .step-complete { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 1.25rem; padding: 1rem 0; }
        .complete-icon {
          width: 64px; height: 64px; border-radius: 50%; background: var(--accent-soft); color: var(--accent);
          display: flex; align-items: center; justify-content: center; font-size: 1.75rem; font-weight: 600;
        }
        .step-title { font-size: 1.5rem; font-weight: 600; margin: 0; }
        .step-desc { margin: 0; color: var(--ink-muted); font-size: 1rem; max-width: 360px; line-height: 1.5; }
        .btn { padding: 0.75rem 1.5rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; font-size: 1rem; }
        .btn-primary { background: var(--accent); color: white; }
        .btn-large { padding: 0.85rem 1.75rem; }
      `}</style>
    </div>
  );
}
