# Checkout & Swappable Payment Gateway Plan (Demo → Razorpay)

**Status:** `PLANNED` *(Documentation only — no source code or schema changes yet.)*  
**Goal:** Enable **Cart → Checkout → Payment → Order Placement → Order Tracking** using a safe **Demo Payment Gateway** now, built behind a clean **`PaymentProvider` interface** so switching to **Razorpay** at deployment requires **minimal changes** (zero UI or order-logic rewrites).

---

## 1. Architecture: Swappable Payment Provider Pattern

```mermaid
flowchart LR
    UI["Checkout UI\n(/checkout)"]
    INIT["POST /api/account/checkout/initiate"]
    VERIFY["POST /api/account/checkout/verify"]
    WH["POST /api/webhooks/razorpay\n(Production backup)"]
    FACTORY["getPaymentProvider()\n(PAYMENT_PROVIDER env)"]
    DEMO["DemoPaymentProvider\n(Dev/Testing ONLY)"]
    RZP["RazorpayPaymentProvider\n(Production)"]
    DB["Neon PostgreSQL (Prisma)\nOrder · OrderItem · OrderStatusEvent · Payment"]

    UI --> INIT --> FACTORY
    FACTORY -->|"demo (blocked in prod)"| DEMO
    FACTORY -->|"razorpay"| RZP
    UI --> VERIFY --> FACTORY
    RZP -.->|"HMAC Webhook"| WH
    INIT --> DB
    VERIFY --> DB
    WH --> DB
```

### Environment Variable Switch
```env
# Development / Preview ONLY — rejected when NODE_ENV === 'production'
PAYMENT_PROVIDER=demo

# Production (Razorpay)
# PAYMENT_PROVIDER=razorpay
# RAZORPAY_KEY_ID=rzp_live_xxxxxxxx
# RAZORPAY_KEY_SECRET=xxxxxxxx (server-only, NEVER NEXT_PUBLIC_)
# RAZORPAY_WEBHOOK_SECRET=xxxxxxxx (server-only)
# NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxxxxxxx
```

---

## 2. The `PaymentProvider` Interface (`src/server/payments/types.ts`)

Both **Demo** and **Razorpay** implement the exact same 2 methods:

```ts
export interface CreatePaymentOrderInput {
  orderId: string;
  orderNumber: string;
  amountInPaise: number; // Always integer paise (INR × 100) — never floats
  currency: 'INR';
  customerEmail: string;
}

export interface CreatePaymentOrderResult {
  provider: 'demo' | 'razorpay';
  gatewayOrderId: string;
  amountInPaise: number;
  currency: 'INR';
  publicKey?: string; // Razorpay key_id for frontend checkout popup
}

export interface VerifyPaymentInput {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
}

export interface PaymentProvider {
  readonly name: 'demo' | 'razorpay';
  createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<{ verified: boolean; reason?: string }>;
}
```

### Two Adapters
1. **`DemoPaymentProvider`** (`src/server/payments/demo.provider.ts`)
   - Returns a fake `gatewayOrderId` (`demo_order_<uuid>`).
   - Verifies a matching test signature (`demo_sig_success`) and rejects `demo_sig_fail` / `demo_sig_cancel` so you can test **Success**, **Failed**, and **Cancelled** states!
   - **Blocked in production:** throws a security error if `NODE_ENV === 'production'`.
2. **`RazorpayPaymentProvider`** (`src/server/payments/razorpay.provider.ts`) *(drop-in at deploy time)*
   - Calls Razorpay Orders API (`POST https://api.razorpay.com/v1/orders`) using Basic Auth (`RAZORPAY_KEY_ID:RAZORPAY_KEY_SECRET`).
   - Verifies payment using **HMAC-SHA256**:
     `expected = HMAC_SHA256(RAZORPAY_KEY_SECRET, "${gatewayOrderId}|${gatewayPaymentId}")` compared with `crypto.timingSafeEqual(...)`.

---

## 3. Minimal Database Additions (`prisma/schema.prisma`)

Existing `Order`, `OrderItem`, and `OrderStatusEvent` stay completely intact. Add **one** `Payment` model to record every attempt cleanly:

```prisma
enum PaymentStatus {
  PENDING
  PAID
  FAILED
  CANCELLED
  REFUNDED
}

model Payment {
  id               String        @id @default(cuid())
  orderId          String
  provider         String        // "demo" | "razorpay"
  gatewayOrderId   String        @unique
  gatewayPaymentId String?       @unique
  amountInPaise    Int
  currency         String        @default("INR")
  status           PaymentStatus @default(PENDING)
  failureReason    String?
  rawMetaJson      String?       // Non-sensitive status metadata (never card/UPI numbers)
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt

  order Order @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@index([orderId])
  @@index([status])
}
```

---

## 4. End-to-End Checkout & Payment APIs

### A. `POST /api/account/checkout/initiate`
1. Require logged-in **`RETAILER`** session (`401` if guest, `403` if not retailer).
2. **Require approved KYC** (`user.kycStatus === 'APPROVED'`; else `403 KYC_NOT_APPROVED`).
3. Validate `{ shippingAddress }` with Zod (min 10 chars).
4. Load the user's `CartItem` rows from Neon PostgreSQL. Reject empty cart (`400 EMPTY_CART`).
5. **Never trust prices, MOQ, or stock from the browser!**
   - Re-fetch authoritative product/variant price, `moq`, and `stockQuantity` on the server.
   - Verify `quantity >= moq` and `quantity <= stockQuantity`.
   - Compute `totalAmount` on the server (`integer INR`, and `amountInPaise = totalAmount * 100`).
6. Inside `prisma.$transaction`:
   - Create `Order` (`status: 'PLACED'`, `paymentStatus: 'PENDING'`, unique `orderNumber` like `MB-2026-XXXXXX`).
   - Create `OrderItem` snapshot rows.
   - Create initial `OrderStatusEvent` (`PLACED`, `"Order created — awaiting payment"`).
7. Call `getPaymentProvider().createOrder(...)` and save a `Payment` row (`status: 'PENDING'`).
8. Return `{ orderId, orderNumber, totalAmount, payment: { provider, gatewayOrderId, amountInPaise, currency, publicKey } }`.

### B. `POST /api/account/checkout/verify`
1. Require logged-in owner of the order.
2. Validate `{ orderId, gatewayOrderId, gatewayPaymentId, gatewaySignature }` with Zod.
3. **Idempotency check:** If `Payment.status === 'PAID'` already, return `200` immediately without double-processing or double-decrementing stock!
4. Call `getPaymentProvider().verifyPayment(...)`.
5. If **failed / cancelled**:
   - Mark `Payment.status = 'FAILED'` (or `'CANCELLED'`), keep `Order.paymentStatus = 'FAILED'`, log `OrderStatusEvent`, leave cart intact so user can retry.
6. If **verified**: inside one `prisma.$transaction`:
   - Mark `Payment.status = 'PAID'`, save `gatewayPaymentId`.
   - Mark `Order.paymentStatus = 'PAID'`, `Order.status = 'CONFIRMED'`.
   - Append `OrderStatusEvent` (`CONFIRMED`, `"Payment confirmed via <provider>"`).
   - Decrement real DB `ProductVariant.stockQuantity` (when using DB-backed products).
   - Clear the user's `CartItem` rows (`tx.cartItem.deleteMany({ where: { userId } })`).
7. Return `{ status: 'paid', orderNumber }`.

### C. `POST /api/webhooks/razorpay` *(Production Razorpay Backup)*
- Verifies `X-Razorpay-Signature` header using `RAZORPAY_WEBHOOK_SECRET` (HMAC-SHA256 on raw request body).
- Handles `payment.captured` / `payment.failed` using the exact same idempotent completion service so orders are confirmed even if the user closes their browser tab after paying.

---

## 5. UI Flow Across Modules

1. **`/cart`** — Replace disabled button with **`Proceed to Checkout`** (links to `/checkout`; prompts login if guest, prompts `/account/kyc` if KYC not approved).
2. **`/checkout`** *(new)*:
   - Shipping address form + order summary (re-read from server).
   - Clicking **`Pay Now`** calls `/api/account/checkout/initiate`.
   - If `provider === 'demo'`: opens a clean **Demo Payment Gateway Modal** with clearly labelled banner and 3 test buttons:
     - **Simulate Payment Success**
     - **Simulate Payment Failure**
     - **Cancel Payment**
   - If `provider === 'razorpay'`: opens the standard Razorpay Checkout popup (`window.Razorpay(...)`).
   - Calls `/api/account/checkout/verify` and redirects to `/account/orders?highlight=<orderNumber>`.
3. **`/account/orders`** — Immediately shows the new order, `paymentStatus` badge (`PAID` / `FAILED` / `PENDING`), items, and live tracking timeline.
4. **`/admin/orders`** (`ORDERS` permission) — Shows the new order and its payment badge; updating status (`PACKED` → `DISPATCHED` → `DELIVERED`) syncs straight back to the customer's tracking timeline!

---

## 6. Switching From Demo to Razorpay Later (Only 3 Steps)

1. Set env vars on your hosting provider:
   ```env
   PAYMENT_PROVIDER=razorpay
   NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_...
   RAZORPAY_KEY_ID=rzp_live_...
   RAZORPAY_KEY_SECRET=...
   RAZORPAY_WEBHOOK_SECRET=...
   ```
2. Register `https://yourdomain.com/api/webhooks/razorpay` in the Razorpay Dashboard (`payment.captured`, `payment.failed`).
3. Ensure `MARKETBRIDGE_DATA_PROVIDER=backend` (or DB inventory) so real prices/stock are used.

*(No changes required to `Order` tables, `/cart`, `/account/orders`, or `/admin/orders`!)*

---

## 7. Security & Test Checklist

- [ ] `PAYMENT_PROVIDER=demo` throws an error when `NODE_ENV === 'production'`.
- [ ] Guest calling `/api/account/checkout/initiate` returns **`401`**.
- [ ] Unverified retailer (`kycStatus !== 'APPROVED'`) returns **`403 KYC_NOT_APPROVED`**.
- [ ] Empty cart returns **`400 EMPTY_CART`**.
- [ ] Browser-tampered price or quantity below MOQ is ignored / rejected on the server.
- [ ] Simulated **Failure / Cancel** marks payment `FAILED`/`CANCELLED` and keeps cart intact.
- [ ] Simulated **Success** marks order `CONFIRMED` + `PAID`, clears cart, and appears in both `/account/orders` and `/admin/orders`.
- [ ] Calling `/api/account/checkout/verify` twice for the same paid order is **idempotent** (no duplicate events or double stock decrement).
- [ ] Razorpay HMAC signature verification tested with both valid and tampered signatures.

---

## 8. Staged Implementation Order

1. **Stage 1 — Schema & Payment Provider Layer:** Add `Payment` model + migration, `src/server/payments/{types,demo.provider,razorpay.provider,index}.ts` + unit tests (including production demo rejection & HMAC check).
2. **Stage 2 — Checkout APIs:** Implement `POST /api/account/checkout/initiate`, `POST /api/account/checkout/verify`, and `POST /api/webhooks/razorpay` stub + security/idempotency tests.
3. **Stage 3 — Checkout UI & Demo Gateway Modal:** Add `/checkout` page, Demo Payment Modal (Success / Fail / Cancel), and wire **`Proceed to Checkout`** button on `/cart`.
4. **Stage 4 — Order & Admin Integration:** Display `paymentStatus` badge on `/account/orders` and `/admin/orders`, run full `typecheck`, `lint`, `test`, and `build`.
