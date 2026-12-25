# MarketBridge — Complete Folder Map & Learning Guide

Every single folder, subfolder, and file in `E:\Tradeio` explained in plain English, followed by a 5-stage study checklist.

---

## Complete Folder, Subfolder & File Map

```text
E:\Tradeio\
├── .env                              # Local DATABASE_URL read by Prisma CLI (ignored by Git)
├── .env.local                        # Local env vars read by Next.js (ignored by Git)
├── .env.example                      # Safe template showing required env var names (committed)
├── .gitignore                        # Lists files Git must never commit (secrets, node_modules, .next)
├── .prettierrc                       # Prettier code-formatting rules
├── .prettierignore                   # Folders Prettier skips when formatting
├── eslint.config.mjs                 # ESLint code-quality rules for Next.js + TypeScript
├── next.config.ts                    # Next.js settings (strict mode, allowed remote image hosts)
├── next-env.d.ts                     # Auto-generated Next.js TypeScript definitions (do not edit)
├── package.json                      # Project metadata, scripts (dev/build/test), and dependencies
├── package-lock.json                 # Exact locked dependency versions for reproducible installs
├── playwright.config.ts              # Playwright E2E browser test config (desktop + mobile)
├── postcss.config.mjs                # PostCSS pipeline enabling Tailwind CSS + Autoprefixer
├── tailwind.config.ts                # Tailwind theme mapped to our CSS design tokens
├── tsconfig.json                     # TypeScript compiler rules (strict mode + @/* alias)
├── tsconfig.tsbuildinfo              # Auto-generated TypeScript incremental cache (do not edit)
├── vitest.config.ts                  # Vitest unit test runner configuration
│
├── .agents\agents\                   # Reusable custom AI agent role definitions
│   ├── research-agent.md             # Read-only research & requirements auditor
│   ├── frontend-developer.md         # UI, pages & responsive layout agent
│   ├── backend-data.md               # Types, repositories, services & state agent
│   └── qa-engineer.md                # Testing, verification & bug-reporting agent
│
├── docs\                             # Permanent project documentation
│   ├── HANDOVER.md                   # Complete developer onboarding & handover guide
│   ├── LEARN.md                      # This folder map & step-by-step learning guide
│   ├── product-requirements.md       # PRD: goals, Phase 1/2/3 scope & responsive rules
│   ├── module-breakdown.md           # Feature modules & dependency relationships
│   ├── route-map.md                  # Planned URL route map
│   ├── user-journeys.md              # Step-by-step user flows
│   ├── data-model.md                 # Conceptual entity & relationship model
│   ├── technical-architecture.md     # High-level Next.js modular architecture plan
│   ├── implementation-roadmap.md     # Phased checklist from MVP to future phases
│   ├── api\
│   │   └── contracts.md              # Planned external backend API contracts
│   ├── architecture\
│   │   ├── mvc-overview.md           # How MVC layers map to Next.js App Router
│   │   ├── full-system-flow.md       # Visual Mermaid flowcharts for all modules
│   │   └── module-sitemaps.md        # Exact hierarchical URL sitemaps per module
│   └── research\
│       ├── confirmed-observations.md # Directly observed facts from reference research
│       ├── assumptions-and-unknowns.md # Unverified areas & deliberate design assumptions
│       ├── documentation-audit.md    # Gap & consistency audit memo
│       └── approved-decisions.md     # Locked product decisions (4-tab mobile nav, SKU, etc.)
│
├── prisma\
│   └── schema.prisma                 # PostgreSQL schema (User, Session, KycProfile, WishlistItem, Product, Variant, Order)
│
├── public\                           # Static files served directly at /<path>
│   ├── README.md                     # Asset ownership guidelines
│   └── products\                     # 15 unique local phone images (11 studio .jpg + 4 .svg silhouettes)
│
├── src\
│   ├── app\                          # Next.js App Router (folders = website URLs)
│   │   ├── layout.tsx                # Root HTML shell, metadata, viewport & AppProviders
│   │   ├── globals.css               # Imports tokens.css first, Tailwind layers & marquee CSS
│   │   ├── loading.tsx               # Global loading fallback spinner
│   │   ├── error.tsx                 # Global React error boundary with retry button
│   │   ├── not-found.tsx             # Global 404 page
│   │   │
│   │   ├── (auth)\                   # Route group (no URL prefix) for split-screen auth UI
│   │   │   ├── layout.tsx            # Orange-to-charcoal left panel + clean white form right panel
│   │   │   ├── login\page.tsx        # Real email/password login (eye toggle, role-based redirect)
│   │   │   ├── register\page.tsx     # Business registration creating User + DB session cookie
│   │   │   └── forgot-password\page.tsx # Phase 2 password reset placeholder
│   │   │
│   │   ├── (store)\                  # Route group with shared Header, Footer & 4-tab mobile nav
│   │   │   ├── layout.tsx            # Storefront layout wrapper
│   │   │   ├── page.tsx              # Homepage (PromoHeroBanner, DiscountTickerRibbon, preview grid)
│   │   │   ├── about\page.tsx        # About MarketBridge page
│   │   │   ├── catalog\page.tsx      # Hosts CatalogBrowser (search, filters, sort, pagination)
│   │   │   ├── product\[slug]\page.tsx # Dynamic Product Detail Page (specs, variants, stock, MOQ)
│   │   │   ├── cart\page.tsx         # Local cart with qty controls, locked guest price, demo subtotal
│   │   │   ├── wishlist\page.tsx     # User wishlist (Neon DB per userId) + Notify Me waitlist
│   │   │   ├── sell\page.tsx         # Sell to MarketBridge landing + Zod inquiry form
│   │   │   ├── support\page.tsx      # Help & Support contact page
│   │   │   ├── language\page.tsx     # Standalone 8-language onboarding screen
│   │   │   └── policy\[slug]\page.tsx # Dynamic renderer for all 7 policy pages (404 if unknown)
│   │   │
│   │   ├── account\                  # Authenticated customer account area
│   │   │   ├── page.tsx              # Server-protected My Account hub (redirects guests -> /login)
│   │   │   ├── account-dashboard.tsx # 10-card My Account hub UI + KYC banner + Admin button
│   │   │   ├── [section]\page.tsx    # Reusable sub-page for profile, orders (live DB), selling, reports, addresses, notifications
│   │   │   └── kyc\
│   │   │       ├── layout.tsx        # Server auth guard for /account/kyc
│   │   │       └── page.tsx          # GST/KYC form & saved "Being Reviewed" / Approved / Rejected view
│   │   │
│   │   ├── admin\                    # Role-protected Admin Panel (role === 'ADMIN')
│   │   │   ├── login\page.tsx        # Dedicated admin login checking ADMIN role
│   │   │   └── (dashboard)\          # Route group wrapping admin pages in dark sidebar shell
│   │   │       ├── layout.tsx        # Server ADMIN guard + sidebar nav
│   │   │       ├── sign-out-button.tsx # Admin logout action clearing cookie & store
│   │   │       ├── page.tsx          # Live KPI dashboard (Users, Pending/Approved KYC, Wishlists)
│   │   │       ├── kyc\page.tsx      # KYC review queue (tabs + Approve/Reject + notes)
│   │   │       ├── customers\page.tsx # Registered retailers table from Neon
│   │   │       ├── products\page.tsx # PostgreSQL product/SKU CRUD manager
│   │   │       └── orders\page.tsx   # Orders list & status updates synced to customer timeline
│   │   │
│   │   └── api\                      # Backend HTTP API Route Handlers
│   │       ├── health\route.ts       # GET health & backend configuration status
│   │       ├── products\
│   │       │   ├── route.ts          # GET paginated, filtered, sorted product listings + facets
│   │       │   ├── brands\route.ts   # GET available brands
│   │       │   ├── categories\route.ts # GET available categories
│   │       │   ├── search\route.ts   # GET search by model, brand, or SKU (?q=)
│   │       │   └── [slug]\
│   │       │       ├── route.ts      # GET single product details & variants
│   │       │       └── variants\route.ts # GET independent variants for one product
│   │       ├── auth\
│   │       │   ├── register\route.ts # POST create user (bcrypt) + SHA-256 session cookie
│   │       │   ├── login\route.ts    # POST verify password + set HTTP-only mb_session cookie
│   │       │   ├── logout\route.ts   # POST delete DB session + clear cookie
│   │       │   └── me\route.ts       # GET active logged-in user, role & kycStatus
│   │       ├── account\
│   │       │   ├── kyc\route.ts      # GET/POST user GST/KYC profile (409 on duplicate GSTIN)
│   │       │   ├── wishlist\route.ts # GET/POST/DELETE per-user Neon DB wishlist
│   │       │   └── orders\route.ts   # GET logged-in user's orders & tracking timeline
│   │       └── admin\                # ADMIN-only APIs (requireAdminSession())
│   │           ├── kyc\route.ts      # GET all KYC submissions (optional ?status=)
│   │           ├── kyc\[id]\route.ts # PATCH Approve/Reject KYC + reviewNotes
│   │           ├── customers\route.ts # GET all registered users + KYC & wishlist counts
│   │           ├── products\route.ts # GET/POST products & initial variant in Neon
│   │           ├── products\[id]\route.ts # PATCH variant / DELETE product
│   │           ├── orders\route.ts   # GET all orders with customer & items
│   │           └── orders\[id]\route.ts # PATCH order status + append OrderStatusEvent
│   │
│   ├── components\                   # Shared UI components used across multiple routes
│   │   ├── common\
│   │   │   └── brand-logo.tsx        # MarketBridge logo linking to /
│   │   ├── layout\
│   │   │   ├── index.ts              # Barrel re-export
│   │   │   ├── site-header.tsx       # 2-tier desktop header, live 8-language switcher, Account dropdown
│   │   │   ├── site-footer.tsx       # Dark footer (categories, company, 7 policy links)
│   │   │   └── mobile-bottom-nav.tsx # Fixed 4-tab mobile nav (Home, Sell, Cart, Account)
│   │   ├── providers\
│   │   │   ├── query-provider.tsx    # TanStack React Query provider
│   │   │   └── app-providers.tsx     # Wraps app + AuthSessionSync (syncs user, role & DB wishlist)
│   │   └── ui\                       # Reusable low-level design system primitives
│   │       ├── index.ts              # Barrel re-export
│   │       ├── badge.tsx             # Status/label pill badges
│   │       ├── button.tsx            # Styled button variants & sizes
│   │       ├── card.tsx              # Card, CardHeader, CardContent, Skeleton
│   │       ├── checkbox.tsx          # Accessible checkbox with label
│   │       ├── disclosure.tsx        # Accordion & Tabs components
│   │       ├── input.tsx             # Input field with label & error message
│   │       ├── overlays.tsx          # Modal & slide-over Drawer
│   │       ├── select.tsx            # Select dropdown with label & error message
│   │       └── states.tsx            # EmptyState, ErrorState & LoadingState panels
│   │
│   ├── lib\                          # Small shared utilities & configuration
│   │   ├── api\
│   │   │   ├── index.ts              # Barrel re-export
│   │   │   ├── client.ts             # Centralized Axios factory + AppError mapping
│   │   │   └── endpoints.ts          # Planned external backend endpoint contract paths
│   │   ├── config\
│   │   │   └── site.ts               # Site name, categories, 4 mobile tabs, 7 policies, 8 languages
│   │   ├── env\
│   │   │   └── index.ts              # Zod env validation + demo/backend/unconfigured mode guard
│   │   ├── errors\
│   │   │   └── app-error.ts          # Standardized AppError class & helpers
│   │   ├── i18n\
│   │   │   └── translations.ts       # Live navigation dictionaries for 8 Indian languages
│   │   └── utils\
│   │       ├── index.ts              # Barrel re-export
│   │       ├── cn.ts                 # Tailwind class-merging helper (clsx + tailwind-merge)
│   │       └── format.ts             # INR currency formatting, spec label & discount helpers
│   │
│   ├── modules\                      # Domain-grouped feature modules
│   │   ├── README.md                 # Explains the module folder convention
│   │   ├── home\
│   │   │   ├── index.ts              # Barrel re-export
│   │   │   └── components\
│   │   │       ├── promo-hero-banner.tsx # Warm cream/orange Advance Booking hero banner
│   │   │       └── discount-ticker-ribbon.tsx # Smooth infinite scrolling product/price ribbon
│   │   ├── catalog\
│   │   │   ├── index.ts              # Barrel re-export
│   │   │   └── components\
│   │   │       ├── demo-data-banner.tsx # Required demo warning banner
│   │   │       ├── catalog-product-card.tsx # Card with image fallback, specs, wishlist & demo price
│   │   │       ├── catalog-browser.tsx # Filters, URL sync, search, sort, pagination & mobile drawer
│   │   │       └── product-detail-view.tsx # Gallery, 19-row specs, variant picker, Cart & Notify Me
│   │   ├── demo-inventory\           # Isolated 15-phone demo dataset & repository
│   │   │   ├── index.ts              # Barrel re-export
│   │   │   ├── data\phones.ts        # 15 phones across 11 brands, 37 unique SKUs & nullable specs
│   │   │   └── repositories\demo-inventory.repository.ts # Filtering, sorting, facets & pagination
│   │   ├── products\
│   │   │   ├── index.ts              # Barrel re-export
│   │   │   ├── types\index.ts        # ProductListingResult response type
│   │   │   ├── hooks\use-products.ts # TanStack React Query hook calling GET /api/products
│   │   │   └── components\
│   │   │       ├── inventory-unconfigured-state.tsx # Honest empty state when no backend is set
│   │   │       └── price-display.tsx # Reusable gated price display (currently unused extra)
│   │   └── sell\
│   │       └── components\sell-inquiry-form.tsx # React Hook Form + Zod mock trade-in form
│   │
│   ├── server\                       # Server-only MVC backend layers
│   │   ├── infrastructure\
│   │   │   └── prisma.ts             # Singleton PrismaClient + isDatabaseConfigured()
│   │   ├── validators\
│   │   │   ├── catalog.validator.ts  # Zod schemas for catalog query, sell inquiry & newsletter
│   │   │   └── auth.validator.ts     # Zod schemas for register, login & 15-char GSTIN KYC
│   │   ├── repositories\             # Data access layer (dependency-inverted)
│   │   │   ├── index.ts              # Picks demo / unconfigured / backend repository
│   │   │   ├── interfaces.ts         # Repository TypeScript contracts
│   │   │   ├── api.repository.ts     # HTTP backend adapter (Phase 2/future external API)
│   │   │   ├── unconfigured-dev.repository.ts # Safe empty-inventory default adapter
│   │   │   └── demo-product.repository.ts # Legacy DummyJSON adapter (unused extra)
│   │   ├── services\                 # Pure business logic layer
│   │   │   ├── inventory.service.ts  # Purchasability, MOQ, stock checks & guest price redaction
│   │   │   ├── product.service.ts    # Product/variant availability, SKU lookup & service orchestration
│   │   │   └── auth.service.ts       # bcrypt, SHA-256 session tokens, cookies & requireAdminSession()
│   │   └── controllers\
│   │       └── product.controller.ts # Request validation, calls ProductService, formats JSON
│   │
│   ├── store\                        # Client-side Zustand stores (persisted in localStorage)
│   │   ├── index.ts                  # Barrel re-export
│   │   ├── use-app-store.ts          # Auth state (name/role/kyc), language & delivery location
│   │   └── use-commerce-store.ts     # Cart, DB-synced Wishlist & simulated Notify Me alerts
│   │
│   ├── styles\
│   │   └── tokens.css                # CSS custom properties (colors, radii, shadows, spacing)
│   │
│   └── types\                        # Shared domain & API TypeScript interfaces
│       ├── index.ts                  # Barrel re-export
│       ├── domain.ts                 # Product, ProductVariant, PhoneSpecifications, Retailer, etc.
│       └── api.ts                    # ApiResponse, PaginatedApiResponse, CatalogQueryParams
│
└── tests\                            # Automated tests
    ├── e2e\
    │   └── smoke.spec.ts             # Playwright end-to-end smoke tests (desktop + mobile)
    └── unit\
        ├── auth-validator.test.ts    # Tests bcrypt, session hashing, auth & GSTIN schemas
        ├── commerce-store.test.ts    # Tests cart stock cap, wishlist toggle & Notify Me alerts
        ├── demo-inventory.test.ts    # Tests 15 phones, unique SKUs, filters, MOQ & prod guard
        ├── inventory-service.test.ts # Tests stock/MOQ rules & guest price redaction
        └── demo-product-repository.test.ts # Legacy DummyJSON tests (unused extra)
```

---

## All Modules Built So Far

| # | Module | Status | What It Does | Main Files |
| --- | --- | --- | --- | --- |
| 1 | **App Shell & Design System** | Live | Shared 2-tier desktop header, dark footer, 4-tab mobile bottom nav, CSS tokens, and reusable UI kit (`Button`, `Card`, `Badge`, `Input`, `Select`, `Drawer`, `Modal`, `Accordion`, `Tabs`, `EmptyState`, `ErrorState`). | `src/components/layout/*`, `src/components/ui/*`, `src/styles/tokens.css` |
| 2 | **Homepage & Promotions** | Live | Warm cream/orange Advance Booking hero banner, infinite scrolling product/price ribbon, category tiles, and trust pillars. | `src/app/(store)/page.tsx`, `src/modules/home/*` |
| 3 | **15-Phone Demo Inventory API** | Live | 15 distinct mobile phone models across 11 brands, 37 unique SKUs, independent stock/MOQ/demo wholesale prices, 19 nullable specs, and 6 REST endpoints. | `src/modules/demo-inventory/*`, `src/app/api/products/*`, `public/products/*` |
| 4 | **Catalog & Search** | Live | Search (model/brand/SKU), Brand/Category/RAM/Storage/Color/Price/Availability filters, sorting, pagination, URL sync, React Query caching, mobile filter drawer, and demo warning banner. | `src/app/(store)/catalog/page.tsx`, `src/modules/catalog/components/catalog-browser.tsx` |
| 5 | **Product Detail (PDP)** | Live | Image gallery with fallback, 19-row specs table, live variant selector (updates SKU, qty, MOQ, price, availability), guest price lock, `Add to Cart`, `Notify Me`, and `Wishlist`. | `src/app/(store)/product/[slug]/page.tsx`, `src/modules/catalog/components/product-detail-view.tsx` |
| 6 | **Cart & `Notify Me` Waitlist** | Live | Local cart with qty `+`/`−`, stock capping, locked guest pricing, demo subtotal (checkout disabled in demo mode), plus simulated back-in-stock waitlist. | `src/app/(store)/cart/page.tsx`, `src/store/use-commerce-store.ts` |
| 7 | **Wishlist (Per-User Neon DB)** | Live | Heart toggle on cards & PDP, `/wishlist` page, mapped strictly to `userId` in Neon PostgreSQL (`@@unique([userId, productId])`) and auto-loaded on login/switch. | `src/app/(store)/wishlist/page.tsx`, `src/app/api/account/wishlist/route.ts` |
| 8 | **Live 8-Language Switcher** | Live | Header globe dropdown switching nav/search/category/mobile-tab labels across English, Hindi, Marathi, Telugu, Gujarati, Bengali, Tamil, and Assamese (plus standalone `/language` page). | `src/lib/i18n/translations.ts`, `src/components/layout/site-header.tsx`, `src/app/(store)/language/page.tsx` |
| 9 | **Authentication & Role Mapping** | Live | Split-screen `/login` & `/register`, `bcryptjs` password hashing, SHA-256 hashed DB session cookies (`mb_session`), `AuthSessionSync`, header user name + dropdown, and `ADMIN`/`RETAILER` routing. | `src/app/(auth)/*`, `src/app/api/auth/*`, `src/server/services/auth.service.ts`, `src/components/providers/app-providers.tsx` |
| 10 | **GST / KYC Verification** | Live | 15-char Indian GSTIN validation, Neon `KycProfile` persistence, `Being Reviewed` (`UNDER_REVIEW`) status across reloads/logins, and clean `409` for duplicate GSTIN. | `src/app/account/kyc/*`, `src/app/api/account/kyc/route.ts`, `src/server/validators/auth.validator.ts` |
| 11 | **My Account Hub (10 Modules)** | Live / Shell | Protected `/account` hub with 10 cards, KYC reminder banner, Admin Panel shortcut (admins only), live `Account Information` (`/account/profile`), and live PostgreSQL `My Orders` tracking timeline (`/account/orders`). | `src/app/account/page.tsx`, `src/app/account/account-dashboard.tsx`, `src/app/account/[section]/page.tsx` |
| 12 | **Admin Panel (`role === 'ADMIN'`)** | Live | Strict `requireAdminSession()` guard, `/admin/login`, KPI dashboard (`/admin`), KYC Approve/Reject queue (`/admin/kyc`), Customers list (`/admin/customers`), Products/SKU CRUD (`/admin/products`), and Orders status sync (`/admin/orders`). | `src/app/admin/**`, `src/app/api/admin/**` |
| 13 | **Sell to MarketBridge** | Live (Demo Form) | Buyback landing page + React Hook Form & Zod inquiry form (mock submit confirmation in Phase 1). | `src/app/(store)/sell/page.tsx`, `src/modules/sell/components/sell-inquiry-form.tsx` |
| 14 | **About, Support & Policies** | Live | `/about`, `/support`, and all 7 `/policy/[slug]` routes (`terms-of-use`, `privacy`, `grievance`, `data-sharing`, `security`, `onboarding`, `shipping-delivery`) with `404` for unknown slugs. | `src/app/(store)/about/page.tsx`, `support/page.tsx`, `policy/[slug]/page.tsx` |
| 15 | **MVC Backend, Env Guard & DB** | Live | Layered Controllers → Services → Repositories, Zod env guard blocking `demo` in production, Axios client, Prisma 6 + Neon PostgreSQL (`11` tables). | `src/server/**`, `src/lib/env/index.ts`, `prisma/schema.prisma` |
| 16 | **Automated Testing** | Live | 5 Vitest unit test suites (`31/31` passing) + Playwright E2E smoke config (`6` tests discovered). | `tests/unit/*`, `tests/e2e/smoke.spec.ts` |

---

## 5-Stage Study Checklist

- [ ] **Stage 1:** `.env*` → `src/lib/env/index.ts` → `prisma/schema.prisma` → `src/server/infrastructure/prisma.ts`
- [ ] **Stage 2:** `src/types/*` → `src/server/repositories/*` → `src/server/services/*` → `src/server/controllers/product.controller.ts`
- [ ] **Stage 3:** `src/server/validators/auth.validator.ts` → `src/server/services/auth.service.ts` → `src/app/api/auth/*` → `src/components/providers/app-providers.tsx`
- [ ] **Stage 4:** `src/store/*` → `src/components/layout/*` → `src/modules/home/*` → `src/modules/catalog/*`
- [ ] **Stage 5:** `src/app/account/**` → `src/app/admin/**` → `src/app/api/admin/*`

---



---

## Module 2 Deep Dive — Homepage & Promotions

### 1. Module 2 File Tree

```text
Module 2 (Homepage & Promotions)
├── src/app/(store)/
│   └── page.tsx                             # Entry point (Server Component for "/")
├── src/modules/home/
│   ├── index.ts                             # Barrel export for home components
│   └── components/
│       ├── promo-hero-banner.tsx            # Warm cream/orange Advance Booking hero banner
│       └── discount-ticker-ribbon.tsx       # Infinite scrolling product & discount ribbon
└── Connected Files Used by Module 2:
    ├── src/app/globals.css                  # Marquee @keyframes animation CSS
    ├── src/lib/config/site.ts               # MARKETPLACE_CATEGORIES list
    ├── src/lib/errors/app-error.ts          # toAppError() error normalizer
    ├── src/server/repositories/index.ts     # createServerRepositories() provider picker
    ├── src/server/services/product.service.ts # ProductService.getAvailableListings()
    ├── src/modules/catalog/components/
    │   ├── catalog-product-card.tsx         # Product preview cards
    │   └── demo-data-banner.tsx             # Demo warning banner
    └── src/modules/products/components/
        └── inventory-unconfigured-state.tsx # Empty state when no backend is set
```

---

### 2. Start-to-End Execution Flow (What Happens When Someone Opens `/`)

```text
1. Browser requests GET /
2. Next.js wraps the page inside RootLayout (src/app/layout.tsx)
   and StoreLayout (src/app/(store)/layout.tsx -> Header + Footer + Mobile Nav)
3. Next.js runs HomePage() on the SERVER (because it has no 'use client')
   └── export const dynamic = 'force-dynamic' tells Next.js:
       "Do NOT freeze this page at build time — run it fresh on every visit."
4. Inside try { ... }:
   a. createServerRepositories() reads MARKETBRIDGE_DATA_PROVIDER via src/lib/env/index.ts
      - demo         -> MarketBridgeDemoInventoryRepository (15 phones)
      - unconfigured -> UnconfiguredDevProductRepository (empty array)
      - backend      -> ApiProductRepository (real HTTP API)
   b. new ProductService(repos.products, repos.providerMode)
   c. productService.getAvailableListings({ page: 1, pageSize: 8 }, false)
      - Returns up to 8 products
      - Second argument `false` means: treat visitor as guest (keep real B2B price null!)
5. If an error happens -> catch (error) stores message in `loadError` (no 500 crash!)
6. HomePage returns JSX in 4 visual bands:
   Band 1: <PromoHeroBanner /> + <DiscountTickerRibbon products={listings?.data ?? []} />
   Band 2: Shop by Category tiles (5 links to /catalog?category=...)
   Band 3: Product section (ErrorState | EmptyState | 8 CatalogProductCards | Backend count)
   Band 4: 3 Trust Pillar cards (Real Inventory, Protected Pricing, Retailer Workflows)
7. Next.js sends ready-to-render HTML to the browser; CSS starts the marquee animation.
```

---

### 3. File-by-File Code Walkthrough (Start → End)

#### A. `src/app/(store)/page.tsx` — Entry Point
- **Line 14 — `export const dynamic = 'force-dynamic';`**
  - *Why?* Two reasons: (1) inventory changes live, so `/` shouldn’t be frozen at build time, and (2) `next build` runs with `NODE_ENV=production`—prerendering `/` would trigger our security check that forbids `MARKETBRIDGE_DATA_PROVIDER=demo` in production.
- **Lines 16–25 — Data loading inside `try / catch`**
  - `let listings = null; let loadError = null;` sets safe default states.
  - Calls `createServerRepositories()` → `ProductService` → `getAvailableListings({ page: 1, pageSize: 8 }, false)`.
  - If the backend/demo repository throws, `toAppError(error).message` converts any unknown error into a safe string so the page renders a friendly `<ErrorState />` instead of crashing with HTTP `500`.
- **Lines 30–33 — Top promo band**
  - Renders `<PromoHeroBanner />` and passes `listings?.data ?? []` (empty array fallback using `??`) to `<DiscountTickerRibbon />`.
- **Lines 36–49 — Category tiles**
  - Loops over `MARKETPLACE_CATEGORIES` from `src/lib/config/site.ts`.
  - `'all'` links to `/catalog`; every other category links to `/catalog?category=<slug>`.
- **Lines 52–92 — Inventory-driven product section**
  - Switches heading dynamically: `'Demo Electronics Preview'` vs `'Available Wholesale Inventory'`.
  - Shows `<DemoDataBanner />` only when `dataProvider === 'demo'`.
  - Renders in strict priority order:
    1. `loadError` → `<ErrorState />`
    2. `!listings || listings.data.length === 0` → `<InventoryUnconfiguredState />`
    3. `listings.dataProvider === 'demo'` → 4-column grid of `<CatalogProductCard />`
    4. `backend` mode → summary count from live backend inventory
- **Lines 95–122 — Trust pillars**
  - Maps over a 3-item array (icon + title + text) using our shared `<Card>` and `<CardContent>` primitives so styling stays consistent without repeating markup.

---

#### B. `src/modules/home/index.ts` — Barrel Export
```ts
export * from './components/promo-hero-banner';
export * from './components/discount-ticker-ribbon';
```
- *Why?* Lets pages write a single clean import: `import { DiscountTickerRibbon, PromoHeroBanner } from '@/modules/home';`.

---

#### C. `src/modules/home/components/promo-hero-banner.tsx`
- **Lines 4–20 — `HIGHLIGHTS` constant (`as const`)**
  - Stores the 3 perk items (`Early Access`, `Launch Offers`, `Priority Dispatch`) with their Lucide icon components. Keeping them in an array avoids copy-pasting the same JSX block 3 times.
- **Lines 24–33 — Outer container + decorative arcs**
  - Uses a warm cream-to-peach CSS gradient (`from-[#fff8f0] via-[#ffedd5] to-[#fed7aa]`).
  - Two `pointer-events-none` `aria-hidden="true"` divs draw subtle glowing background arcs that screen readers ignore and mouse clicks pass right through.
- **Lines 35–75 — Left column (copy + highlights + CTA)**
  - Responsive 2-column grid on desktop (`md:grid-cols-[1.25fr_0.75fr]`), single column on mobile.
  - `COMING SOON` gradient pill → bold **`ADVANCE BOOKING`** `<h1>` → short tagline → mapped `HIGHLIGHTS` → `<Link href="/catalog?category=smartphones">` **Browse Now →** button.
- **Lines 78–108 — Right column (original geometric phone silhouettes)**
  - Hidden on small mobile screens (`hidden ... md:flex`) to keep mobile uncluttered.
  - Pure Tailwind CSS shapes creating 3 tilted smartphones (amber, dark slate, silver/lilac) with camera rings and soft shadows—zero external image requests and zero third-party copyright risk.

---

#### D. `src/modules/home/components/discount-ticker-ribbon.tsx`
- **Lines 10–13 — Empty-inventory guard**
  - `if (products.length === 0) return null;` — if no backend/demo products exist, the ribbon hides completely instead of showing fake products.
- **Line 15 — Seamless loop trick (`const loopItems = [...products, ...products];`)**
  - Duplicates the product list once side by side so when the CSS animation slides from `0%` to `-50%`, the second copy aligns identically with the start of the first—creating an infinite loop with zero jump!
- **Lines 18–21 — Accessibility wrapper**
  - `mb-marquee-container` enables pause-on-hover; `aria-label="Featured discounted products ticker"` describes the ribbon for screen readers.
- **Lines 23–58 — Each clickable ticker item**
  - `<Link key={`${product.id}-${index}`} href={`/product/${product.slug}`}>` — includes `index` in `key` because each product appears twice in `loopItems`.
  - Shows: blue `SALE` badge → bold product title → orange price pill (`₹` for `INR`, `$` otherwise) → real `% OFF` pill only when `demoDiscountPercent > 0` (otherwise shows category slug—never invents a discount!).

---

#### E. Marquee CSS in `src/app/globals.css`
- `@keyframes mb-marquee` smoothly moves the track horizontally from `translateX(0%)` to `translateX(-50%)` over `34s` infinitely (`linear`).
- `.mb-marquee-container:hover .mb-marquee-track` sets `animation-play-state: paused;` so users can hover to read or click any item comfortably.
- `@media (prefers-reduced-motion: reduce)` turns off the animation for users sensitive to motion.

---

## Quick Handover Summary — Module 3 (15-Phone Demo Inventory API)
- **What it does:** Serves 15 smartphones (11 brands, 37 unique SKUs) via 6 REST APIs until the real third-party inventory API is plugged in.
- **Files:** `src/modules/demo-inventory/data/phones.ts`, `demo-inventory.repository.ts`, `src/server/controllers/product.controller.ts`, `src/app/api/products/**`.
- **Flow:** Request → Zod validation → `createServerRepositories()` picks source (`demo`/`unconfigured`/`backend`) → Filter/sort/paginate → JSON response with facets.
- **Why:** UI never imports sample data directly, so swapping to the real third-party API later needs zero UI rewrites. Production blocks `demo` mode, and availability is always derived from variant stock.

---



---

## File Deep Dive — `src/server/controllers/product.controller.ts` (Module 3)

### Brief Overview
Think of `product.controller.ts` as the **receptionist / traffic controller** for all `/api/products/*` requests. It does **not** store products and does **not** filter arrays itself—it validates the request, checks who is asking, hands the job to `ProductService` + the active Repository, and returns clean JSON.

### Concrete Example
Request: `GET /api/products?brand=Samsung&page=1`
1. `src/app/api/products/route.ts` calls `handleListProducts(searchParams)`.
2. `catalogQuerySchema.safeParse(...)` checks that `brand` is valid text and `page >= 1`.
3. `createServerRepositories()` picks `MarketBridgeDemoInventoryRepository` when `MARKETBRIDGE_DATA_PROVIDER=demo`.
4. `ProductService.getAvailableListings(...)` fetches Samsung phones (keeping real B2B `variant.price` hidden for guests).
5. `demoInventory.getFacets()` attaches dynamic dropdown options (`brands`, `ramOptions`, `storageOptions`, `colors`).
6. Returns **`HTTP 200`** JSON with `data`, `pagination`, `dataProvider`, and `facets`.  
*(If `?page=-5` is passed, step 2 stops immediately and returns **`HTTP 400 VALIDATION_ERROR`**.)*

### Function-by-Function Breakdown

1. **`toErrorResponse(error)` (L8–L19)**
   - **What:** Converts any thrown error into `{ code, message, statusCode, details }`.
   - **Why:** Prevents raw stack traces from leaking and avoids repeating error formatting in all 6 handlers.
   - **How:** Uses `isAppError(error)` / `toAppError(error)` and falls back to HTTP `500`.

2. **`handleListProducts(searchParams)` (L24–L63)** — *`GET /api/products`*
   - **What:** Returns paginated, filtered, sorted products plus dynamic `facets`.
   - **Why:** Validates every query param first and blocks restricted wholesale pricing for guests.
   - **How:** Converts `URLSearchParams` with `Object.fromEntries()`, validates via `catalogQuerySchema.safeParse()`, creates repos, checks `sessionUser?.kycStatus === 'APPROVED'` in `backend` mode only, calls `service.getAvailableListings()`, and attaches `facets` in `demo` mode.

3. **`handleGetProductBySlug(slug)` (L68–L95)** — *`GET /api/products/[slug]`*
   - **What:** Returns one complete product (specs, images, variants).
   - **Why:** Powers the Product Detail page and single-device lookups.
   - **How:** Calls `service.getProductDetail(slug, isAuthorizedRetailer)`. Returns **`404 NOT_FOUND`** if `null`.

4. **`handleGetProductVariants(slug)` (L100–L128)** — *`GET /api/products/[slug]/variants`*
   - **What:** Returns **only** the `variants` array (SKU, RAM, storage, color, stock, MOQ).
   - **Why:** Lightweight refresh of variant/stock data without re-sending descriptions and full specs.
   - **How:** Reuses `service.getProductDetail()`, returns `404` if missing, else `{ data: result.product.variants, productSlug, sourceStatus, dataProvider, timestamp }`.

5. **`handleListBrands()` (L133–L147)** — *`GET /api/products/brands`*
   - **What:** Returns active brands from the configured repository.
   - **Why:** Keeps brand lists data-driven, never hardcoded.
   - **How:** Calls `repos.brands.listBrands()` and wraps with `dataProvider` + `timestamp`.

6. **`handleListCategories()` (L152–L166)** — *`GET /api/products/categories`*
   - **What:** Returns active categories from the configured repository.
   - **Why:** Single source of truth across providers.
   - **How:** Calls `repos.categories.listCategories()` and wraps with `dataProvider` + `timestamp`.

7. **`handleSearchProducts(searchParams)` (L171–L184)** — *`GET /api/products/search?q=`*
   - **What:** Dedicated search endpoint requiring a non-empty `q`.
   - **Why:** Clear `400` feedback on empty search while reusing `handleListProducts()` (zero duplicated logic!).
   - **How:** Checks `searchParams.get('q')?.trim()`, returns `400` if empty, otherwise delegates straight to `handleListProducts(searchParams)`.

---

## Dependencies & DevDependencies Reference (`package.json`)

Every package installed in MarketBridge, its version range, and exactly why it is used.

### Runtime Dependencies (`dependencies` — shipped with the app)

| Package | Version | Function / Why We Use It |
| --- | --- | --- |
| `next` | `15.5.31` | Full-stack React framework providing App Router, Server Components, API Route Handlers, layouts, and production builds. |
| `react` | `^19.0.0` | Core UI library for building components, hooks, and interactive interfaces. |
| `react-dom` | `^19.0.0` | Renders React components into the browser DOM and handles SSR hydration. |
| `@prisma/client` | `^6.19.3` | Auto-generated, type-safe database client used to query Neon PostgreSQL (`User`, `Session`, `KycProfile`, `Product`, `Order`, `AdminAuditLog`, etc.). |
| `@tanstack/react-query` | `^5.69.0` | Manages server-state fetching, caching, loading/error states, and refetching on the client (e.g., Catalog browser). |
| `axios` | `^1.8.4` | HTTP client used in our centralized API client (`src/lib/api/client.ts`) for talking to external backend APIs with timeouts and interceptors. |
| `zustand` | `^5.0.3` | Lightweight client-side global state manager (persisted in `localStorage`) for auth status, language, location, cart, wishlist, and waitlist alerts. |
| `react-hook-form` | `^7.55.0` | Fast, minimal-rerender form state manager for Login, Register, Admin Login, and Sell Inquiry forms. |
| `@hookform/resolvers` | `^5.0.1` | Connects Zod validation schemas directly into `react-hook-form` so form errors match backend rules. |
| `zod` | `^3.24.2` | Schema validation library for API inputs, query params, forms, GSTIN checks, env vars, and RBAC permission payloads. |
| `bcryptjs` | `^3.0.3` | Pure-JS bcrypt password hashing & verification (`12` salt rounds) so raw passwords are never stored in the database. |
| `lucide-react` | `^0.483.0` | Clean, lightweight SVG icon library used across headers, cards, sidebar, badges, and buttons. |
| `clsx` | `^2.1.1` | Conditionally joins CSS class names (used inside `cn()`). |
| `tailwind-merge` | `^3.0.2` | Smartly merges conflicting Tailwind CSS classes (e.g., `px-2` + `px-4` → `px-4`) inside `cn()`. |

### Development Dependencies (`devDependencies` — build, lint, types & testing only)

| Package | Version | Function / Why We Use It |
| --- | --- | --- |
| `typescript` | `^5.8.2` | Static type checking (`strict` mode) via `npm run typecheck` to catch bugs before runtime. |
| `prisma` | `^6.19.3` | Prisma CLI for `validate`, `generate`, `migrate`, `db push`, and `prisma studio`. |
| `tailwindcss` | `^3.4.17` | Utility-first CSS framework mapped to our custom design tokens in `src/styles/tokens.css`. |
| `postcss` | `^8.5.3` | CSS processing pipeline required to compile Tailwind CSS. |
| `autoprefixer` | `^10.4.21` | Automatically adds browser vendor prefixes to compiled CSS. |
| `eslint` | `^9.22.0` | JavaScript/TypeScript linter checking code quality and catching common mistakes. |
| `eslint-config-next` | `15.5.31` | Official ESLint rules tailored for Next.js App Router, React Hooks, and accessibility. |
| `prettier` | `^3.5.3` | Automatic code formatter keeping indentation, quotes, and line wrapping consistent. |
| `prettier-plugin-tailwindcss` | `^0.6.11` | Automatically sorts Tailwind CSS utility classes in a consistent order when formatting. |
| `vitest` | `^3.0.9` | Fast unit/integration test runner powering `npm test` (currently 8 test files, 45 tests). |
| `@vitejs/plugin-react` | `^4.3.4` | Enables JSX/React support inside Vitest unit tests. |
| `jsdom` | `^26.0.0` | Simulates a browser DOM environment in Node.js for Vitest tests. |
| `@playwright/test` | `^1.51.1` | End-to-end browser testing framework for desktop and mobile smoke tests (`npm run test:e2e`). |
| `@types/node` | `^22.13.10` | TypeScript type definitions for Node.js built-ins (`crypto`, `process`, etc.). |
| `@types/react` | `^19.0.10` | TypeScript type definitions for React. |
| `@types/react-dom` | `^19.0.4` | TypeScript type definitions for React DOM. |
| `@types/bcryptjs` | `^2.4.6` | TypeScript type definitions for `bcryptjs`. |
