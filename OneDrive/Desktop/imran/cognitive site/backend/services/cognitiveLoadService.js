import AnalyticsEvent from '../models/AnalyticsEvent.js';
import TLXResponse from '../models/TLXResponse.js';
import CognitiveLoadScore from '../models/CognitiveLoadScore.js';
import Session from '../models/Session.js';

function clamp01(x) {
  if (x == null || Number.isNaN(x)) return 0;
  return Math.max(0, Math.min(1, x));
}

function safeDiv(n, d) {
  return d === 0 ? 0 : n / d;
}

/**
 * Compute a weighted NASA-TLX score (0..100).
 *
 * Notes:
 * - Classic TLX includes pairwise-derived weights; in this prototype we accept explicit weights
 *   and default to equal weights.
 * - "Performance" is inverted (100 - performance) so higher always means more load.
 */
export function computeWeightedTLXScore(tlxDoc, weights) {
  const w = {
    mentalDemand: weights?.mentalDemand ?? 1,
    physicalDemand: weights?.physicalDemand ?? 1,
    temporalDemand: weights?.temporalDemand ?? 1,
    performance: weights?.performance ?? 1,
    effort: weights?.effort ?? 1,
    frustration: weights?.frustration ?? 1,
  };

  const denom =
    w.mentalDemand +
    w.physicalDemand +
    w.temporalDemand +
    w.performance +
    w.effort +
    w.frustration;

  if (!denom) return 0;

  const perfInverted = 100 - Number(tlxDoc.performance ?? 0);
  const num =
    w.mentalDemand * Number(tlxDoc.mentalDemand ?? 0) +
    w.physicalDemand * Number(tlxDoc.physicalDemand ?? 0) +
    w.temporalDemand * Number(tlxDoc.temporalDemand ?? 0) +
    w.performance * perfInverted +
    w.effort * Number(tlxDoc.effort ?? 0) +
    w.frustration * Number(tlxDoc.frustration ?? 0);

  // Keep 0..100
  return Math.max(0, Math.min(100, num / denom));
}

function minMaxNormalize(value, min, max) {
  if (value == null) return 0;
  if (max === min) return 0; // no variance -> treat as baseline
  return clamp01((value - min) / (max - min));
}

/**
 * Aggregate behavioral metrics per (sessionId, userId, taskId) from AnalyticsEvent.
 * Uses taskId set on events by the client tracker.
 */
async function aggregateBehavioral({ from, to, sessionId } = {}) {
  const match = {};
  if (from || to) {
    match.timestamp = {};
    if (from) match.timestamp.$gte = from;
    if (to) match.timestamp.$lte = to;
  }
  if (sessionId) match.sessionId = sessionId;

  const pipeline = [
    { $match: match },
    {
      $group: {
        _id: {
          sessionId: '$sessionId',
          userId: '$userId',
          taskId: '$taskId',
        },
        lastTs: { $max: '$timestamp' },
        // duration from task_complete payload.duration (ms)
        durationMs: {
          $max: {
            $cond: [
              { $and: [{ $eq: ['$eventType', 'task_complete'] }, { $ne: ['$payload.duration', null] }] },
              '$payload.duration',
              0,
            ],
          },
        },
        clickCount: { $sum: { $cond: [{ $eq: ['$eventType', 'click'] }, 1, 0] } },
        navigationDepth: { $sum: { $cond: [{ $eq: ['$eventType', 'navigation'] }, 1, 0] } },
        errorCount: { $sum: { $cond: [{ $eq: ['$eventType', 'form_error'] }, 1, 0] } },
        maxScrollDepthPercent: {
          $max: {
            $cond: [
              { $and: [{ $eq: ['$eventType', 'scroll'] }, { $ne: ['$payload.depthPercent', null] }] },
              '$payload.depthPercent',
              0,
            ],
          },
        },
        taskName: {
          $max: {
            $cond: [
              { $in: ['$eventType', ['task_start', 'task_complete']] },
              '$payload.taskName',
              null,
            ],
          },
        },
      },
    },
    // exclude events without taskId (we need per-task scores)
    { $match: { '_id.taskId': { $type: 'string' } } },
  ];

  return AnalyticsEvent.aggregate(pipeline);
}

/**
 * Find the latest TLX response per (sessionId, userId, taskId).
 */
async function loadTLXMap({ from, to, sessionId } = {}) {
  const match = {};
  if (from || to) {
    match.timestamp = {};
    if (from) match.timestamp.$gte = from;
    if (to) match.timestamp.$lte = to;
  }
  if (sessionId) match.sessionId = sessionId;

  // Sort by timestamp desc and take first in each group
  const docs = await TLXResponse.aggregate([
    { $match: match },
    { $sort: { timestamp: -1 } },
    {
      $group: {
        _id: { sessionId: '$sessionId', userId: '$userId', taskId: '$taskId' },
        doc: { $first: '$$ROOT' },
      },
    },
  ]);

  const map = new Map();
  for (const row of docs) {
    const k = `${row._id.sessionId}::${row._id.userId || 'anon'}::${row._id.taskId}`;
    map.set(k, row.doc);
  }
  return map;
}

/**
 * Compute Cognitive Load Index per user per task and store results.
 *
 * CLI formula (v1):
 * - tlxNorm = weightedTLX / 100
 * - behavioral metrics:
 *   - durationMs (from task_complete)
 *   - errorRate = errorCount / max(1, clickCount)
 *   - navigationDepth = count(navigation events)
 * - Normalize each behavioral metric to 0..1 using per-task min/max within the compute window.
 * - behavioralComposite = mean(durationNorm, errorRateNorm, navNorm)
 * - cognitiveLoadIndex = alpha*tlxNorm + (1-alpha)*behavioralComposite
 */
export async function computeAndStoreCognitiveLoadScores({
  from,
  to,
  sessionId,
  tlxWeights,
  alpha = 0.6,
} = {}) {
  const fromDate = from ? new Date(from) : undefined;
  const toDate = to ? new Date(to) : undefined;

  const behavioralRows = await aggregateBehavioral({ from: fromDate, to: toDate, sessionId });
  const tlxMap = await loadTLXMap({ from: fromDate, to: toDate, sessionId });

  // Load variant mapping for sessions involved
  const sessionIds = [...new Set(behavioralRows.map((r) => r._id.sessionId).filter(Boolean))];
  const sessions = sessionIds.length
    ? await Session.find({ sessionId: { $in: sessionIds } }).lean()
    : [];
  const variantBySession = new Map(
    sessions.map((s) => [
      s.sessionId,
      { experimentId: s.experiment?.experimentId, variant: s.experiment?.variant },
    ])
  );

  // Prepare per-task min/max for normalization
  const perTaskStats = new Map(); // taskId -> { durationMin, durationMax, errMin, errMax, navMin, navMax }

  const enriched = behavioralRows.map((r) => {
    const durationMs = Number(r.durationMs || 0);
    const clickCount = Number(r.clickCount || 0);
    const errorCount = Number(r.errorCount || 0);
    const navigationDepth = Number(r.navigationDepth || 0);
    const errorRate = safeDiv(errorCount, Math.max(1, clickCount));

    const taskId = r._id.taskId;
    const stats = perTaskStats.get(taskId) || {
      durationMin: durationMs,
      durationMax: durationMs,
      errMin: errorRate,
      errMax: errorRate,
      navMin: navigationDepth,
      navMax: navigationDepth,
    };
    stats.durationMin = Math.min(stats.durationMin, durationMs);
    stats.durationMax = Math.max(stats.durationMax, durationMs);
    stats.errMin = Math.min(stats.errMin, errorRate);
    stats.errMax = Math.max(stats.errMax, errorRate);
    stats.navMin = Math.min(stats.navMin, navigationDepth);
    stats.navMax = Math.max(stats.navMax, navigationDepth);
    perTaskStats.set(taskId, stats);

    return {
      sessionId: r._id.sessionId,
      userId: r._id.userId || null,
      taskId,
      taskName: r.taskName || undefined,
      behavioral: {
        durationMs,
        clickCount,
        navigationDepth,
        errorCount,
        errorRate,
        maxScrollDepthPercent: Number(r.maxScrollDepthPercent || 0),
      },
      lastTs: r.lastTs,
    };
  });

  const ops = [];
  for (const row of enriched) {
    const stats = perTaskStats.get(row.taskId);

    const durationNorm = minMaxNormalize(row.behavioral.durationMs, stats.durationMin, stats.durationMax);
    const errorRateNorm = minMaxNormalize(row.behavioral.errorRate, stats.errMin, stats.errMax);
    const navNorm = minMaxNormalize(row.behavioral.navigationDepth, stats.navMin, stats.navMax);
    const behavioralComposite = clamp01((durationNorm + errorRateNorm + navNorm) / 3);

    const tlxKey = `${row.sessionId}::${row.userId || 'anon'}::${row.taskId}`;
    const tlxDoc = tlxMap.get(tlxKey);
    const weightedTLX = tlxDoc ? computeWeightedTLXScore(tlxDoc, tlxWeights) : null;
    const tlxNorm = weightedTLX == null ? null : clamp01(weightedTLX / 100);

    // If TLX missing, rely on behavioral composite only (still produce a CLI)
    const a = Math.max(0, Math.min(1, Number(alpha)));
    const cli =
      tlxNorm == null ? behavioralComposite : clamp01(a * tlxNorm + (1 - a) * behavioralComposite);

    const doc = {
      sessionId: row.sessionId,
      userId: row.userId,
      taskId: row.taskId,
      taskName: row.taskName,
      experiment: variantBySession.get(row.sessionId) || undefined,
      computedAt: new Date(),
      window: {
        from: fromDate || undefined,
        to: toDate || undefined,
      },
      behavioral: row.behavioral,
      normalized: {
        duration: durationNorm,
        errorRate: errorRateNorm,
        navigationDepth: navNorm,
        behavioralComposite,
        tlx: tlxNorm,
      },
      tlx: {
        responseId: tlxDoc?._id,
        weights: {
          mentalDemand: tlxWeights?.mentalDemand ?? 1,
          physicalDemand: tlxWeights?.physicalDemand ?? 1,
          temporalDemand: tlxWeights?.temporalDemand ?? 1,
          performance: tlxWeights?.performance ?? 1,
          effort: tlxWeights?.effort ?? 1,
          frustration: tlxWeights?.frustration ?? 1,
        },
        weightedScore: weightedTLX,
      },
      cognitiveLoadIndex: cli,
      version: 'v1',
    };

    ops.push({
      updateOne: {
        filter: { sessionId: row.sessionId, taskId: row.taskId, userId: row.userId },
        update: { $set: doc },
        upsert: true,
      },
    });
  }

  if (ops.length) {
    await CognitiveLoadScore.bulkWrite(ops, { ordered: false });
  }

  return {
    computed: ops.length,
    tasks: [...new Set(enriched.map((r) => r.taskId))].length,
    perTaskStats: Object.fromEntries([...perTaskStats.entries()]),
  };
}

