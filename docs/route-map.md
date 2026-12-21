# Route Map (Next.js App Router)

**Project:** MarketBridge  
Every page URL we plan to build using the **Next.js App Router** (where folders inside `src/app/` automatically become website URLs).

---

## 1. Phase 1 MVP Routes

| URL Route | Page Name | Access Level | Notes / Query Parameters |
| --- | --- | --- | --- |
| `/` | Homepage | Public | Hero carousel, ticker, Best Sellers, How It Works, value props, CTA, newsletter. |
| `/catalog` | Browse All Devices / Search | Public | Supports query params like `?category=Smartphones`, `?q=Samsung`, `?brand=Apple`, `?sort=popular`, `?page=1`. |
| `/product/[slug]` | Product Detail Page | Public (prices locked for guests) | Dynamic route per product (e.g., `/product/aurora-x5-5g`). Includes Overview, Reviews, Q&A tabs and related items. |
| `/sell` | Sell to MarketBridge | Public | Value props + simple trade-in inquiry form (mock submit in Phase 1). |
| `/cart` | Shopping Cart | Public (prices locked for guests) | Empty state or local cart items with quantity controls and subtotal preview. |
| `/wishlist` | Wishlist | Public (sync prompt for guests) | Saved items stored locally in Phase 1; prompts guests to sign in. |
| `/language` | Language Selection | Public | 8-language onboarding screen (`Back`, `Continue`, `Skip for now`). |
| `/account` | Account & Demo KYC | Public (shows Demo Sign-In prompt if guest) | Phase 1: profile preview, Demo Sign-In/Sign-Out, and interactive KYC status preview. |
| `/support` | Help & Support | Public | Contact hours, email/phone placeholders, office details, simple FAQ. |
| `/policy/[slug]` | Policy Pages | Public | Reusable template for `terms-of-use`, `privacy`, `grievance`, `data-sharing`, `security`, `onboarding`, `shipping-delivery`. |

> **Why `/catalog` instead of crowding `/` with filters?**  
> Keeping filters and pagination on `/catalog` makes the homepage cleaner and faster, while still supporting direct links like `/catalog?category=Smartphones`.

---

## 2. Phase 2 Routes (Planned)

| URL Route | Page Name | Access Level |
| --- | --- | --- |
| `/auth/login` | Sign In | Public |
| `/auth/register` | Business Registration | Public |
| `/account/kyc` | GST & Business KYC Submission | Signed-in Retailer |
| `/account/addresses` | Saved Delivery Addresses | Signed-in Retailer |
| `/account/orders` | Order History | Signed-in Retailer |
| `/account/orders/[orderId]` | Order Detail & Tracking | Signed-in Retailer |
| `/checkout` | Checkout & Payment | Signed-in + KYC Approved |

---

## 3. Phase 3 Routes (Planned / Optional)

| URL Route | Page Name | Access Level |
| --- | --- | --- |
| `/auctions` | Live Bulk Auctions Lobby | Signed-in + KYC Approved |
| `/auctions/[auctionId]` | Live Auction Room | Signed-in + KYC Approved |
| `/admin` | Admin Overview Dashboard | Admin |
| `/admin/products` | Product & Inventory Manager | Admin |
| `/admin/kyc` | KYC Approval Queue | Admin |
| `/admin/orders` | Order Management | Admin |

---

## 4. Navigation Mapping

- **Desktop Header (Top Bar):** Logo (`/`) · Deliver To (picker modal) · Search (routes to `/catalog?q=...`) · Language (`/language` or dropdown) · Login / Sign Up (opens Demo Auth modal in Phase 1).
- **Desktop Header (Sub Bar):** All Devices (`/catalog`) · Smartphones (`/catalog?category=Smartphones`) · Tablets (`/catalog?category=Tablets`) · Laptops (`/catalog?category=Laptops`) · Accessories (`/catalog?category=Accessories`) · Sell to MarketBridge (`/sell`) · Help (`/support`) · Wishlist (`/wishlist`) · Cart (`/cart`) · Account (`/account`).
- **Mobile Bottom Tab Bar:** Home (`/`) · Catalog (`/catalog`) · Sell (`/sell`) · Cart (`/cart`) · Account (`/account`).
