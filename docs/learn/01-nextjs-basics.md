# 01 — Next.js Basics Used in This Repo

This guide assumes you already know **plain React** (for example, Vite or Create React App + React Router) and have **zero Next.js experience**. It covers **only** the Next.js ideas that actually appear in `E:\Tradeio` (Next.js `15.5.31`, `package.json:25`), verified directly from the code.

---

## Quick Mental Model: Plain React vs. Next.js

| Plain React (Vite / CRA) | This Next.js Repo |
| --- | --- |
| Browser-only app (HTML + JS bundle) | **Both** a React frontend **and** a Node.js backend server in one project |
| You install and configure `react-router-dom` | Folders inside `src/app/` **are** the routes (**App Router**) |
| Every component runs in the browser | By default, components run **on the server** unless marked `'use client'` |
| Separate Express / backend repo for APIs | Files named `route.ts` inside `src/app/api/` **are** your HTTP endpoints |
| `index.html` holds `<title>` and `<meta>` tags | `src/app/layout.tsx` exports `metadata` and `viewport` objects |

---

## 1. File-Based Routing (The App Router)

**What it is:** Instead of writing `<Route path="/about" element={<About />} />` in a router file, you create a folder containing a file named **`page.tsx`**. The folder path becomes the URL.

**Examples from this repo:**
- `src/app/(store)/about/page.tsx:4` → `/about`
- `src/app/(store)/cart/page.tsx` → `/cart`
- `src/app/account/page.tsx:14` → `/account`
- `src/app/admin/login/page.tsx` → `/admin/login`

---

## 2. Route Groups: Folders in `(parentheses)`

**What it is:** Wrapping a folder name in parentheses tells Next.js: *"Organize these files together and let them share a layout, **without** adding the folder name to the URL."* Plain React Router equivalent: a pathless layout route (`<Route element={<Layout />}>`).

**All 3 route groups in this repo:**
- **`src/app/(store)/`** — pages share `src/app/(store)/layout.tsx:3-12` (header, footer, mobile bottom nav), so `src/app/(store)/about/page.tsx` is `/about`, **not** `/(store)/about`.
- **`src/app/(auth)/`** — pages share the split-screen auth layout `src/app/(auth)/layout.tsx`, so `src/app/(auth)/login/page.tsx` is `/login`, **not** `/(auth)/login`.
- **`src/app/admin/(dashboard)/`** — pages inside share the dark admin sidebar guard `src/app/admin/(dashboard)/layout.tsx:18-78`, while `src/app/admin/login/page.tsx` sits **outside** `(dashboard)` so the login screen has no sidebar and doesn't redirect to itself.

---

## 3. Nested Layouts (`layout.tsx`)

**What it is:** A special file named **`layout.tsx`** wraps every `page.tsx` inside its folder and subfolders. It receives `{ children }` just like a wrapper component in React, and Next.js keeps it mounted when you navigate between sibling pages.

**Examples in this repo:**
- **Root layout (required):** `src/app/layout.tsx:20-28` renders `<html>`, `<body>`, global CSS (`src/app/layout.tsx:4`), and `<AppProviders>{children}</AppProviders>` (`src/app/layout.tsx:24`). It replaces `index.html` + `main.tsx`.
- **Store layout:** `src/app/(store)/layout.tsx:3-12` wraps storefront pages with `<SiteHeader />`, `<main>`, `<SiteFooter />`, and `<MobileBottomNav />`.
- **Auth-guard layout (no UI wrapper):** `src/app/account/kyc/layout.tsx:9-16` checks the user session on the server and simply returns `children` if authenticated, or redirects to `/login`.
- **Admin guard + sidebar layout:** `src/app/admin/(dashboard)/layout.tsx:18-78` checks `requireAdminSession()` (`line 23`) before rendering the sidebar and `{children}`.

*Note:* `src/app/account/page.tsx:21-29` does **not** use a nested `layout.tsx` for its header/footer/bottom nav—it renders `<SiteHeader />`, `<SiteFooter />`, and `<MobileBottomNav />` directly because `src/app/account/` is outside `src/app/(store)/`. Likely reason (inferred): `account/` was kept separate from `(store)/` so account pages can have their own server-side auth guards and layout structure.

---

## 4. Dynamic Route Segments: Folders in `[brackets]`

**What it is:** A folder name in square brackets matches any value in that URL slot—just like `/product/:slug` in React Router.

**Important Next.js 15 detail:** In Next.js 15, **`params` is a Promise**, so server pages and API handlers must `await params` (unlike React Router's synchronous `useParams()`).

**Examples in this repo:**
- `src/app/(store)/product/[slug]/page.tsx:6-11`:
  ```tsx
  export default async function ProductDetailPage({
    params,
  }: {
    params: Promise<{ slug: string }>;
  }) {
    const { slug } = await params;
  ```
- `src/app/(store)/policy/[slug]/page.tsx:5-6` — handles all 7 policy URLs from one file.
- `src/app/account/[section]/page.tsx:45-55` — handles `/account/orders`, `/account/profile`, `/account/selling`, `/account/reports`, `/account/addresses`, `/account/notifications` in one file.
- API dynamic routes: `src/app/api/products/[slug]/route.ts:4-8`, `src/app/api/products/[slug]/variants/route.ts`, `src/app/api/admin/kyc/[id]/route.ts`, `src/app/api/admin/products/[id]/route.ts`, `src/app/api/admin/orders/[id]/route.ts`.

---

## 5. Server Components vs. Client Components (`'use client'`)

**What it is:** This is the biggest shift from plain React.
- **Server Component (default — NO directive):** Runs **only on the Node.js server**. It can be `async`, read cookies, query PostgreSQL via Prisma, and access server-only env vars. It **cannot** use `useState`, `useEffect`, `onClick`, or browser APIs like `localStorage`.
- **Client Component (`'use client';` at line 1):** Runs in the browser (and is also pre-rendered once to HTML on the server). Works just like a normal React component—you use `useState`, `useEffect`, `onClick`, Zustand stores, React Hook Form, etc.

**Examples in this repo:**
- **Server Components (no `'use client'`):**
  - `src/app/(store)/page.tsx:16` — `async function HomePage()` calls `createServerRepositories()` and `ProductService` directly on the server.
  - `src/app/account/page.tsx:14` — `async function AccountPage()` calls `getSessionUserFromCookies()` and passes `user` down to a Client Component (`<AccountDashboard user={user} />` on `line 25`).
  - `src/app/admin/(dashboard)/customers/page.tsx` & `src/app/admin/(dashboard)/page.tsx` — query Prisma directly.
- **Client Components (`'use client';` on line 1):**
  - `src/components/layout/site-header.tsx:1` — needs `useState`, `useRef`, `useEffect`, `useRouter`, and Zustand hooks.
  - `src/modules/catalog/components/catalog-browser.tsx:1` — needs `useSearchParams`, `useRouter`, React Query, and interactive filter state.
  - `src/app/account/account-dashboard.tsx:1` — needs `useRouter` and `onClick` for Sign Out.
  - `src/store/use-app-store.ts:1` & `src/store/use-commerce-store.ts:1` — Zustand stores persisted to browser `localStorage`.

**Key pattern to know:** Server Component fetches secret/DB data → passes plain props into a Client Component for interactivity (see `src/app/account/page.tsx:15,25`).

---

## 6. Special Built-In App Router Files

In plain React you manually wire `<Suspense>`, ErrorBoundary classes, and a `*` catch-all route. In Next.js, reserved filenames do that automatically:

| Reserved File | Plain React Equivalent | This Repo's File |
| --- | --- | --- |
| `loading.tsx` | `<Suspense fallback={...}>` around a route | `src/app/loading.tsx:3-9` |
| `error.tsx` | React Error Boundary (`'use client'` required!) | `src/app/error.tsx:1-21` — receives `{ error, reset }` |
| `not-found.tsx` | Catch-all `<Route path="*" element={...} />` | `src/app/not-found.tsx:4-21` |
| `globals.css` | CSS imported in `main.tsx` | `src/app/globals.css:1-62` (imported at `src/app/layout.tsx:4`) |

**Note on `error.tsx`:** Must start with `'use client';` (`src/app/error.tsx:1`) because the `reset` retry button needs browser event handling.

---

## 7. Static vs. Dynamic Rendering (`export const dynamic = 'force-dynamic'`)

**What it is:** During `npm run build`, Next.js tries to pre-render pages once into static HTML files (**static rendering**). That breaks if a page needs live database rows, user cookies, or fresh inventory on every visit.

Exporting `export const dynamic = 'force-dynamic';` tells Next.js: *"Never cache this page as static HTML at build time—run it fresh on the server for every request."* (No plain-React equivalent; plain React always renders in the browser.)

**Every file in this repo that sets `force-dynamic`:**
- `src/app/(store)/page.tsx:14` — comment at lines 12–13 explicitly explains both reasons: avoid stale inventory and prevent `next build` from failing when `.env.local` has `MARKETBRIDGE_DATA_PROVIDER=demo` (since `next build` runs with `NODE_ENV=production`).
- `src/app/account/page.tsx:6` — reads live session cookies.
- `src/app/account/[section]/page.tsx:10` — reads live session cookies & orders.
- `src/app/account/kyc/layout.tsx:4` — reads live session cookies.
- `src/app/admin/(dashboard)/layout.tsx:8` — verifies `ADMIN` session cookie.
- `src/app/admin/(dashboard)/page.tsx:6` — queries live KPI counts from PostgreSQL.
- `src/app/admin/(dashboard)/customers/page.tsx:4` — queries live user rows from PostgreSQL.

---

## 8. Metadata & Viewport Exports (`metadata`, `viewport`)

**What it is:** Instead of editing `<title>` and `<meta>` in `index.html`, Next.js reads exported **`metadata`** and **`viewport`** objects from `layout.tsx` (or `page.tsx`) and injects the `<head>` tags automatically.

**Where used:**
- `src/app/layout.tsx:6-12` — sets default page `<title>` and `%s | MarketBridge` template plus `description`.
- `src/app/layout.tsx:14-18` — sets mobile viewport width, scale, and browser `themeColor: '#1f242b'`.

*(No individual `page.tsx` currently defines its own `metadata` or `generateMetadata`, so all pages use the default title.)*

---

## 9. Route Handlers (`route.ts` inside `src/app/api/`)

**What it is:** A file named **`route.ts`** (instead of `page.tsx`) creates a backend HTTP API endpoint. You export functions named after HTTP verbs (`GET`, `POST`, `PATCH`, `DELETE`). Plain React has **no** equivalent—this replaces having a separate Express server.

Next.js gives you two helpers from `'next/server'`:
- **`NextRequest`** — incoming request (URL query params via `request.nextUrl.searchParams`, cookies via `request.cookies`, JSON body via `request.json()`).
- **`NextResponse.json(body, { status })`** — returns a JSON HTTP response, and lets you attach cookies via `response.cookies.set(...)`.

**Examples in this repo:**
- `src/app/api/products/route.ts:1-6` — exports `GET(request: NextRequest)`, passes `request.nextUrl.searchParams` to `handleListProducts()`.
- `src/app/api/products/[slug]/route.ts:1-10` — exports `GET`, awaits `context.params` to read `slug`.
- `src/app/api/auth/login/route.ts:11-72` — exports `POST`, validates body with Zod, verifies bcrypt hash, creates DB session, sets HTTP-only cookie on line 64: `response.cookies.set(getSessionCookieName(), rawToken, buildSessionCookieOptions(expiresAt))`.

There are **21** `route.ts` files total across `health` (1), `products` (6), `auth` (4), `account` (3), and `admin` (7).

---

## 10. Next.js Navigation & Server Helpers

| Import | Plain React Equivalent | Where Used & Why |
| --- | --- | --- |
| `Link` from `'next/link'` | `<Link to="...">` (`react-router-dom`) | Client-side navigation without full page reload (`src/components/layout/site-header.tsx:3`, `src/components/common/brand-logo.tsx:1`, `src/app/(store)/page.tsx:1`, etc.). Uses `href=` instead of `to=`. |
| `useRouter()` from `'next/navigation'` | `useNavigate()` (`react-router-dom`) | Programmatic navigation in Client Components: `router.push(...)`, `router.back()`, and **`router.refresh()`** (re-fetches Server Components without a full browser reload, e.g. `src/app/account/account-dashboard.tsx:115-116`). |
| `usePathname()` from `'next/navigation'` | `useLocation().pathname` | Highlights the active tab in `src/components/layout/mobile-bottom-nav.tsx:4,15`. |
| `useSearchParams()` from `'next/navigation'` | `useSearchParams()` (`react-router-dom`) | Reads `?category=...&brand=...` in `src/modules/catalog/components/catalog-browser.tsx:4,62`. |
| `redirect('/path')` from `'next/navigation'` | `<Navigate to="/path" />` (except server-side!) | Immediately sends an HTTP redirect from a **Server Component or layout**: `src/app/account/page.tsx:18`, `src/app/account/kyc/layout.tsx:12`, `src/app/account/[section]/page.tsx:52`, `src/app/admin/(dashboard)/layout.tsx:25`. |
| `notFound()` from `'next/navigation'` | Rendering a 404 component manually | Triggers `src/app/not-found.tsx` with HTTP `404` when a slug/section is missing: `src/app/(store)/product/[slug]/page.tsx:17`, `src/app/(store)/policy/[slug]/page.tsx:10`, `src/app/account/[section]/page.tsx:199`. |
| `cookies()` from `'next/headers'` | Reading `document.cookie` (except works for **HTTP-only** cookies on the server!) | `src/server/services/auth.service.ts:3,67` — **async in Next.js 15** (`const cookieStore = await cookies();`). |

---

## 11. React `<Suspense>` Boundary Around `useSearchParams()`

**What it is:** In Next.js 15, if a Client Component calls **`useSearchParams()`** inside a statically prerendered page, `next build` requires wrapping it in React's `<Suspense fallback={...}>` so Next.js knows what to render before query parameters are available in the browser.

**Example in this repo:**
- `src/app/(store)/catalog/page.tsx:5-11` wraps `<CatalogBrowser />` (which calls `useSearchParams()` at `src/modules/catalog/components/catalog-browser.tsx:62`) inside `<Suspense fallback={<LoadingState label="Loading catalog..." />}>`.

---

## 12. Build & Runtime Configuration (`next.config.ts`, `tsconfig.json`, `package.json`)

- **`package.json:7`** — `"dev": "next dev --turbopack"`: uses **Turbopack** (Next.js's fast Rust bundler, replacing Vite/Webpack in dev).
- **`package.json:8-9`** — `"build": "next build"` compiles production assets; `"start": "next start"` runs the compiled production Node.js server.
- **`next.config.ts:4`** — `reactStrictMode: true`: same as React's `<StrictMode>`, runs extra dev checks.
- **`next.config.ts:5`** — `poweredByHeader: false`: removes the `X-Powered-By: Next.js` HTTP response header. Likely reason (inferred): basic security hardening to avoid advertising the framework.
- **`next.config.ts:6-13`** — `images.remotePatterns` allows `cdn.dummyjson.com` *(see mismatch #4 below—no component currently uses `next/image`!)*.
- **`tsconfig.json:19-26`** — enables Next.js TypeScript plugin and maps `@/*` → `./src/*` (clean imports like `@/components/ui`).
- **CSS rule enforced by Turbopack:** `src/app/globals.css:1` puts `@import '../styles/tokens.css';` **before** `@tailwind base;` (standard CSS order).

---

## 13. Next.js Features This Repo Does **NOT** Use

Don't spend study time on these before tomorrow's handover—verified absent across `src/`:
- **`next/image` (`<Image />`)** — components render plain HTML `<img>` tags instead.
- **`next/font`** — `src/app/layout.tsx` uses system CSS `--font-sans` tokens (`src/styles/tokens.css`), not Google Fonts.
- **Server Actions (`'use server'`)** — all mutations use `fetch()` to `/api/...` Route Handlers.
- **`middleware.ts`** — no root or `src/middleware.ts` exists; auth guards run inside individual layouts, pages, and API handlers.
- **`generateStaticParams` / `generateMetadata` / `revalidate` (ISR)** — none appear in `src/`.

---

## 14. Docs vs. Actual Code Mismatches Found While Writing This File

| # | Existing Doc Claim | What the Actual Code Does |
| --- | --- | --- |
| 1 | `docs/HANDOVER.md:3,42-43` describes `/account` as *"Demo session & 4-state KYC status preview"* and `/login`, `/register` as *"Demo Sign-In + Phase 2 auth shells"*. | Outdated. `src/app/account/page.tsx:14-29` renders the real DB-backed 10-card `My Account` hub, and `src/app/(auth)/login/page.tsx` + `register/page.tsx` post to real PostgreSQL auth APIs. |
| 2 | `docs/HANDOVER.md:76` says *"No real backend credentials, passwords, GST numbers, or payments are collected in Phase 1"*. | Still true for *payments*, but real passwords (bcrypt-hashed) and GSTINs are now collected and stored in PostgreSQL by Phase 2 code (`src/app/api/auth/register/route.ts`, `src/app/api/account/kyc/route.ts`). |
| 3 | `src/app/api/auth/login/route.ts:16` error message says *"Add your PostgreSQL URL to .env.local."* | Next.js reads `.env.local`, while Prisma CLI (`npx prisma db push`, `npx prisma studio`) requires `.env`. Both exist locally (gitignored). |
| 4 | `next.config.ts:6-13` configures `images.remotePatterns` for `cdn.dummyjson.com`. | Leftover from the earlier DummyJSON provider; `src/` uses plain `<img>` tags (no `next/image`) and local `/products/*` files. |
| 5 | `src/app/admin/(dashboard)/layout.tsx:42-57` renders conditional disabled styling based on `badge`. | Every item in `NAV_ITEMS` (`lines 10-16`) now has `badge: null`, so the disabled branch is currently unreachable dead UI code. |

---

## What I Skipped (Covered in Later Files)
- Complete file-by-file inventory & import graph → **`02-folder-map.md`**
- End-to-end click-to-screen flows & diagrams → **`03-flows.md`**
- Block-by-block / line-by-line walkthroughs of components & pages → **`04-core-code.md`**
- API routes, controllers, services, repositories, Prisma schema, env vars, demo vs. real data → **`05-backend-data.md`**
- Setup/run/test commands, what is mock vs. real, known risks, next tasks → **`06-handover.md`**
- Unrelated Next.js topics this repo doesn't use (`middleware.ts`, Server Actions, ISR, `next/image`, `next/font`) — intentionally excluded.
