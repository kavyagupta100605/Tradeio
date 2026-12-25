# MarketBridge API Endpoint Contracts (Planned)

> **Important:** These contracts describe the **planned** boundary between the MarketBridge Next.js frontend and a future/external backend API.  
> They are **NOT** real Trad.io endpoints and are **NOT** claimed to be live.

## Environment Configuration
- `NEXT_PUBLIC_API_BASE_URL` — Public backend base URL for browser requests.
- `API_SERVER_URL` — Server-only backend base URL for Server Components & Route Handlers.
- When both are empty, MarketBridge uses **explicitly named unconfigured development-only repositories** (`UnconfiguredDev*Repository`) that return **empty inventory** (never fake products or mock stock).

## Active Next.js API Route Handlers

### Storefront & Health
- `GET /api/health` — Returns `{ status: "ok", app: "MarketBridge", backendApiConfigured: boolean, timestamp: string }`.
- `GET /api/products` — Paginated, filtered, sorted listings (`category`, `q`, `brand`, `priceMin`, `priceMax`, `ram`, `storage`, `rating`, `availability`, `sort`, `page`, `pageSize`).
- `GET /api/products/[slug]` — Full product details & variants.
- `GET /api/products/[slug]/variants` — Independent variants for one product.
- `GET /api/products/brands`, `GET /api/products/categories`, `GET /api/products/search?q=`.

### Auth & Account (Neon PostgreSQL + HTTP-only `mb_session` cookie)
- `POST /api/auth/register` — Rate-limited (10/15m per IP); creates `RETAILER` user (`bcryptjs`) + session.
- `POST /api/auth/login` — Rate-limited (5/15m per IP+email, resets on success); rejects `isActive = false` (`403`); returns `role` & `mustChangePassword`.
- `POST /api/auth/logout` — Deletes DB session + clears cookie.
- `GET /api/auth/me` — Returns active session user, role, and `kycStatus`.
- `GET/POST /api/account/kyc` — User GST/KYC submission (`409` on duplicate GSTIN).
- `GET/POST/DELETE /api/account/wishlist` — Per-user DB wishlist.
- `GET /api/account/orders` — Logged-in user's orders & tracking events.

### Admin Panel (RBAC-Protected)
- `POST /api/admin/change-password` — `requirePasswordChangeSession()`; verifies temp password, clears `mustChangePassword`, revokes other sessions via `tx.session.deleteMany`, logs `PASSWORD_CHANGED`.
- `GET /api/admin/kyc`, `PATCH /api/admin/kyc/[id]` — `requireAdminPermission('KYC')`.
- `GET /api/admin/customers` — `requireAdminPermission('CUSTOMERS')` (`RETAILER` only).
- `GET/POST /api/admin/products`, `PATCH/DELETE /api/admin/products/[id]` — `requireAdminPermission('PRODUCTS')`.
- `GET /api/admin/orders`, `PATCH /api/admin/orders/[id]` — `requireAdminPermission('ORDERS')`.
- `GET/POST /api/admin/team`, `PATCH /api/admin/team/[id]` — `requireSuperAdmin()`; rejects `SUPER_ADMIN`, `RETAILER`, and self targets (`403`); disabling revokes sessions inside `$transaction`.

## Planned Hybrid Catalog Photo APIs (See `docs/architecture/architecture.md`)
| Contract Path | Purpose | Guard / Notes |
| --- | --- | --- |
| `POST /api/admin/products/images` | Upload product photo to object storage and save `{ sku, url, sortOrder, isPrimary }` in `ProductImage` | `requireAdminPermission('PRODUCTS')`; allow JPEG/PNG/WebP only |
| `DELETE /api/admin/products/images/[id]` | Delete photo record and object storage file | `requireAdminPermission('PRODUCTS')`; log in `AdminAuditLog` |

## Planned External Backend Contracts (`src/lib/api/endpoints.ts`)
| Contract Path | Purpose | Notes |
| --- | --- | --- |
| `GET /v1/products` | Paginated list of sellable products | Backend must filter to sellable inventory only |
| `GET /v1/products/:slug` | Single product detail with variant inventory | Returns `404` when absent |
| `GET /v1/categories` | Active categories | Supports Smartphones, Tablets, Laptops, Accessories |
| `GET /v1/brands` | Active brands | Driven by live inventory |
| `GET /v1/inventory/:sku` | Authoritative inventory record by unique variant SKU | Never invent stock on frontend |
| `POST /v1/inventory/validate` | Bulk stock & MOQ check for cart/checkout | Re-validated before order submission |
| `GET/PUT /v1/cart` | Server-persisted retailer cart | Phase 2 |
| `GET/PUT /v1/wishlist` | Server-persisted wishlist | Phase 2 |
