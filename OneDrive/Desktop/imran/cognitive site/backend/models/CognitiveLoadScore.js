import mongoose from 'mongoose';

/**
 * Computed Cognitive Load Index (CLI) per user per task (and session).
 *
 * This is the “materialized view” that powers the admin analytics dashboard.
 * It is derived from:
 * - Behavioral metrics aggregated from AnalyticsEvent
 * - NASA-TLX (weighted) from TLXResponse
 * - Normalization parameters computed per task (per compute window)
 */
const cognitiveLoadScoreSchema = new mongoose.Schema(
  {
    /** Identity / relationships */
    sessionId: { type: String, required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }, // backward-compatible
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    taskId: { type: String, required: true, index: true },
    taskName: { type: String },

    /** A/B experiment metadata (denormalized for fast comparisons) */
    experiment: {
      experimentId: { type: String, index: true },
      variant: { type: String, index: true }, // "A" | "B"
    },

    /** Compute window metadata (useful for reproducibility) */
    computedAt: { type: Date, default: Date.now, index: true },
    window: {
      from: { type: Date },
      to: { type: Date },
    },

    /** Raw aggregated behavioral metrics */
    behavioral: {
      durationMs: { type: Number, min: 0, index: true },
      clickCount: { type: Number, min: 0, default: 0 },
      navigationDepth: { type: Number, min: 0, default: 0 },
      errorCount: { type: Number, min: 0, default: 0 },
      errorRate: { type: Number, min: 0 }, // errorCount / max(1, clickCount)
      maxScrollDepthPercent: { type: Number, min: 0, max: 100, default: 0 },
    },

    /** Normalized behavioral metrics (0..1) */
    normalized: {
      duration: { type: Number, min: 0, max: 1 },
      errorRate: { type: Number, min: 0, max: 1 },
      navigationDepth: { type: Number, min: 0, max: 1 },
      behavioralComposite: { type: Number, min: 0, max: 1, index: true },
      tlx: { type: Number, min: 0, max: 1 },
    },

    /** NASA-TLX inputs and computed weighted score */
    tlx: {
      responseId: { type: mongoose.Schema.Types.ObjectId, ref: 'TLXResponse', index: true },
      weights: {
        mentalDemand: { type: Number, default: 1 },
        physicalDemand: { type: Number, default: 1 },
        temporalDemand: { type: Number, default: 1 },
        performance: { type: Number, default: 1 }, // inverted in scoring
        effort: { type: Number, default: 1 },
        frustration: { type: Number, default: 1 },
      },
      weightedScore: { type: Number, min: 0, max: 100, index: true },
    },

    /**
     * Single Cognitive Load Index (0..1).
     * Higher = higher cognitive load.
     */
    cognitiveLoadIndex: { type: Number, min: 0, max: 1, index: true },

    /** Debug/support fields */
    version: { type: String, default: 'v1' },
  },
  { timestamps: true }
);

// Ensure idempotent upsert for a session + task + user
cognitiveLoadScoreSchema.index(
  { sessionId: 1, taskId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { sessionId: { $type: 'string' }, taskId: { $type: 'string' } } }
);

// Common admin queries: by task, by user, by date
cognitiveLoadScoreSchema.index({ taskId: 1, computedAt: -1 });
cognitiveLoadScoreSchema.index({ userId: 1, computedAt: -1 });
cognitiveLoadScoreSchema.index({ sessionId: 1, computedAt: -1 });
cognitiveLoadScoreSchema.index({ 'experiment.experimentId': 1, 'experiment.variant': 1, computedAt: -1 });

export default mongoose.model('CognitiveLoadScore', cognitiveLoadScoreSchema);

