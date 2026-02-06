import AnalyticsEvent from '../models/AnalyticsEvent.js';
import TLXResponse from '../models/TLXResponse.js';
import CognitiveLoadScore from '../models/CognitiveLoadScore.js';
import Session from '../models/Session.js';

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function variance(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return arr.reduce((s, x) => s + (x - m) ** 2, 0) / (arr.length - 1);
}

function cohenD(a, b) {
  if (!a.length || !b.length) return 0;
  const ma = mean(a);
  const mb = mean(b);
  const va = variance(a);
  const vb = variance(b);
  const pooled = Math.sqrt(((a.length - 1) * va + (b.length - 1) * vb) / Math.max(1, a.length + b.length - 2));
  if (!pooled) return 0;
  return (mb - ma) / pooled; // B - A
}

/**
 * Permutation test on difference of means (B - A).
 * Returns approximate two-sided p-value.
 */
function permutationPValue(a, b, iterations = 2000) {
  if (a.length < 2 || b.length < 2) return null;
  const observed = mean(b) - mean(a);
  const combined = a.concat(b);
  const nA = a.length;
  let extreme = 0;
  for (let i = 0; i < iterations; i++) {
    // Fisher-Yates shuffle in-place copy
    const arr = combined.slice();
    for (let j = arr.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [arr[j], arr[k]] = [arr[k], arr[j]];
    }
    const aS = arr.slice(0, nA);
    const bS = arr.slice(nA);
    const diff = mean(bS) - mean(aS);
    if (Math.abs(diff) >= Math.abs(observed)) extreme++;
  }
  return (extreme + 1) / (iterations + 1);
}

function buildDateMatch(field, from, to) {
  const match = {};
  if (from || to) {
    match[field] = {};
    if (from) match[field].$gte = new Date(from);
    if (to) match[field].$lte = new Date(to);
  }
  return match;
}

/**
 * A/B comparison across variants A and B for:
 * - Task completion duration (seconds)
 * - NASA-TLX weighted score (0..100)
 * - Cognitive Load Index (0..1)
 *
 * Returns per-task comparisons with mean, n, effect size, and permutation p-values.
 */
export async function getABComparison({ experimentId = 'ui_layout_ab_v1', taskId, from, to } = {}) {
  const sessionMatch = {
    'experiment.experimentId': experimentId,
    'experiment.variant': { $in: ['A', 'B'] },
  };
  const sessions = await Session.find(sessionMatch).select('sessionId experiment').lean();
  const variantBySession = new Map(sessions.map((s) => [s.sessionId, s.experiment?.variant]));
  const sessionIds = sessions.map((s) => s.sessionId);

  const eventMatch = {
    ...buildDateMatch('timestamp', from, to),
    sessionId: { $in: sessionIds },
    eventType: 'task_complete',
    'payload.duration': { $exists: true },
  };
  const tlxMatch = {
    ...buildDateMatch('timestamp', from, to),
    sessionId: { $in: sessionIds },
  };
  const cliMatch = {
    ...buildDateMatch('computedAt', from, to),
    sessionId: { $in: sessionIds },
  };
  if (taskId) {
    eventMatch.taskId = taskId;
    tlxMatch.taskId = taskId;
    cliMatch.taskId = taskId;
  }

  const [taskEvents, tlxDocs, cliDocs] = await Promise.all([
    AnalyticsEvent.find(eventMatch).select('sessionId taskId payload.duration').lean(),
    TLXResponse.find(tlxMatch).select('sessionId taskId mentalDemand physicalDemand temporalDemand performance effort frustration').lean(),
    CognitiveLoadScore.find(cliMatch).select('sessionId taskId cognitiveLoadIndex tlx.weightedScore').lean(),
  ]);

  // Build per-task arrays split by variant
  const byTask = new Map(); // taskId -> { durationA,B, tlxA,B, cliA,B }
  const ensure = (t) => {
    if (!byTask.has(t)) byTask.set(t, { durationA: [], durationB: [], tlxA: [], tlxB: [], cliA: [], cliB: [] });
    return byTask.get(t);
  };

  for (const e of taskEvents) {
    const v = variantBySession.get(e.sessionId);
    if (!v) continue;
    const t = e.taskId || 'unknown';
    const bucket = ensure(t);
    const sec = Number(e.payload?.duration || 0) / 1000;
    if (v === 'A') bucket.durationA.push(sec);
    else bucket.durationB.push(sec);
  }

  for (const r of tlxDocs) {
    const v = variantBySession.get(r.sessionId);
    if (!v) continue;
    const t = r.taskId || 'unknown';
    const bucket = ensure(t);
    const overall =
      (Number(r.mentalDemand || 0) +
        Number(r.physicalDemand || 0) +
        Number(r.temporalDemand || 0) +
        (100 - Number(r.performance || 0)) +
        Number(r.effort || 0) +
        Number(r.frustration || 0)) /
      6;
    if (v === 'A') bucket.tlxA.push(overall);
    else bucket.tlxB.push(overall);
  }

  for (const c of cliDocs) {
    const v = variantBySession.get(c.sessionId);
    if (!v) continue;
    const t = c.taskId || 'unknown';
    const bucket = ensure(t);
    const cli = Number(c.cognitiveLoadIndex ?? 0);
    if (v === 'A') bucket.cliA.push(cli);
    else bucket.cliB.push(cli);
  }

  const results = [];
  for (const [t, b] of byTask.entries()) {
    const duration = {
      meanA: mean(b.durationA),
      meanB: mean(b.durationB),
      nA: b.durationA.length,
      nB: b.durationB.length,
      d: cohenD(b.durationA, b.durationB),
      p: permutationPValue(b.durationA, b.durationB),
    };
    const tlx = {
      meanA: mean(b.tlxA),
      meanB: mean(b.tlxB),
      nA: b.tlxA.length,
      nB: b.tlxB.length,
      d: cohenD(b.tlxA, b.tlxB),
      p: permutationPValue(b.tlxA, b.tlxB),
    };
    const cli = {
      meanA: mean(b.cliA),
      meanB: mean(b.cliB),
      nA: b.cliA.length,
      nB: b.cliB.length,
      d: cohenD(b.cliA, b.cliB),
      p: permutationPValue(b.cliA, b.cliB),
    };
    results.push({ taskId: t, duration, tlx, cli });
  }

  results.sort((x, y) => y.cli.nA + y.cli.nB - (x.cli.nA + x.cli.nB));
  return { experimentId, taskId: taskId || null, tasks: results };
}

