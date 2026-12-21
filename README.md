# StockPilot – Inventory & Stock Management System

StockPilot is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application built for small retail businesses to manage product catalogs, track real-time stock additions and deductions, identify low-stock items, and monitor inventory valuation through a responsive analytics dashboard.

---

## Problem Statement

Small retail businesses frequently rely on manual spreadsheets or paper registers to manage inventory. This approach leads to:

- Inaccurate stock counts and delayed updates across sales and restocks
- Poor visibility into low-stock or out-of-stock products
- Accidental overselling due to missing negative-stock guardrails
- No reliable audit trail explaining *when*, *why*, and *by how much* stock changed

StockPilot replaces manual tracking with a secure, multi-user inventory platform featuring atomic stock operations, per-user data isolation, automated low-stock alerts, and complete movement audit logging.

---

## Key Features

- **User Authentication & Isolation**
  - Registration, login, logout, profile updates, and password changes
  - `bcrypt` password hashing and JWT bearer authentication
  - Strict user-level data isolation enforced on every protected API endpoint
- **Analytics Dashboard**
  - Real-time KPIs: total products, units in stock, total inventory value (cost & retail), and low-stock count
  - Stock Movement Summary bar chart (7 / 14 / 30 days) powered by Recharts
  - Category Distribution donut chart aggregated from MongoDB
  - Recent stock movements feed and low-stock alert panel
- **Product Management**
  - Full CRUD (create, list, view details, edit, delete with confirmation dialog)
  - Per-user unique SKU constraint (different users can use the same SKU)
  - Search by name or SKU, filter by category and stock status, sort by name / quantity / price, and paginate
  - **Audit protection:** stock quantity is read-only during general product editing; all quantity changes must flow through Stock In / Stock Out
- **Stock In & Stock Out**
  - Atomic MongoDB updates (`$inc` with conditional `$gte` guard on Stock Out) prevent negative stock even under concurrent requests
  - Live preview of updated stock level and low-stock threshold warnings before submission
  - Every stock change writes a permanent `StockMovement` record with previous/updated counts and optional notes
- **Low-Stock Alerts**
  - Dedicated alerts view distinguishing **Out of Stock** (0 units) vs **Low Stock** (`0 < quantity <= reorderLevel`)
  - Shortfall calculation and one-click **Restock** shortcut linking straight to Stock In
- **Stock Movement History**
  - Searchable, paginated audit trail with filters for movement type and date range
  - Snapshot product name and SKU fields keep history readable even if a product is deleted

---

## Technology Stack

**Frontend**
- React 18 with Vite
- React Router DOM v6
- Axios (with JWT request interceptor & 401 handler)
- Tailwind CSS
- Recharts
- React Context API (`AuthContext`, `ToastContext`)
- Lucide React icons

**Backend**
- Node.js & Express.js
- MongoDB & Mongoose ODM
- JSON Web Tokens (`jsonwebtoken`)
- `bcrypt` password hashing
- `express-validator` request validation
- `helmet`, `cors`, and `express-rate-limit`

**Testing**
- Jest
- Supertest
- `mongodb-memory-server` (self-contained in-memory MongoDB for integration tests)

---

## Application Architecture

```text
React Frontend (Vite :5173)
  │  Axios + Authorization: Bearer <JWT>
  ▼
Express REST API (:5000)
  ├── Helmet, CORS, Rate Limiter, JSON Parser
  ├── Auth Middleware (JWT verify + user lookup)
  ├── express-validator Middleware
  ├── Controllers (Auth, Products, Stock, Dashboard)
  ├── Centralized Error Middleware
  ▼
MongoDB (Mongoose ODM)
  ├── User
  ├── Product (compound unique index: { userId, SKU })
  └── StockMovement (audit ledger with snapshots)
```

---

## Folder Structure

```text
stockpilot/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── components/
│       │   ├── common/          # ConfirmDialog, EmptyState, LoadingSpinner, Pagination, StatusBadge
│       │   ├── dashboard/       # CategoryChart, LowStockAlertCard, MovementChart, RecentMovementsCard, StatCard
│       │   ├── layout/          # AppLayout, Sidebar, Topbar
│       │   ├── products/        # ProductForm
│       │   └── stock/           # StockAdjustmentForm
│       ├── context/             # AuthContext, ToastContext
│       ├── hooks/               # useDebounce
│       ├── pages/               # All 12 pages (Login, Register, Dashboard, Products, Add/Edit/Details, StockIn/Out/History, LowStock, Profile)
│       ├── routes/              # ProtectedRoute
│       ├── services/            # api.js (Axios instance & typed endpoint helpers)
│       ├── utils/               # formatters.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
│
├── server/
│   ├── config/db.js
│   ├── controllers/             # authController, productController, stockController, dashboardController
│   ├── middleware/              # authMiddleware, errorMiddleware, validateMiddleware
│   ├── models/                  # User, Product, StockMovement
│   ├── routes/                  # authRoutes, productRoutes, stockRoutes, dashboardRoutes
│   ├── tests/                   # stockpilot.test.js (Jest + Supertest)
│   ├── utils/                   # AppError, constants, generateToken, seedData
│   ├── validators/              # authValidators, productValidators, stockValidators
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## Database Models

### User
- `name` (String, required, 2–80 chars)
- `email` (String, required, unique, lowercase)
- `password` (String, required, min 8 chars, hashed with bcrypt, `select: false`)
- `createdAt`, `updatedAt`

### Product
- `userId` (ObjectId ref `User`, indexed)
- `name` (String, required)
- `SKU` (String, required, uppercase, trimmed) — unique per user via `{ userId: 1, SKU: 1 }`
- `category` (String, required)
- `description` (String, optional)
- `purchasePrice` (Number, required, >= 0)
- `sellingPrice` (Number, required, >= 0)
- `quantity` (Integer, >= 0)
- `reorderLevel` (Integer, >= 0)
- Virtuals: `stockStatus`, `inventoryValue`
- `createdAt`, `updatedAt`

### StockMovement
- `userId` (ObjectId ref `User`, indexed)
- `productId` (ObjectId ref `Product`, indexed)
- `productName`, `productSku` (snapshots for audit integrity)
- `movementType` (`"Stock In"` | `"Stock Out"`)
- `quantity` (Integer, >= 1)
- `previousQuantity` (Integer, >= 0)
- `updatedQuantity` (Integer, >= 0)
- `note` (String, max 300 chars)
- `createdAt`

---

## API Endpoints

### Health
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | Public | Server status check |

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| POST | `/api/auth/logout` | Public | Logout confirmation |
| GET | `/api/auth/me` | Bearer JWT | Get current user profile |
| PUT | `/api/auth/profile` | Bearer JWT | Update name/email |
| PUT | `/api/auth/password` | Bearer JWT | Change password |

### Products
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/products` | Bearer JWT | Create product (logs initial stock if qty > 0) |
| GET | `/api/products` | Bearer JWT | List with `search`, `category`, `stockStatus`, `sortBy`, `order`, `page`, `limit` |
| GET | `/api/products/:id` | Bearer JWT | Get product by ID (owner only) |
| PUT | `/api/products/:id` | Bearer JWT | Update product metadata (blocks direct `quantity` edits) |
| DELETE | `/api/products/:id` | Bearer JWT | Delete product (owner only) |

### Stock Management
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/stock/in` | Bearer JWT | Add stock and record movement |
| POST | `/api/stock/out` | Bearer JWT | Deduct stock (atomic negative-stock guard) |
| GET | `/api/stock/movements` | Bearer JWT | Paginated history (`search`, `movementType`, `productId`, `startDate`, `endDate`) |
| GET | `/api/stock/low-stock` | Bearer JWT | Low-stock & out-of-stock products with summary counts |

### Dashboard
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/dashboard/stats` | Bearer JWT | KPI totals, recent movements, low-stock highlights |
| GET | `/api/dashboard/movements` | Bearer JWT | Daily Stock In vs Out chart data (`?days=7\|14\|30`) |
| GET | `/api/dashboard/category-summary` | Bearer JWT | Category count, units, and value breakdown |

---

## Installation & Environment Setup

### 1. Prerequisites
- Node.js 18+ (tested on Node v24)
- MongoDB 6+ running locally, via Docker, or on MongoDB Atlas

Optional MongoDB quick start with Docker:
```bash
docker run -d --name stockpilot-mongo -p 27017:27017 mongo:7
```

### 2. Backend Setup
```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/stockpilot
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Optional: populate a demo store owner account (`demo@stockpilot.app` / `DemoPass123`) with sample products and movements:
```bash
npm run seed
```

### 3. Frontend Setup
```bash
cd client
npm install
cp .env.example .env
```

Verify `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Running the Application

Start both servers in separate terminals:

```bash
# Terminal 1 – Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 – Frontend App (http://localhost:5173)
cd client
npm run dev
```

For production frontend builds:
```bash
cd client
npm run build
npm run preview
```

---

## Running Automated Tests

The backend integration test suite uses **Jest**, **Supertest**, and **`mongodb-memory-server`**, so no external MongoDB service is required to run tests.

```bash
cd server
npm test
```

Tests verify:
1. User registration and bcrypt password hashing
2. User login and `/api/auth/me`
3. Invalid login credentials rejection
4. Creating a product and initial stock movement recording
5. Retrieving products with search, filter, sort, and pagination
6. Updating a product and blocking direct quantity mutation
7. Deleting a product
8. Successful Stock In operation
9. Successful Stock Out operation
10. Preventing Stock Out when inventory is insufficient
11. Low-stock and out-of-stock identification
12. Cross-user isolation across GET / PUT / DELETE / stock endpoints
13. Per-user SKU uniqueness (same SKU allowed for different users)
14. Invalid MongoDB ObjectId handling (400)
15. Dashboard stats, category summary, and movement series aggregation

---

## Manual Testing Checklist (Frontend Workflows)

- [ ] **Register**: Create an account with invalid email/weak password (verify errors), then valid credentials; confirm redirect to Dashboard.
- [ ] **Logout & Login**: Sign out, verify `/dashboard` redirects to `/login`, log back in with valid credentials.
- [ ] **Add Product**: Create a product with opening quantity > 0; verify redirect to Product Details and automatic initial Stock In entry.
- [ ] **Duplicate SKU**: Attempt adding another product with the same SKU; verify 409 error toast and inline alert.
- [ ] **Search / Filter / Sort**: On Products page, test name/SKU search, category filter, stock status filter, sort options, and pagination.
- [ ] **Edit Product**: Confirm quantity field is read-only with links to Stock In/Out; update name/price/reorder level and save.
- [ ] **Stock In**: Select product, add units with a note, verify live preview matches final updated quantity in history.
- [ ] **Stock Out Guard**: Attempt deducting more than available stock; confirm inline error and disabled submit prevent negative inventory.
- [ ] **Low-Stock Alerts**: Reduce stock to or below reorder level (and to 0); verify Dashboard alert widget and Low-Stock page tabs (`All`, `Out of Stock`, `Low Stock`) plus Restock shortcut.
- [ ] **Stock History**: Filter movement history by type (`Stock In` / `Stock Out`), search query, and date range.
- [ ] **Delete Product**: Delete a product via confirmation dialog; verify it disappears from Products while audit snapshot stays in Movement History.
- [ ] **Profile Settings**: Update display name and password on Account Settings page; confirm persistence after refresh.
- [ ] **Responsive UI**: Check sidebar drawer, tables, charts, and forms on mobile viewport width (375px).

---

## Screenshots

> Add captured screenshots after running the app locally.

| Dashboard | Products Catalog |
|-----------|------------------|
| ![Dashboard Placeholder](docs/screenshots/dashboard.png) | ![Products Placeholder](docs/screenshots/products.png) |

| Stock Out Validation | Low-Stock Alerts |
|----------------------|------------------|
| ![Stock Out Placeholder](docs/screenshots/stock-out.png) | ![Low Stock Placeholder](docs/screenshots/low-stock.png) |

---

## Future Improvements

- CSV/Excel export for inventory snapshots and movement history
- Barcode scanner camera integration for rapid Stock In / Stock Out lookups
- Supplier management & automated purchase order drafts for low-stock SKUs
- Multi-warehouse / multi-location stock tracking
- Role-based access control (Admin, Manager, Staff)
- Refresh tokens stored in HTTP-only cookies for enhanced session hardening
