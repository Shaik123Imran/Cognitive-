# Cognitive Load E-Commerce

Full-stack responsive e-commerce web app for **measuring and reducing cognitive load** in online shopping. Built with React, Node.js, Express, and MongoDB.

## Features

- **User:** Register/Login (JWT), homepage, product listing with filters/sort, product detail, cart, checkout (simulated payment), order confirmation
- **Cognitive load measurement:** Task timing, clicks, navigation, scroll depth, form errors; NASA-TLX survey modal after add-to-cart and checkout; all analytics stored in MongoDB
- **Admin:** Secure admin login, product CRUD, order list and status, analytics dashboard (events, TLX, task durations, heat data)

## Tech Stack

- **Frontend:** React 18, Vite, React Router, Axios, CSS modules
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **Auth:** JWT (httpOnly-style via localStorage for demo; use httpOnly cookies in production)

## Prerequisites

- Node.js 18+
- MongoDB running locally (e.g. `mongodb://localhost:27017`) or a remote URI

## Setup and run

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env: set MONGODB_URI and JWT_SECRET
npm install
npm run dev
```

Server runs at **http://localhost:5000**.

### 2. Seed database (optional)

```bash
cd backend
node scripts/seed.js
```

Creates admin user **admin@example.com** / **admin123** and sample products if the DB is empty.

### 3. Frontend

```bash
cd client
npm install
npm run dev
```

App runs at **http://localhost:5173**. Vite proxies `/api` to the backend.

### 4. Environment

- **Backend** (`.env` in `backend/`):
  - `PORT=5000`
  - `MONGODB_URI=mongodb://localhost:27017/cognitive_ecommerce`
  - `JWT_SECRET=<your-secret>`
  - `JWT_EXPIRE=7d`
  - `CLIENT_URL=http://localhost:5173`

- **Frontend:** Optional `client/.env` with `VITE_API_BASE_URL=` (leave empty when using Vite proxy).

## Project structure

```
cognitive site/
├── backend/
│   ├── config/         # DB connection
│   ├── middleware/     # auth, optionalAuth, admin
│   ├── models/         # User, Product, Order, Cart, AnalyticsEvent, TLXResponse, SessionHeat
│   ├── routes/         # auth, products, cart, orders, analytics
│   ├── scripts/        # seed.js
│   ├── server.js
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/        # axios client
│   │   ├── components/ # Layout, Header, Footer, SearchBar, ProductCard, TLXModal, admin/
│   │   ├── context/   # AuthContext, AnalyticsContext
│   │   ├── hooks/     # useCart
│   │   └── pages/     # Home, Login, Register, ProductList, ProductDetail, Cart, Checkout, OrderConfirmation, MyOrders, admin/
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── PROJECT_BLUEPRINT_COGNITIVE_LOAD_ECOMMERCE.md
└── README.md
```

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/products`, `GET /api/products/categories`, `GET /api/products/featured`, `GET /api/products/search?q=`, `GET /api/products/:id`, `POST /api/products/:id/reviews`
- `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/item/:productId`, `DELETE /api/cart/item/:productId`
- `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`
- `POST /api/analytics/event`, `POST /api/analytics/events/batch`, `POST /api/analytics/tlx`, `POST /api/analytics/heat`
- Admin: `GET /api/orders/admin/all`, `PATCH /api/orders/:id/status`, `GET /api/analytics/summary`, `GET /api/analytics/tlx`, `GET /api/analytics/heat`, `GET /api/analytics/events`; product CRUD under `POST/PUT/DELETE /api/products`

## Cognitive load analytics

- **Events:** page_view, click, navigation, scroll, form_error, task_start, task_complete, search, filter_change, add_to_cart, remove_from_cart
- **NASA-TLX:** 6 dimensions (0–100) after add-to-cart and after checkout; stored per task and session
- **Heat:** Optional click/scroll aggregates per page and session for admin heat visualization

## UX and accessibility

- Responsive (mobile-first), minimal UI, clear hierarchy
- Skip link, ARIA where needed, keyboard-friendly navigation, sufficient contrast

## License

For educational and project use.
