import mongoose from 'mongoose';

/**
 * Stores behavioral analytics: clicks, navigation, scroll, errors.
 * Used for cognitive load measurement.
 */
const analyticsEventSchema = new mongoose.Schema(
  {
    /** Client session ID (string) + canonical session reference (ObjectId). */
    sessionId: { type: String, required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', index: true },

    /** Optional user association (known when logged in). */
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }, // backward-compatible
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    /** Pseudonymous identifiers when anonymization is enabled */
    anon: {
      sessionKey: { type: String, index: true },
      userKey: { type: String, index: true },
    },

    /** Task context (if any). */
    taskId: { type: String, index: true },
    eventType: {
      type: String,
      required: true,
      enum: [
        'page_view',
        'click',
        'navigation',
        'scroll',
        'form_error',
        'task_start',
        'task_complete',
        'search',
        'filter_change',
        'add_to_cart',
        'remove_from_cart',
      ],
    },
    page: { type: String, index: true },

    /**
     * Optional high-signal fields for faster queries than digging into payload JSON.
     * Keep `payload` for flexibility and forward compatibility.
     */
    element: {
      id: { type: String },
      role: { type: String },
      name: { type: String },
      text: { type: String },
    },
    position: {
      x: { type: Number },
      y: { type: Number },
    },
    error: {
      field: { type: String },
      message: { type: String },
      code: { type: String },
    },

    payload: { type: mongoose.Schema.Types.Mixed },

    /** Prefer `timestamp` for time-series analytics; keep createdAt/updatedAt too. */
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

analyticsEventSchema.index({ sessionId: 1, timestamp: 1 });
analyticsEventSchema.index({ userId: 1, timestamp: 1 });
analyticsEventSchema.index({ session: 1, timestamp: 1 });
analyticsEventSchema.index({ taskId: 1, eventType: 1, timestamp: 1 });
analyticsEventSchema.index({ page: 1, eventType: 1, timestamp: 1 });
analyticsEventSchema.index({ 'anon.sessionKey': 1, timestamp: 1 });
analyticsEventSchema.index({ 'anon.userKey': 1, timestamp: 1 });

export default mongoose.model('AnalyticsEvent', analyticsEventSchema);
