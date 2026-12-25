# Implementation Roadmap

**Project:** MarketBridge  
A step-by-step plan from empty folder to working B2B marketplace.

---

## Phase 0 — Research & Documentation *(Completed)*
- [x] Inspect empty workspace (`E:\Tradeio`).
- [x] Perform read-only live inspection of reference site (`https://www.tradioglobal.com/`).
- [x] Separate confirmed website observations from external app-store listings.
- [x] Create permanent project documentation under `docs/`.

---

## Phase 1 — MVP Development *(Completed — see `docs/HANDOVER.md`)*

### Step 1.1: Initialize Project Foundation
- [x] Set up **Next.js (App Router)** + **TypeScript** + **Tailwind CSS** in `E:\Tradeio`.
- [x] Configure `MarketBridge` theme colors and CSS design tokens (`src/styles/tokens.css`).
- [x] Create shared TypeScript types (`src/types/`) and isolated 15-phone demo inventory (`src/modules/demo-inventory/`).

### Step 1.2: Core UI Kit & State Providers
- [x] Build reusable UI primitives (`Button`, `Badge`, `Card`, `Modal`, `Drawer`, `Tabs`, `Accordion`).
- [x] Build Phase 1 client-side Zustand stores (`useAuthStore`, `useCartStore`, `useWishlistStore`, `useStockAlertStore`, `usePreferencesStore`).

### Step 1.3: Responsive App Shell
- [x] Desktop 2-tier header with live 8-language switcher + dark footer.
- [x] Mobile header + fixed 4-tab bottom tab bar (`Home`, `Sell`, `Cart`, `Account`).

### Step 1.4: Core Shopping Pages
- [x] **Homepage (`/`)**: Hero banner, scrolling discount ribbon, categories, demo preview grid, trust pillars.
- [x] **Catalog & Search (`/catalog`)**: Search (model/brand/SKU), category/brand/RAM/storage/color/price/availability filters, mobile drawer, sort, pagination.
- [x] **Product Detail (`/product/[slug]`)**: Image gallery, 19-field spec table, variant switcher, locked/unlocked price display, `Add to Cart`, `Notify Me`, `Wishlist`.

### Step 1.5: Supporting Pages
- [x] **Cart (`/cart`)** & **Wishlist (`/wishlist`)** with `Notify Me` waitlist management.
- [x] **Account & Demo KYC (`/account`)** with demo sign-in and 4-state KYC switcher.
- [x] **Language Selection (`/language`)** + live header switcher (8 languages).
- [x] **Sell to MarketBridge (`/sell`)** with Zod + React Hook Form mock inquiry form.
- [x] **About (`/about`)**, **Support (`/support`)** & all 7 **Policies (`/policy/[slug]`)**.

### Step 1.6: Verification & Handover
- [x] Verify `typecheck`, `lint`, `test`, `test:e2e:list`, and `build`.
- [x] Create developer handover guide ([HANDOVER.md](file:///E:/Tradeio/docs/HANDOVER.md)).

---

## Phase 2 — Real Backend, Auth, KYC & Admin RBAC *(Core Implemented)*
- [x] Connect Neon PostgreSQL + Prisma 6 (`prisma/migrations/` baseline + RBAC migrations).
- [x] Real authentication (`bcryptjs` + SHA-256 DB sessions) and rate limiting on login/register.
- [x] GST/KYC submission form with `UNDER_REVIEW` / `APPROVED` / `REJECTED` statuses and duplicate GSTIN handling.
- [x] Admin Panel (`/admin`, `/admin/kyc`, `/admin/customers`, `/admin/products`, `/admin/orders`) with live charts & logs.
- [x] Admin RBAC (`SUPER_ADMIN`, `ADMIN` workers, per-module permissions, `/admin/team`, forced `/admin/change-password`, soft-disable with session revocation, `AdminAuditLog`).
- [ ] Connect real **External Inventory Software API** (`MARKETBRIDGE_DATA_PROVIDER=backend`).
- [ ] Add **SKU-based product photo upload** (`ProductImage` table + Object Storage/CDN, managed by `PRODUCTS` admin role — see [architecture.md](./architecture/architecture.md)).
- [ ] Enforce **atomic server-side checkout** & payment gateway integration.
- [ ] Add stock alerts and notification preferences backed by DB/email.

---

## Phase 3 — Advanced Marketplace Features
- Full multi-language translations across all 8 languages.
- Real-time **Live Bulk Auctions** lobby and bidding room.
- Admin dashboard for catalog, banners, KYC queue, and order management.
- Analytics and reorder recommendations.

---

## Agent Coordination Plan (During Implementation)
- **Frontend Agent:** Builds pages, responsive layout, UI kit, and visual polish.
- **Data / State Agent:** Builds TypeScript models, sample catalog data, filter helpers, and Phase 1 state providers (and later Phase 2 backend).
- **Testing / QA Agent:** Verifies builds, user flows, edge cases, and desktop/mobile responsiveness.
