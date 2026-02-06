import mongoose from 'mongoose';

/**
 * Aggregated heat/position data per session for visualization.
 * Stores click positions or scroll depth by page.
 */
const sessionHeatSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    page: { type: String, required: true },
    taskId: { type: String, index: true },
    // Array of { x, y } or { x, y, weight } for heatmap
    points: [{ x: Number, y: Number, weight: { type: Number, default: 1 } }],
    scrollDepths: [{ depth: Number, count: Number }],
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('SessionHeat', sessionHeatSchema);
