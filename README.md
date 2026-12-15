# ShopNest – Your Smart Shopping Destination

A complete full-stack e-commerce web application built with React, TypeScript, Tailwind CSS, React Router, Axios, Express.js, Mongoose (MongoDB), bcrypt password hashing, and JWT role-based authentication.

## Architecture Overview

- **Frontend (`src/`)**: React 19 + React Router SPA with Axios API layer, in-memory JWT Bearer authentication (`AuthContext`), live server-synced cart (`CartContext`), and 14 complete customer and admin pages.
- **Backend (`server.ts`, `backend/`)**: Express.js REST API with Mongoose models (`User`, `Product`, `Cart`, `Order`), bcryptjs password hashing, HS256 JWT middleware, RBAC (`protect`, `requireAdmin`), server-authoritative order pricing, and atomic stock deduction.
- **Database Dual-Mode**: Connects automatically to **MongoDB Atlas** via Mongoose whenever `MONGODB_URI` is set. When `MONGODB_URI` is omitted in local development, persists cleanly to `data/shopnest.db.json` with atomic writes.

## Database Collections & Indexes

- **`users`**: `name`, `email` (unique index), `password` (bcrypt hash), `role` (`customer` | `admin`, indexed), `address`, `createdAt`
- **`products`**: `name`, `description`, `price` (indexed), `category` (indexed), `image`, `stock`, `rating`, `featured`, `sku`, `specs`, `createdAt` (text index on name/description/category + compound `category/price`)
- **`carts`**: `userId` (unique ref `User`), `items` (`productId` ref `Product`, `quantity`), `updatedAt`
- **`orders`**: `orderNumber` (unique), `userId` (ref `User`), `products[]`, `shippingAddress`, `subtotal`, `shippingCost`, `totalAmount`, `paymentMethod`, `paymentStatus`, `orderStatus`, `createdAt`

## REST API Endpoints

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a customer account |
| `POST` | `/api/auth/login` | Public | Sign in and receive JWT |
| `GET` / `PUT` | `/api/auth/profile` | Authenticated | View or update profile & shipping address |
| `GET` | `/api/auth/admin-status` | Public | Check if initial admin account is configured |
| `POST` | `/api/auth/setup-admin` | One-time | Claim initial admin when none exists & env unset |
| `GET` | `/api/products` | Public | Search, filter by category/price/stock, and sort |
| `GET` | `/api/products/:id` | Public | Fetch single product details |
| `POST` / `PUT` / `DELETE` | `/api/products/:id` | Admin | Create, update, or delete products |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/cart` | Authenticated | Persistent shopping cart with stock validation |
| `POST` | `/api/orders` | Authenticated | Server-priced checkout & atomic stock deduction |
| `GET` | `/api/orders/my-orders` | Authenticated | Customer order history |
| `GET` | `/api/orders/:id` | Owner / Admin | Order receipt & tracking status |
| `POST` | `/api/orders/:id/cancel` | Owner / Admin | Cancel `Pending`/`Confirmed` order & restore stock |
| `GET` | `/api/admin/stats` | Admin | Live revenue, orders, products, users & low-stock analytics |
| `GET` | `/api/admin/orders` | Admin | View all store orders |
| `PUT` | `/api/admin/orders/:id/status` | Admin | Update order status |
| `GET` | `/api/admin/users` | Admin | List registered accounts |

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Configuring Admin Access

- **First-Run Setup**: Visit `/login` and click **Claim Admin Setup** to create the initial administrator account (locks automatically once claimed).
- **Production Environment**: Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your environment variables / secrets manager so server configuration manages the admin account.

## Production Deployment (GitHub + Render + MongoDB Atlas)

1. **MongoDB Atlas**:
   - Create a free M0 cluster on MongoDB Atlas, create a database user, and copy your `mongodb+srv://...` connection string.
2. **Push to GitHub**:
   - Ensure `.env` and `data/` remain ignored by `.gitignore`.
3. **Deploy on Render (Web Service)**:
   - Connect your GitHub repository to a new Render **Web Service**.
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `MONGODB_URI=<your-mongodb-atlas-uri>`
     - `JWT_SECRET=<32+ char random secret>`
     - `ADMIN_EMAIL=<your-admin-email>`
     - `ADMIN_PASSWORD=<your-strong-admin-password>`
   - Render serves both the REST API (`/api/*`) and the compiled React SPA (`dist/`) from a single unified origin.
