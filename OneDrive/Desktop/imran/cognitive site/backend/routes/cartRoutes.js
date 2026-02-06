import express from 'express';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/cart — get current user's cart
router.get('/', protect, async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });
    res.json(cart);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch cart' });
  }
});

// POST /api/cart — add item or update qty
router.post('/', protect, async (req, res) => {
  try {
    const { productId, qty = 1 } = req.body;
    if (!productId) return res.status(400).json({ message: 'Product ID required' });
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    const existing = cart.items.find((i) => i.product.toString() === productId);
    if (existing) {
      existing.qty = Math.min((existing.qty || 0) + Number(qty), product.countInStock || 999);
    } else {
      cart.items.push({
        product: product._id,
        name: product.name,
        image: product.images?.[0],
        price: product.price,
        qty: Math.min(Number(qty), product.countInStock || 999),
      });
    }
    await cart.save();
    const updated = await Cart.findOne({ user: req.user._id }).populate('items.product');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to add to cart' });
  }
});

// PUT /api/cart/item/:productId — set quantity
router.put('/item/:productId', protect, async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });
    const item = cart.items.find((i) => i.product.toString() === req.params.productId);
    if (!item) return res.status(404).json({ message: 'Item not in cart' });
    const qty = Math.max(0, parseInt(req.body.qty, 10));
    if (qty === 0) {
    cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
    } else {
      item.qty = qty;
    }
    await cart.save();
    const updated = await Cart.findOne({ user: req.user._id }).populate('items.product');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update cart' });
  }
});

// DELETE /api/cart/item/:productId
router.delete('/item/:productId', protect, async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });
    cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
    await cart.save();
    const updated = await Cart.findOne({ user: req.user._id }).populate('items.product');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to remove from cart' });
  }
});

export default router;
