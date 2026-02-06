# Project Blueprint: Cognitive Load Measurement & Reduction in E-Commerce

**Document Type:** Full Project Plan & System Architecture  
**Purpose:** Final-year project submission and demo — prototype e-commerce site for measuring, analyzing, and reducing cognitive load in online shopping  
**Scope:** Design and planning only (no implementation code)

---

## Table of Contents

1. [Project Foundation](#1-project-foundation)
2. [Cognitive Load Theory in Online Shopping](#2-cognitive-load-theory-in-online-shopping)
3. [Website Structure (Prototype Store)](#3-website-structure-prototype-store)
4. [Cognitive Load Measurement System](#4-cognitive-load-measurement-system)
5. [Data Flow & Analytics](#5-data-flow--analytics)
6. [Cognitive Load Reduction Features](#6-cognitive-load-reduction-features)
7. [Experimental Design](#7-experimental-design)
8. [Accessibility & Ethics](#8-accessibility--ethics)
9. [Final Outputs](#9-final-outputs)

---

# 1. PROJECT FOUNDATION

## 1.1 Problem Statement

Online shoppers face high cognitive load when they must simultaneously: browse large catalogs, apply filters, compare products, read reviews, manage cart and checkout, and make purchase decisions. This mental effort can lead to:

- **Abandoned carts** and lower conversion
- **Decision fatigue** and choice overload
- **Frustration** and reduced trust
- **Accessibility barriers** for users with cognitive or attention limitations

There is a lack of **integrated, measurable** approaches that (a) quantify cognitive load during real e-commerce tasks, (b) link UI complexity to load, and (c) use that data to drive design improvements. This project aims to fill that gap with a prototype store that **measures** load, **analyzes** it, and **reduces** it through evidence-based UI and feature design.

## 1.2 Research Goals

| Goal | Description |
|------|-------------|
| **G1** | Design and specify a prototype e-commerce platform (user + admin) that supports realistic shopping tasks. |
| **G2** | Implement a multi-method cognitive load measurement system (subjective, behavioral, and optional eye-tracking). |
| **G3** | Define data pipelines and analytics to compute cognitive load scores and surface insights to administrators. |
| **G4** | Specify UI and feature interventions (e.g., simplified layouts, smart filters, progressive disclosure) to reduce load. |
| **G5** | Define an experimental framework (e.g., A/B tests, task scenarios) to evaluate load before and after interventions. |
| **G6** | Ensure accessibility, consent, privacy, and ethical handling of user and research data. |

## 1.3 Hypotheses (UI Complexity and Cognitive Load)

- **H1:** Higher UI complexity (more options, denser layouts, deeper navigation) will correlate with higher subjective cognitive load (NASA-TLX) and worse task performance.
- **H2:** Reducing choice overload (e.g., via personalized recommendations and smart filters) will lower extraneous load and improve completion time and satisfaction.
- **H3:** Progressive disclosure (showing only relevant information per step) will reduce intrinsic load during checkout and form-filling.
- **H4:** Clear visual hierarchy and consistent navigation will reduce extraneous load (fewer misclicks, less backtracking).
- **H5:** Behavioral metrics (time on task, clicks, errors) will correlate with subjective load scores, validating their use as proxy measures.

## 1.4 Success Metrics

| Category | Metric | Target / Interpretation |
|----------|--------|-------------------------|
| **Subjective** | NASA-TLX overall and subscale scores | Lower post-intervention; benchmark against baseline design. |
| **Performance** | Task completion rate | ≥ 90% for core tasks (find product, add to cart, checkout). |
| **Efficiency** | Time on task (per scenario) | Reduction of 15–25% after load-reduction interventions. |
| **Interaction** | Clicks to completion, misclick rate | Fewer clicks and lower misclick rate in simplified condition. |
| **Conversion** | Checkout completion rate | Higher in low-load design variant. |
| **Satisfaction** | Post-task satisfaction / SUS | Higher scores in intervention condition. |

---

# 2. COGNITIVE LOAD THEORY IN ONLINE SHOPPING

Cognitive Load Theory (CLT) distinguishes three types of load. Below is how each manifests in the prototype store context.

## 2.1 Intrinsic Load

**Definition:** Mental effort required by the inherent difficulty of the task and the number of elements that must be processed in working memory.

**In online shopping:**

- **Product comparison:** Evaluating multiple attributes (price, size, reviews, specs) across several products.
- **Checkout:** Entering address, payment, and understanding shipping/return policies.
- **Search and filter:** Understanding filter logic (e.g., size + color + brand) and their combined effect.

**Design implication:** Keep essential decisions per step limited; use progressive disclosure so users are not overwhelmed by all information at once.

## 2.2 Extraneous Load

**Definition:** Mental effort caused by poor presentation and unnecessary complexity—not needed for learning or task completion.

**In online shopping:**

- **Cluttered layouts:** Too many banners, pop-ups, and competing CTAs.
- **Unclear navigation:** Deep hierarchies, inconsistent labels, hidden filters.
- **Redundant or noisy information:** Repetitive text, low signal-to-noise in reviews.
- **Poor feedback:** Unclear success/error states, ambiguous button labels.

**Design implication:** Simplify layout, enforce clear visual hierarchy, reduce visual noise, and provide consistent feedback.

## 2.3 Germane Load

**Definition:** Mental effort devoted to building useful schemas (understanding, strategies) that support learning and decision-making.

**In online shopping:**

- **Building a mental model** of the site (where categories, cart, account live).
- **Understanding product categories** and filters.
- **Learning from reviews** to form a purchase decision.

**Design implication:** Support germane load through consistent patterns, clear categories, and tools (e.g., comparison tables, summarized reviews) that help users structure their thinking rather than adding extraneous load.

---

# 3. WEBSITE STRUCTURE (PROTOTYPE STORE)

The prototype mirrors a simplified Myntra/Flipkart-style fashion/lifestyle e-commerce store: categories, search, product listing, detail, cart, and checkout.

## 3.1 User Side

### 3.1.1 Authentication

- **Registration:** Email, password, optional name/phone. Clear validation messages; optional “show password.” No unnecessary fields.
- **Login:** Email + password; “Forgot password” flow; optional “Remember me.”
- **Security:** Passwords hashed; sessions token-based; HTTPS. No storage of plain-text passwords.
- **Consent:** At registration/login, explicit consent for analytics and cognitive load tracking (separate from essential account creation).

### 3.1.2 Homepage

- **Header:** Logo, global search bar, category dropdown, cart icon (with count), account menu.
- **Search:** Prominent search with autocomplete and recent/popular suggestions.
- **Categories:** Main categories (e.g., Men, Women, Kids, Electronics, Home) with subcategories on hover/click.
- **Featured products:** Carousel or grid of featured/promotional products (limited set to avoid overload).
- **Quick links:** Deals, new arrivals, bestsellers—each leading to a filtered listing.

### 3.1.3 Product Listing

- **Source:** Reached via category, search, or featured links.
- **Layout:** Grid of product cards (image, title, price, rating, optional “Add to cart”).
- **Filters:** Sidebar or collapsible panel: category, price range, brand, size, color, rating. Apply/clear actions.
- **Sorting:** Relevance, price low–high, price high–low, newest, rating.
- **Pagination or infinite scroll:** Defined strategy (e.g., “Load more” or page numbers) for consistent measurement.
- **Instrumentation:** All filter changes, sort changes, and product clicks logged with timestamps and session ID for behavioral metrics.

### 3.1.4 Product Detail Page (PDP)

- **Media:** Main image with thumbnails or gallery; zoom optional.
- **Info:** Title, price, discount, size/variant selector, quantity, “Add to cart” / “Buy now.”
- **Description:** Collapsible or tabbed (e.g., Description, Specifications, Shipping & returns).
- **Reviews:** Summary (average rating, count), filters (e.g., rating), list of reviews with pagination.
- **Instrumentation:** Time on page, scroll depth, clicks on variants/reviews/CTA, and (if applicable) eye-tracking events.

### 3.1.5 Shopping Cart

- **List:** Each item with image, title, variant, price, quantity editor, remove.
- **Summary:** Subtotal, shipping (if applicable), total.
- **Saved for later:** Optional “Move to saved” to reduce perceived loss and support return visits.
- **CTA:** “Proceed to checkout.”
- **Instrumentation:** Cart opens, edits, and proceed-to-checkout logged.

### 3.1.6 Checkout Flow

- **Steps (linear):** (1) Shipping address, (2) Payment method, (3) Review order, (4) Place order.
- **Address:** Form (name, phone, address line(s), city, state, PIN). Optional save for future. Validation with clear error messages.
- **Payment:** Simulated only: select “Card” / “UPI” / “COD,” enter dummy details (e.g., card number, expiry). No real payment gateway.
- **Review:** Order summary, selected address, payment method; “Place order” button.
- **Confirmation:** Order ID, summary, “Continue shopping” and “View orders” links.
- **Instrumentation:** Step duration, field focus/blur, errors, back/forward navigation, and completion.

### 3.1.7 Order Confirmation & History

- **Confirmation page:** As above.
- **Order history:** List of orders (from “Account” or “Orders”) with status (e.g., Confirmed, Shipped, Delivered) and basic details—no real fulfillment required.

## 3.2 Admin Side

### 3.2.1 Authentication & Role

- Separate admin login; role-based access (e.g., admin only for analytics and product/order management).

### 3.2.2 Product Management Dashboard

- **CRUD:** Create, read, update, delete products (name, description, price, category, images, variants, stock).
- **Bulk actions:** Bulk upload (e.g., CSV), bulk category/price update.
- **Categories:** Manage category tree and attributes (e.g., size, color) used in filters.

### 3.2.3 Order Tracking

- **List:** All orders with status, customer (anonymized if needed), items, value.
- **Status updates:** Change status (e.g., Confirmed → Shipped → Delivered) for demo purposes.

### 3.2.4 Cognitive Load Analytics Dashboard

- **Overview:** Aggregate cognitive load scores (subjective and/or composite), key behavioral metrics (time on task, clicks, errors), and trends over time.
- **Task-level view:** Metrics and scores per defined task (e.g., “Find and add product,” “Checkout”).
- **Segment view:** By cohort (e.g., A/B variant), device, or user segment.
- **Visualizations:** Charts (time series, distributions), heatmaps (if eye-tracking), and tables for raw metrics.
- **Export:** Export of aggregated/anonymized data for research reports.

---

# 4. COGNITIVE LOAD MEASUREMENT SYSTEM

## 4.1 Subjective Measurement: NASA-TLX

### 4.1.1 Application

- **When:** After each defined task (or after a block of tasks), present a short NASA-TLX survey.
- **Dimensions:** Mental Demand, Physical Demand, Temporal Demand, Performance, Effort, Frustration (six subscales).
- **Scale:** 0–100 or 1–20 per dimension; consistent scale across the study.
- **Variant:** Full NASA-TLX (all six) or Raw TLX (no pairwise comparisons) for faster completion and lower burden.

### 4.1.2 Task-Wise Scoring

- Each experimental task has an associated TLX instance (e.g., Task 1: “Find a blue shirt under ₹500” → TLX_1; Task 2: “Checkout with a new address” → TLX_2).
- Store: `session_id`, `task_id`, `timestamp`, and six dimension scores.
- **Overall task load:** Mean of six dimensions (or weighted if using pairwise weights).

### 4.1.3 Interpretation

- **Per task:** Mean and standard deviation of overall TLX (and per dimension) across participants.
- **Comparison:** Compare TLX across conditions (e.g., baseline UI vs. simplified UI) using appropriate statistical tests (e.g., t-test, ANOVA).
- **Benchmarks:** Document “high” vs. “low” load thresholds (e.g., based on literature or sample percentiles) for admin dashboard and reporting.

## 4.2 Objective Behavioral Metrics

Collected automatically from the front end and/or backend events.

| Metric | Definition | Use in cognitive load |
|--------|------------|------------------------|
| **Time on task** | Time from task start to task success (or abandon) | Longer time often indicates higher load or confusion. |
| **Clicks to completion** | Total clicks until task goal | More clicks may indicate navigation difficulty (extraneous load). |
| **Misclicks** | Clicks that do not lead toward goal (e.g., wrong filter, back immediately) | Proxy for confusion or poor affordances. |
| **Navigation depth** | Number of page transitions or hierarchy levels visited | Deeper paths may indicate findability issues. |
| **Scroll behavior** | Scroll depth (%), scroll reversals, scroll speed | Indicates engagement and search difficulty. |
| **Form errors** | Validation errors, retries, field focus/blur patterns | High errors indicate intrinsic/extraneous load in forms. |
| **Back/forward use** | Back button or in-app “back” usage | May indicate wrong path or uncertainty. |
| **Filter/sort changes** | Number of filter or sort changes before selection | Choice overload or unclear filters. |

**Storage:** Each event type has a schema (e.g., `event_type`, `session_id`, `task_id`, `timestamp`, `payload`). Tasks are defined by start/end markers (e.g., task start link clicked, task end = add to cart or order placed).

## 4.3 Eye-Tracking Integration (Web-Based)

### 4.3.1 Approach

- Use **web-based eye-tracking** (e.g., WebGazer.js, or similar library) that estimates gaze from webcam. No lab hardware required; accuracy is lower but suitable for prototype research.
- **Consent:** Explicit consent and clear explanation that webcam may be used for gaze estimation.

### 4.3.2 Data Collected

- **Fixations:** Gaze points held for a minimum duration (e.g., 100–200 ms) with (x, y) and timestamp, optionally element ID.
- **Saccades:** Quick movements between fixations; derived from fixation sequence.
- **Heatmaps:** Aggregated fixation density over regions or full page (by task or page type).
- **Confusion indicators:** Long fixations on non-interactive areas, many short fixations without progression, or repeated cycles over same elements (e.g., back-and-forth between two filters).

### 4.3.3 Analysis

- Heatmaps per page type or task (e.g., product listing, PDP, checkout).
- Fixation count and duration per region of interest (ROI): header, filters, product grid, CTA.
- Confusion metrics: e.g., ratio of fixations on “confusing” ROIs (defined by researcher) or high variance in scanpath.

### 4.3.4 Privacy

- Process and store only derived metrics (e.g., heatmap aggregates, counts per ROI) or anonymized coordinates; do not store raw video.

## 4.4 Optional Physiological Signals (Conceptual)

- **EEG:** Lab-only; not in scope for web prototype. Conceptually, higher alpha/theta in certain bands could indicate mental load or disengagement.
- **Stress indicators:** Heart rate variability (HRV) or skin conductance via wearable or webcam (conceptual). Could be noted in “future work” as an extension for lab studies.
- **Documentation:** In blueprint and ethics section, state that physiological data is out of scope for the current prototype but can be integrated in future lab-based studies with proper ethics approval.

---

# 5. DATA FLOW & ANALYTICS

## 5.1 What Data Is Collected at Each Step

| Step / Location | Data collected |
|-----------------|----------------|
| **Registration / Login** | Timestamp, success/failure, consent flags (account, analytics, eye-tracking). No passwords. |
| **Homepage** | Page view, time on page, clicks (search, categories, featured), scroll depth. |
| **Search** | Query, suggestions shown/clicked, result click, time to first click. |
| **Product listing** | Page view, filters applied, sort applied, product clicks, scroll depth, time on page. |
| **Product detail** | Page view, time on page, variant changes, add-to-cart, scroll depth, review section interaction. |
| **Cart** | Open, item add/remove/quantity change, proceed to checkout. |
| **Checkout** | Step entry/exit timestamps, field focus/blur, validation errors, step completion, order placed. |
| **Post-task** | NASA-TLX responses (task_id, six dimensions). |
| **Eye-tracking** | Fixations/saccades or aggregated heatmaps and ROI counts (if enabled). |

## 5.2 How Data Is Stored

- **Transactional data:** Users, products, orders, addresses in relational tables (normalized schema).
- **Events:** Event store or tables with columns such as `event_id`, `session_id`, `user_id` (or anonymous_id), `event_type`, `task_id`, `timestamp`, `page`, `payload` (JSON).
- **TLX:** Table `tlx_responses` with `session_id`, `user_id`, `task_id`, `timestamp`, and six dimension columns.
- **Eye-tracking:** Table or blob store for aggregated data (e.g., heatmap per page/task, ROI counts); raw coordinates optional and anonymized if stored.
- **Retention:** Define retention policy (e.g., 12 months for research); anonymize or delete after.

## 5.3 How Data Is Analyzed

- **ETL/aggregation:** Scheduled jobs or on-demand aggregation by `task_id`, `session_id`, `condition` (A/B), and time window.
- **Behavioral metrics:** Per task and session: time on task, click count, error count, navigation depth, etc., computed from event stream.
- **Subjective scores:** Per task and condition: mean TLX overall and per dimension; standard deviation; sample size.
- **Correlation:** Correlate behavioral metrics with TLX (e.g., time on task vs. overall TLX) to validate behavioral proxies.
- **Statistical tests:** Compare conditions (e.g., baseline vs. simplified) on TLX and behavioral metrics (t-test, Mann–Whitney, or ANOVA with post-hoc as appropriate).

## 5.4 How Cognitive Load Scores Are Generated

- **Subjective score:** Mean of six NASA-TLX dimensions (or weighted mean if weights are used) per task and participant; then aggregate (mean, median) per condition.
- **Behavioral composite (optional):** Normalize each behavioral metric (e.g., time on task, clicks, errors) to 0–100 scale using sample min–max or percentiles; then average or use a weighted sum to get a “behavioral load” score. Weights can be derived from correlation with TLX.
- **Unified indicator:** Combine subjective and behavioral (e.g., average of z-scores) for a single “cognitive load index” per task/condition for dashboard and reporting.

## 5.5 How Insights Are Displayed to Admin

- **Dashboard panels:**  
  - Overall cognitive load (subjective and/or composite) over time and by condition.  
  - Task-level breakdown: table or bar chart of load per task.  
  - Behavioral metrics: time on task, clicks, errors per task and condition.  
- **Comparisons:** Side-by-side or overlay of Condition A vs. B (e.g., baseline vs. simplified).  
- **Segment filters:** By date range, experiment, device type (if captured).  
- **Heatmaps:** Link or embed heatmap images per page/task (from eye-tracking pipeline).  
- **Export:** CSV/Excel of aggregated metrics and anonymized data for reports and thesis.

---

# 6. COGNITIVE LOAD REDUCTION FEATURES

## 6.1 AI-Based Personalized Recommendations

- **Goal:** Reduce choice overload by surfacing a smaller, relevant set.
- **Mechanism:** Use simple rules or collaborative filtering (e.g., “users who viewed X also viewed Y”; “based on your recent views”). No need for complex ML in prototype.
- **Placement:** “Recommended for you” on homepage and PDP; “Complete the look” on PDP.
- **Measurement:** Compare TLX and time-to-decision in “with recommendations” vs. “all products” conditions.

## 6.2 Simplified UI Layouts

- **Fewer options above the fold:** Limit primary CTAs and categories; use progressive disclosure (e.g., “More categories”).
- **Whitespace and grouping:** Clear spacing, card-based product blocks, consistent alignment.
- **Reduced visual noise:** Fewer banners and pop-ups; single primary CTA per block (e.g., “Add to cart” prominent).

## 6.3 Progressive Disclosure

- **PDP:** Description, specs, and shipping in tabs or collapsible sections so only one block is open at a time.
- **Checkout:** One step per screen (address → payment → review); no long single-page form.
- **Filters:** Optional “Advanced filters” or second level revealed on demand.

## 6.4 Smart Filters

- **Default relevance:** Pre-select “Relevance” sort and minimal filters so the first view is meaningful.
- **Smart suggestions:** “Most bought in this category,” “Often bought together.”
- **Filter summary:** Show active filters as chips with clear “Remove” to reduce working memory load.

## 6.5 Clear Visual Hierarchy

- **Typography:** Distinct levels (e.g., H1 for page title, H2 for sections, body for description).
- **Color and contrast:** One primary action color; sufficient contrast (WCAG AA).
- **Focal points:** One main focal area per section (e.g., product image and CTA on PDP).

## 6.6 Additional Ideas

- **Saved cart / wishlist:** Reduces loss aversion and decision pressure.
- **Comparison (2–3 products):** Structured comparison table to support germane load.
- **Review summary:** Sentiment or key phrases extracted from reviews to reduce reading load (conceptual or simple keyword-based for prototype).

---

# 7. EXPERIMENTAL DESIGN

## 7.1 A/B Testing of UI Designs

- **Variants:**  
  - **Control (A):** Baseline UI (e.g., full filters, dense layout, single-page checkout or more steps).  
  - **Treatment (B):** Load-reduction UI (simplified layout, progressive disclosure, smart filters, recommendations).
- **Assignment:** Random assignment of user/session to A or B at first visit; consistent for the session.
- **Sample size:** Compute from expected effect size and power (e.g., 80% power, α = 0.05); document in report.
- **Metrics:** Primary: NASA-TLX (overall); secondary: time on task, clicks, errors, completion rate, satisfaction.

## 7.2 User Task Scenarios

Define 3–5 repeatable tasks that map to real shopping goals:

| Task ID | Scenario | Success criterion |
|---------|----------|--------------------|
| T1 | Find a [category] product under [price] and add to cart | Product added to cart matching constraints |
| T2 | Compare two products and add one to cart | One of the two added |
| T3 | Add a new shipping address and complete checkout | Order confirmation shown |
| T4 | Find a product using search and filters only | Product page opened from search + filters |
| T5 | Find and read reviews of a product, then add to cart | Add to cart after viewing reviews |

Each task has a clear start (e.g., “Start Task 1” or landing on a specific page) and end (e.g., add to cart, order placed). TLX is shown after each task.

## 7.3 Measurement Comparison Methods

- **Within-subject:** Same users do all tasks in both conditions (order counterbalanced) to control for individual differences.
- **Between-subject:** Different users in A vs. B; larger sample, no order effect.
- **Comparison:** Mean TLX (and 95% CI), mean time on task, mean clicks, completion rate—by condition. Use t-test or non-parametric equivalent; report effect size (e.g., Cohen’s d). For multiple tasks, consider repeated-measures ANOVA or mixed model with task and condition as factors.

## 7.4 Pre vs. Post Improvement Evaluation

- **Baseline phase:** Run experiment with control UI (A); collect TLX and behavioral metrics for all tasks.
- **Intervention phase:** Deploy treatment UI (B); collect same metrics.
- **Analysis:** Compare baseline vs. intervention (or A vs. B in concurrent A/B). Report change in TLX, time on task, clicks, errors, and completion rate; statistical significance and practical significance (e.g., % improvement).

---

# 8. ACCESSIBILITY & ETHICS

## 8.1 Accessibility Features

- **ARIA:** Landmarks (banner, main, navigation, complementary), labels for icons (e.g., cart, search), live regions for dynamic messages (e.g., “Added to cart”), and correct roles for buttons/links and custom controls.
- **Keyboard navigation:** Full operability via Tab, Enter, Space, Escape; visible focus indicator; no trap focus except in modals (with Escape to close).
- **Contrast:** Text and UI components meet WCAG 2.1 AA (e.g., 4.5:1 for normal text, 3:1 for large text and UI).
- **Text:** Resizable text; no information by color alone.
- **Forms:** Labels, error messages linked to inputs, and logical tab order.

## 8.2 Consent System for Tracking

- **Layers:**  
  - **Essential:** Necessary for account and checkout (no consent required beyond terms).  
  - **Analytics & cognitive load:** Optional; clear “I agree to help improve the site by sharing my interaction data and answering short surveys.”  
  - **Eye-tracking:** Separate opt-in: “We may use your camera to estimate where you look on the screen (optional).”
- **UI:** Checkboxes or toggles at registration and in account/settings; consent stored with timestamp and version of consent text.
- **Withdrawal:** Option to withdraw consent; after withdrawal, no new analytics/eye-tracking collection; existing data handled per privacy policy (anonymize or delete).

## 8.3 Privacy & Anonymization

- **Minimal collection:** Only data needed for research and product/order management.
- **Anonymization for research:** Export and analysis use anonymized or pseudonymized IDs; no export of direct identifiers (email, name) in analytics datasets.
- **Aggregation:** Dashboard shows aggregates; no individual identification in default admin view.
- **Retention:** Fixed retention period; auto-delete or anonymize raw events after that period.

## 8.4 Ethical Research Handling

- **Ethics approval:** Obtain institutional ethics approval before user studies; document in report.
- **Information sheet & consent:** Participants receive information sheet (goals, procedures, risks, benefits, withdrawal, contact) and give explicit consent before any task or tracking.
- **Vulnerable users:** If recruiting minors or vulnerable groups, additional safeguards and parental/guardian consent as required.
- **Data handling:** Secure storage; access limited to research team; no sharing with third parties except in anonymized form for thesis/publication.
- **Debrief:** Optional short debrief after the session (e.g., “This study was about cognitive load in shopping; your data will be anonymized and used only for research.”).

---

# 9. FINAL OUTPUTS

## 9.1 System Architecture Explanation

- **Front end:** Responsive web app (e.g., SPA or server-rendered pages) for user store and admin dashboard. Sends events to backend or analytics endpoint.
- **Back end:** REST or GraphQL API for auth, products, cart, orders, and admin CRUD. Service layer for business logic; separate module for analytics ingestion and aggregation.
- **Data store:** Relational DB for users, products, orders, and consent; event store or analytics DB for events and TLX.
- **Analytics pipeline:** Event ingestion → validation → aggregation (by task, session, condition) → storage of metrics and scores → served to admin dashboard and export.
- **Optional:** Queue (e.g., for events) to decouple ingestion from processing; cache for dashboard reads.

## 9.2 Module Breakdown

| Module | Responsibility |
|--------|----------------|
| **Auth** | Registration, login, sessions, consent flags. |
| **Catalog** | Categories, products, search, filters, sorting. |
| **Cart & checkout** | Cart CRUD, checkout steps, order creation. |
| **User account** | Profile, addresses, order history. |
| **Admin – Products** | Product and category CRUD. |
| **Admin – Orders** | Order list and status updates. |
| **Admin – Analytics** | Cognitive load dashboard, metrics, heatmaps, export. |
| **Instrumentation** | Client-side event capture and sending; optional eye-tracking script. |
| **Measurement** | NASA-TLX presentation and storage; task start/end markers. |
| **Analytics pipeline** | Event processing, aggregation, score computation. |

## 9.3 User Journey Flows

- **Journey 1 – Guest browse → Register → Add to cart → Checkout:** Home → Listing → PDP → Add to cart → Cart → “Proceed” → prompted to login/register → Login/Register → Checkout steps → Confirmation.
- **Journey 2 – Logged-in search and buy:** Login → Home → Search → Listing (filters/sort) → PDP → Add to cart → Cart → Checkout → Confirmation.
- **Journey 3 – Task-based (research):** Consent → Task instruction → Start task → Execute (e.g., find product, checkout) → End task → NASA-TLX → Next task or thank-you.

## 9.4 Cognitive Load Evaluation Framework

- **Inputs:** Task definitions, event stream, TLX responses, optional eye-tracking aggregates.
- **Processing:** Compute per-task behavioral metrics; compute subjective score (mean TLX); optionally composite score; aggregate by condition and segment.
- **Outputs:** Task-level and condition-level load scores; correlation matrix (behavioral vs. TLX); statistical comparison (A vs. B; baseline vs. post).
- **Reporting:** Tables and figures (TLX by task/condition; time on task; completion rate; optional heatmaps); short interpretation (which tasks/conditions had higher load and why).

## 9.5 Admin Analytics Description

- **Screens:**  
  - Overview: KPIs (avg load, completion rate, avg time on task) and trend.  
  - Tasks: Table/chart of load and metrics per task.  
  - Experiments: Compare A vs. B on TLX and behavior.  
  - Heatmaps: List of heatmap images by page/task.  
  - Export: Date range, format (CSV/Excel), and consent-based filters.  
- **Access control:** Admin role only; audit log for exports and sensitive actions.

## 9.6 Research Report Structure

1. **Abstract**  
2. **Introduction** (problem, objectives, scope)  
3. **Literature review** (cognitive load, e-commerce UX, measurement methods)  
4. **Theoretical framework** (CLT and application to shopping)  
5. **System design** (architecture, modules, user/admin flows)  
6. **Measurement system** (NASA-TLX, behavioral, eye-tracking, scoring)  
7. **Interventions** (simplified UI, recommendations, progressive disclosure, etc.)  
8. **Method** (participants, task scenarios, A/B design, procedure)  
9. **Results** (descriptive stats, TLX and behavioral by condition, correlations, tests)  
10. **Discussion** (interpretation, limitations, alignment with CLT)  
11. **Conclusion and future work**  
12. **References**  
13. **Appendices** (task scripts, consent form, sample screens, raw tables)

## 9.7 Future Scope

- **Lab study:** Integrate real eye-tracking or EEG in controlled lab for validation.
- **Personalization engine:** Full recommendation and search ranking based on behavior and demographics (with consent).
- **Real payment:** Integrate sandbox payment gateway for more realistic checkout load.
- **Multi-device:** Separate analyses for mobile vs. desktop.
- **Longitudinal:** Track returning users to study learning and load over time.
- **Accessibility study:** Compare load for users with and without disabilities using same framework.
- **Cross-culture:** Replicate in different languages and regions to test generalizability.

---

**End of Project Blueprint.**  
This document is the single source of truth for the cognitive load e-commerce prototype’s design and research plan. Implementation should follow this blueprint and document any deviations with rationale.
