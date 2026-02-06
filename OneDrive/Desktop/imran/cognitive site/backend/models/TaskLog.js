import mongoose from 'mongoose';

/**
 * Task completion logs = durable, query-friendly representation of tasks.
 * Use this to compute time-on-task, success rate, and task-level cognitive-load aggregates.
 *
 * Relationship:
 * - TaskLog.session -> Session
 * - TaskLog.user    -> User (optional)
 */
const taskLogSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    taskId: { type: String, required: true, index: true }, // e.g., "add_to_cart", "checkout"
    taskName: { type: String },

    /** Context */
    page: { type: String }, // route/path where task started/ended
    entryPoint: { type: String }, // e.g., "search", "category", "featured"

    /** Timing */
    startedAt: { type: Date, required: true, index: true },
    completedAt: { type: Date, index: true },
    durationMs: { type: Number, min: 0, index: true },

    /** Outcome */
    success: { type: Boolean, default: true, index: true },
    exitReason: { type: String }, // e.g. "completed", "abandoned", "timeout"

    /**
     * Aggregated behavioral metrics computed from AnalyticsEvent stream (optional).
     * Storing these denormalized makes admin dashboards much faster.
     */
    metrics: {
      clickCount: { type: Number, min: 0, default: 0 },
      misclickCount: { type: Number, min: 0, default: 0 },
      navigationDepth: { type: Number, min: 0, default: 0 },
      maxScrollDepthPercent: { type: Number, min: 0, max: 100, default: 0 },
      formErrorCount: { type: Number, min: 0, default: 0 },
      filterChangeCount: { type: Number, min: 0, default: 0 },
    },

    /**
     * Optional linkage to resulting domain objects (useful for traceability).
     * Example: checkout task -> orderId
     */
    entities: {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    },
  },
  { timestamps: true }
);

// Fast analytics queries:
taskLogSchema.index({ sessionId: 1, taskId: 1, startedAt: 1 });
taskLogSchema.index({ session: 1, taskId: 1, startedAt: 1 });
taskLogSchema.index({ user: 1, startedAt: -1 });
taskLogSchema.index({ taskId: 1, success: 1, startedAt: -1 });

export default mongoose.model('TaskLog', taskLogSchema);

