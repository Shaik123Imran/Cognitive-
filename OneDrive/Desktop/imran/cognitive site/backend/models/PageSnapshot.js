import mongoose from 'mongoose';

/**
 * Stores a page screenshot for heatmap overlay in admin.
 * For prototype purposes we store the binary image in MongoDB.
 * (For production, use object storage + store URL instead.)
 */
const pageSnapshotSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    taskId: { type: String, index: true },
    page: { type: String, required: true, index: true },

    /** Client viewport when the screenshot was taken (important for mapping x/y correctly). */
    viewport: {
      width: { type: Number, required: true },
      height: { type: Number, required: true },
      devicePixelRatio: { type: Number },
    },

    /** Image payload */
    image: {
      contentType: { type: String, required: true, default: 'image/png' },
      data: { type: Buffer, required: true },
    },

    capturedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

// One latest snapshot per session+page is enough for overlay; keep history if you want by removing unique.
pageSnapshotSchema.index({ sessionId: 1, page: 1, capturedAt: -1 });

export default mongoose.model('PageSnapshot', pageSnapshotSchema);

