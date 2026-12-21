# MarketBridge API Endpoint Contracts (Planned)

> **Important:** These contracts describe the **planned** boundary between the MarketBridge Next.js frontend and a future/external backend API.  
> They are **NOT** real Trad.io endpoints and are **NOT** claimed to be live.

## Environment Configuration
- `NEXT_PUBLIC_API_BASE_URL` — Public backend base URL for browser requests.
- `API_SERVER_URL` — Server-only backend base URL for Server Components & Route Handlers.
- When both are empty, MarketBridge uses **explicitly named unconfigured development-only repositories** (`UnconfiguredDev*Repository`) that return **empty inventory** (never fake products or mock stock).

## Active Next.js Foundation Route Handlers
- `GET /api/health` — Returns `{ status: "ok", app: "MarketBridge", backendApiConfigured: boolean, timestamp: string }`.
- `GET /api/products` — Delegates to `handleListProducts` controller → `ProductService` → `ProductRepository`. Validates query params via Zod (`category`, `q`, `brand`, `priceMin`, `priceMax`, `ram`, `storage`, `rating`, `availability`, `sort`, `page`, `pageSize`) and redacts wholesale pricing for guests.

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
