import express from 'express';
import Product from '../models/Product.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

// Public: GET /api/products — list with optional filter/sort/pagination
router.get('/', async (req, res) => {
  try {
    const { category, minPrice, maxPrice, minRating, sort, page = 1, limit = 12 } = req.query;
    const query = {};
    if (category) query.category = new RegExp(category, 'i');
    if (minPrice != null) query.price = { ...query.price, $gte: Number(minPrice) };
    if (maxPrice != null) query.price = { ...query.price, ...(query.price ? {} : {}), $lte: Number(maxPrice) };
    if (minRating != null) query.rating = { $gte: Number(minRating) };

    const sortOption = {};
    if (sort === 'price_asc') sortOption.price = 1;
    else if (sort === 'price_desc') sortOption.price = -1;
    else if (sort === 'rating') sortOption.rating = -1;
    else if (sort === 'newest') sortOption.createdAt = -1;
    else sortOption.createdAt = -1;

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(50, parseInt(limit, 10) || 12);
    const products = await Product.find(query)
      .select('name price category images rating numReviews countInStock createdAt')
      .sort(sortOption)
      .skip(skip)
      .limit(Math.min(50, parseInt(limit, 10) || 12))
      .lean();
    const total = await Product.countDocuments(query);
    res.json({ products, total, page: parseInt(page, 10), pages: Math.ceil(total / (parseInt(limit, 10) || 12)) });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch products' });
  }
});

// Public: GET /api/products/categories — distinct categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json(categories.sort());
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch categories' });
  }
});

// Public: GET /api/products/featured — limited set for homepage
router.get('/featured', async (req, res) => {
  try {
    const featured = await Product.find()
      .select('name price category images rating numReviews createdAt')
      .sort({ rating: -1, createdAt: -1 })
      .limit(8)
      .lean();
    res.json(featured);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch featured' });
  }
});

// Public: GET /api/products/search?q=...
router.get('/search', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ products: [] });
    const products = await Product.find({
      $or: [
        { name: new RegExp(q, 'i') },
        { description: new RegExp(q, 'i') },
        { category: new RegExp(q, 'i') },
      ],
    })
      .select('name price category images rating numReviews createdAt')
      .limit(20)
      .lean();
    res.json({ products });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Search failed' });
  }
});

// Public: GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('reviews.user', 'name').lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch product' });
  }
});

// POST /api/products/:id/reviews — add review (protected)
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating 1-5 required' });
    const already = product.reviews.find((r) => r.user?.toString() === req.user._id.toString());
    if (already) return res.status(400).json({ message: 'Already reviewed' });
    product.reviews.push({ user: req.user._id, name: req.user.name, rating: Number(rating), comment: comment || '' });
    product.numReviews = product.reviews.length;
    product.rating = product.reviews.reduce((a, r) => a + r.rating, 0) / product.reviews.length;
    await product.save();
    const updated = await Product.findById(product._id).populate('reviews.user', 'name');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to add review' });
  }
});

// Admin: POST /api/products
router.post('/', protect, admin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create product' });
  }
});

// Admin: PUT /api/products/:id
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update product' });
  }
});

// Admin: DELETE /api/products/:id
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product removed' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete product' });
  }
});

export default router;
