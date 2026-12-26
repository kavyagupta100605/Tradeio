# MarketBridge (Tradeio)

Independent, inventory-driven B2B wholesale electronics marketplace built with **Next.js 15 App Router**, **React 19**, **TypeScript**, **Tailwind CSS**, **Prisma + PostgreSQL (Neon)**, and private **S3/R2** storage for KYC PDFs.

For the full architecture, routes, folder structure, and flows, see [docs/master.md](docs/master.md).

---

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your local/staging values. **Never commit `.env` or `.env.local`.**
3. **Generate Prisma client:**
   ```bash
   npx prisma generate
   ```
4. **Apply database migrations (staging/dev only):**
   ```bash
   npx prisma migrate status
   npx prisma migrate deploy
   ```
5. **Run the dev server:**
   ```bash
   npm run dev
   ```

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server (Turbopack) |
| `npm run build` | Run `prisma generate && next build` |
| `npm run typecheck` | Run TypeScript strict type-checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint (`next lint`) |
| `npm test` | Run Vitest unit & security tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |

CI runs install, Prisma generate, typecheck, lint, unit tests, and production build on every push and PR to `main` via `.github/workflows/ci.yml`.

---

## Safe First `SUPER_ADMIN` Setup

Never hardcode admin passwords or run destructive seeds in production:

1. Register your own account through `/register` using a strong unique password.
2. Connect to your target database in a controlled SQL console (after taking a backup).
3. Promote **only your account** by email:
   ```sql
   UPDATE "User"
   SET role = 'SUPER_ADMIN',
       "isActive" = true,
       "mustChangePassword" = true
   WHERE email = 'your-email@company.com';
   ```
4. Sign in at `/admin/login`. You will be prompted to set a fresh password before accessing admin modules.
5. Invite workers from `/admin/team`. Workers receive a **single-use, 24-hour `/set-password?token=...` link** by email — no plaintext passwords are ever generated or emailed.
6. To revoke a worker's access, use **Disable Worker** (never hard-delete), which preserves audit history and ends all active sessions.

---

## Health & Readiness Endpoints

- `GET /api/health` — Liveness probe (app status + config flag).
- `GET /api/ready` — Readiness probe (verifies DB connectivity via `SELECT 1`, private KYC storage config, and external API config). Returns `503` if DB is unreachable.

---

## Staging & Production Deployment Checklist

1. **Set production environment variables:**
   - Never set `MARKETBRIDGE_DATA_PROVIDER=demo` in production (the app rejects it).
   - `EMAIL_TEST_RECIPIENT` is automatically ignored when `NODE_ENV=production`.
   - Use separate production PostgreSQL, private S3/R2 bucket, and verified Resend sender domain.
   - Keep live checkout/payment disabled until approved and wired to verified server-side inventory.
2. **Back up the database first** before any schema change.
3. **Check migration status & deploy (with approval):**
   ```bash
   npx prisma migrate status
   npx prisma migrate deploy
   ```
4. **Verify all roles on staging:**
   - Guest (no wholesale prices leaked)
   - Unapproved retailer (KYC upload, single-use PDF checks, blocked checkout)
   - Approved retailer (authorized pricing, account sections)
   - `ADMIN` worker (only assigned modules accessible; forbidden APIs return `403`)
   - `SUPER_ADMIN` (team invite/disable/link reset, KYC config, audit logs)
5. **Enable error monitoring** (e.g., Sentry) and schedule periodic cleanup via `purgeExpiredAuthRecords()`.
