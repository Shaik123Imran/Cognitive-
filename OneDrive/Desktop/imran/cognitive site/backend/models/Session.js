import mongoose from 'mongoose';

/**
 * User session = the primary container for all cognitive analytics.
 *
 * Relationship:
 * - Session.user  -> User (optional: anonymous sessions allowed)
 * - Events/TLX/TaskLogs/EyeTracking reference Session via `session` and also keep `sessionId` (string) for client-side correlation.
 */
const sessionSchema = new mongoose.Schema(
  {
    /**
     * Client-generated stable identifier stored in sessionStorage on the browser.
     * This is what your frontend already uses as `sessionId` (e.g., sess_...).
     */
    sessionId: { type: String, required: true, unique: true, index: true },

    /** Optional user link (known only after login). */
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    /** Experiment metadata (A/B, UI variants, etc.). */
    experiment: {
      experimentId: { type: String, index: true },
      variant: { type: String, index: true }, // e.g. "A" | "B"
    },

    /** Consent flags (ethics + privacy). */
    consent: {
      analytics: { type: Boolean, default: true },
      nasaTlx: { type: Boolean, default: true },
      eyeTracking: { type: Boolean, default: false },
    },

    /** Device + environment metadata (useful for segmentation). */
    device: {
      userAgent: { type: String },
      platform: { type: String }, // e.g. "Windows", "Android"
      isMobile: { type: Boolean },
      viewport: {
        width: { type: Number },
        height: { type: Number },
      },
      locale: { type: String },
      timezone: { type: String },
    },

    /** Lifecycle timestamps (separate from Mongoose createdAt/updatedAt). */
    startedAt: { type: Date, default: Date.now, index: true },
    lastSeenAt: { type: Date, default: Date.now, index: true },
    endedAt: { type: Date, index: true },

    /** High-level outcome flags. */
    flags: {
      bounced: { type: Boolean, default: false },
      completedCheckout: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

// Common query paths: "sessions by user", "sessions by experiment", "recent sessions"
sessionSchema.index({ user: 1, startedAt: -1 });
sessionSchema.index({ 'experiment.experimentId': 1, 'experiment.variant': 1, startedAt: -1 });

export default mongoose.model('Session', sessionSchema);

