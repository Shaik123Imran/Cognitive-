import React from 'react';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Minimal SVG line chart (no external deps).
 * data: [{ xLabel, y }]
 */
export function LineChart({ title, data, height = 140, width = 520, yMax = null, formatY }) {
  const padding = 24;
  const w = width;
  const h = height;
  const points = (data || []).filter((d) => Number.isFinite(Number(d.y)));
  if (points.length < 2) {
    return (
      <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: '1rem', boxShadow: 'var(--shadow)' }}>
        <h3 style={{ margin: 0, fontSize: '0.95rem' }}>{title}</h3>
        <p style={{ margin: '0.5rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Not enough data.</p>
      </div>
    );
  }
  const ys = points.map((p) => Number(p.y));
  const minY = 0;
  const maxY = yMax != null ? yMax : Math.max(...ys);
  const toX = (i) => padding + (i * (w - padding * 2)) / (points.length - 1);
  const toY = (y) => padding + (1 - clamp((y - minY) / (maxY - minY || 1), 0, 1)) * (h - padding * 2);
  const d = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(Number(p.y))}`)
    .join(' ');

  const last = points[points.length - 1];
  const lastLabel = formatY ? formatY(last.y) : String(last.y);

  return (
    <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: '1rem', boxShadow: 'var(--shadow)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'baseline' }}>
        <h3 style={{ margin: 0, fontSize: '0.95rem' }}>{title}</h3>
        <span style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.95rem' }}>{lastLabel}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} role="img" aria-label={title} style={{ marginTop: '0.5rem' }}>
        <path d={d} fill="none" stroke="var(--primary)" strokeWidth="2" />
        {points.map((p, i) => (
          <circle key={i} cx={toX(i)} cy={toY(Number(p.y))} r="2.5" fill="var(--primary)" />
        ))}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        <span>{points[0].xLabel}</span>
        <span>{points[points.length - 1].xLabel}</span>
      </div>
    </div>
  );
}

/**
 * Heat table: rows=pages, cols=fields, values=count.
 * Input: [{ page, field, count }]
 */
export function HeatTable({ title, items, maxCells = 6 }) {
  const rows = {};
  for (const it of items || []) {
    const page = it._id?.page || it.page || 'unknown';
    const field = it._id?.field || it.field || 'unknown';
    rows[page] = rows[page] || {};
    rows[page][field] = (rows[page][field] || 0) + (it.count || 0);
  }
  const pages = Object.keys(rows).slice(0, maxCells);
  const fields = Array.from(
    new Set(pages.flatMap((p) => Object.keys(rows[p] || {})))
  ).slice(0, maxCells);
  const allVals = pages.flatMap((p) => fields.map((f) => rows[p]?.[f] || 0));
  const max = Math.max(1, ...allVals);

  return (
    <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: '1rem', boxShadow: 'var(--shadow)' }}>
      <h3 style={{ margin: 0, fontSize: '0.95rem' }}>{title}</h3>
      {pages.length === 0 || fields.length === 0 ? (
        <p style={{ margin: '0.5rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>No error data.</p>
      ) : (
        <div style={{ overflowX: 'auto', marginTop: '0.75rem' }}>
          <table style={{ borderCollapse: 'collapse', minWidth: 520 }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '0.5rem', borderBottom: '1px solid var(--border)' }}>Page</th>
                {fields.map((f) => (
                  <th key={f} style={{ textAlign: 'left', padding: '0.5rem', borderBottom: '1px solid var(--border)' }}>{f}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p}>
                  <td style={{ padding: '0.5rem', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p}</td>
                  {fields.map((f) => {
                    const v = rows[p]?.[f] || 0;
                    const intensity = v / max;
                    const bg = `rgba(37, 99, 235, ${0.08 + intensity * 0.42})`;
                    return (
                      <td key={f} style={{ padding: '0.5rem', borderBottom: '1px solid var(--border)', background: bg, fontWeight: 600 }}>
                        {v}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p style={{ margin: '0.5rem 0 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        Showing top pages/fields. Increase limits later if needed.
      </p>
    </div>
  );
}

