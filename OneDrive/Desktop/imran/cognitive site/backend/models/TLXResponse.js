import mongoose from 'mongoose';

/**
 * NASA-TLX survey responses (6 dimensions, 0-100 or 1-20).
 * Stored after each major task for cognitive load measurement.
 */
const tlxResponseSchema = new mongoose.Schema(
  {
    /** Client session ID + canonical session reference. */
    sessionId: { type: String, required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', index: true },

    /** Optional user association. */
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }, // backward-compatible
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    /** Pseudonymous identifiers when anonymization is enabled */
    anon: {
      sessionKey: { type: String, index: true },
      userKey: { type: String, index: true },
    },

    taskId: { type: String, required: true, index: true },
    taskName: { type: String },
    // NASA-TLX dimensions (0-100 scale)
    mentalDemand: { type: Number, required: true, min: 0, max: 100 },
    physicalDemand: { type: Number, required: true, min: 0, max: 100 },
    temporalDemand: { type: Number, required: true, min: 0, max: 100 },
    performance: { type: Number, required: true, min: 0, max: 100 },
    effort: { type: Number, required: true, min: 0, max: 100 },
    frustration: { type: Number, required: true, min: 0, max: 100 },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

tlxResponseSchema.virtual('overallScore').get(function () {
  return (
    (this.mentalDemand +
      this.physicalDemand +
      this.temporalDemand +
      (100 - this.performance) +
      this.effort +
      this.frustration) /
    6
  );
});

tlxResponseSchema.set('toJSON', { virtuals: true });
tlxResponseSchema.set('toObject', { virtuals: true });

// Typical TLX queries: by session, by task, by experiment variant (via session), recent TLX
tlxResponseSchema.index({ sessionId: 1, taskId: 1, timestamp: -1 });
tlxResponseSchema.index({ session: 1, taskId: 1, timestamp: -1 });
tlxResponseSchema.index({ userId: 1, timestamp: -1 });
tlxResponseSchema.index({ 'anon.sessionKey': 1, timestamp: -1 });

export default mongoose.model('TLXResponse', tlxResponseSchema);
