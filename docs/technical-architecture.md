# Technical Architecture

**Project:** MarketBridge  
**Core Stack:** **Next.js (App Router)** + **TypeScript** + **Tailwind CSS** *(recommended styling utility for clean, responsive layouts)*

> **Beginner-Friendly Explanation:**
> - **Next.js App Router:** The framework that turns folders into website pages and keeps pages fast.
> - **TypeScript:** JavaScript with strict labels ("types") so mistakes are caught early before you run the site.
> - **Feature-based architecture:** Instead of dumping every file into one giant folder, we group files by feature (like `catalog`, `cart`, `auth`) so it’s easy to find and change things later.

---

## 1. Recommended Modular Folder Structure

```text
src/
  app/                        # Website pages (Next.js App Router)
    layout.tsx                # Shared shell: header, footer, mobile bottom nav
    globals.css               # Global theme variables & base styles
    page.tsx                  # Homepage (/)
    catalog/page.tsx          # Catalog & Search (/catalog)
    product/[slug]/page.tsx   # Product Detail Page (/product/[slug])
    sell/page.tsx             # Sell to MarketBridge (/sell)
    cart/page.tsx             # Shopping Cart (/cart)
    wishlist/page.tsx         # Wishlist (/wishlist)
    language/page.tsx         # Language Selection (/language)
    account/page.tsx          # Account & Demo KYC (/account)
    support/page.tsx          # Help & Support (/support)
    policy/[slug]/page.tsx    # Policy Template (/policy/[slug])

  components/
    ui/                       # Reusable basics: Button, Badge, Card, Modal, Tabs, Accordion
    layout/                   # Header, MobileHeader, BottomTabBar, Footer

  features/                   # Modular, feature-based folders
    auth/                     # Demo auth context, Sign-In modal, PriceLock component
    catalog/                  # ProductCard, FilterSidebar, FilterDrawer, SearchBar, Pagination
    product/                  # ImageGallery, VariantSelector, SpecList, ProductTabs
    cart/                     # Cart state (localStorage), CartItemRow, CartSummary
    wishlist/                 # Wishlist state (localStorage), WishlistButton
    home/                     # HeroCarousel, PromoTicker, HowItWorks, ValueProps
    preferences/              # LocationPicker, LanguageSwitcher, 8-language metadata
    sell/                     # SellInquiryForm, BenefitCards
    account/                  # DemoKycCard, ProfileSummary
    support/                  # ContactInfo, SupportFaq

  data/                       # Phase 1 typed sample data (no backend required)
    products.ts
    categories.ts
    brands.ts
    banners.ts
    policies.ts

  types/                      # Shared TypeScript interfaces
    index.ts

  lib/                        # Small helper functions
    format.ts                 # INR currency formatting, discount helpers
    storage.ts                # Safe localStorage read/write helpers
    filters.ts                # Pure functions for search/filter/sort/pagination
```

---

## 2. State & Data Strategy by Phase

### Phase 1 — Local-First, Zero-Backend Friction
- **Catalog data** lives in typed TypeScript files under `src/data/`.
- **Interactive user state** (Demo Auth, KYC demo status, Cart, Wishlist, Delivery Location, Language) uses lightweight React Context providers backed by `localStorage`.
- **No invented API endpoints:** Feature components talk to clean local helper functions (`lib/filters.ts`, context hooks) so Phase 2 can swap in real server calls later without rewriting the UI.

### Phase 2 — Backend & Real Security
- Introduce a real **database** and **authentication provider**.
- **Critical Security Rule:** Move wholesale price hiding to the **server** so unauthenticated guests never receive real wholesale prices in the browser payload. (Visual blur in Phase 1 is strictly a UX demo.)
- Add real file storage for KYC/GST documents and payment gateway integration.

### Phase 3 — Real-Time & Scale
- Add real-time communication (e.g., WebSockets) for **Live Bulk Auctions**.
- Add full **i18n** translation dictionaries for all 8 supported languages.
- Add role-protected **Admin** views for inventory, KYC review, and orders.

---

## 3. Guest Price Locking Architecture (Phase 1)

We will encapsulate price locking inside a single reusable `<PriceDisplay />` component in `features/auth/`:
- When `isAuthenticated === false`:
  - Renders a blurred/masked placeholder price + subtle lock icon.
  - Keeps `% OFF` badge optional or readable (matching the inspiration UX).
  - Shows `"Sign in to see prices & buy"` button that opens the Demo Sign-In modal.
- When `isAuthenticated === true`:
  - Renders crisp wholesale price (`₹`), optional strikethrough MRP, `% OFF` badge, and enables `Add to Cart`.

---

## 4. Responsive Layout Rules

- **Mobile-first styling:** Design cleanly for `390px` width first, then expand for tablet (`768px`) and desktop (`1024px+`).
- **Safe bottom padding on mobile:** Add bottom padding to main content so the fixed mobile bottom tab bar never covers the last item or footer.
- **Toast / banner discipline:** Never position floating notifications over product cards or bottom nav controls.
- **Filter ergonomics:** Left sidebar on desktop; slide-over drawer on mobile/tablet.
