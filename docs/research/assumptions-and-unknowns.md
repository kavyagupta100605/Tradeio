# Research: Assumptions and Unknowns

**Project:** MarketBridge  
This document separates what we **cannot verify** on the reference site from the **deliberate design assumptions** we are making for MarketBridge.

---

## 1. Uninspected Public Areas (Not Yet Verified Live)

These areas are publicly accessible on `tradioglobal.com`, but were not expanded or clicked through during the initial read-only pass:

- **Other Category Pages:** `Tablets`, `Laptops`, and `Accessories` (exact category-specific filter options such as screen size, processor, or wattage are unknown).
- **Live Search Results Page:** Exact behavior for search queries, autocomplete suggestions, spelling tolerance, and empty-result states.
- **Location Selector (`Deliver to`):** Whether it uses a modal, pincode input, or state/city dropdown, and how it affects availability/delivery estimates.
- **Header Language Switcher:** Whether switching languages translates the entire UI immediately or only saves a preference.
- **Product Detail Tabs:** Expanded contents and submission UI inside `Reviews` and `Questions & Answers` (and differences between `In Stock` vs. `Out of Stock` items).
- **Login / Sign Up Modal/Page:** Whether authentication uses phone OTP, email/password, or a multi-step onboarding wizard.
- **Policy Documents (`/policy/*`):** Exact business rules inside Terms, Privacy, Grievance, Onboarding, and Shipping policies.

---

## 2. Account-Gated & Private Areas (Intentionally Not Accessed)

We never bypass authentication or submit personal/business documents, so the following remain **unknown** on the reference site:

- **Unblurred Wholesale Pricing:** Exact pricing tiers, GST breakdown format, bulk discounts, or **MOQ** (*Minimum Order Quantity*) rules.
- **KYC / GST Verification Flow:** Exact documents required, form fields, validation steps, and approval turnaround time.
- **Checkout & Payment Flow:** Supported payment methods (UPI, NEFT/RTGS, cards, credit line), shipping options, and invoice format.
- **User Account Dashboard:** Saved addresses, order history, order tracking timeline, return/RMA flow, and account manager contact UI.
- **Stock Alerts:** Exact trigger mechanism (push notification, WhatsApp, email).
- **Live Auctions:** Whether real-time bidding exists on web behind login or exclusively in the mobile apps.
- **Sell-to-Platform Workflow:** Whether an interactive quote/submission form appears after login or is handled via support/WhatsApp.

---

## 3. Deliberate Assumptions for MarketBridge

To move forward cleanly as an independent project, we will use these practical assumptions until replaced by real business decisions:

1. **Independent Brand & Data:** `MarketBridge` is our temporary original brand name. All copy, logos, sample products, prices, and imagery will be original/placeholder data—no proprietary Tradio assets or text will be copied.
2. **Guest Price Locking (Phase 1 Demo):** Guests see visually blurred/locked wholesale prices and a `"Sign in to see prices & buy"` button. In **Phase 1**, a **demo authentication toggle** lets anyone test both the locked guest view and the unlocked verified-retailer view without needing a real backend server.
3. **Currency & Market:** Prices default to **INR (`₹`)** with Indian B2B conventions (GST placeholder fields, state/city delivery selection), since this matches the marketplace model we researched.
4. **No Real Payments or KYC Verification in Phase 1:** Phase 1 uses simulated cart/checkout previews and a mock KYC status tracker (`Not Submitted` → `Under Review` → `Approved`). Real auth, database persistence, and payment gateways belong to **Phase 2**.
5. **Local Browser Persistence in Phase 1:** Cart, Wishlist, Demo Auth state, Delivery Location, and Language Preference are stored in browser storage (`localStorage`) during Phase 1 so the entire app is interactive immediately.
6. **Live Auctions Deferred to Phase 3:** Because real-time bidding requires complex WebSocket infrastructure and moderation, it is treated as an optional **Phase 3** module.
7. **Non-Overlapping Mobile Notifications:** Unlike the overlap noticed on the reference site, MarketBridge will never let floating toasts cover product cards or the fixed mobile bottom navigation bar.
