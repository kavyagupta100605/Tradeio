# Admin RBAC Plan: Super Admin & Worker Permissions

**Goal:** Split the Admin Panel into a **`SUPER_ADMIN`** role (full access + permission management) and **`ADMIN` worker** accounts that can only access the specific modules assigned by the Super Admin (e.g., `KYC`, `CUSTOMERS`, `PRODUCTS`, `ORDERS`).

---

## 1. Roles & Module Permissions

### Roles (`UserRole` enum in `prisma/schema.prisma`)
| Role | Access |
| --- | --- |
| `RETAILER` | Storefront & `/account/*` only (no `/admin` access). |
| `ADMIN` *(Worker)* | `/admin` access **only** to explicitly granted modules. |
| `SUPER_ADMIN` | Full access to **all** admin modules + `/admin/team` (create workers & edit permissions). |

### Module Permissions (`AdminPermission` enum)
- `DASHBOARD` — `/admin` overview charts & activity logs
- `KYC` — `/admin/kyc` & `/api/admin/kyc/*`
- `CUSTOMERS` — `/admin/customers` & `/api/admin/customers/*`
- `PRODUCTS` — `/admin/products` & `/api/admin/products/*`
- `ORDERS` — `/admin/orders` & `/api/admin/orders/*`

*(Managing workers and permissions at `/admin/team` is strictly `SUPER_ADMIN`-only—never assignable to a worker.)*

---

## 2. Database Schema Changes (`prisma/schema.prisma`)

1. Add **`SUPER_ADMIN`** to `UserRole`:
   ```prisma
   enum UserRole {
     RETAILER
     ADMIN
     SUPER_ADMIN
   }
   ```
2. Add **`AdminPermission`** enum:
   ```prisma
   enum AdminPermission {
     DASHBOARD
     KYC
     CUSTOMERS
     PRODUCTS
     ORDERS
   }
   ```
3. Add **`permissions AdminPermission[] @default([])`** directly on `User`:
   - Keeps lookups **zero-join** and simple (PostgreSQL supports enum arrays natively).
   - Retailers always have `[]`.
   - `SUPER_ADMIN` bypasses permission checks automatically (always has all modules).
   - `ADMIN` workers only access modules listed inside their `permissions` array.

---

## 3. Server-Side Security Guards (`src/server/services/auth.service.ts`)

1. Extend `SessionUser`:
   - `role: 'RETAILER' | 'ADMIN' | 'SUPER_ADMIN'`
   - `permissions: AdminPermission[]`
2. Add two focused guard helpers:
   - **`requireAdminPermission(permission)`**
     - Rejects if not logged in (`401` / redirect to `/admin/login`).
     - Rejects if `role === 'RETAILER'` (`403` / redirect to `/admin/login`).
     - Allows immediately if `role === 'SUPER_ADMIN'`.
     - For `role === 'ADMIN'`, allows **only** if `user.permissions.includes(permission)`.
   - **`requireSuperAdmin()`**
     - Allows **only** `role === 'SUPER_ADMIN'`.
3. Enforce on **both**:
   - Every `/api/admin/**` Route Handler (`403 Forbidden` if missing permission)
   - Every `/admin/(dashboard)/**` page/layout (redirect to first allowed module or clean *"No access"* screen)

> **Important:** Hiding links in the sidebar is **only UX**. True security comes from checking `requireAdminPermission()` on the server inside every API route and page.

---

## 4. API Routes to Add / Update

### New (`SUPER_ADMIN` only)
- `GET /api/admin/team` — list all `ADMIN` workers and `SUPER_ADMIN`s with their `permissions`.
- `POST /api/admin/team` — create a new worker account (`role: 'ADMIN'`, bcrypt password, selected `permissions`).
- `PATCH /api/admin/team/[id]` — update a worker's assigned `permissions` (never allows modifying `SUPER_ADMIN` or escalating self to `SUPER_ADMIN`).
- `DELETE /api/admin/team/[id]` — revoke/delete a worker account.

### Existing (update guard calls)
- `/api/admin/kyc` & `/api/admin/kyc/[id]` → `requireAdminPermission('KYC')`
- `/api/admin/customers` → `requireAdminPermission('CUSTOMERS')`
- `/api/admin/products` & `/api/admin/products/[id]` → `requireAdminPermission('PRODUCTS')`
- `/api/admin/orders` & `/api/admin/orders/[id]` → `requireAdminPermission('ORDERS')`

---

## 5. Admin UI Changes

1. **Sidebar (`src/app/admin/(dashboard)/layout.tsx`)**
   - Filter `NAV_ITEMS` dynamically so a worker only sees modules they have permission for.
   - Show **`Team & Access`** (`/admin/team`) **only** to `SUPER_ADMIN`.
2. **New Page: `/admin/team`** (`SUPER_ADMIN` only)
   - Simple table listing every worker (name, email, role, permission checkboxes).
   - **Add Worker** form (name, email, temp password, checkboxes for `DASHBOARD`, `KYC`, `CUSTOMERS`, `PRODUCTS`, `ORDERS`).
   - Toggle checkboxes + **Save Permissions** button writing straight to Neon PostgreSQL.
3. **Login Routing (`/admin/login` & `/login`)**
   - Treat both `ADMIN` and `SUPER_ADMIN` as admin-panel roles.
   - After login, redirect `SUPER_ADMIN` → `/admin`, and redirect a worker to their **first granted module** (e.g., `/admin/kyc` if they only have `KYC`).
4. **Access Denied Handling**
   - If a worker manually types `/admin/products` without `PRODUCTS` permission, show a clean **"Access Restricted"** card with a link back to their allowed modules.

---

## 6. Safe Migration Plan (No Lockout)

1. Update `prisma/schema.prisma` and run `npx prisma db push` + `npx prisma generate`.
2. Promote your existing main admin account to **`SUPER_ADMIN`** in Prisma Studio (`User` table → `role = SUPER_ADMIN`).
3. Update `auth.service.ts`, existing `/api/admin/*` routes, `/admin/login`, and sidebar.
4. Build `/api/admin/team/*` and `/admin/team` UI.
5. Add unit tests verifying:
   - `SUPER_ADMIN` passes every permission check.
   - `ADMIN` worker passes **only** granted modules and is blocked (`403`) on ungranted ones.
   - `RETAILER` is always blocked from `/admin/*`.
6. Run `typecheck`, `lint`, `test`, and `build`.
