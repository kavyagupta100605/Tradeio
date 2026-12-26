# MarketBridge — Master Developer Handbook

> **Welcome, developer!** This is the single, easy-to-read **source of truth** for the entire MarketBridge codebase (`E:\Tradeio`). Read this once before changing code and you will understand **every route, folder, flow, table, dependency, and security rule**.

**Stack:** Next.js `15.5.31` (App Router) · React `19` · TypeScript (strict) · Tailwind CSS `3.4` · Prisma `6.19.3` + Neon PostgreSQL · AWS S3 (private KYC PDFs) · Resend (emails) · Razorpay (Test Mode) · Zustand · TanStack Query · Axios · Zod · Vitest (`76/76` passing) · Playwright

---

## Table of Contents

1. [What Is MarketBridge? (In 30 Seconds)](#1-what-is-marketbridge-in-30-seconds)
2. [Quick Start for a New Developer](#2-quick-start-for-a-new-developer)
3. [How the Code Is Organized (MVC Architecture)](#3-how-the-code-is-organized-mvc-architecture)
4. [Complete Folder Structure](#4-complete-folder-structure)
5. [All Page Routes (URLs You Visit)](#5-all-page-routes-urls-you-visit)
6. [All Backend API Routes](#6-all-backend-api-routes)
7. [End-to-End Code Flows (Visual Diagrams)](#7-end-to-end-code-flows-visual-diagrams)
8. [Database Models & All 7 Migrations](#8-database-models--all-7-migrations)
9. [Dependencies & Why We Chose Each One](#9-dependencies--why-we-chose-each-one)
10. [Environment Variables (`.env` vs `.env.local`)](#10-environment-variables-env-vs-envlocal)
11. [Security Rules You Must Never Break](#11-security-rules-you-must-never-break)
12. [Common Commands & Windows Gotchas](#12-common-commands--windows-gotchas)
13. [What Is Live vs. Planned Next](#13-what-is-live-vs-planned-next)

---

## 1. What Is MarketBridge? (In 30 Seconds)

MarketBridge is an **inventory-driven B2B wholesale electronics marketplace** where:
- **Guests** can browse devices and specs — **wholesale prices stay locked** and **Add to Cart is blocked** until signed in.
- **Retailers** register, complete **Configurable KYC** (upload PDFs to private S3), save wishlists & carts in PostgreSQL, manage saved addresses (with 6-digit Indian pincode auto-fill), submit sell inquiries, configure notification preferences, export CSV order reports, and check out using **Razorpay Test Mode**.
- **Admin Workers (`ADMIN`)** log into `/admin` and see **only the modules** granted to them by the Super Admin (`DASHBOARD`, `KYC`, `CUSTOMERS`, `PRODUCTS`, `ORDERS`). Workers **cannot** change or reset their own password.
- **Super Admin (`SUPER_ADMIN`)** has full access plus **`/admin/team`** (create/disable/re-enable/delete workers, reset worker passwords, view Audit Log) and **`/admin/kyc/config`** (manage firm types, PDF document types, and mandatory rules).

---

## 2. Quick Start for a New Developer

```bash
# 1. Install packages
npm install

# 2. Copy env template (NEVER commit .env or .env.local!)
cp .env.example .env.local
# Put DATABASE_URL in BOTH .env (for Prisma CLI) and .env.local (for Next.js).

# 3. Generate Prisma Client & verify DB migrations
npx prisma generate
npx prisma migrate status

# 4. Run the app
npm run dev
# Open http://localhost:3000 (health check: http://localhost:3000/api/health)
```

> **Rule of thumb:** Always run `npm run typecheck && npm run lint && npm test` before pushing code.

---

## 3. How the Code Is Organized (MVC Architecture)

Instead of mixing database queries, business logic, and HTML inside one giant file, we separate concerns cleanly:

```mermaid
flowchart LR
    V["1. VIEW LAYER\nsrc/app/**/page.tsx\nscomponents/ · modules/*/components/"]
    C["2. CONTROLLER / API LAYER\nsrc/app/api/**/route.ts\nsrc/server/controllers/ · validators/"]
    S["3. SERVICE LAYER\nsrc/server/services/\npayments/ · checkout/"]
    R["4. REPOSITORY / INFRA LAYER\nsrc/server/repositories/\ninfrastructure/ (Prisma, S3, Email, Rate Limit)"]
    D["5. DOMAIN / DB LAYER\nsrc/types/ · prisma/schema.prisma"]

    V -->|"HTTP fetch / React Query"| C
    C -->|"Zod validates input"| S
    S -->|"Pure business rules"| R
    R -->|"Typed queries"| D
```

| Layer | Responsibility | Rule |
| --- | --- | --- |
| **View** | Pages, layouts, buttons, forms, responsive UI | Never run raw DB queries or trust client prices/roles. |
| **Controller / API** | Parse requests, check auth/RBAC, validate with **Zod**, return clean JSON | Keep route handlers thin — delegate logic to services. |
| **Service** | Business rules (MOQ, stock, KYC rules, payment state machine, RBAC guards) | Pure, testable TypeScript functions. |
| **Repository / Infra** | Prisma DB, AWS S3 SigV4, Resend Email, Rate Limiter, External APIs | Swap providers without touching UI. |
| **Domain / Model** | TypeScript types & Prisma schema | Single source of truth for data shapes. |

---

## 4. Complete Folder Structure

```text
E:\Tradeio\
├── .env                              # DATABASE_URL for Prisma CLI (gitignored!)
├── .env.local                        # Runtime env vars for Next.js (gitignored!)
├── .env.example                      # Safe placeholder template (committed)
├── next.config.ts                    # Next.js config (strict mode, headers)
├── package.json                      # Scripts & dependencies
├── playwright.config.ts              # E2E browser test setup
├── tailwind.config.ts                # Tailwind theme mapped to CSS tokens
├── tsconfig.json                     # TypeScript strict mode + @/* import alias
├── vitest.config.ts                  # Unit test runner config
│
├── .agents\agents\                   # 4 custom AI subagent definitions
├── docs\                             # All project docs (this file = master.md!)
│   ├── master.md                     # ★ You are here
│   ├── HANDOVER.md                   # Handover summary
│   ├── LEARN.md                      # Beginner study guide & folder notes
│   ├── api\contracts.md              # Planned external inventory API contracts
│   └── architecture\
│       ├── architecture.md           # Production Inventory API + S3 photo design
│       ├── admin-rbac-plan.md        # Super Admin & Worker RBAC (IMPLEMENTED)
│       ├── configurable-kyc-plan.md  # Configurable PDF KYC plan (V1 IMPLEMENTED)
│       ├── payment.md                # Payment gateway plan (Razorpay Test Mode live)
│       └── mvc-overview.md           # MVC mapping to Next.js App Router
│
├── prisma\
│   ├── schema.prisma                 # Complete PostgreSQL schema (20 models)
│   └── migrations\                   # 7 applied SQL migrations (do not edit old ones!)
│
├── public\
│   └── products\                     # 15 local phone images (11 .jpg + 4 .svg)
│
├── src\
│   ├── app\                          # Next.js App Router (folders = URLs)
│   │   ├── layout.tsx · globals.css · loading.tsx · error.tsx · not-found.tsx
│   │   ├── (auth)\                   # Split-screen auth pages (no URL prefix)
│   │   ├── (store)\                  # Storefront with Header, Footer & 4-tab mobile nav
│   │   ├── account\                  # Protected Retailer Dashboard (10 live modules!)
│   │   ├── admin\                    # RBAC-protected Admin Panel
│   │   └── api\                      # All backend REST Route Handlers
│   │
│   ├── components\
│   │   ├── common\                   # BrandLogo, AdminAccessDenied
│   │   ├── layout\                   # SiteHeader (8 languages), SiteFooter, MobileBottomNav
│   │   ├── providers\                # QueryProvider, AppProviders (AuthSessionSync)
│   │   └── ui\                       # Button, Input, Select, Checkbox, Badge, Card, Modal, Drawer, etc.
│   │
│   ├── lib\
│   │   ├── api\                      # Axios client + planned endpoint constants
│   │   ├── config\site.ts            # Categories, 4 mobile tabs, 7 policies, 8 languages
│   │   ├── env\index.ts              # Zod env checks + Demo/Prod + Razorpay Test-Mode guards
│   │   ├── errors\app-error.ts       # Standardized AppError class
│   │   ├── i18n\translations.ts      # Live nav labels for 8 Indian languages
│   │   └── utils\                    # cn() class merger & formatInr() helpers
│   │
│   ├── modules\                      # Feature-grouped storefront modules
│   │   ├── home\                     # PromoHeroBanner, DiscountTickerRibbon
│   │   ├── catalog\                  # CatalogBrowser, CatalogProductCard, ProductDetailView
│   │   ├── demo-inventory\           # Isolated 15-phone demo dataset (37 unique SKUs)
│   │   ├── products\                 # useProducts() React Query hook & empty state
│   │   └── sell\                     # SellInquiryForm (wired to Neon DB!)
│   │
│   ├── server\                       # Server-only backend code
│   │   ├── checkout\                 # pricing-service.ts (integer paise math)
│   │   ├── controllers\              # product.controller.ts
│   │   ├── infrastructure\           # prisma.ts, storage.ts (S3), email.ts (Resend), rate-limit.ts
│   │   ├── payments\                 # payment-provider.ts, razorpay-provider.ts, state-machine, payment-service.ts
│   │   ├── repositories\             # Dependency-inverted product/inventory adapters
│   │   ├── services\                 # auth.service.ts, rbac.ts, kyc-validator.ts, inventory.service.ts, product.service.ts
│   │   └── validators\               # auth.validator.ts, catalog.validator.ts
│   │
│   ├── store\                        # Zustand client stores (use-app-store.ts, use-commerce-store.ts)
│   ├── styles\tokens.css             # CSS variables (colors, radius, shadows, spacing)
│   └── types\                        # Shared TypeScript interfaces (domain.ts, api.ts)
│
└── tests\
    ├── e2e\smoke.spec.ts             # Playwright desktop + mobile smoke tests
    └── unit\                         # 15 Vitest test suites (76/76 passing!)
```

---

## 5. All Page Routes (URLs You Visit)

<details open>
<summary><strong>Storefront Routes (<code>src/app/(store)/</code>)</strong></summary>

| URL | File | Access | Purpose |
| --- | --- | --- | --- |
| `/` | `(store)/page.tsx` | Public | Dynamic homepage: hero banner, scrolling ribbon, categories, preview grid |
| `/catalog` | `(store)/catalog/page.tsx` | Public | Search, brand/category/RAM/storage/color/price/availability filters, sort, pagination |
| `/product/[slug]` | `(store)/product/[slug]/page.tsx` | Public | Gallery, 19-row spec table, variant picker (SKU/stock/MOQ), guest lock, Wishlist, Notify Me |
| `/cart` | `(store)/cart/page.tsx` | Logged-in | DB-synced cart (`Cart (0)` when logged out) + **`Proceed to Checkout`** |
| `/checkout` | `(store)/checkout/page.tsx` | `RETAILER` + `KYC APPROVED` | Detailed address form (6-digit pincode auto-fill) + **Razorpay Test Mode** popup |
| `/wishlist` | `(store)/wishlist/page.tsx` | Logged-in | Per-user Neon DB wishlist + `Notify Me` waitlist |
| `/sell` | `(store)/sell/page.tsx` | Public | Bulk buyback inquiry form (saves to Neon DB `SellInquiry`) |
| `/about` | `(store)/about/page.tsx` | Public | About MarketBridge |
| `/support` | `(store)/support/page.tsx` | Public | Help & Support |
| `/language` | `(store)/language/page.tsx` | Public | Standalone 8-language onboarding screen |
| `/policy/[slug]` | `(store)/policy/[slug]/page.tsx` | Public | All 7 policy pages (`404` for unknown slug) |

</details>

<details open>
<summary><strong>Authentication Routes (<code>src/app/(auth)/</code>)</strong></summary>

| URL | File | Purpose |
| --- | --- | --- |
| `/login` | `(auth)/login/page.tsx` | Split-screen email/password login (role-based redirect) |
| `/register` | `(auth)/register/page.tsx` | Retailer signup (`bcrypt` + DB session cookie) |
| `/forgot-password` | `(auth)/forgot-password/page.tsx` | Sends 30-min reset link to **retailers only** (workers blocked) |
| `/reset-password` | `(auth)/reset-password/page.tsx` | Sets new password from `?token=...` and revokes old sessions |

</details>

<details open>
<summary><strong>Retailer Dashboard Routes (<code>src/app/account/</code>)</strong></summary>

| URL | File | Status | Purpose |
| --- | --- | --- | --- |
| `/account` | `account/page.tsx` | Live | 10-card Dashboard hub + KYC reminder (retailers only) + Admin shortcut |
| `/account/orders` | `account/[section]/page.tsx` | Live DB | Order history, payment badge, live **Tracking Timeline** |
| `/account/selling` | `account/[section]/page.tsx` | Live DB | Submitted bulk sell inquiries |
| `/account/reports` | `account/[section]/page.tsx` | Live DB | Order KPIs + downloadable **CSV report** |
| `/account/profile` | `account/[section]/page.tsx` | Live DB | Name, business, email, role, KYC status |
| `/account/addresses` | `account/[section]/page.tsx` | Live DB | Saved addresses with 6-digit pincode auto-fill, Set Default, Delete |
| `/account/notifications` | `account/[section]/page.tsx` | Live DB | Email/WhatsApp/stock alert preference toggles |
| `/account/kyc` | `account/kyc/page.tsx` | Live S3+DB | Unified business details + firm type + PDF uploads (`<= 2 MB`) |
| `/account/change-password` | `account/change-password/page.tsx` | Live DB | Change password (linked from header Account dropdown; workers blocked) |

</details>

<details open>
<summary><strong>Admin Panel Routes (<code>src/app/admin/</code>)</strong></summary>

| URL | Guard | Purpose |
| --- | --- | --- |
| `/admin/login` | Public | Admin login (`ADMIN` & `SUPER_ADMIN` only) |
| `/admin/change-password` | `SUPER_ADMIN` only | Workers see *"Managed by Super Admin"* notice |
| `/admin` | `DASHBOARD` permission | Scoped KPIs (Retailers, Pending/Approved KYC, Active Workers), donut chart, logs, Sign Out |
| `/admin/kyc` | `KYC` permission | Retailer KYC queue, **in-panel PDF viewer**, per-doc `Flag`/`Approve`/`Reject` + notes |
| `/admin/kyc/config` | `SUPER_ADMIN` only | Manage firm types, PDF document types, mandatory/optional matrix |
| `/admin/customers` | `CUSTOMERS` permission | `RETAILER`-only customer list |
| `/admin/products` | `PRODUCTS` permission | PostgreSQL Product & SKU CRUD |
| `/admin/orders` | `ORDERS` permission | View orders & update status (`PACKED` → `DISPATCHED` → `DELIVERED`) synced to customer |
| `/admin/team` | `SUPER_ADMIN` only | Create worker (auto random password + email), edit permissions, change password, disable/re-enable, delete, Audit Log |

</details>

---

## 6. All Backend API Routes

<details>
<summary><strong>Click to expand all 48 API Route Handlers</strong></summary>

| Group | Method & Path | Auth / Guard | Purpose |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Server & config health check |
| **Products** | `GET /api/products` | Public | Paginated, filtered, sorted listings + facets |
| | `GET /api/products/brands` | Public | Active brands |
| | `GET /api/products/categories` | Public | Active categories |
| | `GET /api/products/search?q=` | Public | Search model, brand, or SKU |
| | `GET /api/products/[slug]` | Public | Single product details & variants |
| | `GET /api/products/[slug]/variants` | Public | Independent variants for one product |
| **Auth** | `POST /api/auth/register` | Rate-limited (`10/15m`) | Create `RETAILER` + DB session |
| | `POST /api/auth/login` | Rate-limited (`5/15m`) | Verify password, clean old cookie session, set `mb_session` |
| | `POST /api/auth/logout` | Session | Delete DB session + clear cookie |
| | `GET /api/auth/me` | Session | Active user, role, `kycStatus` |
| | `POST /api/auth/forgot-password` | Rate-limited (`5/15m`) | Sends 30-min reset token (`RETAILER` only) |
| | `POST /api/auth/reset-password` | Rate-limited (`10/15m`) | Validates token, updates password, revokes all sessions |
| **Account** | `GET/POST/PATCH/DELETE /api/account/cart` | Session | Per-user Neon DB cart |
| | `GET/POST/DELETE /api/account/wishlist` | Session | Per-user Neon DB wishlist |
| | `POST /api/account/change-password` | Non-worker session | Change password & revoke other sessions (`403` for `ADMIN`) |
| | `GET/POST /api/account/addresses` | Session | List / add saved address |
| | `PATCH/DELETE /api/account/addresses/[id]` | Session (owner) | Set default / delete address |
| | `GET/POST /api/account/sell-inquiries` | `GET` auth / `POST` open | Selling history & quote submissions |
| | `GET/PATCH /api/account/notifications` | Session | Notification preferences |
| | `GET /api/account/orders` | Session | User's orders & tracking events |
| | `GET /api/account/orders/report` | Session | Downloadable CSV order report |
| **Checkout** | `POST /api/account/checkout/initiate` | `RETAILER` + `KYC APPROVED` | Idempotent check, atomic stock reserve, create Order + Razorpay Test Order |
| | `POST /api/account/checkout/verify` | Owner | HMAC signature + Razorpay API `captured` check + idempotent completion |
| | `GET /api/account/checkout/status/[orderId]` | Owner | Safe status recovery (`no-store`) |
| **Webhook** | `POST /api/webhooks/razorpay` | Raw-body HMAC | Deduplicated `payment.captured` / `payment.failed` processing |
| **KYC (User)** | `GET/POST /api/account/kyc` | Session | Load / save business details + submitted docs |
| | `GET /api/account/kyc/config` | Session | Active firm types & required/optional doc rules |
| | `POST /api/account/kyc/documents` | Rate-limited (`20/15m`) | Single PDF upload (<= 2 MB, magic bytes, S3, `INCOMPLETE`) |
| | `POST /api/account/kyc/finalize` | Rate-limited (`10/15m`) | Verifies all mandatory docs, marks `COMPLETE`, cleans stale files |
| | `GET /api/kyc/documents/[id]/url` | Owner OR `KYC` admin | Logs `KycDocumentAccessLog` + returns 120s presigned S3 URL |
| **Admin** | `GET/PATCH /api/admin/kyc`, `PATCH .../kyc/[id]` | `KYC` | List/approve/reject KYC (blocks `APPROVED` if any mandatory doc != `APPROVED`) |
| | `PATCH /api/admin/kyc/[id]/documents/[docId]` | `KYC` | `Flag`/`Approve`/`Reject` individual doc (note required on Flag/Reject) |
| | `GET /api/admin/kyc/config`, `POST/PATCH .../firm-types`, `.../document-types`, `PUT .../rules` | `SUPER_ADMIN` | Full KYC config CRUD + `AdminAuditLog` |
| | `GET /api/admin/customers` | `CUSTOMERS` | `RETAILER`-only customer list |
| | `GET/POST /api/admin/products`, `PATCH/DELETE .../[id]` | `PRODUCTS` | Product/SKU CRUD |
| | `GET /api/admin/orders`, `PATCH .../[id]` | `ORDERS` | Order status updates + timeline events |
| | `GET/POST /api/admin/team`, `PATCH/DELETE .../[id]` | `SUPER_ADMIN` | Worker CRUD, auto random password, email, disable, delete, audit log |
| | `POST /api/admin/change-password` | `SUPER_ADMIN` | Super Admin password update (`403` for workers) |

</details>

---

## 7. End-to-End Code Flows (Visual Diagrams)

### A. Configurable KYC + Private S3 PDF Upload

```mermaid
sequenceDiagram
    participant R as Retailer (/account/kyc)
    participant API as Next.js API
    participant S3 as Private AWS S3
    participant DB as Neon PostgreSQL
    participant A as Admin (/admin/kyc)

    R->>API: 1. POST /api/account/kyc (business details)
    API->>DB: Upsert KycProfile
    loop One request per PDF file
        R->>API: 2. POST /api/account/kyc/documents
        API->>API: Check <=2MB, %PDF-, %%EOF, no /Encrypt, regex
        API->>S3: Upload private key (kyc/.../CODE-v1-uuid.pdf)
        API->>DB: Save KycDocumentSubmission (INCOMPLETE)
    end
    R->>API: 3. POST /api/account/kyc/finalize
    API->>DB: Verify all mandatory docs present -> COMPLETE + UNDER_REVIEW
    A->>API: 4. GET /api/kyc/documents/[id]/url
    API->>DB: Insert KycDocumentAccessLog
    API-->>A: Return 120s presigned URL (never logged!)
    A->>API: 5. PATCH .../documents/[docId] (Flag/Approve/Reject)
    Note over A,API: Overall Approve KYC blocked until EVERY mandatory latest doc is APPROVED
```

### B. Cart → Checkout → Razorpay Test Mode → Order

```mermaid
sequenceDiagram
    participant U as Retailer (/checkout)
    participant INIT as POST /checkout/initiate
    participant DB as Neon PostgreSQL
    participant RZP as Razorpay Test API
    participant VER as POST /checkout/verify
    participant WH as POST /webhooks/razorpay

    U->>INIT: Shipping address + idempotencyKey
    INIT->>INIT: Verify session, RETAILER, KYC=APPROVED, .strict() Zod
    INIT->>DB: Short TX: atomic stock decrement + 15m StockReservation + Order (PLACED)
    INIT->>RZP: Create Test Order (outside TX!) using integer paise
    RZP-->>INIT: order_xxx
    INIT->>DB: Save PaymentAttempt (PENDING) + Idempotency COMPLETED
    INIT-->>U: publicKeyId + order_xxx + amountInPaise
    U->>RZP: Razorpay Checkout Popup (Test Payment)
    RZP-->>U: payment_id, order_id, signature
    par Browser Verify
        U->>VER: Send identifiers + signature
        VER->>VER: Constant-time HMAC check + fetchPayment() confirms captured
        VER->>DB: completeCapturedPayment() (idempotent!)
    and Webhook Backup
        RZP->>WH: Signed raw body (payment.captured)
        WH->>DB: Dedupe eventId + completeCapturedPayment() (idempotent!)
    end
    Note over DB: Marks CAPTURED + CONFIRMED, commits reservation, clears purchased SKUs only
```

### C. Admin RBAC & Worker Lifecycle

- `SUPER_ADMIN` creates worker at `/admin/team` → **random 12-char password** generated → emailed via Resend (or shown once with Copy button if email not configured).
- **Every** `/admin/(dashboard)/**/page.tsx` and `/api/admin/**/route.ts` runs its own server-side guard (`requireAdminPermission(...)` or `requireSuperAdmin()`).
- Disabling a worker sets `isActive = false` and runs `tx.session.deleteMany` inside one `$transaction` — kicking them out immediately.
- Workers **cannot** reset or change their own password (`403` everywhere).

---

## 8. Database Models & All 7 Migrations

**Applied Migrations (`prisma/migrations/`):**
1. `00000000000000_baseline`
2. `20261223150200_add_admin_rbac`
3. `20261224120000_add_cart_item`
4. `20261225090000_add_configurable_kyc`
5. `20261225120000_add_password_reset_token`
6. `20261225140000_add_razorpay_test_checkout`
7. `20261226090000_complete_phase2_modules`

**Core Tables (`prisma/schema.prisma`):**
- **Auth & RBAC:** `User`, `Session`, `PasswordResetToken`, `AdminAuditLog`
- **KYC:** `KycProfile`, `KycFirmType`, `KycDocumentType`, `KycFirmDocumentRule`, `KycDocumentSubmission` (versioned), `KycDocumentAccessLog`
- **Catalog:** `Category`, `Brand`, `Product`, `ProductVariant` (unique `sku`, `stockQuantity`, `moq`, `wholesalePrice`)
- **Commerce & Payments:** `CartItem`, `WishlistItem`, `Order`, `OrderItem`, `OrderStatusEvent`, `PaymentAttempt` (`onDelete: Restrict`), `PaymentWebhookEvent`, `CheckoutIdempotency`, `StockReservation`
- **Retailer Account:** `Address`, `SellInquiry`, `NotificationPreference`

---

## 9. Dependencies & Why We Chose Each One

| Package | Version | Why We Use It |
| --- | --- | --- |
| `next` | `15.5.31` | App Router, Server Components, API routes, layouts, fast production builds. |
| `react` / `react-dom` | `^19.0.0` | Core UI rendering and SSR hydration. |
| `@prisma/client` / `prisma` | `^6.19.3` | Type-safe ORM & SQL migrations for Neon PostgreSQL (pinned to v6). |
| `zod` | `^3.24.2` | Strict validation gatekeeper for APIs, forms, env vars, GSTIN, and checkout. |
| `zustand` | `^5.0.3` | Fast browser UI state (language, location, cached user/role, optimistic cart/wishlist). |
| `@tanstack/react-query` | `^5.69.0` | Caching, loading/error states, and refetching on Catalog browser. |
| `axios` | `^1.8.4` | Centralized HTTP client with interceptors/timeouts for future external inventory API. |
| `react-hook-form` + `@hookform/resolvers` | `^7.55` / `^5.0` | Minimal-rerender forms wired directly to Zod schemas. |
| `bcryptjs` | `^3.0.3` | Password hashing (12 rounds) — raw passwords never touch the DB. |
| `lucide-react` | `^0.483.0` | Lightweight, consistent SVG icons. |
| `clsx` + `tailwind-merge` | `^2.1` / `^3.0` | Safe conditional Tailwind class merging (`cn()`). |
| `tailwindcss`, `postcss`, `autoprefixer` | `^3.4.17` | Mobile-first styling mapped to `src/styles/tokens.css`. |
| `typescript` | `^5.8.2` | Strict static type checking (`npm run typecheck`). |
| `eslint` + `eslint-config-next` | `^9` / `15.5.31` | Next.js code-quality & hook linting. |
| `prettier` + `prettier-plugin-tailwindcss` | `^3.5` / `^0.6` | Consistent formatting & Tailwind class sorting. |
| `vitest`, `@vitejs/plugin-react`, `jsdom` | `^3.0.9` | Fast unit & API security tests (**15 files, 76/76 passing**). |
| `@playwright/test` | `^1.51.1` | Desktop & mobile end-to-end smoke tests. |

> **Bonus (Zero Extra Packages):** AWS S3 SigV4 (`storage.ts`), Resend Email (`email.ts`), and Razorpay REST + HMAC (`razorpay-provider.ts`) all use **native Node.js `fetch` & `crypto`** to keep bundle size tiny and minimize supply-chain risk.

---

## 10. Environment Variables (`.env` vs `.env.local`)

> **NEVER commit `.env` or `.env.local`, and NEVER put secret keys in `NEXT_PUBLIC_*`.**

| Variable | File | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | **Both** `.env` & `.env.local` | Neon PostgreSQL connection string (Prisma CLI reads `.env`; Next.js reads `.env.local`) |
| `MARKETBRIDGE_DATA_PROVIDER` | `.env.local` | `demo` (dev only — **blocked in prod**), `unconfigured`, or `backend` |
| `NEXT_PUBLIC_APP_URL` | `.env.local` | Base URL (`http://localhost:3000` locally) |
| `KYC_STORAGE_ENDPOINT` / `BUCKET` / `ACCESS_KEY_ID` / `SECRET_ACCESS_KEY` / `REGION` | `.env.local` | Private AWS S3 / R2 bucket for KYC PDFs |
| `KYC_RETENTION_DAYS` | `.env.local` | Configurable retention period (default `365`) |
| `RESEND_API_KEY` / `EMAIL_FROM` / `EMAIL_TEST_RECIPIENT` | `.env.local` | Resend email API for worker credentials & retailer password resets |
| `PAYMENT_PROVIDER` / `RAZORPAY_MODE` | `.env.local` | Must be `razorpay` and **`test`** (live mode is strictly blocked!) |
| `RAZORPAY_KEY_ID` / `KEY_SECRET` / `WEBHOOK_SECRET` | `.env.local` | Test Mode keys (`rzp_test_*`); secret keys stay server-only |

---

## 11. Security Rules You Must Never Break

1. **Never trust the browser** for `userId`, `role`, `kycStatus`, price, MOQ, stock, or payment status.
2. **Every admin page AND API** must call `requireAdminPermission(...)` or `requireSuperAdmin()` — never rely on `layout.tsx` alone.
3. **Never mark an order paid** from a frontend callback alone — always verify HMAC signature **AND** authoritative Razorpay `captured` status on the server.
4. **Never store raw passwords, raw session tokens, raw reset tokens, or card/UPI/OTP data.**
5. **Never put KYC PDFs in `public/` or database bytes** — always private S3 + 120s signed URLs (and **never log signed URLs**).
6. **Production rejects `MARKETBRIDGE_DATA_PROVIDER=demo` and `RAZORPAY_MODE=live`** (in this milestone).
7. **Always use integer paise** (`INR × 100`) for Razorpay and payment calculations — zero floating-point money math.
8. **Keep `onDelete: Restrict`** on `PaymentAttempt.order` so financial records are never accidentally cascade-deleted.

---

## 12. Common Commands & Windows Gotchas

```bash
npm run dev              # Start Next.js dev server (Turbopack)
npm run typecheck        # Strict TypeScript check
npm run lint             # ESLint check
npm test                 # Run all 15 Vitest suites (76 tests)
npm run build            # Production build verification
npx prisma studio        # Visual DB browser at http://localhost:5555
npx prisma migrate status
npx prisma migrate deploy
npx prisma generate
```

- **Windows `EPERM` on `npx prisma generate`:** Happens when `npm run dev` or `prisma studio` locks `query_engine-windows.dll.node`. Stop both with `Ctrl + C`, run `npx prisma generate`, then restart.
- **Windows PowerShell 5.1 `>` redirect:** Can save SQL files as UTF-16 that Prisma cannot read. Always write `.sql` files in UTF-8 (or use Git Bash / CMD).

---

## 13. What Is Live vs. Planned Next

- **Live Today:** Storefront, 15-phone Demo Catalog, Auth & Rate Limiting, Retailer Forgot/Reset/Change Password, all **10 live Neon DB Dashboard modules**, Configurable PDF KYC (private S3 + in-panel PDF viewer), Admin RBAC + Team management, **Razorpay Test Mode Checkout + Webhook**.
- **Planned Next (Before Live Real-Money Launch):**
  1. Connect the **External Inventory Software API** (`MARKETBRIDGE_DATA_PROVIDER=backend`) so catalog & checkout read the exact same live SKUs.
  2. Build **SKU-based Product Photo Upload** (`ProductImage` table + S3/CDN, managed by `PRODUCTS` admin role — see [architecture.md](./architecture/architecture.md)).
  3. Move auth/checkout rate limiter from in-memory to **Redis / Upstash** for multi-instance production hosting.
  4. Add scheduled cron jobs for **reservation expiry**, **orphaned `INCOMPLETE` KYC PDF cleanup**, and **payment reconciliation**.
  5. Complete a **separate Live Mode security review** before switching `RAZORPAY_MODE` from `test` to `live`.
  6. Enable **KYC decision emails** (Approved / Rejected / Flagged) using `email.ts`.
