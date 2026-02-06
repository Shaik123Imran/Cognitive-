import React, { useEffect, useMemo, useState } from 'react';
import api from '../../api/client';
import styles from './Admin.module.css';
import { HeatTable, LineChart } from '../../components/admin/MiniCharts';
import HeatmapOverlay from '../../components/admin/HeatmapOverlay';

export default function AdminAnalytics() {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [filters, setFilters] = useState({
    userId: '',
    taskId: '',
    from: '',
    to: '',
  });
  const [ab, setAb] = useState(null);

  useEffect(() => {
    const params = {};
    if (filters.userId) params.userId = filters.userId;
    if (filters.taskId) params.taskId = filters.taskId;
    if (filters.from) params.from = filters.from;
    if (filters.to) params.to = filters.to;

    setLoading(true);
    api
      .get('/analytics/dashboard', { params })
      .then((r) => setDashboard(r.data))
      .catch(() => setDashboard(null))
      .finally(() => setLoading(false));
  }, [filters.userId, filters.taskId, filters.from, filters.to]);

  useEffect(() => {
    const params = {};
    if (filters.taskId) params.taskId = filters.taskId;
    if (filters.from) params.from = filters.from;
    if (filters.to) params.to = filters.to;
    api.get('/analytics/ab', { params }).then((r) => setAb(r.data)).catch(() => setAb(null));
  }, [filters.taskId, filters.from, filters.to]);

  if (loading) return <p>Loading analytics…</p>;

  const taskCompletionTime = dashboard?.taskCompletionTime || [];
  const cognitiveLoadOverSessions = dashboard?.cognitiveLoadOverSessions || [];
  const tlxDimensions = dashboard?.tlxDimensions || [];
  const errorHeat = dashboard?.errorHeat || [];
  const navigationComplexity = dashboard?.navigationComplexity || [];

  const taskTimeSeries = useMemo(() => {
    // flatten to a single line series (avg across tasks if no task filter)
    // If task filter is present, show that task's daily avg.
    const map = new Map(); // day -> { sum, count }
    for (const row of taskCompletionTime) {
      const day = row._id?.day;
      const avg = row.avgDurationMs;
      if (!day || avg == null) continue;
      const cur = map.get(day) || { sum: 0, count: 0 };
      cur.sum += avg;
      cur.count += 1;
      map.set(day, cur);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([day, v]) => ({
        xLabel: day,
        y: v.sum / Math.max(1, v.count) / 1000, // seconds
      }))
      .slice(-30);
  }, [taskCompletionTime]);

  const cliSeries = useMemo(() => {
    return (cognitiveLoadOverSessions || []).map((p, idx) => ({
      xLabel: String(idx + 1),
      y: Number(p.avgCLI ?? 0),
    }));
  }, [cognitiveLoadOverSessions]);

  const tlxMentalSeries = useMemo(() => {
    return (tlxDimensions || []).map((t) => ({
      xLabel: t._id?.taskId || t._id,
      y: Number(t.mentalDemand ?? 0),
    }));
  }, [tlxDimensions]);

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Cognitive load analytics</h1>

      <section className={styles.section}>
        <h2>Filters</h2>
        <div className={styles.filterRow}>
          <label className={styles.filterItem}>
            User ID
            <input value={filters.userId} onChange={(e) => setFilters((f) => ({ ...f, userId: e.target.value }))} placeholder="Mongo ObjectId" />
          </label>
          <label className={styles.filterItem}>
            Task ID
            <input value={filters.taskId} onChange={(e) => setFilters((f) => ({ ...f, taskId: e.target.value }))} placeholder="e.g. checkout" />
          </label>
          <label className={styles.filterItem}>
            From
            <input type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} />
          </label>
          <label className={styles.filterItem}>
            To
            <input type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} />
          </label>
          <button type="button" className={styles.btnPrimary} onClick={() => setFilters({ userId: '', taskId: '', from: '', to: '' })}>
            Reset
          </button>
        </div>
        <p className={styles.hint}>
          Tip: Run `POST /api/analytics/compute-load` once to materialize Cognitive Load Index scores.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Task completion time charts</h2>
        <div className={styles.grid2}>
          <LineChart
            title="Avg completion time (seconds, daily)"
            data={taskTimeSeries}
            yMax={Math.max(1, ...taskTimeSeries.map((d) => d.y || 0))}
            formatY={(y) => `${Number(y).toFixed(1)}s`}
          />
          <div className={styles.card}>
            <h3>Top task durations (by day)</h3>
            {taskCompletionTime.length === 0 ? (
              <p className={styles.muted}>No task completion data.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr><th>Task</th><th>Date</th><th>Avg (s)</th><th>n</th></tr>
                  </thead>
                  <tbody>
                    {taskCompletionTime.slice(0, 12).map((r, i) => (
                      <tr key={i}>
                        <td>{r._id?.taskId}</td>
                        <td>{r._id?.day}</td>
                        <td>{(Number(r.avgDurationMs) / 1000).toFixed(1)}</td>
                        <td>{r.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Cognitive Load Index over sessions</h2>
        <div className={styles.grid2}>
          <LineChart
            title="CLI trend (0–1, per session)"
            data={cliSeries}
            yMax={1}
            formatY={(y) => Number(y).toFixed(2)}
          />
          <div className={styles.card}>
            <h3>Recent sessions</h3>
            {cognitiveLoadOverSessions.length === 0 ? (
              <p className={styles.muted}>No CLI scores yet. Compute them first.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr><th>Session</th><th>Avg CLI</th><th>Avg TLX</th><th>Points</th></tr>
                  </thead>
                  <tbody>
                    {cognitiveLoadOverSessions.slice(-12).reverse().map((s) => (
                      <tr key={s._id}>
                        <td className={styles.mono}>{String(s._id).slice(-10)}</td>
                        <td>{Number(s.avgCLI).toFixed(2)}</td>
                        <td>{s.avgTLX == null ? '—' : Number(s.avgTLX).toFixed(1)}</td>
                        <td>{s.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2>NASA‑TLX dimension graphs</h2>
        <div className={styles.grid2}>
          <LineChart
            title="Mental demand by task (avg)"
            data={tlxMentalSeries}
            yMax={100}
            formatY={(y) => Number(y).toFixed(0)}
          />
          <div className={styles.card}>
            <h3>TLX dimensions (avg)</h3>
            {tlxDimensions.length === 0 ? (
              <p className={styles.muted}>No TLX data.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Mental</th>
                      <th>Temporal</th>
                      <th>Effort</th>
                      <th>Frustr.</th>
                      <th>n</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tlxDimensions.map((t) => (
                      <tr key={t._id?.taskId}>
                        <td>{t._id?.taskId}</td>
                        <td>{Number(t.mentalDemand).toFixed(0)}</td>
                        <td>{Number(t.temporalDemand).toFixed(0)}</td>
                        <td>{Number(t.effort).toFixed(0)}</td>
                        <td>{Number(t.frustration).toFixed(0)}</td>
                        <td>{t.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Error frequency heat charts</h2>
        <HeatTable title="Errors by page × field" items={errorHeat} />
      </section>

      <section className={styles.section}>
        <h2>Heatmap overlays (screenshots)</h2>
        <p className={styles.muted}>
          Load a session + page to overlay click density, scroll depth, and eye fixations on the captured screenshot.
        </p>
        <HeatmapOverlay />
      </section>

      <section className={styles.section}>
        <h2>A/B test comparison (Variant A vs B)</h2>
        <p className={styles.muted}>
          Stats include mean, sample size, Cohen’s d (B − A), and permutation-test p-values (approx).
        </p>
        {!ab?.tasks?.length ? (
          <div className={styles.card}><p className={styles.muted}>No A/B data yet (ensure sessions are being created and CLI computed).</p></div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Time A</th><th>Time B</th><th>p</th>
                  <th>TLX A</th><th>TLX B</th><th>p</th>
                  <th>CLI A</th><th>CLI B</th><th>p</th>
                </tr>
              </thead>
              <tbody>
                {ab.tasks.slice(0, 20).map((t) => (
                  <tr key={t.taskId}>
                    <td>{t.taskId}</td>
                    <td>{t.duration.meanA?.toFixed(1)}s (n={t.duration.nA})</td>
                    <td>{t.duration.meanB?.toFixed(1)}s (n={t.duration.nB})</td>
                    <td>{t.duration.p == null ? '—' : t.duration.p.toFixed(3)}</td>
                    <td>{t.tlx.meanA?.toFixed(1)} (n={t.tlx.nA})</td>
                    <td>{t.tlx.meanB?.toFixed(1)} (n={t.tlx.nB})</td>
                    <td>{t.tlx.p == null ? '—' : t.tlx.p.toFixed(3)}</td>
                    <td>{t.cli.meanA?.toFixed(2)} (n={t.cli.nA})</td>
                    <td>{t.cli.meanB?.toFixed(2)} (n={t.cli.nB})</td>
                    <td>{t.cli.p == null ? '—' : t.cli.p.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2>Navigation path complexity</h2>
        <div className={styles.card}>
          <p className={styles.muted}>
            Complexity score = navEvents + (pageViews × 0.5) + uniquePages.
          </p>
          {navigationComplexity.length === 0 ? (
            <p className={styles.muted}>No navigation data yet.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr><th>Session</th><th>Task</th><th>Nav events</th><th>Page views</th><th>Unique pages</th><th>Score</th></tr>
                </thead>
                <tbody>
                  {navigationComplexity.slice(0, 20).map((n, idx) => (
                    <tr key={idx}>
                      <td className={styles.mono}>{String(n.sessionId).slice(-10)}</td>
                      <td>{n.taskId || '—'}</td>
                      <td>{n.navEvents}</td>
                      <td>{n.pageViews}</td>
                      <td>{n.uniquePageCount}</td>
                      <td>{Number(n.complexityScore).toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
