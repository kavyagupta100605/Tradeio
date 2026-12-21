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

## Phase 1 — MVP Development *(Next, After Your Approval)*

### Step 1.1: Initialize Project Foundation
- Set up **Next.js (App Router)** + **TypeScript** + **Tailwind CSS** in `E:\Tradeio`.
- Configure `MarketBridge` theme colors (light background, dark charcoal header/footer, vibrant accent) and clean typography.
- Create shared TypeScript types (`src/types/`) and typed sample catalog data (`src/data/`).

### Step 1.2: Core UI Kit & State Providers
- Build reusable UI primitives (`Button`, `Badge`, `Card`, `Modal`, `Drawer`, `Tabs`, `Accordion`).
- Build Phase 1 client-side state providers:
  - **Demo Auth & Guest Price Locking**
  - **Cart** & **Wishlist** (`localStorage`)
  - **Location** & **Language** preference

### Step 1.3: Responsive App Shell
- Desktop 2-tier header + dark footer with newsletter form.
- Mobile header (logo + hamburger menu + full-width search bar) + fixed bottom tab bar (`Home`, `Catalog`, `Sell`, `Cart`, `Account`).

### Step 1.4: Core Shopping Pages
- **Homepage (`/`)**: Hero carousel, promo ticker, Best Sellers grid (with inline variant/color selectors), How It Works, value props, CTA band.
- **Catalog & Search (`/catalog`)**: Search, category filter, collapsible sidebar filters (desktop) / drawer (mobile), active chips, sort, pagination.
- **Product Detail (`/product/[slug]`)**: Image gallery, specs, variant switching, locked/unlocked price display, Overview / Reviews / Q&A tabs, related items.

### Step 1.5: Supporting Pages
- **Cart (`/cart`)** & **Wishlist (`/wishlist`)** with polished empty states.
- **Account & Demo KYC (`/account`)** with demo sign-in and KYC status switcher.
- **Language Selection (`/language`)** onboarding screen (8 languages).
- **Sell to MarketBridge (`/sell`)** with simple mock inquiry form.
- **Support (`/support`)** & **Policies (`/policy/[slug]`)**.

### Step 1.6: Verification & Testing
- Verify TypeScript checks and production build pass cleanly.
- Test key flows in desktop and mobile (`390×844`) viewports:
  - Guest locked price → Demo Sign-In → Unlocked price
  - Search, filters, active chips, `Clear All`, pagination
  - Variant switching on cards and product detail page
  - Cart/Wishlist persistence across page refresh
  - No overlapping banners, no clipped price inputs, no broken links

---

## Phase 2 — Real Backend, Auth & KYC
- Connect a real database and authentication provider.
- Enforce **server-side price hiding** for unauthenticated/unverified users.
- Build real GST/KYC submission form with document uploads and approval statuses.
- Implement full checkout, MOQ rules, payment gateway integration, order history, and tracking timeline.
- Add stock alerts and notification preferences.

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
