import React, { useEffect, useMemo, useRef, useState } from 'react';
import api from '../../api/client';
import styles from './HeatmapOverlay.module.css';

function drawHeatPoints(ctx, points, radius = 35) {
  for (const p of points) {
    const w = Math.max(0.2, Math.min(3, Number(p.weight || 1)));
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    grad.addColorStop(0, `rgba(220, 38, 38, ${0.18 * w})`);
    grad.addColorStop(0.5, `rgba(249, 115, 22, ${0.10 * w})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFixations(ctx, fixations, radius = 28) {
  for (const f of fixations) {
    const dur = Math.max(0, Number(f.durationMs || 0));
    const w = Math.max(0.3, Math.min(3, dur / 400)); // scale by duration
    const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius);
    grad.addColorStop(0, `rgba(37, 99, 235, ${0.18 * w})`);
    grad.addColorStop(0.6, `rgba(99, 102, 241, ${0.10 * w})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(f.x, f.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScrollDepth(ctx, canvasW, canvasH, scrollDepths) {
  // scrollDepths: [{ depth, count }]
  if (!Array.isArray(scrollDepths) || scrollDepths.length === 0) return;
  const max = Math.max(1, ...scrollDepths.map((d) => Number(d.count || 0)));
  for (const s of scrollDepths) {
    const depth = Number(s.depth || 0); // 0..100
    const count = Number(s.count || 0);
    const y = (depth / 100) * canvasH;
    const intensity = count / max;
    ctx.fillStyle = `rgba(16, 185, 129, ${0.10 + intensity * 0.25})`; // green
    ctx.fillRect(canvasW - 16, Math.max(0, y - 8), 16, 16);
  }
  // label bar
  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.fillRect(canvasW - 16, 0, 16, canvasH);
}

export default function HeatmapOverlay() {
  const [sessionId, setSessionId] = useState('');
  const [page, setPage] = useState('/products');
  const [taskId, setTaskId] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [toggles, setToggles] = useState({ clicks: true, scroll: true, fixations: true });

  const baseCanvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);

  const snapshot = data?.snapshot || null;
  const clickPoints = data?.clickPoints || [];
  const scrollDepths = data?.scrollDepths || [];
  const fixations = data?.fixations || [];

  const aggregatedScroll = useMemo(() => {
    // Combine {depth,count} into a single map
    const m = new Map();
    for (const s of scrollDepths) {
      const depth = Number(s.depth || 0);
      const count = Number(s.count || 0);
      m.set(depth, (m.get(depth) || 0) + count);
    }
    return Array.from(m.entries()).map(([depth, count]) => ({ depth, count }));
  }, [scrollDepths]);

  const load = async () => {
    if (!sessionId || !page) return;
    setLoading(true);
    try {
      const res = await api.get('/analytics/heatmap', { params: { sessionId, page, taskId: taskId || undefined } });
      setData(res.data);
    } catch (e) {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // redraw whenever data or toggles change
    const base = baseCanvasRef.current;
    const ov = overlayCanvasRef.current;
    if (!base || !ov) return;

    const ctxBase = base.getContext('2d');
    const ctxOv = ov.getContext('2d');
    if (!ctxBase || !ctxOv) return;

    // Clear
    ctxBase.clearRect(0, 0, base.width, base.height);
    ctxOv.clearRect(0, 0, ov.width, ov.height);

    if (!snapshot?.imageDataUrl) return;

    const img = new Image();
    img.onload = () => {
      // Size canvases to snapshot viewport to preserve coordinates
      const w = snapshot.viewport?.width || img.width;
      const h = snapshot.viewport?.height || img.height;
      base.width = w;
      base.height = h;
      ov.width = w;
      ov.height = h;

      ctxBase.drawImage(img, 0, 0, w, h);

      // Overlay layers
      ctxOv.globalCompositeOperation = 'source-over';
      ctxOv.clearRect(0, 0, w, h);

      if (toggles.clicks) drawHeatPoints(ctxOv, clickPoints, 38);
      if (toggles.fixations) drawFixations(ctxOv, fixations, 30);
      if (toggles.scroll) drawScrollDepth(ctxOv, w, h, aggregatedScroll);
    };
    img.src = snapshot.imageDataUrl;
  }, [snapshot, clickPoints, fixations, aggregatedScroll, toggles]);

  return (
    <section className={styles.wrap}>
      <div className={styles.controls}>
        <label>
          Session ID *
          <input value={sessionId} onChange={(e) => setSessionId(e.target.value)} placeholder="sess_..." />
        </label>
        <label>
          Page *
          <input value={page} onChange={(e) => setPage(e.target.value)} placeholder="/checkout" />
        </label>
        <label>
          Task ID
          <input value={taskId} onChange={(e) => setTaskId(e.target.value)} placeholder="checkout" />
        </label>
        <button type="button" className={styles.btn} onClick={load} disabled={loading || !sessionId || !page}>
          {loading ? 'Loading…' : 'Load heatmap'}
        </button>
      </div>

      <div className={styles.toggles}>
        <label><input type="checkbox" checked={toggles.clicks} onChange={(e) => setToggles((t) => ({ ...t, clicks: e.target.checked }))} /> Click density</label>
        <label><input type="checkbox" checked={toggles.scroll} onChange={(e) => setToggles((t) => ({ ...t, scroll: e.target.checked }))} /> Scroll depth</label>
        <label><input type="checkbox" checked={toggles.fixations} onChange={(e) => setToggles((t) => ({ ...t, fixations: e.target.checked }))} /> Eye fixations</label>
      </div>

      {!snapshot?.imageDataUrl ? (
        <p className={styles.hint}>
          No screenshot found yet. Enable screenshot capture (frontend will POST `/api/analytics/snapshot`) and retry.
        </p>
      ) : (
        <div className={styles.canvasWrap} aria-label="Heatmap overlay viewer">
          <canvas ref={baseCanvasRef} className={styles.base} />
          <canvas ref={overlayCanvasRef} className={styles.overlay} />
        </div>
      )}
    </section>
  );
}

