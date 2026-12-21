# Research: Confirmed Observations

**Project:** MarketBridge (Independent B2B Electronics Marketplace)  
**Reference Site Inspected:** `https://www.tradioglobal.com/`  
**Inspection Method:** Read-only browser inspection (desktop & mobile `390×844` viewports, unauthenticated) + public web search.  
**Important:** No sign-in, account creation, form submission, or bypass of access controls was performed.

---

## 1. Confirmed Live Website Observations (`tradioglobal.com`)

These items were **directly observed** in Chrome on the publicly accessible pages of `https://www.tradioglobal.com/`.

### 1.1 General Load & Identity
- Page loaded cleanly (`200 OK` visually rendered) at `https://www.tradioglobal.com/` with page title `Tradio`.
- Tagline in logo: *"Tune in, Trade Better"*.
- One unauthenticated console error observed on load: HTTP `401` (likely a session check).
- Footer identifies the operator as **Tradio Global LLP**, headquartered in Pune, Maharashtra, India (copyright `2025`).
- Positioned as a **B2B** (*business-to-business*) electronics sourcing and distribution platform for **GST-verified retailers**.

### 1.2 Header & Navigation (Desktop)
Two-tier header layout:
- **Top bar (dark charcoal):**
  - Brand logo
  - Location selector: `Deliver to — Select State/City`
  - Search bar with placeholder `"Search by Product Name, Brand, or SKU"` and orange search button
  - Language switcher button: `English - EN` (`Select Language`)
  - Primary button: `Login / Sign Up` (orange)
- **Secondary bar (white):**
  - Left side: `All Devices`, `Smartphones`, `Accessories`, vertical divider, highlighted orange `Sell to Tradio` button
  - Right side: `Help`, `Wishlist`, `Cart`, `Account`

### 1.3 Homepage Sections (Top to Bottom)
1. **Hero Carousel Banner:** Full-width rounded slider with pagination dots (2 slides observed: a featured smartphone launch and an Advance Booking / Coming Soon promo).
2. **Sale Ticker / Marquee Strip:** Horizontal scrolling promotional announcement strip.
3. **Best Sellers Product Grid + `Load More` button:**
   - Displays cards across brands including IQOO, Motorola, Nothing, OnePlus, POCO, Redmi, Realme, and Samsung.
   - Each card includes: status badge (`New`, `Trending`, or `Best Seller`), wishlist heart icon, product image, uppercase brand label, product title, rating/review count, quick spec line (`8 RAM | 128 GB`), interactive `Storage & RAM` variant pills, interactive `Color` swatch buttons, price area (`₹` price, optional strikethrough MRP, `% OFF` badge), and CTA button `Sign in to see prices & buy`.
4. **How It Works (3 steps):** `Browse Listings` → `Sign In and Place Order` → `Track Delivery`.
5. **Value Props (6 items):** `100% Genuine Products`, `Verified Buyers Only`, `Order Updates on WhatsApp`, `Clear, Transparent Pricing`, `Dedicated Account Support`, `Fast, Reliable Dispatch`.
6. **Bottom CTA Band:** Heading inviting retail electronics businesses to sign up + `Get Started Today` button.
7. **Footer (dark background):**
   - Brand block + B2B description
   - **Products:** `Smartphones`, `Tablets`, `Accessories`, `Laptops`
   - **About:** `Contact Us` (`/support`), `About Us` (plain text in snapshot)
   - **Consumer Policy:** `Terms of Use`, `Privacy`, `Grievance Redressal`, `Data Sharing & Partner Governance`, `Security`, `Customer Onboarding & Data Retention`, `Shipping & Delivery`
   - **Follow Us:** Facebook, LinkedIn, Instagram, WhatsApp
   - **Office Address** (Pune, Maharashtra)
   - **Newsletter Form:** *"Get Updates in Your Inbox"* (`Enter Email Address` + `Subscribe`)
   - Global floating bottom-right toast: `Enable push notifications` (`Enable` / dismiss `×`)

### 1.4 Public Sub-Pages Observed
- **All Devices (`/?category=All+Devices`):** Left filter sidebar + hero carousel + product grid + pagination (`Previous`, `1`, `2`, `Next`).
  - Sidebar filters: `Clear All`, `"Search filters..."` input, collapsible accordions for `Categories` (Accessories, Laptop, Smartphones, Tablets), `Price Range` (min/max inputs + dual slider `0–100000`), `Brands` (Apple, HP, IQOO, Lava, Motorola, Nothing + `+ Show More`), `RAM / Storage` (multiple combos + `+ Show More`), `Rating` (collapsed), `Availability` (collapsed).
  - *Observed UI issue to avoid in MarketBridge:* The max price input slightly clipped `10,00,000` inside a narrow box.
- **Smartphones (`/?category=Smartphones`):** Same catalog layout with `Smartphones` pre-checked and displayed as a removable filter chip.
- **Product Detail (`/product/<id>/` — IQOO Z11xa 5G):**
  - Left thumbnail strip + main image; right product details & variant selectors.
  - Visible fields: Badge (`NEW`), `Wishlist` & `Share` buttons, title, tagline, review count, **visually blurred price + MRP**, crisp `% OFF` badge, `Inclusive of all taxes`, stock status (`Out of Stock`), `SKU`, `Model Number`, `Storage & RAM (Variant)` selector, `Color` thumbnail swatches, `Sign in to see prices & buy` CTA.
  - Tabs below: `Overview`, `Reviews`, `Questions & Answers`.
  - `Related Products` grid below tabs.
- **Sell to Tradio (`/sell-to-bora`):** Centered hero (*"Sell Your Products to Us"*) + 3 benefit cards (`Best Prices`, `Quick Process`, `Free Pickup`). No interactive form visible on the public page.
- **Help & Support (`/support`):** Breadcrumb (`My Account > Help and Support`), chat hours (`Mon - Sat, 9:00 AM - 7:00 PM`), email (`info@tradioglobal.com`), phone (`8877007777`), office address.
- **Cart (`/cart`):** Logged-out empty state with `Continue Shopping` button.
- **Wishlist (`/wishlist`):** Logged-out empty state with `Sign In` prompt banner mentioning syncing across devices and stock alerts.
- **Language Selection (`/language-selection`):** Shown when clicking `Account` while logged out. Supports **8 languages**: English, Hindi, Marathi, Telugu, Gujarati, Bengali, Tamil, Assamese, with `Back`, `Continue`, and `Skip for now`.

### 1.5 Mobile Layout (`390×844` Viewport)
- Adds a top black announcement bar (`Free Delivery across India`).
- Collapses desktop header into logo + hamburger menu.
- Shows a full-width rounded search bar below the header.
- Compact secondary row with `Categories` toggle, `Sell to Tradio` pill, and Help/Wishlist/Cart/Account icons.
- Product cards stack cleanly in a **single column**.
- Fixed bottom navigation bar: `Home`, `Sell`, `Cart`, `Account`.
- *Observed UI issue to avoid in MarketBridge:* The floating push-notification banner partially overlapped the first product card above the bottom bar.

---

## 2. Features Mentioned Only in External Public Sources

These details came from **public app store listings (Google Play / Apple App Store) and public search snippets**, **NOT** directly observed on the live public website:

- **Live Auctions / Real-Time Bulk Bidding:** Mentioned on the Apple App Store listing; not visible on the public web homepage (may be app-only or login-gated).
- **24-Hour Dispatch SLA:** Public listings mention typical dispatch within 24 hours.
- **Integrated Payment Gateways & Secure Checkout:** Mentioned in public store descriptions.
- **Dedicated Account Managers:** Referenced in external listings and briefly echoed in homepage value props.
- **Automated WhatsApp Order Tracking Updates:** Referenced in both public listings and homepage value props (actual integration not publicly testable).
- **Mobile Apps:** Native apps available on Google Play and Apple App Store.
- **Parent Group:** External search notes Tradio as a B2B venture associated with BoraMultiCorp (also consistent with legacy route slug `/sell-to-bora` seen on the site).
