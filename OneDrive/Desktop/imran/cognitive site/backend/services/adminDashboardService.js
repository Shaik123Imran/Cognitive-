import AnalyticsEvent from '../models/AnalyticsEvent.js';
import TLXResponse from '../models/TLXResponse.js';
import CognitiveLoadScore from '../models/CognitiveLoadScore.js';

function buildTimeMatch({ from, to, field = 'timestamp' }) {
  const match = {};
  if (from || to) {
    match[field] = {};
    if (from) match[field].$gte = new Date(from);
    if (to) match[field].$lte = new Date(to);
  }
  return match;
}

function addCommonFilters(match, { userId, taskId, sessionId }) {
  if (userId) match.userId = userId;
  if (taskId) match.taskId = taskId;
  if (sessionId) match.sessionId = sessionId;
  return match;
}

/**
 * Returns all dashboard datasets in one response.
 * Filters: userId, taskId, sessionId, from, to
 */
export async function getAdminDashboardData({ userId, taskId, sessionId, from, to } = {}) {
  const eventMatch = addCommonFilters(buildTimeMatch({ from, to, field: 'timestamp' }), { userId, taskId, sessionId });
  const tlxMatch = addCommonFilters(buildTimeMatch({ from, to, field: 'timestamp' }), { userId, taskId, sessionId });
  const cliMatch = addCommonFilters(buildTimeMatch({ from, to, field: 'computedAt' }), { userId, taskId, sessionId });

  const taskCompletionTime = AnalyticsEvent.aggregate([
    { $match: { ...eventMatch, eventType: 'task_complete', 'payload.duration': { $exists: true } } },
    {
      $group: {
        _id: { taskId: '$taskId', day: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } } },
        avgDurationMs: { $avg: '$payload.duration' },
        p50DurationMs: { $percentile: { input: '$payload.duration', p: [0.5], method: 'approximate' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.day': 1 } },
  ]);

  const cognitiveLoadOverSessions = CognitiveLoadScore.aggregate([
    { $match: cliMatch },
    // one point per session (average across tasks unless a taskId filter is provided)
    {
      $group: {
        _id: '$sessionId',
        avgCLI: { $avg: '$cognitiveLoadIndex' },
        avgTLX: { $avg: '$tlx.weightedScore' },
        computedAt: { $max: '$computedAt' },
        count: { $sum: 1 },
      },
    },
    { $sort: { computedAt: 1 } },
    { $limit: 200 },
  ]);

  const tlxDimensions = TLXResponse.aggregate([
    { $match: tlxMatch },
    {
      $group: {
        _id: { taskId: '$taskId' },
        mentalDemand: { $avg: '$mentalDemand' },
        physicalDemand: { $avg: '$physicalDemand' },
        temporalDemand: { $avg: '$temporalDemand' },
        performance: { $avg: '$performance' },
        effort: { $avg: '$effort' },
        frustration: { $avg: '$frustration' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.taskId': 1 } },
  ]);

  // Error frequency “heat chart”: page x error.field counts
  const errorHeat = AnalyticsEvent.aggregate([
    { $match: { ...eventMatch, eventType: 'form_error' } },
    {
      $group: {
        _id: {
          page: { $ifNull: ['$page', 'unknown'] },
          field: { $ifNull: ['$payload.field', '$error.field'] },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 200 },
  ]);

  // Navigation complexity: per task and per session
  const navigationComplexity = AnalyticsEvent.aggregate([
    { $match: { ...eventMatch, eventType: { $in: ['navigation', 'page_view'] } } },
    {
      $group: {
        _id: { sessionId: '$sessionId', taskId: '$taskId' },
        navEvents: { $sum: { $cond: [{ $eq: ['$eventType', 'navigation'] }, 1, 0] } },
        pageViews: { $sum: { $cond: [{ $eq: ['$eventType', 'page_view'] }, 1, 0] } },
        uniquePages: { $addToSet: { $ifNull: ['$page', '$payload.page'] } },
      },
    },
    {
      $project: {
        sessionId: '$_id.sessionId',
        taskId: '$_id.taskId',
        navEvents: 1,
        pageViews: 1,
        uniquePageCount: { $size: '$uniquePages' },
        complexityScore: {
          $add: [
            '$navEvents',
            { $multiply: ['$pageViews', 0.5] },
            { $multiply: [{ $size: '$uniquePages' }, 1.0] },
          ],
        },
      },
    },
    { $sort: { complexityScore: -1 } },
    { $limit: 200 },
  ]);

  const [taskTimes, cliSeries, tlxAgg, heatAgg, navAgg] = await Promise.all([
    taskCompletionTime,
    cognitiveLoadOverSessions,
    tlxDimensions,
    errorHeat,
    navigationComplexity,
  ]);

  return {
    taskCompletionTime: taskTimes,
    cognitiveLoadOverSessions: cliSeries,
    tlxDimensions: tlxAgg,
    errorHeat: heatAgg,
    navigationComplexity: navAgg,
  };
}

