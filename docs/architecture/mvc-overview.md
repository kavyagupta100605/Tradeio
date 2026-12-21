# MarketBridge MVC-Inspired Modular Architecture

MarketBridge adapts MVC principles cleanly to **Next.js App Router** without forcing legacy patterns:

1. **View / Presentation Layer (`src/app/`, `src/components/`, `src/modules/*/components/`)**
   - Server Components for layout, metadata, and initial backend data fetches.
   - Client Components only for interactive UI (forms, Zustand stores, TanStack Query hooks).
   - Never contains database queries, invented stock, or pricing rules.

2. **Controller / Application Layer (`src/app/api/`, `src/server/controllers/`, `src/server/validators/`)**
   - Parses and validates requests with **Zod**.
   - Calls Services and formats typed HTTP responses (`AppError` mapping).

3. **Service / Business Logic Layer (`src/server/services/`)**
   - Pure business rules: sellable-inventory filtering, MOQ validation, stock checks, and guest pricing redaction.

4. **Repository / Data Access Layer (`src/server/repositories/`)**
   - Dependency-inverted TypeScript interfaces (`ProductRepository`, `InventoryRepository`, `CategoryRepository`, `BrandRepository`, `CartRepository`, `WishlistRepository`).
   - `Api*Repository` adapters talk to the configured backend via Axios.
   - `UnconfiguredDev*Repository` adapters return empty inventory when no backend URL is set.

5. **Domain / Model Layer (`src/types/`)**
   - Strict TypeScript interfaces: `Product`, `ProductVariant` (with unique `sku`, independent stock & `moq`), `Category`, `Brand`, `InventoryRecord`, `Retailer`, `Cart`, `Wishlist`, `Review`, `SellInquiry`.

## Architecture Decision Resolution
When earlier docs differed from `docs/research/approved-decisions.md`, the approved decisions win:
- Mobile bottom navigation has **exactly 4 tabs**: `Home`, `Sell`, `Cart`, `Account`.
- `sku` lives on `ProductVariant` (unique per sellable variant).
- Guest Cart & Wishlist are allowed; prices stay locked; auth required before checkout.
- `/about`, `not-found.tsx`, `/forgot-password`, and all 7 `/policy/[slug]` routes are included.
- Accessories hide `RAM / Storage` filters in `/catalog`.
