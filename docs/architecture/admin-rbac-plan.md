# Admin RBAC Plan: Super Admin & Worker Permissions

**Status:** `IMPLEMENTED` *(Stages 1, 2, and 3 built and verified with `typecheck`, `lint`, `test` (45/45), and `build`.)*  
**Goal:** Split the Admin Panel into a **`SUPER_ADMIN`** role (full access + team/permission management) and **`ADMIN` worker** accounts that can only access the specific modules assigned by the Super Admin.

- **Authentication** = logging in to prove *who you are* (`bcrypt` + HTTP-only `mb_session` cookie).
- **Authorization** = deciding *which modules you may use* (`role`, `isActive`, `mustChangePassword`, and `permissions` checked on the server).

---

## 1. Roles & Module Permissions

### Roles (`UserRole` enum)
| Role | Access |
| --- | --- |
| `RETAILER` | Storefront & `/account/*` only (never `/admin`). |
| `ADMIN` *(Worker)* | `/admin` access **only** to explicitly granted modules. |
| `SUPER_ADMIN` | Full access to **all** admin modules + `/admin/team` (create, manage, disable/re-enable workers). |

### Assignable Module Permissions (`AdminPermission` enum)
- `DASHBOARD` — `/admin` *(filtered strictly to the worker's other granted modules!)*
- `KYC` — `/admin/kyc` & `/api/admin/kyc/*`
- `CUSTOMERS` — `/admin/customers` & `/api/admin/customers/*`
- `PRODUCTS` — `/admin/products` & `/api/admin/products/*`
- `ORDERS` — `/admin/orders` & `/api/admin/orders/*`

*(Managing workers and permissions at `/admin/team` is strictly `SUPER_ADMIN`-only—never assignable to a worker.)*

---

## 2. Database Schema Changes (`prisma/schema.prisma`)

1. **Extend `UserRole`:**
   ```prisma
   enum UserRole {
     RETAILER
     ADMIN
     SUPER_ADMIN
   }
   ```
2. **Add `AdminPermission` enum:**
   ```prisma
   enum AdminPermission {
     DASHBOARD
     KYC
     CUSTOMERS
     PRODUCTS
     ORDERS
   }
   ```
3. **Update `User` model:**
   ```prisma
   permissions        AdminPermission[] @default([])
   mustChangePassword Boolean           @default(false)
   isActive           Boolean           @default(true)
   ```
   - `permissions` uses a native PostgreSQL enum array (zero extra join table).
   - `mustChangePassword` is `true` for newly created workers until they replace their temporary password.
   - `isActive` enables **soft-disable** (`false`) and **re-enable** (`true`) while preserving all audit and order history.
4. **Add `AdminAuditLog` table:**
   ```prisma
   model AdminAuditLog {
     id           String   @id @default(cuid())
     actorId      String
     targetUserId String?
     action       String   // WORKER_CREATED, PERMISSIONS_UPDATED, WORKER_DISABLED, WORKER_ENABLED, PASSWORD_CHANGED
     beforeJson   String?
     afterJson    String?
     createdAt    DateTime @default(now())

     @@index([actorId])
     @@index([targetUserId])
     @@index([createdAt])
   }
   ```

---

## 3. Server-Side Security Guards (`src/server/services/auth.service.ts`)

1. Extend `SessionUser`:
   - `role: 'RETAILER' | 'ADMIN' | 'SUPER_ADMIN'`
   - `permissions: AdminPermission[]`
   - `mustChangePassword: boolean`
   - `isActive: boolean`
2. Reject inactive users (`!user.isActive`) immediately in `getSessionUserFromCookies()`.
3. Enforce **`mustChangePassword`** inside the **server guards themselves** (not just UI redirects):
   - **`requireAdminPermission(permission: AdminPermission)`**
     - Unauthenticated or inactive → `401 UNAUTHORIZED`
     - `role === 'RETAILER'` → `403 FORBIDDEN`
     - **`mustChangePassword === true`** → **`403 PASSWORD_CHANGE_REQUIRED`** (blocks direct API calls with `curl`/DevTools!)
     - `role === 'SUPER_ADMIN'` → allowed
     - `role === 'ADMIN'` → allowed **only** if `user.permissions.includes(permission)`, else `403 FORBIDDEN`
   - **`requireSuperAdmin()`**
     - Same auth/active/`mustChangePassword` checks, plus requires `role === 'SUPER_ADMIN'`.
   - **`requirePasswordChangeSession()`** *(used **only** by `/admin/change-password` & `POST /api/admin/change-password`)*
     - Allows logged-in active `ADMIN`/`SUPER_ADMIN` even when `mustChangePassword === true` (prevents redirect loops!).
4. **Check EVERY page, NOT only `layout.tsx`:**
   - Next.js App Router layouts do **not** necessarily re-run during client-side navigation between sibling pages.
   - Every `/admin/(dashboard)/**/page.tsx` and every `/api/admin/**/route.ts` runs its own server-side guard.
   - Interactive client pages (`/admin/kyc`, `/admin/products`, `/admin/orders`) are wrapped by a Server Component `page.tsx` that checks permission first.

---

## 4. Safe Account Lifecycle Rules (Soft-Disable, Not Hard Delete)

1. **Forced temporary password change:**
   - `POST /api/admin/team` creates workers with `role: 'ADMIN'`, `mustChangePassword: true`, and `isActive: true`.
   - `POST /api/admin/change-password` (outside the `mustChangePassword` block!):
     - Requires the **current temporary password** (verified with `bcrypt`).
     - Validates the new password with Zod (min 8 chars, different from temporary password).
     - Inside one `prisma.$transaction(async (tx) => ...)`: updates `passwordHash`, sets `mustChangePassword = false`, deletes all **other** sessions (`tx.session.deleteMany({ where: { userId: user.id, NOT: { tokenHash: currentTokenHash } } })`), and writes an `AdminAuditLog` entry (`PASSWORD_CHANGED`).
2. **Disable & Re-enable (keep all history):**
   - Workers are **disabled** (`isActive = false`), **never hard-deleted**, so all `AdminAuditLog` and order history stays intact.
   - Inside one `prisma.$transaction(async (tx) => ...)`:
     ```ts
     await tx.user.update({ where: { id }, data: { isActive: false } });
     await tx.session.deleteMany({ where: { userId: id } }); // MUST use tx, not prisma!
     await tx.adminAuditLog.create({ ... });
     ```
   - `SUPER_ADMIN` can re-enable a disabled worker (`isActive = true`) via `PATCH /api/admin/team/[id]`.
3. **Zero-permission worker state:**
   - If an active `ADMIN` worker has `permissions: []`, they land on a clean **"No modules assigned yet — contact your Super Admin"** card with a **Sign Out** button (no infinite redirect loop).

---

## 5. Protected API Routes

### New (`SUPER_ADMIN` only — `requireSuperAdmin()`)
- `GET /api/admin/team` — list `ADMIN` workers and `SUPER_ADMIN`s (never exposes `passwordHash`).
- `POST /api/admin/team` — create an `ADMIN` worker (`mustChangePassword: true`, Zod-validated deduplicated `permissions`) + `AdminAuditLog`.
- `PATCH /api/admin/team/[id]` — update worker `permissions` **or** `isActive` (re-enable / disable). **Strictly rejects (`403`):**
  - target is `SUPER_ADMIN`
  - target is `RETAILER`
  - target `id === admin.id` (cannot disable or modify self)
  - When setting `isActive: false`, also runs `tx.session.deleteMany({ where: { userId: id } })` inside `prisma.$transaction`.
  - Writes `AdminAuditLog` with `beforeJson` and `afterJson`.

### New (`requirePasswordChangeSession()`)
- `POST /api/admin/change-password` — verifies temporary password, updates hash, clears `mustChangePassword`, revokes all other sessions via `tx.session.deleteMany`.

### Existing (update guard calls)
- `/api/admin/kyc` & `/api/admin/kyc/[id]` → `requireAdminPermission('KYC')`
- `/api/admin/customers` → `requireAdminPermission('CUSTOMERS')`
- `/api/admin/products` & `/api/admin/products/[id]` → `requireAdminPermission('PRODUCTS')`
- `/api/admin/orders` & `/api/admin/orders/[id]` → `requireAdminPermission('ORDERS')`

---

## 6. Permission-Scoped Admin Dashboard (`/admin`)

Holding `DASHBOARD` must **never** leak data from modules the worker cannot access:
- `Total Retailers`, `Saved Wishlists` KPI/bar → requires `CUSTOMERS`
- `Pending KYC`, `Approved KYC`, Donut Chart, Pending KYC Queue → requires `KYC`
- `DB Products` bar → requires `PRODUCTS`
- `Orders Placed` bar → requires `ORDERS`
- `Recent Activity Logs` → filtered to event types matching granted permissions
- `Quick Actions` → only buttons for granted modules

---

## 7. Staged, Zero-Lockout Migration & Build Plan

> **Important:** Because `prisma/migrations/` does not exist yet and Neon was initialized with `db push`, create a **baseline migration first** and test on a **Neon branch** before touching production data.

### Stage 1 — Database Backup, Baseline Migration & RBAC Schema
1. Create a Neon branch snapshot (and/or `pg_dump`) to back up existing data.
2. Create a baseline migration matching the current schema.
   > **Windows warning:** In Windows PowerShell 5.1, `>` can save the SQL file in UTF-16 encoding that Prisma cannot read. Run this command in **Git Bash** or **Command Prompt** (`cmd.exe`), or save as UTF-8 without BOM:
   ```bash
   mkdir -p prisma/migrations/00000000000000_baseline
   npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/00000000000000_baseline/migration.sql
   ```
3. Mark the baseline as applied on **both** the test Neon branch **and** the main database before running `migrate deploy`:
   ```bash
   npx prisma migrate resolve --applied 00000000000000_baseline
   ```
4. Update `prisma/schema.prisma` (`SUPER_ADMIN`, `AdminPermission`, `permissions`, `mustChangePassword`, `isActive`, `AdminAuditLog`).
5. Create the RBAC migration on a **test Neon branch**: `npx prisma migrate dev --name add_admin_rbac --create-only`.
6. **Put the backfill `UPDATE` at the end of the RBAC SQL migration** so existing `ADMIN` accounts keep full access and nobody gets locked out:
   ```sql
   UPDATE "User"
   SET "permissions" = ARRAY['DASHBOARD','KYC','CUSTOMERS','PRODUCTS','ORDERS']::"AdminPermission"[]
   WHERE "role" = 'ADMIN';
   ```
7. Apply migration (`npx prisma migrate dev` on test branch, `npx prisma migrate deploy` on main **after** baselining main) and run `npx prisma generate`.

### Stage 2 — Guards, Auth & Tests (Before Team UI)
1. Update `auth.service.ts` to accept both `ADMIN` and `SUPER_ADMIN` and enforce `isActive`, `mustChangePassword`, and `permissions`.
2. Update role checks so `SUPER_ADMIN` is **not** treated as a normal user after promotion:
   - `/login`
   - `/admin/login`
   - `src/components/layout/site-header.tsx`
   - `src/modules/account/components/account-dashboard.tsx`
3. Update existing `/api/admin/*` routes and every `/admin/(dashboard)/**/page.tsx` to run per-page guards.
4. Add `POST /api/admin/change-password` and `/admin/change-password` (outside forced redirect loop).
5. **Deploy the new code first**, verify your existing admin can still log in, and **only then** promote your main admin account to `SUPER_ADMIN` in Neon / Prisma Studio.
6. Add automated tests verifying:
   - `SUPER_ADMIN` passes every check.
   - Direct call to a forbidden `/api/admin/*` route by an `ADMIN` worker missing that permission returns **`403`**.
   - Direct API call while `mustChangePassword === true` returns **`403 PASSWORD_CHANGE_REQUIRED`**.

### Stage 3 — Team Management Screen & Scoped Dashboard
1. Build `/api/admin/team` and `/api/admin/team/[id]`.
2. Build `/admin/team` (create worker with temp password, permission checkboxes, Disable / Re-enable, audit log viewer).
3. Update `/admin` dashboard to scope all KPIs/charts/logs by granted permissions.
4. Add the zero-permission worker screen with a **Sign Out** button.
5. Add automated tests for the team APIs built in this stage:
   - `PATCH /api/admin/team/[id]` rejects `SUPER_ADMIN`, `RETAILER`, and self targets (`403`).
   - Disabling a worker sets `isActive = false` and revokes their active sessions immediately via `tx.session.deleteMany`.
6. Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
7. Only **after** everything passes, change this document's status from `PLANNED` to `IMPLEMENTED` and update `docs/HANDOVER.md`.
