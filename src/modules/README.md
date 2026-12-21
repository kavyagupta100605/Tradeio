# MarketBridge Modular Feature Architecture

Each domain module lives under `src/modules/<module-name>/` with clear MVC-inspired separation:
- `components/` — Presentation / View components
- `controllers/` — Request handling & orchestration (when module-specific)
- `services/` — Business logic & validation rules
- `repositories/` — Data access interfaces & adapters
- `hooks/` — Client data hooks (TanStack Query / Zustand selectors)
- `types/` — Module-specific TypeScript types
- `schemas/` — Zod validation schemas

## Active Modules in Foundation
- `products/` — `useProductsQuery`, `PriceDisplay` (guest price locking), `InventoryUnconfiguredState`.

## Planned Modules (Added Milestone-by-Milestone)
- `home/`, `catalog/`, `categories/`, `brands/`, `inventory/`, `search/`
- `authentication/`, `retailer/`, `cart/`, `wishlist/`
- `sell/`, `support/`, `newsletter/`, `reviews/`, `notifications/`, `location/`, `preferences/`

No empty placeholder directories are created until each module is actively implemented.
