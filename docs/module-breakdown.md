# Module Breakdown & Dependencies

**Project:** MarketBridge  
This document divides the marketplace into clear, manageable **modules** (independent feature blocks) and shows how they depend on each other so we can build and test one piece at a time.

---

## 1. Core Modules List

| # | Module | Purpose (Plain English) | Phase | Key Dependencies |
| --- | --- | --- | --- | --- |
| 1 | **App Shell & Navigation** | Shared desktop 2-tier header, mobile header, fixed mobile bottom tab bar, footer, and brand logo. | Phase 1 | `location`, `language`, `auth`, `cart`, `wishlist` |
| 2 | **Design System / UI Kit** | Reusable building blocks: buttons, cards, badges, inputs, modals, drawers, tabs, accordions, price display, empty states. | Phase 1 | None (foundational) |
| 3 | **Catalog & Search** | Product listing data, category filtering, brand/price/RAM-storage/rating/availability sidebar, search bar, active chips, sort, pagination. | Phase 1 | `ui`, `product-data`, `auth` (for locked prices) |
| 4 | **Product Detail (PDP)** | Image gallery, specs, SKU/model info, variant switching (RAM/Storage & Color), related products, Overview/Reviews/Q&A tabs. | Phase 1 | `ui`, `catalog`, `auth`, `cart`, `wishlist` |
| 5 | **Homepage & Merchandising** | Hero carousel, promo marquee ticker, Best Sellers grid, How It Works, value props, CTA band. | Phase 1 | `ui`, `catalog`, `auth`, `cart`, `wishlist` |
| 6 | **Demo Auth & Price Locking** | Phase 1 simulated login/logout modal, guest price blur component, and demo retailer/KYC state toggle. | Phase 1 (Demo) → Phase 2 (Real) | `ui` |
| 7 | **Cart** | Add/remove variants, adjust quantities, order subtotal preview (respects price lock), empty state. | Phase 1 (Local) → Phase 2 (Server) | `ui`, `catalog`, `auth` |
| 8 | **Wishlist** | Save/unsave favorite products, empty state with sign-in prompt, stock-alert UI placeholder. | Phase 1 (Local) → Phase 2 (Server) | `ui`, `catalog`, `auth` |
| 9 | **Location & Language Preferences** | `Deliver to` state/city picker and language selector onboarding screen (8 language options; preference stored locally in Phase 1). | Phase 1 (UI/Pref) → Phase 3 (Full i18n) | `ui` |
| 10 | **Sell to MarketBridge** | Buyback landing page with benefit cards and simple trade-in inquiry form (mock submit in Phase 1). | Phase 1 (Form) → Phase 2 (Workflow) | `ui` |
| 11 | **Support & Policies** | Help/contact page and clean template pages for Terms, Privacy, Shipping, Grievance, Security, and Onboarding policies. | Phase 1 | `ui` |
| 12 | **Account & KYC Verification** | Retailer profile, saved addresses, business GST/document upload flow, and verification status tracker (`Not Submitted`, `Under Review`, `Approved`, `Rejected`). | Phase 1 (UI Preview) → Phase 2 (Real) | `auth`, `ui` |
| 13 | **Checkout & Orders** | Bulk checkout summary, MOQ checks, payment integration, order history, and status timeline. | Phase 2 | `auth`, `kyc`, `cart`, `location` |
| 14 | **Live Auctions** | Real-time bulk bidding room with countdowns and bid history. | Phase 3 | `auth`, `kyc`, `catalog`, real-time backend |
| 15 | **Admin Operations** | Manage products, variants, banners, KYC approvals, and orders. | Phase 3 | `auth`, `catalog`, `kyc`, `orders` |

---

## 2. Module Dependency Diagram

```mermaid
flowchart TD
    UI["Design System / UI Kit"] --> Shell["App Shell & Navigation"]
    UI --> Auth["Demo Auth & Price Locking"]
    UI --> Prefs["Location & Language Prefs"]
    UI --> Catalog["Catalog & Search"]
    Catalog --> Home["Homepage & Merchandising"]
    Catalog --> PDP["Product Detail (PDP)"]
    Auth --> Catalog
    Auth --> PDP
    Auth --> Cart["Cart"]
    Auth --> Wishlist["Wishlist"]
    Auth --> Account["Account & KYC"]
    PDP --> Cart
    PDP --> Wishlist
    Cart --> Shell
    Wishlist --> Shell
    Prefs --> Shell
    Account --> Checkout["Checkout & Orders (Phase 2)"]
    Cart --> Checkout
    Catalog --> Auctions["Live Auctions (Phase 3)"]
    Account --> Auctions
```

---

## 3. Recommended Build Order (Lowest Risk First)

1. **Foundation:** Design System / UI Kit + TypeScript types + Sample catalog data.
2. **State Helpers:** Demo Auth & Price Locking + Cart + Wishlist + Location/Language preferences.
3. **App Shell:** Desktop 2-tier header, mobile header + bottom nav, footer.
4. **Core Shopping Pages:** Homepage → Catalog/Search → Product Detail Page.
5. **Supporting Pages:** Cart, Wishlist, Account/KYC preview, Sell to MarketBridge, Support, Policies, Language Selection.
6. **Polish & Testing:** Responsive checks (desktop + `390×844` mobile), empty/error states, accessibility pass, production build check.
