import express from 'express';
import Product from '../models/Product.js';
import AnalyticsEvent from '../models/AnalyticsEvent.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/recommendations
 * Returns a limited set of high-relevance products to reduce choice overload.
 *
 * Query:
 * - limit (default 6, max 12)
 * - sessionId (optional): use when anonymous
 *
 * Heuristic recommender (prototype):
 * - Build user affinity from recent events (views/clicks/add_to_cart)
 * - Rank by category affinity + popularity (rating, numReviews) + recency
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const limit = Math.min(12, Math.max(1, parseInt(req.query.limit || '6', 10)));
    const sessionId = req.query.sessionId;
    const userId = req.user?._id;

    // Load recent preference signals
    const filter = {};
    if (userId) filter.userId = userId;
    else if (sessionId) filter.sessionId = sessionId;

    const recent = await AnalyticsEvent.find({
      ...filter,
      eventType: { $in: ['click', 'add_to_cart', 'page_view'] },
    })
      .sort({ timestamp: -1 })
      .limit(200)
      .lean();

    // Score categories and products based on signals
    const categoryScore = new Map();
    const productBoost = new Map();

    for (const e of recent) {
      const p = e.payload || {};
      const target = p.target;
      const productId = p.productId;
      const cat = p.category;

      const w =
        e.eventType === 'add_to_cart' ? 5 :
        e.eventType === 'click' ? 2 :
        1;

      if (productId) productBoost.set(productId, (productBoost.get(productId) || 0) + w);
      if (cat) categoryScore.set(cat, (categoryScore.get(cat) || 0) + w);

      // Fallback: infer category from product payload if present
      if (!cat && p.productCategory) categoryScore.set(p.productCategory, (categoryScore.get(p.productCategory) || 0) + w);
      if (!productId && p.id) productBoost.set(p.id, (productBoost.get(p.id) || 0) + w);
    }

    const topCategories = [...categoryScore.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([c]) => c);

    // Query candidate products: prefer top categories; also include popular products.
    const candidates = [];
    if (topCategories.length) {
      candidates.push(
        ...(await Product.find({ category: { $in: topCategories } })
          .sort({ rating: -1, numReviews: -1, createdAt: -1 })
          .limit(40)
          .lean())
      );
    }
    candidates.push(
      ...(await Product.find()
        .sort({ rating: -1, numReviews: -1, createdAt: -1 })
        .limit(40)
        .lean())
    );

    // Deduplicate and rank
    const seen = new Set();
    const ranked = [];
    for (const prod of candidates) {
      if (seen.has(String(prod._id))) continue;
      seen.add(String(prod._id));

      const boost = productBoost.get(String(prod._id)) || 0;
      const catAff = categoryScore.get(prod.category) || 0;
      const popularity = (prod.rating || 0) * 2 + Math.min(10, prod.numReviews || 0) / 2;
      const score = boost * 3 + catAff * 1.5 + popularity;
      ranked.push({ prod, score });
    }
    ranked.sort((a, b) => b.score - a.score);

    res.json({
      recommendations: ranked.slice(0, limit).map((r) => r.prod),
      meta: { topCategories },
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to generate recommendations' });
  }
});

export default router;

