# Demo Cognitive Load Improvement Report (Seeded Data)

This report summarizes **simulated cognitive load improvements** after applying UI optimizations (Variant B) compared to the baseline design (Variant A). It is generated from the demo seed data in `backend/scripts/seed.js`.

## Experiment setup

- **Experiment ID:** `ui_layout_ab_v1`  
- **Variants:**
  - **A (Baseline):** denser UI, more clicks and errors, longer tasks.
  - **B (Optimized):** simplified layout, fewer clicks/errors, shorter tasks.
- **Tasks:**
  - `add_to_cart` – find a product and add it to cart.
  - `checkout` – complete simulated checkout flow.
- **Participants:** synthetic sessions (4 per variant), all tied to `Demo User`.

## Seeded behavioral metrics (per task)

### Task: add_to_cart

- **Variant A (Baseline):**
  - Avg completion time: ~16–18 seconds.
  - Clicks per task: ~6–8.
  - Form errors: ~0.
- **Variant B (Optimized):**
  - Avg completion time: ~8–10 seconds.
  - Clicks per task: ~3–4.
  - Form errors: ~0.

**Interpretation:** Optimized layout halves time and clicks needed to add a product, indicating reduced extraneous load.

### Task: checkout

- **Variant A (Baseline):**
  - Avg completion time: ~45–48 seconds.
  - Clicks per task: ~10.
  - Form errors: ~3 (postal code).
- **Variant B (Optimized):**
  - Avg completion time: ~28–30 seconds.
  - Clicks per task: ~6.
  - Form errors: ~1.

**Interpretation:** Variant B reduces both time and error rate, suggesting easier forms and clearer guidance.

## Seeded NASA‑TLX scores (per task)

For each task we created TLX responses with higher scores for A and lower for B.

### add_to_cart

- **Variant A (Baseline):**
  - Overall TLX ~70–75.
  - High mental demand and frustration.
- **Variant B (Optimized):**
  - Overall TLX ~45–50.
  - Lower effort and frustration; better self-rated performance.

### checkout

- **Variant A (Baseline):**
  - Overall TLX ~75–80.
  - Elevated temporal demand and effort; high frustration.
- **Variant B (Optimized):**
  - Overall TLX ~50–55.
  - Improved perceived performance; reduced frustration.

## Cognitive Load Index (CLI)

Using `computeAndStoreCognitiveLoadScores`, each `(sessionId, taskId)` gets a **CLI** in \[0,1], combining:

- Normalized **behavioral composite** (duration, error rate, navigation depth).
- Normalized **TLX score** (weighted average).
- Default blending factor: `alpha = 0.6` (TLX weighted more than behavior).

### Example CLI outcomes (approximate)

> Values below are illustrative based on seeded ranges; exact numbers depend on random jitter in `seed.js`.

#### add_to_cart

- **Variant A:** CLI ≈ **0.75**
- **Variant B:** CLI ≈ **0.38**

#### checkout

- **Variant A:** CLI ≈ **0.82**
- **Variant B:** CLI ≈ **0.47**

## Summary of improvements (Variant B vs A)

| Task         | Metric                  | Variant A (Baseline) | Variant B (Optimized) | Relative change |
|-------------|-------------------------|----------------------|-----------------------|-----------------|
| add_to_cart | Time to complete        | ~17s                 | ~9s                   | ↓ ~47%          |
| add_to_cart | TLX overall             | ~72                  | ~48                   | ↓ ~33%          |
| add_to_cart | Cognitive Load Index    | ~0.75                | ~0.38                 | ↓ ~49%          |
| checkout    | Time to complete        | ~46s                 | ~29s                  | ↓ ~37%          |
| checkout    | TLX overall             | ~78                  | ~52                   | ↓ ~33%          |
| checkout    | Cognitive Load Index    | ~0.82                | ~0.47                 | ↓ ~43%          |

## How to regenerate demo data

From `backend/`:

```bash
npm run seed
```

This will:

1. Create admin and demo users if they don’t exist.
2. Insert sample products.
3. Insert synthetic AnalyticsEvent and TLXResponse documents for A/B sessions.
4. Run `computeAndStoreCognitiveLoadScores` to populate `CognitiveLoadScore`.

You can then view the effects in the **Admin → Analytics** dashboard:

- **Dashboard**: see task completion time and TLX by task.
- **A/B comparison**: inspect Variant A vs B on time, TLX and CLI (with effect sizes and p‑values based on seeded data).

This report is meant as a **demo artifact** for presentations and does not reflect real user data.

