import express from 'express';
import AnalyticsEvent from '../models/AnalyticsEvent.js';
import TLXResponse from '../models/TLXResponse.js';
import SessionHeat from '../models/SessionHeat.js';
import CognitiveLoadScore from '../models/CognitiveLoadScore.js';
import PageSnapshot from '../models/PageSnapshot.js';
import EyeTrackingPoint from '../models/EyeTrackingPoint.js';
import { protect, admin, optionalAuth } from '../middleware/auth.js';
import { computeAndStoreCognitiveLoadScores } from '../services/cognitiveLoadService.js';
import { getAdminDashboardData } from '../services/adminDashboardService.js';
import Session from '../models/Session.js';
import { getABComparison } from '../services/abTestingService.js';
import { hashId } from '../utils/anonymize.js';

const router = express.Router();

/**
 * Store a single analytics event (clicks, navigation, scroll, errors, etc.)
 * Can be called with or without auth; sessionId is required.
 */
router.post('/event', optionalAuth, async (req, res) => {
  try {
    const { sessionId, taskId, eventType, page, payload } = req.body;
    if (!sessionId || !eventType) {
      return res.status(400).json({ message: 'sessionId and eventType required' });
    }
    const anonymize = !!(payload?.anonymize || req.body.anonymize);
    const userId = anonymize ? undefined : req.user?._id;
    const doc = await AnalyticsEvent.create({
      sessionId,
      userId,
      anon: anonymize
        ? {
            sessionKey: hashId(sessionId),
            userKey: hashId(req.user?._id || 'anon'),
          }
        : undefined,
      taskId: payload?.taskId || taskId,
      eventType,
      page: payload?.page || page,
      payload: payload || req.body.payload,
    });
    res.status(201).json({ id: doc._id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to store event' });
  }
});

/**
 * Batch events (array of { sessionId, taskId, eventType, page, payload })
 */
router.post('/events/batch', optionalAuth, async (req, res) => {
  try {
    const events = Array.isArray(req.body.events) ? req.body.events.slice(0, 500) : [];
    const withUser = events.map((e) => ({
      ...e,
      userId: e?.payload?.anonymize ? undefined : (req.user?._id || e.userId),
      anon: e?.payload?.anonymize
        ? { sessionKey: hashId(e.sessionId), userKey: hashId(req.user?._id || 'anon') }
        : undefined,
    }));
    if (withUser.length === 0) return res.status(201).json({ count: 0 });
    await AnalyticsEvent.insertMany(withUser, { ordered: false });
    res.status(201).json({ count: withUser.length });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to store events' });
  }
});

/**
 * Store NASA-TLX survey response
 */
router.post('/tlx', optionalAuth, async (req, res) => {
  try {
    const {
      sessionId,
      taskId,
      taskName,
      mentalDemand,
      physicalDemand,
      temporalDemand,
      performance,
      effort,
      frustration,
    } = req.body;
    if (!sessionId || !taskId || mentalDemand == null || physicalDemand == null || temporalDemand == null || performance == null || effort == null || frustration == null) {
      return res.status(400).json({ message: 'sessionId, taskId and all 6 TLX dimensions required' });
    }
    const anonymize = !!req.body.anonymize;
    const doc = await TLXResponse.create({
      sessionId,
      userId: anonymize ? undefined : (req.user?._id || req.body.userId),
      anon: anonymize ? { sessionKey: hashId(sessionId), userKey: hashId(req.user?._id || 'anon') } : undefined,
      taskId,
      taskName,
      mentalDemand: Number(mentalDemand),
      physicalDemand: Number(physicalDemand),
      temporalDemand: Number(temporalDemand),
      performance: Number(performance),
      effort: Number(effort),
      frustration: Number(frustration),
    });
    res.status(201).json({ id: doc._id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to store TLX' });
  }
});

/**
 * Store or append session heat data (click positions, scroll depth)
 */
router.post('/heat', optionalAuth, async (req, res) => {
  try {
    const { sessionId, page, taskId, points, scrollDepths } = req.body;
    if (!sessionId || !page) return res.status(400).json({ message: 'sessionId and page required' });
    const doc = await SessionHeat.create({
      sessionId,
      userId: req.user?._id || req.body.userId,
      page,
      taskId,
      points: points || [],
      scrollDepths: scrollDepths || [],
    });
    res.status(201).json({ id: doc._id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to store heat' });
  }
});

/**
 * POST /api/analytics/snapshot
 * Store a page screenshot for heatmap overlay (optionalAuth).
 *
 * Body:
 * - sessionId (string), page (string), taskId (optional)
 * - viewport: { width, height, devicePixelRatio }
 * - imageDataUrl: "data:image/png;base64,...." (png or jpeg)
 */
router.post('/snapshot', optionalAuth, async (req, res) => {
  try {
    const { sessionId, page, taskId, viewport, imageDataUrl } = req.body || {};
    if (!sessionId || !page || !viewport?.width || !viewport?.height || !imageDataUrl) {
      return res.status(400).json({ message: 'sessionId, page, viewport(width,height) and imageDataUrl required' });
    }

    const match = /^data:(image\/png|image\/jpeg);base64,(.+)$/i.exec(String(imageDataUrl));
    if (!match) return res.status(400).json({ message: 'imageDataUrl must be a base64 data URL (png/jpeg)' });

    const contentType = match[1].toLowerCase();
    const base64 = match[2];
    const buf = Buffer.from(base64, 'base64');

    const doc = await PageSnapshot.create({
      sessionId,
      userId: req.user?._id || req.body.userId,
      taskId,
      page,
      viewport: {
        width: Number(viewport.width),
        height: Number(viewport.height),
        devicePixelRatio: viewport.devicePixelRatio != null ? Number(viewport.devicePixelRatio) : undefined,
      },
      image: { contentType, data: buf },
      capturedAt: new Date(),
    });

    res.status(201).json({ id: doc._id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to store snapshot' });
  }
});

/**
 * POST /api/analytics/session
 * Upsert a session document so we can attribute analytics to A/B variants.
 *
 * Body: { sessionId, experimentId, variant, device, consent? }
 */
router.post('/session', optionalAuth, async (req, res) => {
  try {
    const { sessionId, experimentId, variant, device, consent } = req.body || {};
    if (!sessionId) return res.status(400).json({ message: 'sessionId required' });

    const update = {
      sessionId,
      user: req.user?._id,
      lastSeenAt: new Date(),
    };
    if (experimentId || variant) {
      update.experiment = {
        experimentId: experimentId || 'ui_layout_ab_v1',
        variant: variant || undefined,
      };
    }
    if (device) update.device = device;
    if (consent) update.consent = { ...consent };

    const doc = await Session.findOneAndUpdate(
      { sessionId },
      { $set: update, $setOnInsert: { startedAt: new Date() } },
      { new: true, upsert: true }
    ).lean();

    res.status(201).json({ id: doc._id, sessionId: doc.sessionId, experiment: doc.experiment });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to upsert session' });
  }
});

// ——— Admin analytics ———

/**
 * GET /api/analytics/summary — aggregated metrics for dashboard
 */
router.get('/summary', protect, admin, async (req, res) => {
  try {
    const { from, to } = req.query;
    const match = {};
    if (from || to) {
      match.timestamp = {};
      if (from) match.timestamp.$gte = new Date(from);
      if (to) match.timestamp.$lte = new Date(to);
    }

    const [eventCount, tlxCount, taskTimes, errorCount, tlxByTask] = await Promise.all([
      AnalyticsEvent.countDocuments(match),
      TLXResponse.countDocuments(match),
      AnalyticsEvent.aggregate([
        { $match: { ...match, eventType: 'task_complete', 'payload.duration': { $exists: true } } },
        { $group: { _id: '$taskId', avgDuration: { $avg: '$payload.duration' }, count: { $sum: 1 } } },
      ]),
      AnalyticsEvent.countDocuments({ ...match, eventType: 'form_error' }),
      TLXResponse.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$taskId',
            avgOverall: {
              $avg: {
                $divide: [
                  {
                    $add: [
                      '$mentalDemand',
                      '$physicalDemand',
                      '$temporalDemand',
                      { $subtract: [100, '$performance'] },
                      '$effort',
                      '$frustration',
                    ],
                  },
                  6,
                ],
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    res.json({
      totalEvents: eventCount,
      totalTLXResponses: tlxCount,
      formErrors: errorCount,
      taskDurations: taskTimes,
      tlxByTask: tlxByTask,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to get summary' });
  }
});

/**
 * GET /api/analytics/events — raw events (paginated) for admin
 */
router.get('/events', protect, admin, async (req, res) => {
  try {
    const { page = 1, limit = 50, sessionId, eventType } = req.query;
    const filter = {};
    if (sessionId) filter.sessionId = sessionId;
    if (eventType) filter.eventType = eventType;
    const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, parseInt(limit, 10));
    const [events, total] = await Promise.all([
      AnalyticsEvent.find(filter).sort({ timestamp: -1 }).skip(skip).limit(Math.min(100, parseInt(limit, 10) || 50)).lean(),
      AnalyticsEvent.countDocuments(filter),
    ]);
    res.json({ events, total, page: parseInt(page, 10), pages: Math.ceil(total / (parseInt(limit, 10) || 50)) });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to get events' });
  }
});

/**
 * GET /api/analytics/tlx — TLX responses for admin
 */
router.get('/tlx', protect, admin, async (req, res) => {
  try {
    const { page = 1, limit = 50, taskId } = req.query;
    const filter = {};
    if (taskId) filter.taskId = taskId;
    const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, parseInt(limit, 10));
    const [responses, total] = await Promise.all([
      TLXResponse.find(filter).sort({ timestamp: -1 }).skip(skip).limit(Math.min(100, parseInt(limit, 10) || 50)).lean(),
      TLXResponse.countDocuments(filter),
    ]);
    const withOverall = responses.map((r) => ({
      ...r,
      overallScore: (r.mentalDemand + r.physicalDemand + r.temporalDemand + (100 - r.performance) + r.effort + r.frustration) / 6,
    }));
    res.json({ responses: withOverall, total, page: parseInt(page, 10), pages: Math.ceil(total / (parseInt(limit, 10) || 50)) });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to get TLX' });
  }
});

/**
 * GET /api/analytics/heat — heat data by session or page for visualization
 */
router.get('/heat', protect, admin, async (req, res) => {
  try {
    const { sessionId, page } = req.query;
    const filter = {};
    if (sessionId) filter.sessionId = sessionId;
    if (page) filter.page = page;
    const data = await SessionHeat.find(filter).sort({ timestamp: -1 }).limit(100).lean();
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to get heat data' });
  }
});

/**
 * POST /api/analytics/compute-load
 * Admin-only recomputation of Cognitive Load Index materialized scores.
 *
 * Body (optional):
 * - from, to: ISO dates for compute window
 * - sessionId: compute only for a single session
 * - alpha: TLX weight in final CLI (0..1), default 0.6
 * - tlxWeights: optional weights for TLX dimensions
 */
router.post('/compute-load', protect, admin, async (req, res) => {
  try {
    const { from, to, sessionId, alpha, tlxWeights } = req.body || {};
    const result = await computeAndStoreCognitiveLoadScores({ from, to, sessionId, alpha, tlxWeights });
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to compute cognitive load scores' });
  }
});

/**
 * GET /api/analytics/load-scores
 * Admin-only access to computed Cognitive Load Index documents.
 */
router.get('/load-scores', protect, admin, async (req, res) => {
  try {
    const { page = 1, limit = 50, sessionId, userId, taskId, from, to } = req.query;
    const filter = {};
    if (sessionId) filter.sessionId = sessionId;
    if (userId) filter.userId = userId;
    if (taskId) filter.taskId = taskId;
    if (from || to) {
      filter.computedAt = {};
      if (from) filter.computedAt.$gte = new Date(from);
      if (to) filter.computedAt.$lte = new Date(to);
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, parseInt(limit, 10));
    const [scores, total] = await Promise.all([
      CognitiveLoadScore.find(filter).sort({ computedAt: -1 }).skip(skip).limit(Math.min(100, parseInt(limit, 10) || 50)).lean(),
      CognitiveLoadScore.countDocuments(filter),
    ]);
    res.json({ scores, total, page: parseInt(page, 10), pages: Math.ceil(total / (parseInt(limit, 10) || 50)) });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch cognitive load scores' });
  }
});

/**
 * GET /api/analytics/dashboard
 * Admin dashboard datasets in one request.
 *
 * Query filters:
 * - userId, taskId, sessionId
 * - from, to (ISO dates)
 */
router.get('/dashboard', protect, admin, async (req, res) => {
  try {
    const { userId, taskId, sessionId, from, to } = req.query;
    const data = await getAdminDashboardData({ userId, taskId, sessionId, from, to });
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch dashboard data' });
  }
});

/**
 * GET /api/analytics/heatmap
 * Returns a screenshot + click heat points + scroll depths + eye fixations for overlay rendering.
 *
 * Query:
 * - sessionId (required)
 * - page (required)
 * - taskId (optional)
 */
router.get('/heatmap', protect, admin, async (req, res) => {
  try {
    const { sessionId, page, taskId } = req.query;
    if (!sessionId || !page) return res.status(400).json({ message: 'sessionId and page required' });

    const snap = await PageSnapshot.findOne({ sessionId, page, ...(taskId ? { taskId } : {}) })
      .sort({ capturedAt: -1 })
      .lean();

    const heat = await SessionHeat.find({ sessionId, page, ...(taskId ? { taskId } : {}) })
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();

    const fixations = await EyeTrackingPoint.find({
      sessionId,
      page,
      ...(taskId ? { taskId } : {}),
      isFixation: true,
    })
      .sort({ clientTs: 1 })
      .limit(5000)
      .lean();

    const snapshotDataUrl = snap
      ? `data:${snap.image?.contentType || 'image/png'};base64,${snap.image?.data?.toString('base64')}`
      : null;

    res.json({
      snapshot: snap
        ? {
            page: snap.page,
            taskId: snap.taskId,
            viewport: snap.viewport,
            capturedAt: snap.capturedAt,
            imageDataUrl: snapshotDataUrl,
          }
        : null,
      clickPoints: heat.flatMap((h) => (h.points || []).map((p) => ({ x: p.x, y: p.y, weight: p.weight || 1 }))),
      scrollDepths: heat.flatMap((h) => h.scrollDepths || []),
      fixations: fixations.map((f) => ({
        x: f.x,
        y: f.y,
        durationMs: f.fixationDurationMs || 0,
        confidence: f.confidence,
        viewport: f.viewport,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch heatmap data' });
  }
});

/**
 * GET /api/analytics/ab
 * Admin A/B comparison for task performance and TLX/CLI.
 *
 * Query:
 * - experimentId (default ui_layout_ab_v1)
 * - taskId (optional)
 * - from, to (optional)
 */
router.get('/ab', protect, admin, async (req, res) => {
  try {
    const { experimentId, taskId, from, to } = req.query;
    const result = await getABComparison({ experimentId, taskId, from, to });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to compute A/B comparison' });
  }
});

export default router;
