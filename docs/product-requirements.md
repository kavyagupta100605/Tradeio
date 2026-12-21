# Product Requirements Document (PRD)

**Product Name:** MarketBridge *(temporary original brand identity)*  
**Product Type:** Independent B2B Electronics Wholesale Marketplace  
**Target Users:** Retail electronics shop owners, bulk resellers, and verified business buyers.  
**Tech Direction:** Next.js (App Router) + TypeScript, modular feature-based architecture.

---

## 1. Product Vision & Goals

MarketBridge provides electronics retailers with a fast, transparent, mobile-friendly way to browse wholesale inventory (smartphones, tablets, laptops, and accessories), compare RAM/storage/color variants, check stock status, save items to a wishlist, and place bulk orders—plus a streamlined path to sell/liquidate electronics back to the platform.

### Core Goals
- **Clarity for beginners & buyers:** Simple, uncluttered navigation on both desktop and mobile.
- **B2B Trust & Gated Pricing:** Clearly distinguish guest browsing from verified-retailer pricing using **guest price locking**.
- **Interactive Product Discovery:** Let buyers switch variants (RAM/Storage, Color) directly on product cards and filter the catalog quickly.
- **Phased Delivery:** Ship a complete, clickable **Phase 1 MVP** using local/mock data before investing in backend databases, real auth, and live auctions.

---

## 2. Scope by Phase

### Phase 1 — MVP (Frontend-First, Demo Auth & Local Data)
Everything needed for a realistic, clickable B2B marketplace experience without requiring a live backend server yet:
- **Brand & Responsive Shell:** MarketBridge header (desktop 2-tier nav + mobile header & fixed bottom tab bar), footer, location selector, and language preference UI (saved locally).
- **Homepage:** Hero banner carousel, scrolling promo ticker, featured Best Sellers grid with inline variant & color selectors, "How It Works" (3 steps), "Why Retailers Choose MarketBridge" value props, CTA band, and newsletter signup (UI + validation).
- **Catalog & Search:** Dedicated `/catalog` page supporting live search (by name, brand, or SKU), category filtering (`All Devices`, `Smartphones`, `Tablets`, `Laptops`, `Accessories`), collapsible filter sidebar (Price Range, Brand, RAM/Storage, Rating, Availability), active filter chips, `Clear All`, sorting, and pagination.
- **Product Detail Page:** Image gallery with thumbnails, SKU & model number, stock badge, interactive RAM/Storage & Color selectors, related products, and 3 tabs (**Overview**, **Reviews**, **Questions & Answers**).
- **Guest Price Locking + Demo Auth Flow:**
  - Unauthenticated **guests** see visually blurred/locked prices and `"Sign in to see prices & buy"`.
  - Clicking Sign In opens a clean **Demo Sign-In modal/page** allowing instant switching between:
    - *Guest (locked prices)*
    - *Signed-In Retailer (unlocked wholesale prices)*
    - *Demo KYC Status toggle* (`Not Submitted` / `Under Review` / `Approved`)
- **Cart & Wishlist (Local Persistence):** Add/remove items, adjust quantities, persist in `localStorage`, and show clean empty states.
- **Sell to MarketBridge:** Clean landing page with value props and a simple client-side inquiry form (mock submission confirmation).
- **Support & Policies:** Help & Support contact page and structured placeholder policy pages.

### Phase 2 — Real Backend, Accounts & Business Operations
- Real **Authentication** (e.g., email/password or OTP via a trusted auth provider).
- Real **Database** for products, variants, categories, brands, users, carts, wishlists, orders, reviews, and Q&A.
- **Server-Side Price Protection:** Actually withhold wholesale prices from unauthenticated/unverified requests (not just visual blur).
- **Business KYC / GST Verification:** Real document upload storage, admin review status (`Pending` → `Approved` / `Rejected`), and verification badge.
- **Full Checkout & Orders:** Bulk quantity / MOQ validation, GST invoice summary, payment gateway integration, order history, and tracking timeline.
- **Notifications & Alerts:** Back-in-stock alerts and optional WhatsApp/email order updates.

### Phase 3 — Advanced Marketplace Capabilities
- **Multi-Language Localization (i18n):** Full UI translations for English plus regional Indian languages (Hindi, Marathi, Telugu, Gujarati, Bengali, Tamil, Assamese).
- **Live Bulk Auctions:** Real-time bidding rooms for bulk device lots.
- **Admin Dashboard:** Internal portal to manage catalog inventory, variants, promotions, KYC approvals, and orders.
- **Analytics & Recommendations:** Personalized restock suggestions and trending demand insights.

---

## 3. Non-Functional Requirements

### Responsiveness (Desktop & Mobile)
- **Desktop (`≥ 1024px`):** Two-tier header, left filter sidebar on catalog pages, multi-column product grids (3–4 columns), side-by-side product detail layout.
- **Tablet (`768px – 1023px`):** Adapted 2–3 column grids and collapsible filter drawer.
- **Mobile (`< 768px`, tested down to `390px`):**
  - Compact header with hamburger menu + full-width search bar.
  - Single-column or comfortable 2-column product cards with touch-friendly buttons (`≥ 44px` tap targets).
  - Filter sidebar turns into a slide-over drawer.
  - **Fixed bottom tab bar:** `Home`, `Catalog`, `Sell`, `Cart`, `Account`.
  - No floating banners or toasts may cover product cards or the bottom navigation bar.

### Accessibility & Performance
- Semantic HTML headings, keyboard-accessible buttons/tabs/modals, clear focus outlines, readable contrast.
- Graceful loading, empty, and error states for every view.
- Clean `next/image` sizing and responsive image ratios (no stretched/clipped thumbnails).
- Narrow numeric inputs (like max price `10,00,000`) must have enough width so digits never clip.

### Originality & Privacy
- Original brand (`MarketBridge`), original copy, and clean sample data.
- Never collect real government IDs, passwords, or payment details in Phase 1.
