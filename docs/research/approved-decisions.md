# Approved Product Decisions & Documentation Corrections

**Status:** Approved by Product Owner  
**Date:** 2026-12-21  
**Ownership:** `docs/research/` (managed under `marketbridge-research` ownership rules; existing docs outside `docs/research/` intentionally not modified yet pending coordinator sync).

---

## 1. Product Decisions (Resolving Audit Open Questions)

1. **Accessories Filters:** Hide `RAM / Storage` filters when `category=Accessories` is selected on `/catalog`. Show category-relevant filters instead (e.g., Price Range, Brand, Rating, Availability, accessory type/compatibility).
2. **Guest Cart & Wishlist:** Allow **guests** to add products to both **Cart** and **Wishlist** (stored locally in Phase 1). Keep **all prices locked/blurred** for guests. Require authentication before checkout.
3. **About Us Page:** Include **`/about`** in **Phase 1**.
4. **Out-of-Stock Behavior:** When a selected variant is `Out of Stock`, show a **`Notify Me`** button instead of `Add to Cart`. Implement simulated notification/waitlist functionality in Phase 1 (`localStorage`-backed).
5. **Policy Pages:** Include **all 7 policy pages** in **Phase 1** with individual placeholder content:
   - `/policy/terms-of-use`
   - `/policy/privacy`
   - `/policy/grievance`
   - `/policy/data-sharing`
   - `/policy/security`
   - `/policy/onboarding`
   - `/policy/shipping-delivery`

---

## 2. Additional Approved Corrections

6. **Mobile Bottom Navigation:** Must have **exactly 4 tabs**: `Home`, `Sell`, `Cart`, `Account` (matching the confirmed live layout).
7. **Marketplace Categories:** Include **`Tablets`** and **`Laptops`** as additional categories in MarketBridge (alongside `Smartphones`, `Accessories`, and `All Devices`).
8. **Guest Price Locking:** Apply **consistent guest price locking** across both **product cards** and **product detail pages** (and cart).
9. **SKU Placement in Data Model:** Move `sku` to **`ProductVariant`**. Each sellable variant must have a unique `sku`.
10. **Missing Modules Added to Scope:**
    - `Newsletter Subscription`
    - `Notifications and Alerts`
    - `Product Sharing`
    - `Reviews and Q&A` submission & moderation
    - `Analytics and Recommendations`
11. **Missing User Journeys Added to Scope:**
    - Search and no-results
    - Out-of-stock and back-in-stock (`Notify Me` waitlist)
    - Newsletter signup
    - Support and policy discovery
    - Mobile navigation and filter drawer (`390×844`)
    - Error and empty states
    - Admin journey (Phase 3)
12. **Missing Routes Added to Scope:**
    - `/about`
    - `/auth/forgot-password` (Phase 2)
    - Appropriate verification routes (e.g., `/auth/verify`, Phase 2)
    - `not-found.tsx` (App Router 404 handler)
    - All 7 `/policy/[slug]` routes listed above
13. **Catalog Query Parameters Added to Scope:**
    - `priceMin`, `priceMax`, `ram`, `storage`, `rating`, `availability` (in addition to `category`, `q`, `brand`, `sort`, `page`).

---

## 3. Sync Status Note

Because `marketbridge-research` strictly owns `docs/research/**`, the existing top-level docs (`product-requirements.md`, `module-breakdown.md`, `route-map.md`, `user-journeys.md`, `data-model.md`, `technical-architecture.md`, `implementation-roadmap.md`) have **not** been modified in this step. They are ready to be updated once the product owner authorizes editing those files.
