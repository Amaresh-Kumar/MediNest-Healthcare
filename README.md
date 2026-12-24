# Shri Ram Medical And General Stores

A full-stack online pharmacy storefront, prescription vault, batch-aware inventory system, Sale Bill / GST invoicing, and protected admin management dashboard built with **React**, **TypeScript**, **Tailwind CSS**, and **Node.js / Express**.

## Store Details

- **Name:** Shri Ram Medical And General Stores
- **Address:** RS NO 1222, PLOT NO 36, GROUND FLOOR SHOP NO 06, NALBAND COMPLEX, HALYAL ROAD OPP IDFC BANK, ATHANI
- **Phone:** 9686200816
- **DL No.:** KA-BG2-299632

---

## Features

### Customer Storefront
- **Search-First Discovery:** Prominent omnibox search with live autocomplete suggestions across medicine names, generic salts, categories, and brands.
- **Quick-Access Service Tiles & Offers:** Direct shortcuts to Medicines, Health Devices, Prescription Upload, Vitamins, Diabetes Care, and active coupon codes with one-click copy.
- **Visual Catalog & Filtering:** Browse by category or health concern with sorting (popular, price, discount, alphabetical), brand/category/Rx/price filtering, and pagination.
- **Dedicated Product Detail Pages:** Composition, manufacturer, pack size, dosage form, batch count, next expiry date, wishlist toggle, and live stock status.
- **Secure Prescription Vault:** Upload PDF, JPG, PNG, or WEBP prescriptions (max 5 MB) stored privately outside public static folders and accessed via short-lived signed preview links.
- **Cart, Checkout & Payments:** Server-side coupon validation (`CARE10`, `WELCOME150`, `WELLNESS15`), saved delivery addresses, mandatory prescription linking for Rx medicines, Razorpay payment verification flow (UPI, cards, net banking, wallets), and Cash on Delivery (COD).
- **Orders & Invoices:** Live fulfillment progress tracker, pre-shipment order cancellation (with atomic stock restoration), one-click reorder, printable GST tax invoices, profile management, and support tickets.

### Protected Admin Dashboard
- **Access Gate:** Strict `ADMIN` / `CUSTOMER` role separation with no public admin registration. Supports first-run one-time admin credential claim (or override via `ADMIN_PASSCODE`).
- **Analytics Overview:** Live KPIs (revenue, orders, customers, active medicines, pending/delivered counts, low-stock and expiring alerts) plus monthly revenue charts.
- **Medicine Management:** Create, edit, and archive/restore products across dynamic categories and brands.
- **Batch-Aware FEFO Inventory:** Track batch numbers, manufacturing/expiry dates, purchase/selling prices, stock adjustments, low-stock/expiry alerts, and transaction history.
- **Orders & Refunds:** Search/filter orders, transition workflow states (`PENDING → PRESCRIPTION_REVIEW → CONFIRMED → PROCESSING → PACKED → SHIPPED → DELIVERED`, plus `PRESCRIPTION_REJECTED`, `CANCELLED`, and `REFUNDED`), issue refunds, and print invoices.
- **Prescription Review Queue:** Securely preview uploaded files and approve or reject submissions with recorded reasons; linked orders advance automatically.
- **Customers, Tickets, Coupons & Reports:** Manage customer account status, respond to support tickets, create/toggle coupons, inspect payments, export orders to CSV/Excel, print PDF reports, configure pharmacy settings, and review audit logs.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend:** Node.js, Express 4, TypeScript (`tsx`), Zod v4 validation, Multer (private uploads), Helmet, CORS, rate limiting
- **Persistence:** Atomic server-side store (`data/medinest-store.json`) out of the box, plus a normalized 24-model PostgreSQL schema blueprint at [`prisma/schema.prisma`](./prisma/schema.prisma) for production migration
- **API Docs:** OpenAPI 3.0 specification served at `GET /api/v1/docs.json`

---

## Project Structure

```text
├── prisma/
│   └── schema.prisma        # Normalized PostgreSQL / Prisma production blueprint
├── server/
│   ├── security.ts          # scrypt hashing, HMAC Bearer tokens, RBAC, signed file URLs, Razorpay HMAC
│   ├── store.ts             # Atomic file-backed store, seed catalog, FEFO stock helpers, audit helper
│   └── types.ts             # Shared server schema interfaces
├── src/
│   ├── assets/images/       # Studio product and category photography
│   ├── components/          # Brand mark, Header, ProductCard, AuthModal, CartCheckoutDrawer, InvoiceModal
│   ├── lib/                 # API client (in-memory Bearer token), formatters, CSV export, client types
│   ├── views/               # HomeView, CatalogView, ProductDetailView, CustomerPortalViews, AdminDashboard
│   ├── App.tsx              # Application shell and routing state
│   ├── index.css            # Tailwind v4 design tokens and print styles
│   └── main.tsx             # React entry point
├── server.ts                # Express /api/v1/* REST API + Vite middleware entry point
├── .env.example             # Environment variable placeholders
└── package.json
```

---

## Security Design

- **Password & Token Handling:** Passwords are hashed server-side using `crypto.scrypt` with random salts and compared with `crypto.timingSafeEqual`. Session Bearer tokens are HMAC-SHA256 signed (using `JWT_SECRET` or an ephemeral runtime secret fallback) and kept in memory rather than `localStorage`.
- **Two Strict Roles:** Endpoints enforce server-side RBAC for `CUSTOMER` and `ADMIN`. No public admin registration route exists.
- **Private Prescription Storage:** Files are stored in `data/prescriptions/` with UUID filenames, MIME/size checks, `path.resolve` boundary verification, and short-lived HMAC preview tokens.
- **Server-Authoritative Checkout:** Cart totals, coupon discounts, GST, delivery fees, and atomic FEFO batch stock deductions are computed exclusively on the server.

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in the variables you need:

```env
APP_URL="http://localhost:3000"
ADMIN_PASSCODE=              # Optional: overrides the one-time first-run admin setup
JWT_SECRET=                  # Optional: 16+ char secret for persistent token signing
RAZORPAY_KEY_ID=             # Optional: enables live Razorpay online checkout
RAZORPAY_KEY_SECRET=         # Optional: server-side Razorpay signature verification
RAZORPAY_WEBHOOK_SECRET=     # Optional: Razorpay webhook validation
DATABASE_URL=                # Optional: target PostgreSQL URL for Prisma deployment
```

> When `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are omitted, online payments run in verified sandbox mode alongside Cash on Delivery (COD).

### 3. Run Locally
```bash
npm run dev
```
The full-stack Express + Vite app starts on `http://localhost:3000`.

### 4. Type-Check & Build
```bash
npm run lint
npm run build
npm start
```

---

## First-Time Account Setup

- **Admin Account:** Open the **Admin** tab to complete the one-time **Set up admin access** claim form (locked once saved), or configure `ADMIN_PASSCODE` in your server environment.
- **Customer Account:** Click **Sign in / Register**, switch to **Register**, and create a customer account. Sample orders visible in Admin charts are non-login historical records.

---

## Key API Routes (`/api/v1`)

| Area | Endpoints |
| :--- | :--- |
| Health & Docs | `GET /health`, `GET /docs.json` |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /auth/admin/status`, `POST /auth/admin/setup`, `POST /auth/admin/login` |
| Catalog | `GET /storefront/config`, `GET /categories`, `GET /brands`, `GET /products`, `GET /products/:idOrSlug`, `POST /coupons/validate` |
| Customer | `GET/POST/DELETE /addresses`, `GET/POST /wishlist`, `GET/POST /tickets`, `GET/POST /prescriptions`, `GET /prescriptions/:id/file` |
| Orders & Payments | `GET/POST /orders`, `GET /orders/:id`, `POST /orders/:id/cancel`, `GET /orders/:id/invoice`, `POST /payments/razorpay/verify`, `POST /payments/webhook` |
| Admin (`ADMIN` only) | `GET /admin/overview`, `/admin/products`, `/admin/inventory`, `/admin/batches`, `/admin/orders`, `/admin/prescriptions`, `/admin/customers`, `/admin/tickets`, `/admin/payments`, `/admin/coupons`, `/admin/reports`, `/admin/settings`, `/admin/audit-logs` |

---

## Production Notes

- **Database:** Migrate from the local file store (`data/medinest-store.json`) to PostgreSQL using the included [`prisma/schema.prisma`](./prisma/schema.prisma) schema before multi-instance production deployment.
- **Payments:** Add live `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` secrets in production.
- **Mobile App:** This repository delivers the responsive web storefront, backend API, and admin dashboard. Native Android APK/AAB binaries require a separate React Native / Expo EAS build connecting to `/api/v1`.

---

## License

Private client project — © 2026 Shri Ram Medical And General Stores, Athani.
