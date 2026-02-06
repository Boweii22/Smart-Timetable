import { Link, Outlet, useLocation } from 'react-router-dom';
import { useStore } from '../../store';
import ExamCountdown from '../ExamCountdown';

const NAV = [
  { to: '/', label: 'Timetable' },
  { to: '/now', label: 'Study now' },
  { to: '/analytics', label: 'Analytics' },
];

export default function Layout() {
  const location = useLocation();
  const onboardingComplete = useStore((s) => s.onboardingComplete);

  return (
    <div className="app-layout">
      {onboardingComplete && (
      <header className="app-header">
        <Link to="/" className="logo">
          <span className="logo-icon">◈</span>
          <span className="logo-text">Smart Timetable</span>
        </Link>
        <ExamCountdown />
        <nav className="app-nav" aria-label="Main">
          {NAV.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`nav-link ${location.pathname === to ? 'active' : ''}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      )}
      <main className="app-main">
        <Outlet />
      </main>
      <style>{`
        .app-layout { min-height: 100vh; display: flex; flex-direction: column; background: var(--bg-base); }
        .app-header {
          display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; padding: 0.75rem 1.5rem;
          background: var(--bg-card); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 10;
        }
        .logo { display: flex; align-items: center; gap: 0.5rem; text-decoration: none; color: var(--ink); font-weight: 600; font-size: 1.1rem; }
        .logo:hover { color: var(--accent); }
        .logo-icon { color: var(--accent); }
        .app-nav { display: flex; gap: 0.25rem; }
        .nav-link {
          padding: 0.5rem 0.75rem; border-radius: var(--radius-sm); text-decoration: none; color: var(--ink-muted);
          font-size: 0.95rem; transition: color var(--transition-fast), background var(--transition-fast);
        }
        .nav-link:hover { color: var(--ink); background: var(--bg-base); }
        .nav-link.active { color: var(--accent); background: var(--accent-soft); font-weight: 500; }
        .app-main { flex: 1; padding: 1.5rem; }
      `}</style>
    </div>
  );
}
