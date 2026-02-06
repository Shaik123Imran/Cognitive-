/**
 * Backfill relevant local images for products missing images.
 * Run: node scripts/backfillProductImages.js
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cognitive_ecommerce';

function pickImage(product) {
  const c = String(product.category || '').toLowerCase();
  const n = String(product.name || '').toLowerCase();

  if (c.includes('cloth') || n.includes('t-shirt') || n.includes('shirt')) return '/products/tshirt.svg';
  if (c.includes('elect') || n.includes('earbud') || n.includes('headphone')) return '/products/earbuds.svg';
  if (c.includes('foot') || n.includes('shoe')) return '/products/shoes.svg';
  if (c.includes('home') || n.includes('lamp')) return '/products/lamp.svg';
  if (n.includes('bottle')) return '/products/bottle.svg';
  return '/products/wallet.svg';
}

async function run() {
  await mongoose.connect(MONGODB_URI);
  const missing = await Product.find({ $or: [{ images: { $exists: false } }, { images: { $size: 0 } }] })
    .select('_id name category images')
    .lean();

  let modified = 0;
  for (const p of missing) {
    await Product.updateOne({ _id: p._id }, { $set: { images: [pickImage(p)] } });
    modified++;
  }

  console.log(`Backfilled images for ${modified} products`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Backfill failed:', err);
  process.exit(1);
});

