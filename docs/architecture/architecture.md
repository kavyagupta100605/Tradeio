# MarketBridge — System Architecture

**Stack:** Next.js `15.5.31` (App Router) · React `19` · TypeScript (strict) · Tailwind CSS `3.4` · Prisma `6.19.3` + Neon PostgreSQL · Zustand · TanStack Query · Axios · React Hook Form · Zod · Vitest · Playwright

This document explains how MarketBridge works in production, how our state/validation/database layers fit together, and **how real catalog data from an external inventory API will merge with Admin-uploaded photos keyed by `sku`**.

---

## 1. High-Level Production Architecture

```mermaid
flowchart LR
    INV["External Inventory Software API\n(specs, description, stock, MOQ, price — NO photos)"]
    ADM["Admin Product Role\n(RBAC: PRODUCTS permission)"]
    STORE["Object Storage / CDN\n(Cloudflare R2 / S3 / Vercel Blob)"]
    DB["Neon PostgreSQL (Prisma)\n(Users, Sessions, KYC, Orders, Audit Logs, ProductImage metadata)"]
    API["Next.js Server & API Routes\n(Zod + Auth + RBAC + Merge Layer)"]
    UI["Browser Client\n(React + TanStack Query + Zustand)"]

    INV -->|"Live/synced product data (by SKU)"| API
    ADM -->|"Upload photo by SKU"| API
    API -->|"Store binary file"| STORE
    API -->|"Save URL + SKU + sortOrder"| DB
    API -->|"Merge catalog data + SKU photos"| UI
    STORE -->|"Fast CDN image delivery"| UI
```

---

## 2. Hybrid Catalog Architecture: Inventory API + Admin SKU Photos

### The Real-World Requirement
When deployed:
1. Our **external inventory software API** supplies everything about each product variant (title, brand, category, description, specifications, `sku`, `stockQuantity`, `moq`, wholesale price) — **with NO product photos**.
2. An admin user with the **`PRODUCTS`** permission (or **`SUPER_ADMIN`**) uploads photos for each model/variant **keyed by `sku`**.
3. Those photos are associated with the matching `sku` and served automatically on the storefront (`/`, `/catalog`, `/product/[slug]`, `/cart`, `/wishlist`).

### My Architectural Thoughts: Should Photos Be Saved *Directly Inside* PostgreSQL?

**Short answer: Save the image *metadata and URLs* in PostgreSQL, and save the actual image *files* in Object Storage (Cloudflare R2, AWS S3, or Vercel Blob).**

Here is the honest trade-off:

| Approach | How It Works | Pros | Cons | Verdict |
| --- | --- | --- | --- | --- |
| **A. Object Storage + URLs in PostgreSQL** | Upload binary file to R2 / S3 / Blob; store `{ sku, url, alt, sortOrder, isPrimary }` in Neon PostgreSQL. | Fast CDN loading, keeps DB small & cheap, fast backups, no serverless payload limits, easy image resizing/WebP. | Requires one extra storage bucket/env var. | **Recommended for production** |
| **B. Raw Bytes (`bytea`/Base64) in PostgreSQL** | Store image file bytes directly inside a PostgreSQL column. | Zero extra storage service; simple for tiny prototypes. | Bloats Neon DB size & cost quickly, slows queries & backups, no CDN caching, hits Next.js/serverless size limits, Base64 adds ~33% overhead. | **Not recommended beyond a tiny prototype** |

> **Why Approach A fits MarketBridge best:** Your `ProductImage` table stays tiny (a few hundred bytes per image) so Neon PostgreSQL stays fast and inexpensive for orders, sessions, KYC, and audit logs — while browsers load crisp images directly from a CDN.

### Planned `ProductImage` Table (Keyed by `sku`)

Keep `sku` as a plain indexed string (instead of a strict cascading foreign key) so **if the inventory API temporarily removes or syncs a product, you don't accidentally lose uploaded photos.**

```prisma
model ProductImage {
  id           String   @id @default(cuid())
  sku          String
  url          String   // CDN / object storage URL (never raw bytes in prod)
  storageKey   String?  // Object storage key for clean deletion
  alt          String?
  sortOrder    Int      @default(0)
  isPrimary    Boolean  @default(false)
  uploadedById String?  // Admin/Worker user ID (for accountability)
  createdAt    DateTime @default(now())

  @@index([sku])
}
```

### How the Merge Works at Read Time (`ProductService` / API)
1. Fetch product/variant data from the external inventory API (`sku` list).
2. Query `prisma.productImage.findMany({ where: { sku: { in: skus } }, orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] })` in **one** batched query (avoids N+1 database queries).
3. Attach matching images to each variant by `sku`.
4. If a variant has **no uploaded photo yet**, return `images: []` so the UI displays a clean neutral placeholder (never crash, never reuse another model's photo).
5. **Security:** Guest users still receive redacted wholesale pricing (`price: null`), even when product photos are public.

### Admin Photo Upload Workflow (`PRODUCTS` Permission Only)
1. Protect both endpoints with `requireAdminPermission('PRODUCTS')`:
   - `POST /api/admin/products/images` — upload photo for a `sku`
   - `DELETE /api/admin/products/images/[id]` — delete photo (and remove from object storage)
2. Validate uploads strictly:
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp` *(reject SVG uploads from users to prevent XSS).*
   - Max file size (e.g., `5 MB`).
   - Log `PRODUCT_IMAGE_UPLOADED` / `PRODUCT_IMAGE_DELETED` in `AdminAuditLog`.
3. In `/admin/products`, show a **"Missing Photo" filter/badge** so the product worker can immediately spot new SKUs from the inventory API that still need photos.

### Edge Cases to Plan For
- **Shared model photos:** Allow assigning one uploaded photo to multiple SKUs (or copying the URL across color-matched variants) so workers don't upload the same image 4 times for `8GB/128GB` and `12GB/256GB` of the same color.
- **Discontinued SKUs:** Keep a periodic check/cleanup view in `/admin/products` for `ProductImage` rows whose `sku` no longer exists in the inventory API.
- **Environment switch:** Use `MARKETBRIDGE_DATA_PROVIDER=backend` in production (never `demo`, which is strictly rejected when `NODE_ENV === 'production'`).

---

## 3. Production Roles of Database, Zustand & Zod

Even after deploying to a real database, **all three work together**:

- **PostgreSQL + Prisma (Neon):** Permanent server-side source of truth for `User`, `Session`, `KycProfile`, `WishlistItem`, `Order`, `OrderItem`, `OrderStatusEvent`, `Product`, `ProductVariant`, `AdminAuditLog`, and (planned) `ProductImage`.
- **Zustand (`src/store/`):** Browser-side UI state (`language`, `location`, `cart` before checkout, cached `displayName`/`role` for instant header rendering). **The server never trusts Zustand for pricing, stock, or permissions.**
- **Zod (`src/server/validators/` & API routes):** Runtime validation gatekeeper on both forms and server APIs (emails, passwords, GSTINs, query params, RBAC permission arrays, and env vars).

---

## 4. Security & Admin RBAC Architecture *(Implemented)*

- **Authentication:** `bcryptjs` (12 rounds) + random session token stored only as SHA-256 hash in `Session` table, sent in HTTP-only `mb_session` cookie.
- **Rate Limiting:** In-memory protection on `/api/auth/login` (5 attempts / 15m per IP+email, resets on success) and `/api/auth/register` (10 / 15m per IP).
- **Admin RBAC (`docs/architecture/admin-rbac-plan.md`):**
  - Roles: `RETAILER`, `ADMIN` (worker), `SUPER_ADMIN`.
  - Assignable module permissions: `DASHBOARD`, `KYC`, `CUSTOMERS`, `PRODUCTS`, `ORDERS`.
  - Server-side guards (`requireAdminPermission`, `requireSuperAdmin`, `requirePasswordChangeSession`) enforced on **every API route AND every admin page** (never just `layout.tsx`).
  - Temporary password workers are blocked with `403 PASSWORD_CHANGE_REQUIRED` until they change their password via `/admin/change-password`.
  - Workers are **soft-disabled** (`isActive = false`) inside `prisma.$transaction` with `tx.session.deleteMany` to revoke sessions immediately while keeping `AdminAuditLog` history.
  - `/admin` dashboard queries and widgets are strictly scoped to the worker's granted permissions.

---

## 5. Related Documents
- [MVC Overview](./mvc-overview.md)
- [Admin RBAC Plan (Implemented)](./admin-rbac-plan.md)
- [Data Model](../data-model.md)
- [API Contracts](../api/contracts.md)
- [Handover Guide](../HANDOVER.md)
