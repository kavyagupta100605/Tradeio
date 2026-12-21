# MarketBridge Documentation Gap & Consistency Audit

**Auditor:** `marketbridge-research`  
**Date:** 2026-12-21  
**Scope:** Read-only cross-check of all 9 documentation files inside `E:\Tradeio\docs\`.  
**Note:** Saved inside `docs/research/` by the main coordinator because the `marketbridge-research` subagent runs in a read-only session.

---

## 1. Completed Work
- Read and cross-checked all 9 documentation files in `E:\Tradeio\docs\`:
  - `research/confirmed-observations.md`
  - `research/assumptions-and-unknowns.md`
  - `product-requirements.md`
  - `module-breakdown.md`
  - `route-map.md`
  - `user-journeys.md`
  - `data-model.md`
  - `technical-architecture.md`
  - `implementation-roadmap.md`
- Completed a 5-category gap and consistency audit separating **confirmed observations** from **assumptions / unverified items**.

---

## 2. Files Read / Modified
- **Read:** All 9 files inside `E:\Tradeio\docs\`.
- **Modified:** Created `docs/research/documentation-audit.md` only (no other docs or code touched).

---

## 3. Key Findings

### Category 1: Missing or Under-Scoped Modules (`module-breakdown.md`)
- **Newsletter Subscription** *(Confirmed in live footer, PRD, Data Model)*: Omitted as a named responsibility in `module-breakdown.md`.
- **Reviews & Q&A Submission / Moderation** *(Confirmed tabs in PDP; unverified submission UI)*: Only display tabs are noted; no Phase 2 submission/moderation scope.
- **Notifications & Alerts** *(Confirmed value prop + push prompt + Wishlist stock alert)*: No dedicated Notifications/Alerts module in `module-breakdown.md`.
- **Analytics & Recommendations** *(PRD Phase 3)*: Missing from `module-breakdown.md`.
- **Product Sharing** *(Confirmed on PDP)*: `Share` button observed on PDP is not scoped in `module-breakdown.md` or `product-requirements.md`.

### Category 2: Incomplete User Journeys (`user-journeys.md`)
- No **Search / No-Results** journey.
- No **Out-of-Stock / Back-in-Stock** journey.
- No **Newsletter Signup** journey.
- No **Support / Policy Discovery** journey (including unknown slug `404`).
- No **Mobile Navigation / Filter Drawer** journey (`390×844`).
- No **Error / Empty States** (empty cart, empty wishlist, invalid product slug, `/sell` form validation).
- **Guest Cart Behavior** gap (what happens when a guest clicks `Add to Cart` or signs out with items in cart).
- No **Admin Journey** (Phase 3).

### Category 3: Missing or Inconsistent Route Documentation (`route-map.md`)
- **`About Us` (`/about`)** not documented or marked out of scope.
- **`/catalog` filter query params** (`priceMin`, `priceMax`, `ram`, `storage`, `rating`, `availability`) not explicitly listed.
- **Policy count mismatch:** `route-map.md` and `confirmed-observations.md` list **7** policies (including `data-sharing`); `module-breakdown.md` lists only **6**.
- **Phase 2 auth routes:** Missing `/auth/forgot-password` or verification route notes.
- **Not Found / `404` handling** (`not-found.tsx`) not documented for invalid `/product/[slug]` or `/policy/[slug]`.

### Category 4: Unverified Assumptions Treated as Scope
- **8 Languages:** Confirmed on `/language-selection`, but immediate UI translation is unverified (properly deferred to Phase 3).
- **Category-Specific Filters:** `Tablets`, `Laptops`, and `Accessories` were not inspected live; `RAM / Storage` may not apply to accessories.
- **Sell-to-Platform Inquiry Form:** Confirmed `/sell-to-bora` has no public form; MarketBridge's `/sell` form is an intentional addition.
- **MOQ rules:** Deferred to Phase 2; real values remain unverified.
- **24-Hour Dispatch SLA & Live Auctions:** Mentioned only in external app-store listings, not on the live website.

### Category 5: Inconsistencies Between Research & Requirements
1. **Mobile Bottom Tab Bar:** Reference site has **4 tabs** (`Home`, `Sell`, `Cart`, `Account`); MarketBridge docs specify **5 tabs** (adding `Catalog`).
2. **Desktop Header Sub-Bar:** Reference site has `All Devices`, `Smartphones`, `Accessories`; MarketBridge adds `Tablets` and `Laptops`.
3. **Price Visibility on Guest Cards:** Reference homepage cards show price area while PDP blurs prices; MarketBridge blurs prices **everywhere** for guests via `<PriceDisplay />` (stricter & consistent).
4. **Policy Count Mismatch:** 7 policies in `confirmed-observations.md` / `route-map.md` vs. 6 in `module-breakdown.md`.
5. **SKU Placement in Data Model:** `sku` is currently on `Product` rather than per `ProductVariant`.

---

## 4. Unresolved Issues / Open Questions
1. Hide `RAM / Storage` filters when `category=Accessories` is selected on `/catalog`?
2. Should guests be able to add items to `/cart` with blurred prices, or must they sign in first?
3. Add a simple `/about` page in Phase 1 or keep out of scope?
4. On an `Out of Stock` variant, should the primary CTA be disabled (`Out of Stock`) or switch to `Notify Me`?
5. Are placeholder sections acceptable for all 7 policy slugs in Phase 1?
