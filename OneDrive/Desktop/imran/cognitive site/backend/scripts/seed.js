/**
 * Seed database with admin user and sample products.
 * Run: node scripts/seed.js (from backend folder, with MONGODB_URI set)
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Session from '../models/Session.js';
import AnalyticsEvent from '../models/AnalyticsEvent.js';
import TLXResponse from '../models/TLXResponse.js';
import { computeAndStoreCognitiveLoadScores } from '../services/cognitiveLoadService.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cognitive_ecommerce';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * REAL, STABLE IMAGES (LOCAL FILES)
 * We download a curated set of royalty-free photos from Wikimedia Commons into:
 *   client/public/products/real/
 *
 * Then every product points to a local path like:
 *   /products/real/<filename>.jpg
 *
 * This is stable (works offline after download) and avoids “cartoon” placeholders.
 */
const REAL_IMG_DIR_ABS = path.resolve(__dirname, '..', '..', 'client', 'public', 'products', 'real');
const REAL_IMG_BASE = '/products/real';

const IMAGE_POOL = {
  Clothing: [
    'T-Shirt_Wikipedia_white.jpg',
    'Jeans.jpg',
  ],
  Electronics: [
    'Beautiful_Mechanical_Keyboard.jpg',
    'Routeur-wifi.jpg',
  ],
  Footwear: [
    'On_Cloud_Running_Shoes.jpg',
    'Sandal.JPG',
  ],
  Accessories: [
    'Oakley_sunglasses.jpg',
    'Analog_stopwatch.jpg',
  ],
  Home: [
    'Satin_bedding.jpg',
    'Folded_duvetcover.JPG',
  ],
};

function commonsFileUrl(filename) {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}`;
}

function pickLocalImage(category, sig) {
  const pool = IMAGE_POOL[category] || [];
  if (!pool.length) return [];
  const filename = pool[Math.abs(sig) % pool.length];
  return [`${REAL_IMG_BASE}/${filename}`];
}

function makeProduct({ name, description, price, category, sig }) {
  return {
    name,
    description,
    price,
    category,
    countInStock: 10 + (sig % 40),
    rating: 3.7 + ((sig % 13) / 10), // 3.7..5.0-ish
    numReviews: 5 + (sig % 60),
    images: pickLocalImage(category, sig),
  };
}

// Minimum number of products per category requested by the user.
const MIN_PER_CATEGORY = 15;

// Build a richer, unique catalog. (15 per category)
const catalog = [
  // Clothing
  makeProduct({ name: 'Classic Cotton T‑Shirt', description: 'Soft cotton tee for everyday comfort.', price: 499, category: 'Clothing', sig: 101 }),
  makeProduct({ name: 'Denim Jacket', description: 'Casual denim jacket with a clean fit.', price: 1899, category: 'Clothing', sig: 102 }),
  makeProduct({ name: 'Printed Hoodie', description: 'Warm hoodie for cooler days.', price: 1599, category: 'Clothing', sig: 103 }),
  makeProduct({ name: 'Formal Shirt', description: 'Crisp shirt suitable for office wear.', price: 1299, category: 'Clothing', sig: 104 }),
  makeProduct({ name: 'Casual Checked Shirt', description: 'Checked shirt with breathable fabric.', price: 999, category: 'Clothing', sig: 105 }),
  makeProduct({ name: 'Slim Fit Jeans', description: 'Comfortable slim-fit denim.', price: 1699, category: 'Clothing', sig: 106 }),
  makeProduct({ name: 'Chinos Pants', description: 'Smart casual chinos for daily wear.', price: 1399, category: 'Clothing', sig: 107 }),
  makeProduct({ name: 'Athleisure Joggers', description: 'Stretch joggers for gym and travel.', price: 1199, category: 'Clothing', sig: 108 }),
  makeProduct({ name: 'Kurta (Cotton)', description: 'Traditional cotton kurta with modern cut.', price: 899, category: 'Clothing', sig: 109 }),
  makeProduct({ name: 'Saree (Lightweight)', description: 'Elegant lightweight saree for occasions.', price: 2499, category: 'Clothing', sig: 110 }),
  makeProduct({ name: 'Summer Dress', description: 'Flowy summer dress with soft fabric.', price: 1499, category: 'Clothing', sig: 111 }),
  makeProduct({ name: 'Sports T‑Shirt', description: 'Moisture-wicking tee for workouts.', price: 699, category: 'Clothing', sig: 112 }),
  makeProduct({ name: 'Winter Sweater', description: 'Warm knit sweater with clean design.', price: 1799, category: 'Clothing', sig: 113 }),
  makeProduct({ name: 'Polo T‑Shirt', description: 'Classic polo with breathable cotton.', price: 899, category: 'Clothing', sig: 114 }),
  makeProduct({ name: 'Cargo Pants', description: 'Utility cargos with multiple pockets.', price: 1599, category: 'Clothing', sig: 115 }),

  // Electronics
  makeProduct({ name: 'Wireless Earbuds', description: 'Compact earbuds with noise isolation.', price: 2499, category: 'Electronics', sig: 201 }),
  makeProduct({ name: 'Bluetooth Headphones', description: 'Over-ear comfort with deep bass.', price: 3299, category: 'Electronics', sig: 202 }),
  makeProduct({ name: 'Smartwatch', description: 'Fitness tracking and notifications.', price: 3999, category: 'Electronics', sig: 203 }),
  makeProduct({ name: 'Portable Speaker', description: 'Loud sound in a small body.', price: 2199, category: 'Electronics', sig: 204 }),
  makeProduct({ name: 'Power Bank 20000mAh', description: 'Fast charging power bank for travel.', price: 1899, category: 'Electronics', sig: 205 }),
  makeProduct({ name: 'USB‑C Charger 65W', description: 'Compact fast charger for laptops/phones.', price: 1499, category: 'Electronics', sig: 206 }),
  makeProduct({ name: 'Phone Case (Shockproof)', description: 'Protective case with good grip.', price: 499, category: 'Electronics', sig: 207 }),
  makeProduct({ name: 'Wireless Mouse', description: 'Ergonomic mouse for work and study.', price: 799, category: 'Electronics', sig: 208 }),
  makeProduct({ name: 'Mechanical Keyboard', description: 'Tactile keys for typing comfort.', price: 3499, category: 'Electronics', sig: 209 }),
  makeProduct({ name: 'Webcam 1080p', description: 'Clear video for meetings and classes.', price: 1899, category: 'Electronics', sig: 210 }),
  makeProduct({ name: 'LED Monitor 24\"', description: 'Full HD display for productivity.', price: 10999, category: 'Electronics', sig: 211 }),
  makeProduct({ name: 'Laptop Stand', description: 'Better posture and airflow for laptop.', price: 999, category: 'Electronics', sig: 212 }),
  makeProduct({ name: 'Noise Cancelling Mic', description: 'Clear voice capture for calls.', price: 1599, category: 'Electronics', sig: 213 }),
  makeProduct({ name: 'Wi‑Fi Router', description: 'Stable coverage for home internet.', price: 2299, category: 'Electronics', sig: 214 }),
  makeProduct({ name: 'External SSD 500GB', description: 'Fast portable storage.', price: 5499, category: 'Electronics', sig: 215 }),

  // Footwear
  makeProduct({ name: 'Running Shoes', description: 'Cushioned shoes for daily running.', price: 3499, category: 'Footwear', sig: 301 }),
  makeProduct({ name: 'Walking Shoes', description: 'Comfort-first shoes for long walks.', price: 2799, category: 'Footwear', sig: 302 }),
  makeProduct({ name: 'Sneakers (Casual)', description: 'Everyday sneakers with clean look.', price: 2299, category: 'Footwear', sig: 303 }),
  makeProduct({ name: 'Formal Shoes', description: 'Polished formal shoes for office.', price: 2999, category: 'Footwear', sig: 304 }),
  makeProduct({ name: 'Sports Sandals', description: 'Light sandals for outdoor comfort.', price: 1299, category: 'Footwear', sig: 305 }),
  makeProduct({ name: 'Slides', description: 'Easy slip-on slides for daily use.', price: 699, category: 'Footwear', sig: 306 }),
  makeProduct({ name: 'Flip‑Flops', description: 'Simple flip-flops for casual wear.', price: 399, category: 'Footwear', sig: 307 }),
  makeProduct({ name: 'Training Shoes', description: 'Stable shoes for gym training.', price: 3199, category: 'Footwear', sig: 308 }),
  makeProduct({ name: 'High‑Top Sneakers', description: 'High-top style with good ankle support.', price: 2699, category: 'Footwear', sig: 309 }),
  makeProduct({ name: 'Trail Shoes', description: 'Grip-focused shoes for trails.', price: 3999, category: 'Footwear', sig: 310 }),
  makeProduct({ name: 'Loafers', description: 'Comfortable loafers for smart casual.', price: 1999, category: 'Footwear', sig: 311 }),
  makeProduct({ name: 'Ballet Flats', description: 'Light flats for daily wear.', price: 1399, category: 'Footwear', sig: 312 }),
  makeProduct({ name: 'Heels (Block)', description: 'Stable block heels for comfort.', price: 1799, category: 'Footwear', sig: 313 }),
  makeProduct({ name: 'Ankle Boots', description: 'Stylish boots for cooler weather.', price: 4299, category: 'Footwear', sig: 314 }),
  makeProduct({ name: 'Kids Sneakers', description: 'Durable sneakers for kids.', price: 1499, category: 'Footwear', sig: 315 }),

  // Accessories
  makeProduct({ name: 'Leather Wallet', description: 'Slim wallet with card slots.', price: 899, category: 'Accessories', sig: 401 }),
  makeProduct({ name: 'Sunglasses', description: 'UV protection sunglasses with classic frame.', price: 1199, category: 'Accessories', sig: 402 }),
  makeProduct({ name: 'Analog Watch', description: 'Minimal analog watch for daily use.', price: 2499, category: 'Accessories', sig: 403 }),
  makeProduct({ name: 'Backpack', description: 'Spacious backpack for college and travel.', price: 1799, category: 'Accessories', sig: 404 }),
  makeProduct({ name: 'Laptop Bag', description: 'Padded bag for laptops up to 15.6\".', price: 1599, category: 'Accessories', sig: 405 }),
  makeProduct({ name: 'Cap (Baseball)', description: 'Comfort cap with adjustable strap.', price: 399, category: 'Accessories', sig: 406 }),
  makeProduct({ name: 'Belt (Leather)', description: 'Everyday belt with durable buckle.', price: 699, category: 'Accessories', sig: 407 }),
  makeProduct({ name: 'Earphones (Wired)', description: 'Wired earphones with clear vocals.', price: 499, category: 'Accessories', sig: 408 }),
  makeProduct({ name: 'Water Bottle 1L', description: 'Insulated bottle for hot/cold drinks.', price: 599, category: 'Accessories', sig: 409 }),
  makeProduct({ name: 'Travel Mug', description: 'Leak-resistant mug for commute.', price: 799, category: 'Accessories', sig: 410 }),
  makeProduct({ name: 'Keychain', description: 'Simple metal keychain.', price: 199, category: 'Accessories', sig: 411 }),
  makeProduct({ name: 'Handbag', description: 'Everyday handbag with compartments.', price: 2299, category: 'Accessories', sig: 412 }),
  makeProduct({ name: 'Perfume (EDP)', description: 'Long-lasting everyday fragrance.', price: 1499, category: 'Accessories', sig: 413 }),
  makeProduct({ name: 'Scarf', description: 'Soft scarf for layering.', price: 599, category: 'Accessories', sig: 414 }),
  makeProduct({ name: 'Wallet (Card Holder)', description: 'Compact card holder wallet.', price: 499, category: 'Accessories', sig: 415 }),

  // Home
  makeProduct({ name: 'Desk Lamp', description: 'Adjustable LED lamp for study.', price: 1299, category: 'Home', sig: 501 }),
  makeProduct({ name: 'Cushion Set', description: 'Soft cushions for sofa comfort.', price: 999, category: 'Home', sig: 502 }),
  makeProduct({ name: 'Bedsheet (Cotton)', description: 'Breathable cotton bedsheet.', price: 1199, category: 'Home', sig: 503 }),
  makeProduct({ name: 'Curtains', description: 'Light-filtering curtains for room.', price: 1499, category: 'Home', sig: 504 }),
  makeProduct({ name: 'Wall Clock', description: 'Minimal wall clock for living room.', price: 799, category: 'Home', sig: 505 }),
  makeProduct({ name: 'Cookware Pan', description: 'Non-stick pan for daily cooking.', price: 999, category: 'Home', sig: 506 }),
  makeProduct({ name: 'Knife Set', description: 'Stainless steel kitchen knife set.', price: 1299, category: 'Home', sig: 507 }),
  makeProduct({ name: 'Storage Box', description: 'Foldable storage box for wardrobe.', price: 499, category: 'Home', sig: 508 }),
  makeProduct({ name: 'Doormat', description: 'Anti-slip doormat for entrance.', price: 399, category: 'Home', sig: 509 }),
  makeProduct({ name: 'Indoor Plant Pot', description: 'Ceramic pot for indoor plants.', price: 699, category: 'Home', sig: 510 }),
  makeProduct({ name: 'Aroma Diffuser', description: 'Relaxing fragrance diffuser.', price: 1999, category: 'Home', sig: 511 }),
  makeProduct({ name: 'Bath Towel Set', description: 'Soft absorbent towel set.', price: 899, category: 'Home', sig: 512 }),
  makeProduct({ name: 'Laundry Basket', description: 'Lightweight laundry basket.', price: 599, category: 'Home', sig: 513 }),
  makeProduct({ name: 'Dining Placemats', description: 'Easy-clean placemats set.', price: 499, category: 'Home', sig: 514 }),
  makeProduct({ name: 'Table Vase', description: 'Modern vase for decor.', price: 999, category: 'Home', sig: 515 }),
];

function normalizeName(name) {
  return String(name || '').trim().toLowerCase();
}

function toSafeFilename(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

async function downloadToFile(url, outPath) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: {
      // Be a good citizen; Commons sometimes rate-limits anonymous traffic.
      'User-Agent': 'cognitive-load-ecommerce-demo/1.0 (local-seed-script)',
    },
  });
  if (!res.ok) {
    const retryAfter = res.headers.get('retry-after');
    const err = new Error(`HTTP ${res.status} for ${url}`);
    err.status = res.status;
    err.retryAfter = retryAfter ? Number(retryAfter) : undefined;
    throw err;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(outPath, buf);
}

async function ensureRealImagePool() {
  await fs.mkdir(REAL_IMG_DIR_ABS, { recursive: true });

  const categories = Object.keys(IMAGE_POOL);
  const needed = [];
  for (const c of categories) {
    for (const filename of IMAGE_POOL[c]) {
      const abs = path.join(REAL_IMG_DIR_ABS, filename);
      needed.push({ filename, abs });
    }
  }

  // Download only missing files (so it’s fast on next runs).
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let downloaded = 0;
  let skipped = 0;
  for (const item of needed) {
    try {
      await fs.access(item.abs);
      skipped++;
    } catch {
      const url = commonsFileUrl(item.filename);

      // Retry on rate-limit (429) with backoff.
      let attempt = 0;
      while (true) {
        try {
          await downloadToFile(url, item.abs);
          break;
        } catch (e) {
          attempt++;
          const status = e?.status;
          const isRateLimit = status === 429;
          if (!isRateLimit) throw e;

          // Respect Retry-After when provided (usually seconds).
          const ra = Number.isFinite(e?.retryAfter) ? e.retryAfter : undefined;
          // If Commons keeps rate-limiting, progressively wait longer than Retry-After.
          const waitMs = ra ? Math.min(10 * 60, Math.max(2, ra) * attempt) * 1000 : 1500 * attempt;

          console.log(`Rate limited by Commons. Waiting ${Math.round(waitMs / 1000)}s then retrying ${item.filename}…`);
          await sleep(waitMs);

          // Keep retrying longer for Commons, but avoid infinite loops.
          if (attempt >= 8) throw e;
        }
      }

      downloaded++;
      // Small delay to avoid hammering Commons.
      await sleep(300);
    }
  }

  console.log(`Real image pool ready. downloaded=${downloaded} already_present=${skipped}`);
}

async function backfillAllProductImagesToLocal() {
  // Ensure every product uses a category-specific local image.
  const all = await Product.find().select('_id category images').lean();
  let modified = 0;
  for (const p of all) {
    const current = typeof p.images?.[0] === 'string' ? p.images[0] : '';
    if (current.startsWith(REAL_IMG_BASE + '/')) continue;
    const img = pickLocalImage(p.category, Number(String(p._id).slice(-6), 16));
    if (!img.length) continue;
    await Product.updateOne({ _id: p._id }, { $set: { images: img } });
    modified++;
  }
  console.log(`Backfilled local images for ${modified} existing products`);
}

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Make sure the real photo pool exists locally before any products reference it.
    await ensureRealImagePool();

    const existingAdmin = await User.findOne({ email: 'admin@example.com' });
    if (!existingAdmin) {
      await User.create({
        name: 'Admin',
        email: 'admin@example.com',
        password: 'admin123',
        role: 'admin',
      });
      console.log('Admin user created: admin@example.com / admin123');
    } else {
      console.log('Admin user already exists');
    }

    // Ensure at least MIN_PER_CATEGORY products exist per category.
    // This avoids “same items” and ensures enough data for filtering/analytics.
    const categories = ['Clothing', 'Electronics', 'Footwear', 'Accessories', 'Home'];
    const existing = await Product.find({ category: { $in: categories } }).select('_id name category').lean();
    const existingByCategory = new Map();
    for (const c of categories) existingByCategory.set(c, new Set());
    for (const p of existing) existingByCategory.get(p.category)?.add(normalizeName(p.name));

    const toInsert = [];
    for (const c of categories) {
      const existingNames = existingByCategory.get(c) || new Set();
      const catalogForCategory = catalog.filter((p) => p.category === c);
      for (const p of catalogForCategory) {
        if (!existingNames.has(normalizeName(p.name))) toInsert.push(p);
      }
    }

    if (toInsert.length) {
      await Product.insertMany(toInsert, { ordered: false });
      console.log('Inserted new catalog products:', toInsert.length);
    } else {
      console.log('Catalog already present, no new products inserted');
    }

    // Top-up any category that is still below the minimum with extra items (safe defaults).
    for (const c of categories) {
      const count = await Product.countDocuments({ category: c });
      if (count >= MIN_PER_CATEGORY) continue;
      const needed = MIN_PER_CATEGORY - count;
      const extra = [];
      for (let i = 0; i < needed; i++) {
        const sig = 9000 + categories.indexOf(c) * 100 + i;
        extra.push(
          makeProduct({
            name: `${c} Item ${count + i + 1}`,
            description: `Extra seeded product for ${c} category (demo).`,
            price: 499 + (sig % 2500),
            category: c,
            keywords: c,
            sig,
          })
        );
      }
      await Product.insertMany(extra, { ordered: false });
      console.log(`Topped up ${c}: +${needed} (now >= ${MIN_PER_CATEGORY})`);
    }

    // Demo shopper user
    const existingUser = await User.findOne({ email: 'user@example.com' });
    let demoUser = existingUser;
    if (!existingUser) {
      demoUser = await User.create({
        name: 'Demo User',
        email: 'user@example.com',
        password: 'user123',
        role: 'user',
      });
      console.log('Demo user created: user@example.com / user123');
    } else {
      console.log('Demo user already exists');
    }

    // --- Seed demo analytics for A/B comparison ---
    const experimentId = 'ui_layout_ab_v1';

    // Create 4 sessions for each variant A and B
    const sessions = [];
    for (const variant of ['A', 'B']) {
      for (let i = 0; i < 4; i++) {
        const sid = `demo_sess_${variant}_${i + 1}`;
        const s = await Session.findOneAndUpdate(
          { sessionId: sid },
          {
            sessionId: sid,
            user: demoUser._id,
            experiment: { experimentId, variant },
            startedAt: new Date(),
            lastSeenAt: new Date(),
          },
          { upsert: true, new: true }
        );
        sessions.push(s);
      }
    }

    // Use first few products for analytics references
    const products = await Product.find().limit(3).lean();
    const productId = products[0]?._id;

    const events = [];
    const tlxDocs = [];

    for (const s of sessions) {
      const baseSlow = s.experiment.variant === 'A';

      // Task: add_to_cart
      const addDuration = baseSlow ? 14000 + Math.random() * 4000 : 8000 + Math.random() * 2000; // ms
      events.push(
        {
          sessionId: s.sessionId,
          userId: demoUser._id,
          taskId: 'add_to_cart',
          eventType: 'task_start',
          page: '/products',
          payload: { taskName: 'Add to cart', productId },
        },
        {
          sessionId: s.sessionId,
          userId: demoUser._id,
          taskId: 'add_to_cart',
          eventType: 'task_complete',
          page: '/products',
          payload: { taskName: 'Add to cart', duration: Math.round(addDuration) },
        }
      );

      // Task: checkout
      const checkoutDuration = baseSlow ? 42000 + Math.random() * 6000 : 26000 + Math.random() * 4000;
      events.push(
        {
          sessionId: s.sessionId,
          userId: demoUser._id,
          taskId: 'checkout',
          eventType: 'task_start',
          page: '/checkout',
          payload: { taskName: 'Checkout' },
        },
        {
          sessionId: s.sessionId,
          userId: demoUser._id,
          taskId: 'checkout',
          eventType: 'task_complete',
          page: '/checkout',
          payload: { taskName: 'Checkout', duration: Math.round(checkoutDuration) },
        }
      );

      // A few clicks and errors (more for variant A to simulate higher load)
      const clickCount = baseSlow ? 10 : 6;
      const errorCount = baseSlow ? 3 : 1;
      for (let i = 0; i < clickCount; i++) {
        events.push({
          sessionId: s.sessionId,
          userId: demoUser._id,
          taskId: 'checkout',
          eventType: 'click',
          page: '/checkout',
          payload: { target: 'form_field' },
        });
      }
      for (let i = 0; i < errorCount; i++) {
        events.push({
          sessionId: s.sessionId,
          userId: demoUser._id,
          taskId: 'checkout',
          eventType: 'form_error',
          page: '/checkout',
          payload: { field: 'postalCode', message: 'Required' },
        });
      }

      // TLX: higher scores for A, lower for B
      const tlxBase = baseSlow ? 70 : 45;
      tlxDocs.push(
        {
          sessionId: s.sessionId,
          userId: demoUser._id,
          taskId: 'add_to_cart',
          taskName: 'Add to cart',
          mentalDemand: tlxBase + (baseSlow ? 5 : -5),
          physicalDemand: 20,
          temporalDemand: tlxBase - 5,
          performance: baseSlow ? 60 : 80,
          effort: tlxBase,
          frustration: tlxBase + (baseSlow ? 10 : -10),
        },
        {
          sessionId: s.sessionId,
          userId: demoUser._id,
          taskId: 'checkout',
          taskName: 'Checkout',
          mentalDemand: tlxBase + 10,
          physicalDemand: 30,
          temporalDemand: tlxBase,
          performance: baseSlow ? 55 : 85,
          effort: tlxBase + 5,
          frustration: tlxBase + (baseSlow ? 15 : -5),
        }
      );
    }

    if (events.length) {
      await AnalyticsEvent.insertMany(events, { ordered: false });
      console.log('Demo analytics events inserted:', events.length);
    }
    if (tlxDocs.length) {
      await TLXResponse.insertMany(tlxDocs, { ordered: false });
      console.log('Demo TLX responses inserted:', tlxDocs.length);
    }

    // Ensure all existing products use local category-specific images.
    await backfillAllProductImagesToLocal();

    // Compute CLI for all seeded data (both variants)
    await computeAndStoreCognitiveLoadScores({});
    console.log('Computed Cognitive Load Index for demo data');

    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
