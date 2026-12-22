# MarketBridge — Phase 1 Developer Handover Guide

**Status:** Phase 1 MVP Complete  
**Stack:** Next.js `15.5.31` (App Router) · React `19.3.1` · TypeScript (strict) · Tailwind CSS · Zustand · TanStack Query · Axios · React Hook Form · Zod · Vitest · Playwright

---

## 1. Quick Start (For Any New Developer)

```bash
npm install
# Create .env.local with:
#   MARKETBRIDGE_DATA_PROVIDER=demo
npm run dev
```
Open `http://localhost:3000` (health check: `http://localhost:3000/api/health`).

### Environment Provider Modes (`src/lib/env/index.ts`)
| Value | Behavior | Allowed in Production? |
| --- | --- | --- |
| `unconfigured` *(default)* | Returns empty inventory (`UnconfiguredDev*Repository`). | Yes |
| `demo` | Serves the 15-phone local dataset (`MarketBridgeDemoInventoryRepository`). | **NO — throws security error** |
| `backend` | Connects to real HTTP API via `API_SERVER_URL` / `NEXT_PUBLIC_API_BASE_URL`. Never falls back silently to demo. | Yes |

> **Never commit `.env.local` or secrets.** Use `.env.example` as the template.

---

## 2. Where Every Piece of Code Lives

### Pages (`src/app/`)
| Route | File | Notes |
| --- | --- | --- |
| `/` | `src/app/(store)/page.tsx` | Dynamic SSR homepage with `PromoHeroBanner`, `DiscountTickerRibbon`, categories, and inventory preview |
| `/catalog` | `src/app/(store)/catalog/page.tsx` | Renders `CatalogBrowser` (search, brand/category/RAM/storage/color/price/availability filters, sort, pagination, mobile drawer) |
| `/product/[slug]` | `src/app/(store)/product/[slug]/page.tsx` | Full specs table, variant switcher (SKU/qty/MOQ/price), guest price lock, `Add to Cart`, `Notify Me`, `Wishlist` |
| `/cart` | `src/app/(store)/cart/page.tsx` | Local cart with qty controls, guest price lock, demo subtotal, disabled checkout notice |
| `/wishlist` | `src/app/(store)/wishlist/page.tsx` | Saved devices + simulated `Notify Me` waitlist alerts |
| `/sell` | `src/app/(store)/sell/page.tsx` | Value cards + `SellInquiryForm` (React Hook Form + Zod mock submit) |
| `/language` | `src/app/(store)/language/page.tsx` | 8-language onboarding screen |
| `/about` | `src/app/(store)/about/page.tsx` | About MarketBridge |
| `/support` | `src/app/(store)/support/page.tsx` | Support contact info |
| `/policy/[slug]` | `src/app/(store)/policy/[slug]/page.tsx` | All 7 policy routes (404 for unknown slug) |
| `/account` | `src/app/account/page.tsx` | Demo session & 4-state KYC status preview |
| `/login`, `/register`, `/forgot-password` | `src/app/(auth)/**` | Demo Sign-In + Phase 2 auth shells |
| Error / Loading / 404 | `src/app/error.tsx`, `loading.tsx`, `not-found.tsx` | Global boundaries |

### API Route Handlers (`src/app/api/`)
- `GET /api/health` → `src/app/api/health/route.ts`
- `GET /api/products` → `src/app/api/products/route.ts`
- `GET /api/products/[slug]` → `src/app/api/products/[slug]/route.ts`
- `GET /api/products/[slug]/variants` → `src/app/api/products/[slug]/variants/route.ts`
- `GET /api/products/brands` → `src/app/api/products/brands/route.ts`
- `GET /api/products/categories` → `src/app/api/products/categories/route.ts`
- `GET /api/products/search?q=` → `src/app/api/products/search/route.ts`

### MVC Layers (`src/server/`, `src/types/`, `src/lib/`)
- **Domain Types:** `src/types/domain.ts`, `src/types/api.ts` (`Product`, `ProductVariant` with unique `sku`, `PhoneSpecifications` with nullable fields)
- **Validators:** `src/server/validators/catalog.validator.ts` (Zod schemas for catalog query, sell inquiry, newsletter)
- **Controllers:** `src/server/controllers/product.controller.ts`
- **Services:** `src/server/services/inventory.service.ts` (purchasability, MOQ, guest pricing redaction), `src/server/services/product.service.ts`
- **Repositories:** `src/server/repositories/` (`interfaces.ts`, `api.repository.ts`, `unconfigured-dev.repository.ts`, `demo-product.repository.ts`, `index.ts`)
- **Demo Inventory (isolated):** `src/modules/demo-inventory/` (15 phones across 11 brands, 37 unique SKUs, assets in `public/products/`)
- **HTTP Client & Config:** `src/lib/api/client.ts` (Axios + `AppError` normalization), `src/lib/api/endpoints.ts`, `src/lib/config/site.ts`, `src/lib/i18n/translations.ts`

### UI, Layout & Client State
- **UI Kit:** `src/components/ui/` (`Button`, `Input`, `Select`, `Checkbox`, `Badge`, `Card`, `Modal`, `Drawer`, `Accordion`, `Tabs`, `Skeleton`, `EmptyState`, `ErrorState`, `LoadingState`)
- **Layout:** `src/components/layout/` (`SiteHeader` with live 8-language switcher, `SiteFooter`, `MobileBottomNav` with **exactly 4 tabs**: `Home`, `Sell`, `Cart`, `Account`)
- **Design Tokens:** `src/styles/tokens.css`, `tailwind.config.ts`, `src/app/globals.css` (`@import` placed first for Turbopack)
- **Zustand Stores (`localStorage`):** `src/store/use-app-store.ts` (demo auth, KYC preview, language, location), `src/store/use-commerce-store.ts` (cart, wishlist, stock-alert waitlist)
- **Feature Modules:** `src/modules/home/`, `src/modules/catalog/`, `src/modules/products/`, `src/modules/sell/`

---

## 3. Security Rules Maintained
1. `MARKETBRIDGE_DATA_PROVIDER=demo` is strictly rejected when `NODE_ENV === 'production'`.
2. Real B2B `variant.price` stays `null` in demo mode; wholesale prices are redacted server-side (`redactPricingForGuest`) and blurred visually for guests.
3. No real backend credentials, passwords, GST numbers, or payments are collected in Phase 1.
4. No silent fallback from `backend` to `demo` when an API call fails.
5. Checkout and payment processing remain disabled until Phase 2 real auth + server-side inventory re-validation exist.

---

## 4. Tests & Quality Gate Commands

```bash
npm run typecheck       # Strict TypeScript check
npm run lint            # ESLint
npm test                # Vitest unit tests (tests/unit/**)
npm run test:e2e:list   # Playwright E2E test discovery (tests/e2e/**)
npm run build           # Production build verification
```

---

## 5. Phase 2 Live Additions (Neon PostgreSQL + Prisma 6)
- **Live PostgreSQL Tables (`prisma/schema.prisma`):** `User`, `Session`, `KycProfile`, `WishlistItem`, `Category`, `Brand`, `Product`, `ProductVariant`, `Order`, `OrderItem`, `OrderStatusEvent`.
- **Auth & Role Mapping:** Split-screen `/login` & `/register`, bcrypt + SHA-256 DB session cookies (`mb_session`), `AuthSessionSync` syncing user name, `role` (`ADMIN` / `RETAILER`), and personal `userId`-mapped wishlist from Neon.
- **KYC Workflow:** `/account/kyc` saves `UNDER_REVIEW` (`Being Reviewed`) in Neon; duplicate GSTIN returns clean `409`.
- **My Account Hub:** `/account` shows all 10 module cards with `/account/[section]` (`profile` and `orders` tracking timeline live from Neon).
- **Admin Panel (`/admin/*`):** Protected by `requireAdminSession()` (`role === 'ADMIN'`): `/admin/login`, `/admin` (KPI dashboard), `/admin/kyc` (Approve/Reject), `/admin/customers`, `/admin/products` (add/list/delete), and `/admin/orders` (update status + tracking events).
- **Architecture Diagrams:** `docs/architecture/full-system-flow.md` & `docs/architecture/module-sitemaps.md`.

## 6. Recommended Next Steps
1. Optional polish: replace the 4 SVG phone silhouettes (`iphone-16-pro.svg`, `galaxy-s24-ultra.svg`, `galaxy-a55-5g.svg`, `oneplus-12.svg`) with photorealistic studio JPGs.
2. Add atomic DB checkout (`POST /api/account/orders`) for KYC-approved retailers against `ProductVariant` stock/MOQ.
3. Expand `src/lib/i18n/translations.ts` for full page-level translations (Phase 3).
