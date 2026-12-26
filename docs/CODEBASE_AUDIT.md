# MarketBridge Codebase Audit — Demo / Trial Review

**Audit date:** 2026-12-26  
**Repository:** https://github.com/kavyagupta100605/Tradeio  
**Branch:** main  
**Audited commit:** 5b55f8ccfb1c370a7d5509af69ddfdb40d9ce2b9  
**Purpose:** Find defects, incomplete or disconnected features, duplicated logic, redundant scaffolding, risky assumptions, and documentation/test gaps while keeping the project explicitly in demo/trial scope.

> Read-only review. No application source, schema, migration, configuration, or dependency was changed. The only intended repository change is this report.

---

## 1. Executive summary

The repository is a sizeable Next.js demo with a useful separation between storefront, admin UI, API routes, services, repositories, Prisma, and client state. The 15-phone static inventory is deliberately labelled as simulated, and checkout/payment are deliberately disabled. Those are sensible demo boundaries.

The biggest problems are not that the project needs more architecture. They are inconsistent rules, disconnected data paths, and incomplete end-to-end flows:

1. Admin account lifecycle behaviour contradicts the written RBAC plan.
2. The admin product screen currently implements product/inventory CRUD rather than its intended image-upload-only workflow.
3. Registration rate limiting does not count failed attempts.
4. KYC upload and review paths need stronger failure handling and audit coverage.
5. Cart APIs trust client-supplied demo metadata and do not validate MOQ/stock on the server.
6. Two separate demo catalog implementations and repeated inventory rules exist.
7. Automated test and documentation coverage is behind the current repository.

### Audit snapshot

| Area | Observed repository state |
|---|---|
| Default branch | main |
| Latest inspected tree SHA | 5b55f8ccfb1c370a7d5509af69ddfdb40d9ce2b9 |
| Tracked files | 227 |
| Source files under src | 154 |
| Documentation files under docs | 20 |
| Prisma migration SQL files | 5, plus migration lock |
| Unit test files | 12 |
| E2E test files | 1 |
| GitHub Actions workflow runs | 0 |
| Workflow configuration | None present in inspected tree |
| Root README | Not present |
| Checkout/payment | Explicitly disabled / not implemented |

### Severity definitions

- **P1 — Fix before relying on the affected flow, even in a shared demo.** A correctness, access, data-loss, or misleading-behaviour problem.
- **P2 — Fix before expanding the demo or connecting real services.** Maintainability, reliability, or incomplete workflow.
- **P3 — Cleanup / documentation improvement.** Worth doing, but not a blocker for a local demonstration.

---

## 2. P1 — Correctness, lifecycle, and data-flow issues

### AUD-001 — Worker deletion contradicts the documented soft-disable policy

**Severity:** P1  
**File:** **src/app/api/admin/team/[id]/route.ts** — DELETE handler  
**Related docs:** **docs/architecture/admin-rbac-plan.md**, **docs/HANDOVER.md**

The RBAC plan explicitly says worker accounts should be soft-disabled and account history retained. The DELETE handler instead calls tx.user.delete(). The Prisma User relations include cascading deletes for sessions, password-reset tokens, KYC profile, wishlist, cart, and orders.

The UI also exposes a permanent Delete action. This is not merely a naming issue: it is a different account lifecycle policy from the one documented.

**Recommended correction**
- For the demo, prefer one operation: disable/re-enable via isActive.
- Remove the permanent-delete action and DELETE handler unless hard deletion is an explicitly approved requirement.
- If hard deletion is retained, define a deliberate retention/anonymisation policy and confirm which related records should be removed.
- Update tests and docs to describe the chosen behaviour consistently.

### AUD-002 — Forced worker password change is internally contradictory

**Severity:** P1  
**Files:** **src/app/api/admin/team/route.ts**, **src/app/api/admin/change-password/route.ts**, **src/server/services/rbac.ts**, **src/app/admin/login/page.tsx**  
**Related docs:** **docs/architecture/admin-rbac-plan.md**, **docs/implementation-roadmap.md**

The written RBAC plan says a newly created worker receives mustChangePassword=true and must change the temporary password on first login.

The actual worker creation route sets mustChangePassword=false. In addition, the admin change-password API explicitly rejects every role except SUPER_ADMIN, even though the shared password-change session guard permits both ADMIN and SUPER_ADMIN.

The login UI still contains a redirect based on mustChangePassword. If an ADMIN worker is ever marked true, the route sends that worker to a flow whose API refuses them.

**Recommended correction**

Choose one policy and apply it everywhere:

- **Option A — First-login reset:** create workers with mustChangePassword=true; allow ADMIN and SUPER_ADMIN through the dedicated forced-change endpoint; clear the flag and revoke other sessions after a successful change.
- **Option B — Super-Admin-managed passwords:** keep workers unable to change their own passwords, remove the unused forced-change path/redirect for workers, and update the plan and roadmap.

Do not leave the current mixed policy.

### AUD-003 — Registration rate limiting only counts successful registrations

**Severity:** P1  
**File:** **src/app/api/auth/register/route.ts**

The route checks the rate-limit bucket before processing the request, but calls recordRateLimitHit() only after a user has been created and a session has been made.

Invalid payloads, duplicate emails, and other failed registration attempts do not increment the counter. Repeated failed attempts therefore do not consume the advertised attempt allowance.

**Recommended correction**
- Count each registration attempt after the IP bucket is checked, before validation/database work; or explicitly maintain separate attempt and successful-registration limits.
- Add route-level tests for invalid payloads, duplicate email attempts, and the expected 429 response.
- Keep generic error response policy separate from the rate-limit counter.

### AUD-004 — Admin product module does not match its intended image-upload-only purpose

**Severity:** P2 — scope mismatch / incomplete feature  
**Files:** **src/app/admin/(dashboard)/products/products-client.tsx**, **src/app/api/admin/products/route.ts**, **src/app/api/admin/products/[id]/route.ts**, **prisma/schema.prisma**

**Design clarification from the project owner:** The Admin Product module is intended only for uploading/managing product images. It is not intended to be the source of product titles, SKUs, stock, MOQ, or wholesale prices for the storefront.

That means the earlier concern that admin-created products do not appear in the public catalog is **not a defect against the intended design**. The storefront can continue to use the dedicated demo inventory / external catalog provider for product data.

However, the current implementation does not appear to deliver the stated image-upload purpose:
- The admin page is titled “Products & Inventory”.
- Its form creates a product with brand, title, SKU, stock quantity, MOQ, and wholesale price.
- The API writes Product/ProductVariant rows to Prisma.
- The page contains no file input, image picker, upload action, image preview, or image assignment workflow.
- The product detail view reads image URLs from the catalog product data; the inspected admin module does not populate those URLs.

The current code therefore looks like a separate product/inventory CRUD prototype, not an image management module.

**Recommended correction**
1. Do not connect the admin-created Prisma product rows to the public demo catalog solely to resolve this audit item.
2. Decide whether images should be attached to a stable SKU/variant, product ID, or product slug. SKU/variant is likely the most useful if each colour/storage variant can have different photos.
3. Implement only the image workflow needed for the demo: select/upload image, validate file type/size, store it in an image-capable object store or approved image host, save the resulting URL and association, and show a preview.
4. Keep product descriptions, pricing, MOQ, and stock in the existing demo dataset/provider unless the project scope explicitly changes.
5. Remove or hide the unrelated product creation, stock, MOQ, price, and delete controls if they are not needed for image management.

**Scope note:** This finding replaces the earlier claim that admin product CRUD must feed the storefront. That integration is not required by the clarified design.

### AUD-005 — KYC upload reads the entire file before enforcing the 2 MB limit

**Severity:** P1 before accepting untrusted uploads  
**File:** **src/app/api/account/kyc/documents/route.ts**

The route calls file.arrayBuffer() and creates a Buffer before calling validateKycPdfBuffer(). The validator checks the 2 MB limit, but that check occurs after the full file has already been read into memory.

A very large upload can therefore consume memory before the application rejects it.

**Recommended correction**
- Check file.size against KYC_MAX_FILE_SIZE_BYTES before calling arrayBuffer().
- Keep the existing buffer-level validation as a second check.
- If this endpoint is exposed beyond a local demo, configure request-body limits at the hosting/proxy layer as well.

### AUD-006 — KYC storage upload can leave orphaned PDF objects

**Severity:** P1 for data hygiene; P2 for local trial  
**File:** **src/app/api/account/kyc/documents/route.ts**

The route uploads the PDF to object storage first and creates the Prisma document row afterwards. If the database insert fails, the stored object has no database record and is not cleaned up in this path.

The finalize handler cleans up stale incomplete objects, but that does not cover an upload whose database insert failed before a document row existed.

**Recommended correction**
- Wrap the database insert in error handling.
- If the insert fails after storage upload, attempt deletePrivatePdfObject(storageKey).
- Keep cleanup best-effort and log a safe object identifier, never a signed URL or secret.
- Consider periodic orphan cleanup only when the demo grows beyond a small dataset.

### AUD-007 — Overall KYC approval has no audit-log entry and masks unexpected errors as 404

**Severity:** P1 for audit correctness  
**File:** **src/app/api/admin/kyc/[id]/route.ts**

The document-level review route writes an AdminAuditLog entry, but the overall KYC APPROVED/REJECTED decision updates KycProfile without writing an audit entry.

The same handler catches every exception and returns NOT_FOUND/404. A database outage or an unexpected Prisma error can therefore be reported as “KYC record not found,” hiding the real failure.

**Recommended correction**
- Record actor, target KYC profile, previous status/notes, new status/notes, and timestamp in AdminAuditLog within the same transaction as the status update.
- Catch only the known Prisma not-found error as 404.
- Return a generic 500 for unexpected failures and log the server-side error safely.

### AUD-008 — Product PATCH ignores the product ID in the URL

**Severity:** P1 for API correctness  
**File:** **src/app/api/admin/products/[id]/route.ts**

The PATCH handler does not accept or read its route context. It updates a ProductVariant using variantId supplied in the request body.

The URL suggests that the operation is scoped to /api/admin/products/{productId}, but the actual update is scoped only by the body variant ID. A client can send a variant ID unrelated to the URL product ID. Since the clarified intended purpose of this admin module is image management, first decide whether this stock/price PATCH endpoint should exist at all. If it is removed as out-of-scope, this specific defect no longer needs a fix.

**Recommended correction**
- Read the route product ID.
- Verify the supplied variant belongs to that product, or change the endpoint to a clearly named variant route such as /api/admin/products/{productId}/variants/{variantId}.
- Add a test proving a mismatched product/variant pair is rejected.

### AUD-009 — Cart API trusts client-provided quantity and demo metadata

**Severity:** P1 before any checkout is enabled; P2 while checkout remains disabled  
**Files:** **src/app/api/account/cart/route.ts**, **src/store/use-commerce-store.ts**

The POST endpoint accepts values such as sku, productId, moq, maxDemoStock, demoWholesalePrice, title, and image URL from the browser and persists them. PATCH accepts a positive quantity without checking MOQ or available inventory.

This is acceptable only as non-authoritative demo cart persistence. It must not become the foundation of a real order.

**Recommended correction**
- Keep checkout disabled as it is now.
- Before implementing checkout, resolve product/variant information on the server using the variant ID/SKU.
- Calculate price and available stock from the server-side source of truth.
- Validate MOQ, quantity, active product/variant, KYC eligibility, and current stock on the server.
- Never trust browser-supplied price or stock values for an order total.

---

## 3. P2 — Incomplete behaviour and reliability

### AUD-010 — Remember Me is a no-op

**Severity:** P2  
**File:** **src/app/(auth)/login/page.tsx**

The checkbox updates local React state, but rememberMe is not included in the login request and the backend always creates a seven-day session.

**Recommended correction**
- Either remove the checkbox from the demo UI, or implement an explicit session-duration policy on the server.
- Do not let the client choose arbitrary cookie expiry values.

### AUD-011 — Rate limiting is process-local and trusts the forwarded IP header

**Severity:** P2 before deployment  
**File:** **src/server/infrastructure/rate-limit.ts**

The rate limiter uses an in-memory Map. Separate server instances do not share counters, and serverless instances can reset them between requests.

getClientIp() trusts the first value in x-forwarded-for. This is safe only when the deployment proxy sanitizes that header and the application is configured to trust the correct proxy chain.

**Recommended correction**
- This is fine for a single-process local demo.
- Before a multi-instance deployment, use a shared store such as Redis/Upstash.
- Only trust forwarded IP headers from a known proxy; document the hosting assumption.

### AUD-012 — Health endpoint is a liveness response, not a readiness check

**Severity:** P2  
**File:** **src/app/api/health/route.ts**

The endpoint returns status: ok and whether an external backend URL is configured. It does not check database connectivity, storage connectivity, or whether the configured backend is reachable.

A deployment can therefore return HTTP 200 while its database or backend is unavailable.

**Recommended correction**
- Keep this endpoint as a lightweight liveness check and name/document it accordingly.
- If a deployment platform needs readiness, add a separate readiness check that performs bounded, safe dependency checks without exposing credentials or connection details.

### AUD-013 — KYC retention setting is read but never enforced

**Severity:** P2 before real KYC documents are collected  
**File:** **src/server/infrastructure/storage.ts**

KYC_RETENTION_DAYS is parsed into retentionDays, but no code uses that value to expire or delete stored PDFs or database records. There is no cleanup job visible in the repository.

**Recommended correction**
- For the demo, state clearly that retention is not automated.
- Before real KYC use, define the retention policy, schedule deletion/archival, and keep the database and object-storage lifecycle consistent.
- Do not advertise a retention guarantee based only on an environment variable.

### AUD-014 — Admin order changes have no transition rules or audit entry

**Severity:** P2  
**File:** **src/app/api/admin/orders/[id]/route.ts**

The PATCH route accepts any OrderStatus enum value from the client and writes it directly. It does not check whether the transition is valid from the current status, and it does not create an AdminAuditLog entry.

For example, the API does not prevent moving a delivered order back to placed.

**Recommended correction**
- For the demo, either restrict the UI/API to a small documented set of transitions or explicitly mark the order status editor as simulated.
- Before real order processing, add a transition map and audit the actor, previous status, new status, and note.

### AUD-015 — Product/inventory admin endpoints add scope not required by image management

**Severity:** P2  
**Files:** **src/app/api/admin/products/route.ts**, **src/app/api/admin/products/[id]/route.ts**

Team changes and KYC configuration changes write audit records. Product creation, variant stock/price changes, and product deletion do not.

**Recommended correction**
- For a demo, at minimum show that product audit history is not implemented.
- Before operational use, add audit entries for create/update/delete and capture the affected product/variant and before/after values.

### AUD-016 — Session and password-reset records have no visible cleanup path

**Severity:** P2  
**Files:** **src/server/services/auth.service.ts**, **src/app/api/auth/forgot-password/route.ts**, **src/app/api/auth/reset-password/route.ts**

Expired sessions are rejected when read, but are not deleted by that check. Used and expired password-reset token rows also have no scheduled cleanup visible in the repository.

This is not a correctness blocker for a small trial database, but the tables can grow indefinitely.

**Recommended correction**
- Add a simple scheduled cleanup or opportunistic bounded cleanup when the app becomes persistent.
- Keep the cleanup separate from authentication success/failure logic.

### AUD-017 — Demo mode does not provide a demo inventory implementation of InventoryRepository

**Severity:** P2 before stock validation/checkout work  
**File:** **src/server/repositories/index.ts**

In demo mode, products, categories, and brands use MarketBridgeDemoInventoryRepository, but inventory is still UnconfiguredDevInventoryRepository.

The static demo dataset contains quantities, MOQs, and SKUs, but the repository exposed as the inventory adapter returns null/invalid results.

**Recommended correction**
- Since checkout is disabled, this can remain for now.
- Before implementing checkout, make the demo inventory repository implement the inventory interface or add a small adapter over the same dataset.
- Avoid having the storefront display one stock source while server-side validation sees an empty source.

### AUD-018 — KYC document-number validation fails open for an invalid stored regex

**Severity:** P2  
**File:** **src/server/services/kyc-validator.ts**

If a configured document-number regex throws during validation, the catch block silently skips the regex check and accepts the number.

The admin configuration endpoints validate newly supplied regex strings, but the validator should still fail safely if the stored value is corrupted or changed outside those endpoints.

**Recommended correction**
- Return a configuration error and reject the upload when a configured regex cannot compile.
- Keep regex creation/validation in one shared helper.
- If regexes become user-configurable at scale, consider execution limits and safe regex patterns.

---

## 4. P2/P3 — Redundancy and code duplication

### AUD-019 — Two demo catalog implementations coexist

**Severity:** P2 cleanup  
**Files:** **src/server/repositories/demo-product.repository.ts**, **src/modules/demo-inventory/repositories/demo-inventory.repository.ts**, **src/server/repositories/index.ts**, **tests/unit/demo-product-repository.test.ts**

The active provider factory uses the local 15-phone MarketBridgeDemoInventoryRepository. A separate DemoProductRepository still implements a DummyJSON-backed catalog, has its own mapping/filtering/sorting logic, is re-exported from the repository barrel, and has a dedicated test file.

The two adapters do not represent the same demo data or the same feature set.

**Recommended correction**
- Decide which demo source is canonical.
- For the current B2B trial, the local 15-phone dataset appears to be the intended source.
- If DummyJSON is no longer a supported mode, remove the unused adapter, its export, its tests, and stale references together.
- If it is intentionally retained as an alternate experiment, name/document it as such and do not describe it as the active demo provider.

### AUD-020 — Cart/Wishlist repository interfaces and unconfigured adapters are not wired into the repository factory

**Severity:** P3  
**Files:** **src/server/repositories/interfaces.ts**, **src/server/repositories/unconfigured-dev.repository.ts**, **src/server/repositories/index.ts**

CartRepository and WishlistRepository interfaces and UnconfiguredDevCartRepository/UnconfiguredDevWishlistRepository implementations exist, but ServerRepositories does not expose them and createServerRepositories() does not instantiate them. Actual cart/wishlist persistence is implemented directly in API route handlers using Prisma.

**Recommended correction**
- Either wire these interfaces into the real architecture when useful, or remove the unused abstractions until they have a consumer.
- Avoid keeping two apparent persistence patterns for the same feature.

### AUD-021 — ProductListingResult is defined twice

**Severity:** P3  
**Files:** **src/server/services/product.service.ts**, **src/modules/products/types/index.ts**

Both files define a ProductListingResult interface with the same response fields.

**Recommended correction**
- Move the shared result type to one neutral domain/API types module.
- Import it from both service and client hook layers.
- Avoid importing server implementation modules into client components just to share a type.

### AUD-022 — Inventory availability thresholds are repeated

**Severity:** P3  
**Files include:** **src/modules/demo-inventory/data/phones.ts**, **src/server/repositories/demo-product.repository.ts**, **src/server/services/product.service.ts**, **src/app/api/admin/products/route.ts**, **src/app/api/admin/products/[id]/route.ts**

The stock threshold of 10 for LOW_STOCK and zero-stock handling are implemented in multiple functions. A future threshold change can make the catalog, admin editor, and demo adapter disagree.

**Recommended correction**
- Define one shared pure helper/constant for availability calculation.
- Reuse it in the demo mapper, product service, and admin product routes.
- Keep database enum conversion in a small adapter if needed.

### AUD-023 — Similar API and form logic is repeated

**Severity:** P3  
**Files include:** login/register/admin-login forms, account/admin change-password routes, and the two email functions in **src/server/infrastructure/email.ts**.

Examples:
- The account and admin change-password routes define near-identical password schemas and password-update/session-revocation logic.
- Worker-credential and password-reset email functions repeat the Resend HTTP request setup.
- Login and admin-login duplicate request/error-handling structure.

**Recommended correction**
- Do not over-abstract this during the trial.
- Extract only stable shared pieces: password schema, safe Resend transport helper, and a small client-side API error helper.
- Keep role-specific authorization in the individual route handlers.

---

## 5. P2/P3 — Demo completeness and misleading UI states

These are not all bugs. They are important boundaries to keep explicit in the demo.

| Feature | Current behaviour | Suggested treatment |
|---|---|---|
| Checkout | Cart explicitly disables checkout; no order-create API is present | Keep disabled and label as planned |
| Payments | No payment gateway flow is present | Do not show a successful payment/order path |
| Sell inquiry | Form validates locally and shows a success state; it does not send/store the inquiry | Keep “Demo inquiry” wording |
| Stock alerts | Zustand/localStorage simulated waitlist only | Keep “Simulated” wording |
| KYC uploads | Require configured private object storage | Show a clear setup state when storage is unavailable |
| External inventory API | Backend repository is an HTTP adapter contract; no live provider is configured by default | Do not claim live supplier inventory |
| Product photos | Static demo assets exist; the admin screen currently has no image upload control | Implement the intended image-only workflow; do not turn it into inventory CRUD |
| Translations | Shared navigation labels have eight languages; full page-level translations are deferred | Do not describe the whole app as fully translated |
| GSTIN | Format regex validation exists; no government GST registration lookup/check is performed | Label it format validation, not GST verification |

### AUD-024 — Demo login expectation is unclear when the database is not configured

**Severity:** P2  
**Files:** **src/app/(auth)/login/page.tsx**, **src/app/api/auth/login/route.ts**, **src/store/use-app-store.ts**, **.env.example**

The app has a Zustand demo-session action, but the current login page submits to the real database-backed login API. With DATABASE_URL unset, that API returns 503. The cart UI text says “Demo Sign In to Unlock Prices,” which can make a user expect a working demo credential flow.

**Recommended correction**
- Either provide a clearly labelled local demo sign-in action that is completely isolated from real auth, or change the cart/login copy to say a configured database account is required.
- Never make a local demo session appear to be a verified server session.
- Keep server APIs protected even if a client-side demo mode exists.

### AUD-025 — Network failures are not consistently handled in client forms

**Severity:** P2  
**Files include:** **src/app/(auth)/login/page.tsx**, **src/app/(auth)/register/page.tsx**, **src/app/admin/login/page.tsx**, forgot/reset password pages.

Several client handlers call fetch without a surrounding try/catch. HTTP errors are handled, but a network rejection can escape the handler without a clear user-facing message.

**Recommended correction**
- Add a small shared fetch/error helper or local try/catch.
- Always restore submitting state in a finally block.
- Display a safe retry message without exposing server internals.

### AUD-026 — Forgot-password caller ignores the email delivery result

**Severity:** P2  
**Files:** **src/app/api/auth/forgot-password/route.ts**, **src/server/infrastructure/email.ts**

sendPasswordResetEmail() returns a structured result, but the route ignores it and returns the same generic success message even when the provider is not configured or delivery fails.

The generic response is useful to prevent account enumeration, so it should remain generic. The missing piece is server-side observability.

**Recommended correction**
- Keep the same public response for existing and non-existing accounts.
- Log/monitor a safe delivery failure reason on the server.
- In local demo mode, document that reset emails require Resend configuration.

---

## 6. Documentation and project setup gaps

### AUD-027 — Documentation contradicts the active implementation

**Severity:** P2  
**Files:** **.env.example**, **docs/HANDOVER.md**, **docs/architecture/architecture.md**, **docs/architecture/admin-rbac-plan.md**, **docs/implementation-roadmap.md**

Examples:
- .env.example and some comments describe demo mode as DummyJSON-backed, while the active provider factory selects the local 15-phone dataset.
- The RBAC plan says workers are created with mustChangePassword=true, but the route sets false.
- The RBAC plan says workers should not be hard-deleted, but the API provides hard deletion.
- The plan describes forced worker password changes, but the current admin change-password API rejects ADMIN workers.
- HANDOVER still calls forgot-password a placeholder even though forgot/reset routes and pages exist.
- HANDOVER and RBAC docs contain older test-file/test-count statements that do not match the current tree.

**Recommended correction**
- Update the docs after choosing the intended behaviour for AUD-001 and AUD-002.
- Make .env.example, resolveDataProviderMode() comments, and HANDOVER describe the same demo provider.
- Replace historical test counts with commands and a date-stamped last-verified result.

### AUD-028 — First Super Admin setup is manual

**Severity:** P2 setup gap  
**Files:** **prisma/schema.prisma**, **docs/architecture/admin-rbac-plan.md**, **package.json**

New registrations default to RETAILER. Team creation requires an existing SUPER_ADMIN. No Prisma seed script or dedicated bootstrap command is present in the inspected tree. The RBAC plan describes manually promoting the first admin in Neon/Prisma Studio.

**Recommended correction**
- For the trial, add a short, safe setup instruction showing how to promote one known account in a local/dev database.
- Do not add a public endpoint that lets a user promote themselves.
- If a seed script is added, make it development-only and require explicit environment configuration.

### AUD-029 — No CI workflow or automated repository quality gate

**Severity:** P2  
**Files:** repository root / GitHub Actions configuration

The repository has Vitest and Playwright scripts, but no GitHub Actions workflow configuration was present in the inspected tree and the repository reports zero workflow runs.

**Recommended correction**

Add a small CI workflow that runs:
1. npm ci
2. npm run typecheck
3. npm run lint
4. npm test
5. npm run build

Keep E2E as a separate job if it requires environment setup. Do not add production secrets to the CI workflow just to make a demo build pass.

### AUD-030 — Tests are weighted toward pure helpers and selected admin cases

**Severity:** P2  
**Files:** **tests/unit/**, **tests/e2e/**, **vitest.config.ts**, **playwright.config.ts**

There are 12 unit test files and one E2E smoke spec. The test suite covers useful pure inventory logic, RBAC, selected team/KYC behaviour, validation, and stores. It does not provide broad route-level coverage for login/register rate limiting, cart API validation, KYC upload/finalize failure cases, product CRUD/storefront integration, or order transition behaviour.

Vitest includes a tests/integration pattern, but no integration test files are present in the current tree.

The Playwright config also does not start the Next.js server itself; the server must already be running at the configured base URL.

**Recommended correction**

Prioritise tests for the defects in this report rather than trying to reach an arbitrary test count:
- registration rate-limit failures;
- worker create/forced-password policy;
- hard-delete vs soft-disable policy;
- remove out-of-scope product inventory endpoints or, if retained, test product PATCH URL/body ownership;
- admin product changes appearing in the storefront if that connection is implemented;
- KYC oversized upload and storage/database failure cleanup;
- cart quantity/MOQ/stock validation before checkout;
- KYC overall decision audit logging.

### AUD-031 — Environment example is missing an email testing variable

**Severity:** P3  
**Files:** **.env.example**, **src/server/infrastructure/email.ts**

The email helper reads EMAIL_TEST_RECIPIENT, but the example environment file does not document it.

**Recommended correction**

Add the optional variable to .env.example with a clear explanation that it redirects test emails to a controlled inbox.

### AUD-032 — No root README for the first-time contributor

**Severity:** P3  
**Repository root**

The project has a detailed docs/HANDOVER.md, but no root README is present. GitHub visitors may not discover the correct local demo setup, provider modes, and known non-functional features.

**Recommended correction**

Add a short root README linking to HANDOVER and the audit, with prerequisites, install/run commands, demo provider setup, optional database/storage/email setup, explicitly disabled features, and quality-check commands.

---

## 7. Suggested correction order

Do not try to fix every item at once. For this demo, the smallest useful sequence is:

### Pass 1 — Make behaviour consistent
- [ ] AUD-001: Remove or explicitly justify hard deletion of workers.
- [ ] AUD-002: Choose and implement one worker password policy.
- [ ] AUD-003: Fix registration rate-limit counting.
- [ ] AUD-004: Replace the current inventory CRUD screen with the intended image-upload-only workflow; keep catalog data in its existing provider.
- [ ] AUD-008: Scope product PATCH to the URL product.
- [ ] AUD-007: Audit overall KYC decisions and stop masking unexpected errors.

### Pass 2 — Make KYC and cart safer
- [ ] AUD-005: Check upload size before reading the file.
- [ ] AUD-006: Clean up storage objects when the DB insert fails.
- [ ] AUD-009: Keep checkout disabled until server-side inventory/price validation exists.
- [ ] AUD-013: Either implement retention or explicitly defer it.
- [ ] AUD-018: Fail closed on invalid stored document regex.

### Pass 3 — Reduce duplication
- [ ] AUD-019: Keep one canonical demo provider.
- [ ] AUD-020: Remove or wire unused cart/wishlist repository abstractions.
- [ ] AUD-021: Keep one ProductListingResult type.
- [ ] AUD-022: Centralise availability thresholds.
- [ ] AUD-023: Extract only genuinely shared validation/email helpers.

### Pass 4 — Make the demo easier to verify
- [ ] AUD-024: Make demo sign-in expectations clear.
- [ ] AUD-025: Handle network failures in forms.
- [ ] AUD-026: Add email delivery observability.
- [ ] AUD-027: Reconcile docs with actual code.
- [ ] AUD-028: Document first Super Admin bootstrap.
- [ ] AUD-029: Add CI.
- [ ] AUD-030: Add tests around the highest-risk flows.
- [ ] AUD-031: Document EMAIL_TEST_RECIPIENT.
- [ ] AUD-032: Add root README.

---

## 8. Intentionally not recommended for this demo

To avoid overengineering, do not add these merely to make the architecture look more enterprise-ready:

- Microservices or a separate backend server.
- Redis solely for a single-process local demo.
- A payment gateway while checkout is disabled.
- A complicated event bus or job queue.
- A generic repository abstraction for every table.
- Real supplier inventory synchronisation before an actual API contract is available.
- A product-image management subsystem before the SKU/photo workflow is ready.
- Production deployment secrets or real customer KYC documents for testing.

Keep the Next.js application modular, keep the static inventory isolated, and keep simulated data visibly labelled.

---

## 9. Verification status and limitations

This report is based on a read-only review of the GitHub tree and selected source files, API handlers, Prisma schema/migrations, test files, environment configuration, and project documentation at the commit listed above.

**The following commands were not executed during this remote source review:** typecheck, lint, Vitest, Playwright, Prisma migration validation, and production build. The absence of GitHub Actions runs means there is no current CI result to rely on. Findings above are source-level findings, not a claim that a fresh local build has been run and failed.

Before treating the report as closed, run locally:

    npm ci
    npm run typecheck
    npm run lint
    npm test
    npm run build

If DATABASE_URL is configured in a disposable development database, also validate Prisma:

    npx prisma validate
    npx prisma migrate status

Do not run migrations against a real or shared database as part of this audit.

---

## 10. Final assessment

**The current repository is suitable as a clearly labelled demo/trial foundation, provided the disabled and simulated flows remain explicit.** It should not yet be described as a complete operational B2B marketplace.

The most valuable improvements are to make the existing flows truthful and consistent, implement the intended product-image upload workflow without coupling it to the demo catalog, close the KYC upload/error-handling gaps, and add repeatable quality checks.

The goal is not more files or more layers. The goal is fewer competing sources of truth, fewer misleading success states, and a small set of reliable demo journeys.
