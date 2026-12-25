# Data Model (Conceptual)

**Project:** MarketBridge  
This document defines the **core data structures (entities)** our TypeScript types and future database will use.  
*Note: No API endpoints are defined here—Phase 1 uses typed local sample data and browser storage.*

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
    Category ||--o{ Product : contains
    Brand ||--o{ Product : makes
    Product ||--|{ ProductVariant : has
    Product ||--o{ Review : receives
    Product ||--o{ ProductQuestion : has
    User ||--o| KycProfile : submits
    User ||--o| Cart : owns
    Cart ||--o{ CartItem : contains
    ProductVariant ||--o{ CartItem : referenced_by
    User ||--o{ WishlistItem : saves
    Product ||--o{ WishlistItem : saved_in
```

---

## 2. Core Entities & Key Fields

### `Category`
- `id`: string
- `slug`: string (`"smartphones"`, `"tablets"`, `"laptops"`, `"accessories"`)
- `name`: string
- `description`: string

### `Brand`
- `id`: string
- `slug`: string
- `name`: string (e.g., Apple, Samsung, OnePlus, Motorola, Nothing, HP)

### `Product`
- `id`: string
- `slug`: string (used in `/product/[slug]`)
- `title`: string
- `tagline`: string
- `brandId`: string
- `categoryId`: string
- `sku`: string
- `modelNumber`: string
- `badge`: `"new" | "trending" | "best-seller" | null`
- `rating`: number
- `reviewCount`: number
- `overview`: string
- `specs`: key-value list (display, processor, battery, warranty, etc.)
- `variants`: list of `ProductVariant`
- `relatedProductIds`: list of strings

### `ProductVariant`
A specific purchasable version of a product:
- `id`: string
- `ram`: string (e.g., `"8 GB"`)
- `storage`: string (e.g., `"128 GB"`)
- `colorName`: string
- `colorHex`: string
- `images`: list of image URLs/paths
- `mrp`: number *(in INR)*
- `wholesalePrice`: number *(hidden/blurred for guests)*
- `discountPercent`: number
- `inStock`: boolean
- `moq`: number *(Minimum Order Quantity — Phase 2 enforcement)*

### `User` (Demo Model in Phase 1, Real in Phase 2)
- `id`: string
- `displayName`: string
- `businessName`: string
- `role`: `"guest" | "retailer" | "admin"`
- `isAuthenticated`: boolean
- `preferredLanguage`: `"en" | "hi" | "mr" | "te" | "gu" | "bn" | "ta" | "as"`
- `deliveryLocation`: `{ state: string; city: string } | null`

### `KycProfile` (Phase 1 Preview, Phase 2 Real)
- `status`: `"not_submitted" | "under_review" | "approved" | "rejected"`
- `businessName`: string
- `gstNumber`: string *(placeholder in Phase 1)*
- `submittedAt`: string | null
- `notes`: string | null

### `CartItem`
- `productId`: string
- `variantId`: string
- `quantity`: number
- `addedAt`: string

### `WishlistItem`
- `productId`: string
- `variantId`: string | null
- `notifyOnStock`: boolean *(UI placeholder in Phase 1)*
- `addedAt`: string

### `Review` & `ProductQuestion`
- **Review:** `id`, `productId`, `authorName`, `rating`, `comment`, `createdAt`
- **ProductQuestion:** `id`, `productId`, `question`, `answer`, `askedBy`, `createdAt`

### `HeroBanner` & `TickerAnnouncement`
- **HeroBanner:** `id`, `eyebrow`, `title`, `subtitle`, `ctaLabel`, `ctaHref`, `imageUrl`, `highlights`
- **TickerAnnouncement:** `id`, `text`, `href`

### `SellInquiry` (Mock Submit in Phase 1)
- `id`: string
- `category`: string
- `brandAndModel`: string
- `estimatedQuantity`: number
- `condition`: string
- `contactName`: string
- `contactEmail`: string
- `createdAt`: string

### `NewsletterSubscription` (Mock Submit in Phase 1)
- `email`: string
- `subscribedAt`: string

### `PolicyDocument`
- `slug`: string
- `title`: string
- `lastUpdated`: string
- `sections`: list of `{ heading: string; body: string }`

---

## 3. Live Phase 2 PostgreSQL Models (`prisma/schema.prisma`)

The following tables are live in Neon PostgreSQL via Prisma migrations (`prisma/migrations/`):
- `User` (`role`: `RETAILER | ADMIN | SUPER_ADMIN`, `permissions: AdminPermission[]`, `mustChangePassword`, `isActive`)
- `Session` (`tokenHash` SHA-256 unique, `expiresAt`, cascade delete on user)
- `KycProfile` (`userId` unique, `gstNumber` unique, `status`: `NOT_SUBMITTED | UNDER_REVIEW | APPROVED | REJECTED`, `reviewNotes`)
- `WishlistItem` (`@@unique([userId, productId])`, per-user saved products)
- `Category`, `Brand`, `Product`, `ProductVariant` (unique `sku`, `stockQuantity`, `moq`, `wholesalePrice`, `availabilityStatus`)
- `Order`, `OrderItem`, `OrderStatusEvent`
- `AdminAuditLog` (`actorId`, `targetUserId`, `action`, `beforeJson`, `afterJson`, `createdAt`)

## 4. Planned Hybrid Catalog Photo Model (For External Inventory API)
Because the production inventory API sends full product details **without photos**, admins with the `PRODUCTS` permission will upload photos keyed by `sku`:
- **`ProductImage` (planned):** `id`, `sku` (indexed), `url` (object storage/CDN URL), `storageKey`, `alt`, `sortOrder`, `isPrimary`, `uploadedById`, `createdAt`.
- See [System Architecture](./architecture/architecture.md#2-hybrid-catalog-architecture-inventory-api--admin-sku-photos) for the full design rationale.

## 5. Future Entities (Phase 3)
- `Address` (saved delivery/billing addresses)
- `AuctionLot` & `Bid` (Phase 3)
