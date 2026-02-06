import mongoose from 'mongoose';

/**
 * Eye tracking / gaze points captured from a browser-based eye tracking library (e.g., WebGazer).
 * Store points at a sensible sampling rate (or store only derived fixations) to control storage growth.
 *
 * Relationship:
 * - EyeTrackingPoint.session -> Session
 * - EyeTrackingPoint.user    -> User (optional)
 */
const eyeTrackingPointSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    taskId: { type: String, index: true },
    page: { type: String, index: true },

    /**
     * Timestamp of the sample as captured in the browser.
     * Use `timestamp` for server-side capture time; use `clientTs` for accurate ordering.
     */
    clientTs: { type: Number, required: true, index: true }, // ms since epoch or performance.now-derived mapping
    timestamp: { type: Date, default: Date.now, index: true },

    /** Normalized or pixel coordinates in viewport space (prefer pixels + viewport dims). */
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    viewport: {
      width: { type: Number },
      height: { type: Number },
      devicePixelRatio: { type: Number },
    },

    /** Quality signals (library-dependent). */
    confidence: { type: Number, min: 0, max: 1, index: true },
    isFixation: { type: Boolean, default: false, index: true },
    fixationId: { type: String, index: true },
    fixationDurationMs: { type: Number, min: 0 },

    /** Optional ROI / element metadata for higher-level analytics. */
    element: {
      selector: { type: String },
      role: { type: String },
      text: { type: String },
    },

    /** Optional flags for derived confusion indicators. */
    flags: {
      offscreen: { type: Boolean, default: false },
      lowConfidence: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

// Common time-series access patterns:
eyeTrackingPointSchema.index({ sessionId: 1, clientTs: 1 });
eyeTrackingPointSchema.index({ session: 1, clientTs: 1 });
eyeTrackingPointSchema.index({ taskId: 1, page: 1, clientTs: 1 });
eyeTrackingPointSchema.index({ isFixation: 1, fixationId: 1 });

export default mongoose.model('EyeTrackingPoint', eyeTrackingPointSchema);

