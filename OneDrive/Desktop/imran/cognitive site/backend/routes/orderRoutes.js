import express from 'express';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

// POST /api/orders — create order from cart (simulated payment)
router.post('/', protect, async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || !cart.items?.length) return res.status(400).json({ message: 'Cart is empty' });

    const { shippingAddress } = req.body;
    if (!shippingAddress?.fullName || !shippingAddress?.address || !shippingAddress?.city || !shippingAddress?.state || !shippingAddress?.postalCode || !shippingAddress?.country) {
      return res.status(400).json({ message: 'Valid shipping address required' });
    }

    const itemsPrice = cart.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const shippingPrice = itemsPrice > 500 ? 0 : 40;
    const taxPrice = Math.round(itemsPrice * 0.05);
    const totalPrice = itemsPrice + shippingPrice + taxPrice;

    const order = await Order.create({
      user: req.user._id,
      orderItems: cart.items.map((i) => ({
        product: i.product._id,
        name: i.name,
        image: i.image,
        price: i.price,
        qty: i.qty,
      })),
      shippingAddress,
      paymentMethod: req.body.paymentMethod || 'simulated',
      paymentResult: { id: 'sim_' + Date.now(), status: 'completed' },
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice,
      isPaid: true,
      paidAt: new Date(),
      status: 'confirmed',
    });

    cart.items = [];
    await cart.save();

    const populated = await Order.findById(order._id).populate('orderItems.product');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create order' });
  }
});

// GET /api/orders — my orders
router.get('/', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch orders' });
  }
});

// Admin: GET /api/orders/admin/all (must be before /:id)
router.get('/admin/all', protect, admin, async (req, res) => {
  try {
    const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 }).lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch orders' });
  }
});

// GET /api/orders/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('orderItems.product').lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch order' });
  }
});

// Admin: PATCH /api/orders/:id/status
router.patch('/:id/status', protect, admin, async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update status' });
  }
});

export default router;
