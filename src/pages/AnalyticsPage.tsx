import { useMemo } from 'react';
import { format, differenceInDays, startOfWeek, subWeeks } from 'date-fns';
import { useStore } from '../store';
import { exportProgressSummary, downloadAsFile } from '../lib/export';

export default function AnalyticsPage() {
  const subjects = useStore((s) => s.subjects);
  const sessionLogs = useStore((s) => s.sessionLogs);
  const streak = useStore((s) => s.streak);

  const hoursBySubject = useMemo(() => {
    const map = new Map<string, { name: string; hours: number; color: string }>();
    for (const log of sessionLogs) {
      if (log.status !== 'completed' || !log.actualMinutes) continue;
      const sub = subjects.find((s) => s.id === log.subjectId);
      if (!sub) continue;
      const cur = map.get(log.subjectId) ?? { name: sub.name, hours: 0, color: sub.color };
      cur.hours += (log.actualMinutes ?? log.plannedMinutes) / 60;
      map.set(log.subjectId, cur);
    }
    return Array.from(map.entries()).map(([id, v]) => ({ subjectId: id, ...v }));
  }, [sessionLogs, subjects]);

  const totalHours = useMemo(
    () => hoursBySubject.reduce((a, b) => a + b.hours, 0),
    [hoursBySubject]
  );

  const feedbackCounts = useMemo(() => {
    let tooEasy = 0;
    let okay = 0;
    let tooHard = 0;
    for (const log of sessionLogs) {
      if (log.feedback === 'too_easy') tooEasy++;
      else if (log.feedback === 'okay') okay++;
      else if (log.feedback === 'too_hard') tooHard++;
    }
    return { tooEasy, okay, tooHard };
  }, [sessionLogs]);

  const examReadiness = useMemo(() => {
    return subjects
      .filter((s) => s.examDate)
      .map((s) => {
        const daysLeft = differenceInDays(new Date(s.examDate!), new Date());
        const hoursDone = hoursBySubject.find((x) => x.subjectId === s.id)?.hours ?? 0;
        const pct = Math.min(100, Math.round((hoursDone / 20) * 100));
        return {
          name: s.name,
          examDate: s.examDate!,
          daysLeft,
          hoursStudied: hoursDone,
          readinessPct: pct,
        };
      });
  }, [subjects, hoursBySubject]);

  const weeklyTrend = useMemo(() => {
    const weeks: { weekStart: string; hours: number }[] = [];
    for (let i = 3; i >= 0; i--) {
      const ws = subWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), i);
      const startStr = format(ws, 'yyyy-MM-dd');
      const endStr = format(subWeeks(ws, -1), 'yyyy-MM-dd');
      const hours = sessionLogs
        .filter((l) => l.completedAt && l.actualMinutes)
        .filter((l) => {
          const d = l.completedAt!.slice(0, 10);
          return d >= startStr && d < endStr;
        })
        .reduce((a, l) => a + (l.actualMinutes ?? 0) / 60, 0);
      weeks.push({ weekStart: format(ws, 'd MMM'), hours });
    }
    return weeks;
  }, [sessionLogs]);

  const maxHours = Math.max(1, ...weeklyTrend.map((w) => w.hours));

  // Predicted preparedness curve: project readiness from now to exam
  const preparednessCurve = useMemo(() => {
    return examReadiness.map((e) => {
      const daysLeft = Math.max(0, e.daysLeft);
      const weeksLeft = daysLeft / 7;
      const hoursPerWeek = maxHours > 0 ? weeklyTrend[weeklyTrend.length - 1]?.hours ?? 0 : 0;
      const targetHours = 20;
      const projectedHours = e.hoursStudied + hoursPerWeek * weeksLeft;
      const points: { day: number; pct: number }[] = [];
      for (let d = 0; d <= daysLeft; d += Math.max(1, Math.floor(daysLeft / 10))) {
        const h = e.hoursStudied + (hoursPerWeek / 7) * d;
        points.push({ day: d, pct: Math.min(100, Math.round((h / targetHours) * 100)) });
      }
      if (daysLeft > 0 && points[points.length - 1]?.day !== daysLeft) {
        points.push({ day: daysLeft, pct: Math.min(100, Math.round((projectedHours / targetHours) * 100)) });
      }
      return { ...e, points };
    });
  }, [examReadiness, maxHours, weeklyTrend]);

  // Best study times: hour of day with most completed sessions (or highest avg focus)
  const bestStudyTimes = useMemo(() => {
    const byHour = new Map<number, { count: number; totalFocus: number }>();
    for (const log of sessionLogs) {
      if (log.status !== 'completed' || !log.completedAt) continue;
      const h = new Date(log.completedAt).getHours();
      const cur = byHour.get(h) ?? { count: 0, totalFocus: 0 };
      cur.count += 1;
      cur.totalFocus += log.focusScore ?? 0;
      byHour.set(h, cur);
    }
    return Array.from(byHour.entries())
      .map(([hour, v]) => ({ hour, count: v.count, avgFocus: v.count ? v.totalFocus / v.count : 0 }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [sessionLogs]);

  // Subject comparison over time: hours per subject per week (last 4 weeks)
  const subjectComparisonOverTime = useMemo(() => {
    const weeks: { weekStart: string; startStr: string; endStr: string }[] = [];
    for (let i = 3; i >= 0; i--) {
      const ws = subWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), i);
      weeks.push({
        weekStart: format(ws, 'd MMM'),
        startStr: format(ws, 'yyyy-MM-dd'),
        endStr: format(subWeeks(ws, -1), 'yyyy-MM-dd'),
      });
    }
    return hoursBySubject.map((sub) => ({
      ...sub,
      weeklyHours: weeks.map((w) =>
        sessionLogs
          .filter((l) => l.subjectId === sub.subjectId && l.status === 'completed' && l.completedAt && l.actualMinutes)
          .filter((l) => {
            const d = l.completedAt!.slice(0, 10);
            return d >= w.startStr && d < w.endStr;
          })
          .reduce((a, l) => a + (l.actualMinutes ?? 0) / 60, 0)
      ),
    }));
  }, [hoursBySubject, sessionLogs]);

  return (
    <div className="analytics-page">
      <div className="analytics-header">
        <h1 className="page-title">Analytics</h1>
        <button
          type="button"
          className="btn btn-ghost-secondary"
          onClick={() => downloadAsFile(exportProgressSummary(subjects, sessionLogs, streak), `progress-${format(new Date(), 'yyyy-MM-dd')}.txt`)}
        >
          Export progress
        </button>
      </div>

      <section className="analytics-section">
        <h2>Study hours by subject</h2>
        <div className="hours-summary">{totalHours.toFixed(1)} h total</div>
        <div className="hours-bars">
          {hoursBySubject.map(({ subjectId, name, hours, color }) => (
            <div key={subjectId} className="hours-row">
              <span className="hours-label" style={{ borderLeftColor: color }}>
                {name}
              </span>
              <div className="hours-bar-wrap">
                <div
                  className="hours-bar"
                  style={{
                    width: `${(hours / Math.max(totalHours, 0.1)) * 100}%`,
                    background: color,
                  }}
                />
              </div>
              <span className="hours-num">{hours.toFixed(1)} h</span>
            </div>
          ))}
        </div>
      </section>

      <section className="analytics-section">
        <h2>Consistency</h2>
        <div className="streak-cards">
          <div className="streak-card">
            <span className="streak-value">{streak.currentStreak}</span>
            <span className="streak-label">Current streak (days)</span>
          </div>
          <div className="streak-card">
            <span className="streak-value">{streak.longestStreak}</span>
            <span className="streak-label">Longest streak</span>
          </div>
        </div>
        <div className="weekly-trend">
          <h3>Last 4 weeks</h3>
          <div className="trend-bars">
            {weeklyTrend.map((w) => (
              <div key={w.weekStart} className="trend-bar-wrap">
                <div
                  className="trend-bar"
                  style={{
                    height: `${(w.hours / maxHours) * 100}%`,
                  }}
                />
                <span className="trend-label">{w.weekStart}</span>
                <span className="trend-hours">{w.hours.toFixed(1)} h</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="analytics-section">
        <h2>Session feedback</h2>
        <div className="feedback-bars">
          <div className="fb-row">
            <span>Too easy</span>
            <div className="fb-bar-wrap">
              <div
                className="fb-bar easy"
                style={{
                  width: `${
                    (feedbackCounts.tooEasy /
                      Math.max(
                        feedbackCounts.tooEasy + feedbackCounts.okay + feedbackCounts.tooHard,
                        1
                      )) *
                    100
                  }%`,
                }}
              />
            </div>
            <span>{feedbackCounts.tooEasy}</span>
          </div>
          <div className="fb-row">
            <span>Okay</span>
            <div className="fb-bar-wrap">
              <div
                className="fb-bar okay"
                style={{
                  width: `${
                    (feedbackCounts.okay /
                      Math.max(
                        feedbackCounts.tooEasy + feedbackCounts.okay + feedbackCounts.tooHard,
                        1
                      )) *
                    100
                  }%`,
                }}
              />
            </div>
            <span>{feedbackCounts.okay}</span>
          </div>
          <div className="fb-row">
            <span>Too hard</span>
            <div className="fb-bar-wrap">
              <div
                className="fb-bar hard"
                style={{
                  width: `${
                    (feedbackCounts.tooHard /
                      Math.max(
                        feedbackCounts.tooEasy + feedbackCounts.okay + feedbackCounts.tooHard,
                        1
                      )) *
                    100
                  }%`,
                }}
              />
            </div>
            <span>{feedbackCounts.tooHard}</span>
          </div>
        </div>
      </section>

      {examReadiness.length > 0 && (
        <section className="analytics-section">
          <h2>Exam readiness</h2>
          <div className="exam-cards">
            {examReadiness.map((e) => (
              <div key={e.name} className="exam-card">
                <div className="exam-name">{e.name}</div>
                <div className="exam-date">
                  {format(new Date(e.examDate), 'd MMM yyyy')} · {e.daysLeft} days left
                </div>
                <div className="exam-progress-wrap">
                  <div
                    className="exam-progress"
                    style={{ width: `${e.readinessPct}%` }}
                  />
                </div>
                <span className="exam-pct">{e.readinessPct}%</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {preparednessCurve.length > 0 && (
        <section className="analytics-section">
          <h2>Predicted preparedness curve</h2>
          <p className="section-desc">Projected readiness if you keep your current pace.</p>
          <div className="curve-cards">
            {preparednessCurve.map((e) => (
              <div key={e.name} className="curve-card">
                <div className="curve-name">{e.name}</div>
                <div className="curve-chart">
                  {e.points.map((p, i) => (
                    <div
                      key={i}
                      className="curve-point"
                      style={{
                        left: `${(p.day / Math.max(e.daysLeft, 1)) * 100}%`,
                        bottom: `${p.pct}%`,
                      }}
                    />
                  ))}
                </div>
                <div className="curve-labels">
                  <span>Today</span>
                  <span>{e.daysLeft}d</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="analytics-section">
        <h2>Personalised insights</h2>
        {bestStudyTimes.length > 0 ? (
          <>
            <h3>Your best study times</h3>
            <p className="section-desc">Hours when you complete the most sessions.</p>
            <ul className="insights-list">
              {bestStudyTimes.map(({ hour, count, avgFocus }) => (
                <li key={hour}>
                  <strong>{hour}:00 – {hour + 1}:00</strong> · {count} session{count !== 1 ? 's' : ''}
                  {avgFocus > 0 && ` · avg focus ${Math.round(avgFocus)}%`}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="section-desc">Complete more sessions to see your best study times.</p>
        )}
        <h3 className="insights-sub">Subject comparison over time</h3>
        <div className="subject-over-time">
          {subjectComparisonOverTime.map((sub) => (
            <div key={sub.subjectId} className="sot-row">
              <span className="sot-name" style={{ borderLeftColor: sub.color }}>{sub.name}</span>
              <div className="sot-bars">
                {sub.weeklyHours.map((h, i) => (
                  <div
                    key={i}
                    className="sot-bar"
                    style={{
                      height: `${Math.min(100, (h / Math.max(...sub.weeklyHours, 0.1)) * 100)}%`,
                      background: sub.color,
                    }}
                    title={`${h.toFixed(1)} h`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <style>{`
        .analytics-page { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 2rem; }
        .analytics-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; }
        .page-title { margin: 0; font-size: 1.5rem; font-weight: 600; }
        .btn { padding: 0.5rem 1rem; border-radius: var(--radius-md); font-weight: 500; border: none; cursor: pointer; font-size: 0.9rem; }
        .btn-ghost-secondary { background: transparent; color: var(--ink-muted); }
        .btn-ghost-secondary:hover { color: var(--accent); }
        .analytics-section { background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border); padding: 1.25rem; }
        .analytics-section h2 { margin: 0 0 1rem; font-size: 1.1rem; font-weight: 600; }
        .hours-summary { font-family: var(--font-mono); font-size: 1.25rem; font-weight: 600; color: var(--accent); margin-bottom: 1rem; }
        .hours-bars { display: flex; flex-direction: column; gap: 0.75rem; }
        .hours-row { display: grid; grid-template-columns: 120px 1fr 56px; align-items: center; gap: 0.75rem; }
        .hours-label { padding-left: 0.5rem; border-left: 3px solid var(--border); font-size: 0.9rem; }
        .hours-bar-wrap { height: 20px; background: var(--bg-base); border-radius: var(--radius-sm); overflow: hidden; }
        .hours-bar { height: 100%; border-radius: var(--radius-sm); transition: width var(--transition-normal); }
        .hours-num { font-size: 0.85rem; color: var(--ink-muted); font-family: var(--font-mono); }
        .streak-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem; }
        .streak-card { background: var(--accent-warm-soft); border-radius: var(--radius-md); padding: 1rem; text-align: center; }
        .streak-card .streak-value { display: block; font-size: 1.75rem; font-weight: 700; color: var(--accent-warm); font-family: var(--font-mono); }
        .streak-card .streak-label { font-size: 0.8rem; color: var(--ink-muted); }
        .weekly-trend h3 { margin: 0 0 0.75rem; font-size: 0.95rem; }
        .trend-bars { display: flex; align-items: flex-end; gap: 0.5rem; height: 120px; }
        .trend-bar-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; }
        .trend-bar { width: 100%; max-width: 48px; background: var(--accent); border-radius: var(--radius-sm) var(--radius-sm) 0 0; min-height: 4px; transition: height var(--transition-normal); }
        .trend-label { font-size: 0.7rem; color: var(--ink-subtle); margin-top: 0.35rem; }
        .trend-hours { font-size: 0.75rem; font-family: var(--font-mono); color: var(--ink-muted); }
        .feedback-bars { display: flex; flex-direction: column; gap: 0.5rem; }
        .fb-row { display: grid; grid-template-columns: 80px 1fr 32px; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
        .fb-bar-wrap { height: 20px; background: var(--bg-base); border-radius: var(--radius-sm); overflow: hidden; }
        .fb-bar { height: 100%; border-radius: var(--radius-sm); }
        .fb-bar.easy { background: var(--success); }
        .fb-bar.okay { background: var(--accent); }
        .fb-bar.hard { background: var(--danger); }
        .exam-cards { display: flex; flex-direction: column; gap: 0.75rem; }
        .exam-card { padding: 0.75rem; background: var(--bg-base); border-radius: var(--radius-md); }
        .exam-name { font-weight: 600; }
        .exam-date { font-size: 0.85rem; color: var(--ink-muted); margin-bottom: 0.5rem; }
        .exam-progress-wrap { height: 8px; background: var(--border); border-radius: 4px; overflow: hidden; margin-bottom: 0.25rem; }
        .exam-progress { height: 100%; background: var(--accent); border-radius: 4px; }
        .exam-pct { font-size: 0.85rem; font-family: var(--font-mono); color: var(--accent); }
        .section-desc { margin: 0 0 0.75rem; font-size: 0.9rem; color: var(--ink-muted); }
        .curve-cards { display: flex; flex-direction: column; gap: 1rem; }
        .curve-card { padding: 0.75rem; background: var(--bg-base); border-radius: var(--radius-md); }
        .curve-name { font-weight: 600; margin-bottom: 0.5rem; }
        .curve-chart { position: relative; height: 60px; background: var(--border); border-radius: var(--radius-sm); }
        .curve-point { position: absolute; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); transform: translate(-50%, 50%); }
        .curve-labels { display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--ink-subtle); margin-top: 0.35rem; }
        .insights-list { margin: 0 0 1rem; padding-left: 1.25rem; }
        .insights-list li { margin-bottom: 0.35rem; }
        .insights-sub { margin: 1rem 0 0.5rem; font-size: 0.95rem; }
        .subject-over-time { display: flex; flex-direction: column; gap: 0.5rem; }
        .sot-row { display: grid; grid-template-columns: 100px 1fr; align-items: center; gap: 0.75rem; }
        .sot-name { padding-left: 0.5rem; border-left: 3px solid var(--border); font-size: 0.85rem; }
        .sot-bars { display: flex; align-items: flex-end; gap: 4px; height: 32px; }
        .sot-bar { flex: 1; min-width: 12px; border-radius: 2px 2px 0 0; transition: height var(--transition-normal); }
      `}</style>
    </div>
  );
}
