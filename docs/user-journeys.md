# User Journeys

**Project:** MarketBridge  
Step-by-step walkthroughs of how different people will use the marketplace.

---

## Journey 1: Guest Browsing & Locked Pricing (Phase 1)
1. **Land on Homepage (`/`):** Guest sees the hero slider, promo ticker, and Best Sellers grid.
2. **Explore Variants Inline:** Guest clicks a `8/256 GB` pill and a different color swatch right on a product card—the card updates smoothly.
3. **See Locked Price:** Prices appear visually blurred with a lock hint and a `"Sign in to see prices & buy"` button.
4. **Filter Catalog (`/catalog`):** Guest clicks `Smartphones`, uses the price slider and brand checkbox, sees an active filter chip, and clears filters with `Clear All`.
5. **View Product Details (`/product/[slug]`):** Guest browses thumbnails, checks SKU/model/stock status, switches between `Overview`, `Reviews`, and `Questions & Answers` tabs.

---

## Journey 2: Demo Sign-In & Unlocking Wholesale Prices (Phase 1)
1. **Trigger Sign-In:** Guest clicks `Login / Sign Up` in the header or `"Sign in to see prices & buy"` on a product card/page.
2. **Demo Auth Modal Opens:** Explains clearly that Phase 1 uses a **demo authentication flow** (no real password or personal data needed).
3. **Sign In as Demo Retailer:** User clicks `"Continue as Demo Retailer"`.
4. **Prices Unlock Immediately:** Across the homepage, catalog, product detail page, and cart, wholesale prices (`₹`), MRP strikethrough, and `% OFF` badges become crisp and readable.
5. **Test KYC States (Optional):** In `/account`, the user can switch demo KYC status between `Not Submitted`, `Under Review`, and `Approved` to see how verified vs. pending retailers experience the app.

---

## Journey 3: Adding to Cart & Wishlist (Phase 1)
1. **Save Favorite:** User clicks the heart icon on a product card or product detail page → item is saved to `Wishlist` (`/wishlist`) in browser storage.
2. **Add to Cart:** Signed-in (demo) user selects RAM/Storage + Color variant and clicks `Add to Cart` → header/bottom-bar cart count updates immediately.
3. **Manage Cart (`/cart`):** User adjusts item quantities (`+` / `-`), removes an item, and reviews the subtotal preview.

---

## Journey 4: Setting Delivery Location & Language (Phase 1)
1. **Location:** User clicks `Deliver to — Select State/City` in the header, selects a state/city, and sees the header update.
2. **Language:** User opens the language switcher or `/language`, picks from 8 languages, and clicks `Continue` (saved locally; full translated copy comes in Phase 3).

---

## Journey 5: Selling Electronics to MarketBridge (Phase 1)
1. **Open `/sell`:** User clicks the highlighted `Sell to MarketBridge` button.
2. **Read Benefits:** Reviews `Best Prices`, `Quick Process`, and `Free Pickup`.
3. **Submit Inquiry (Mock):** Fills out a simple form (device type, brand/model, approximate quantity, contact email/phone placeholder) and sees an instant confirmation message—no data leaves the browser in Phase 1.

---

## Journey 6: Business KYC & Real Checkout (Phase 2)
1. **Register Account:** Retailer creates a real account with verified business contact info.
2. **Submit KYC:** Retailer enters store name, GST number, business address, and uploads required verification documents on `/account/kyc`.
3. **Status Tracking:** Retailer views live status (`Under Review` → `Approved`).
4. **Checkout & Track:** Once approved, retailer adds bulk quantities (meeting MOQ), completes payment on `/checkout`, and tracks delivery updates on `/account/orders/[orderId]`.

---

## Journey 7: Participating in Live Auctions (Phase 3)
1. **Browse Lobby (`/auctions`):** Approved retailer checks upcoming and active bulk device lots.
2. **Place Bids (`/auctions/[auctionId]`):** Joins a live room, views countdown timer and current highest bid, and submits a higher bid in real time.
