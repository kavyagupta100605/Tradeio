# Configurable KYC & Document Verification Plan

**Status:** `PLANNED` *(Documentation only — no schema or source code changed yet.)*  
**Scope (Version 1):** Firm-type & document-type configuration (`SUPER_ADMIN`), **PDF-only** private object storage uploads (**max 2 MB**), strict server-side PDF & format validation, private short-lived viewer links, and admin per-document `Flag` / `Approve` / `Reject` with notes.  
**Later Phases:** Customer decision emails and advanced automated scanning (OCR, GSTIN API, antivirus) are deferred to a later phase.

---

## 1. Current KYC State (Verified Codebase Audit)

| Area | Current File | Current Limitation |
| --- | --- | --- |
| **Schema** | [schema.prisma](file:///e:/Tradeio/prisma/schema.prisma) | Single `KycProfile` table with hardcoded `businessName`, `gstNumber` (`@unique`), `businessAddress`, `documentNote`, `status`, `reviewNotes`. No firm types, no document types, no uploaded files. |
| **Validation** | [auth.validator.ts](file:///e:/Tradeio/src/server/validators/auth.validator.ts) | Validates only 15-char Indian GSTIN regex (`kycSubmissionSchema`). |
| **Retailer API** | [api/account/kyc/route.ts](file:///e:/Tradeio/src/app/api/account/kyc/route.ts) | `GET`/`POST` JSON only — no file upload, no firm type check, no mandatory doc check. |
| **Retailer UI** | [account/kyc/page.tsx](file:///e:/Tradeio/src/app/account/kyc/page.tsx) | Text-only form (`documentNote` says *"File upload storage connects in next step"*). |
| **Admin API** | [api/admin/kyc/route.ts](file:///e:/Tradeio/src/app/api/admin/kyc/route.ts), [api/admin/kyc/[id]/route.ts](file:///e:/Tradeio/src/app/api/admin/kyc/[id]/route.ts) | Guarded by `requireAdminPermission('KYC')`. Lists `RETAILER` profiles only; approves/rejects whole profile with optional `reviewNotes`. No document viewer, no flag state, no emails. |
| **Admin UI** | [kyc-client.tsx](file:///e:/Tradeio/src/app/admin/(dashboard)/kyc/kyc-client.tsx) | Shows GSTIN + address + Approve/Reject buttons only. No uploaded docs, no per-doc controls or notes. |
| **Email** | [email.ts](file:///e:/Tradeio/src/server/infrastructure/email.ts) | Resend HTTP helper already exists (`RESEND_API_KEY`, `EMAIL_FROM`) — ready to reuse in a later phase for KYC decision emails. |

---

## 2. Database Schema Design (`prisma/schema.prisma`)

> **Safety rule:** Keep existing `KycProfile` columns intact (add new nullable columns and child tables) so **existing `APPROVED` KYC submissions are never broken, altered, or revoked**.

### New Enums
```prisma
enum KycDocumentStatus {
  PENDING        // Uploaded & finalized, waiting for worker review
  FLAGGED        // Flagged by admin worker (retailer may replace)
  APPROVED       // Approved by admin worker
  REJECTED       // Rejected by admin worker (retailer may replace)
}

enum KycUploadStatus {
  INCOMPLETE     // Draft / upload in progress (not yet finalized)
  COMPLETE       // Uploaded and finalized for review
}
```
*(Existing `KycStatus`: `NOT_SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`.)*

### New Config Tables (`SUPER_ADMIN` Managed)
```prisma
model KycFirmType {
  id          String   @id @default(cuid())
  code        String   @unique // e.g. "PROPRIETORSHIP", "PARTNERSHIP", "PVT_LTD"
  name        String
  description String?
  isActive    Boolean  @default(true) // Soft-disable only; never hard-delete
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  documentRules KycFirmDocumentRule[]
  kycProfiles   KycProfile[]
}

model KycDocumentType {
  id                String   @id @default(cuid())
  code              String   @unique // e.g. "GST_CERT", "PAN_CARD", "COI"
  name              String
  description       String?
  requiresNumber    Boolean  @default(true) // Controls whether documentNumber is required
  numberLabel       String?  // e.g. "15-character GSTIN", "10-character PAN"
  numberRegex       String?  // Optional validation regex checked strictly on server
  numberPlaceholder String?
  isActive          Boolean  @default(true) // Soft-disable only
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  firmRules   KycFirmDocumentRule[]
  submissions KycDocumentSubmission[]
}

model KycFirmDocumentRule {
  id             String   @id @default(cuid())
  firmTypeId     String
  documentTypeId String
  isMandatory    Boolean  @default(true)
  isActive       Boolean  @default(true)
  sortOrder      Int      @default(0)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  firmType     KycFirmType     @relation(fields: [firmTypeId], references: [id])
  documentType KycDocumentType @relation(fields: [documentTypeId], references: [id])

  @@unique([firmTypeId, documentTypeId])
  @@index([firmTypeId])
}
```

### Updated `KycProfile`, Versioned `KycDocumentSubmission` & Access Log
```prisma
// Add to existing KycProfile:
//   firmTypeId   String?
//   firmType     KycFirmType? @relation(fields: [firmTypeId], references: [id])
//   uploadStatus KycUploadStatus @default(INCOMPLETE)
//   documents    KycDocumentSubmission[]
// Keep existing gstNumber/businessName/businessAddress intact for legacy profiles.

model KycDocumentSubmission {
  id              String            @id @default(cuid())
  kycProfileId    String
  documentTypeId  String
  version         Int               @default(1) // Incremented whenever a flagged/rejected doc is replaced

  // Snapshot of label/mandatory state at submission time so config edits
  // NEVER retroactively alter or revoke existing submissions.
  docNameSnapshot String
  wasMandatory    Boolean           @default(true)

  documentNumber  String?           // Optional when documentType.requiresNumber is false
  storageKey      String            // Private object-storage key ending in .pdf (NOT a public URL)
  originalName    String
  mimeType        String            // Always "application/pdf" (verified via magic bytes)
  fileSizeBytes   Int
  uploadStatus    KycUploadStatus   @default(INCOMPLETE)

  // Manual worker review state
  reviewStatus    KycDocumentStatus @default(PENDING)
  reviewNote      String?
  reviewedById    String?
  reviewedAt      DateTime?

  uploadedAt      DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  kycProfile   KycProfile             @relation(fields: [kycProfileId], references: [id], onDelete: Cascade)
  documentType KycDocumentType        @relation(fields: [documentTypeId], references: [id])
  accessLogs   KycDocumentAccessLog[]

  @@unique([kycProfileId, documentTypeId, version])
  @@index([kycProfileId])
  @@index([reviewStatus])
  @@index([uploadStatus])
}

model KycDocumentAccessLog {
  id           String   @id @default(cuid())
  documentId   String
  viewerUserId String
  viewerRole   String   // "RETAILER" | "ADMIN" | "SUPER_ADMIN"
  action       String   @default("VIEW_SIGNED_URL")
  createdAt    DateTime @default(now())

  document KycDocumentSubmission @relation(fields: [documentId], references: [id], onDelete: Cascade)

  @@index([documentId])
  @@index([viewerUserId])
  @@index([createdAt])
}
```

> **Why versioned rows + snapshots + soft-disable matter:** Replacing a `FLAGGED` or `REJECTED` document creates a new `version` row instead of overwriting history. If a `SUPER_ADMIN` later disables a document type or marks a new document mandatory, already-approved profiles stay completely untouched.

---

## 3. Private Object Storage, Short-Lived Links & Retention

- **Where files live:** Private S3-compatible bucket (**Cloudflare R2** or **AWS S3**) — **never** inside `public/` and **never** as raw bytes in PostgreSQL.
- **PDF keys only:** `kyc/{userId}/{kycProfileId}/{documentTypeCode}-v{version}-{uuid}.pdf` (unpredictable, no user-controlled path traversal, `.pdf` extension only).
- **New env vars (server-only, never `NEXT_PUBLIC_`):**
  - `KYC_STORAGE_ENDPOINT`
  - `KYC_STORAGE_BUCKET`
  - `KYC_STORAGE_ACCESS_KEY_ID`
  - `KYC_STORAGE_SECRET_ACCESS_KEY`
  - `KYC_STORAGE_REGION` *(e.g., `auto` for R2)*
  - `KYC_RETENTION_DAYS` *(configurable retention period; see "Needs company confirmation" below)*
- **Short-lived viewing links (`GET /api/kyc/documents/[id]/url`):**
  1. Verify session cookie.
  2. Authorize **only** if:
     - `user.id === doc.kycProfile.userId` *(owner)*, **OR**
     - `isAdminRole(user.role)` AND `hasAdminPermission(user, 'KYC')`.
  3. Record an entry in `KycDocumentAccessLog` (`documentId`, `viewerUserId`, `viewerRole`, `action`).
  4. Generate a presigned `GetObject` URL valid for **120 seconds (2 minutes)** and return `{ url, mimeType: 'application/pdf', expiresInSeconds: 120 }` with `Cache-Control: no-store`.
  5. **Never log signed URLs** in application logs, audit logs, error reporters, or browser telemetry.
- **Configurable retention & cleanup:**
  - A scheduled cleanup job (driven by `KYC_RETENTION_DAYS`) purges expired unused/superseded PDFs per company compliance policy and removes orphaned `INCOMPLETE` upload objects older than 24 hours.

---

## 4. Strict Server-Side Upload Validation (`src/server/services/kyc-validator.ts`)

Every upload must pass **all** checks below on the server. **Every failure REJECTS the upload immediately (`HTTP 400`)** — no partial/flagged invalid uploads are stored.

1. **PDF only (real magic bytes, NOT extension or browser `Content-Type`):** Must begin with `%PDF-` (`25 50 44 46 2D`). Reject all non-PDF files.
2. **Maximum size:** Reject files `> 2 * 1024 * 1024` bytes (`2 MB`).
3. **Not empty:** Reject missing or `0`-byte files.
4. **Not damaged / truncated:** Verify a readable PDF trailer / `%%EOF` marker in the tail bytes; reject corrupt or truncated PDFs.
5. **Not password-protected:** Reject PDFs containing an encryption dictionary (`/Encrypt`).
6. **Document number format:**
   - If `documentType.requiresNumber === true`: reject missing/blank `documentNumber`.
   - If `documentType.numberRegex` is set and `documentNumber` is provided: reject any value that does not match the regex.

*(Advanced scanning — OCR, third-party GSTIN verification, and antivirus scanning — is deferred to a later phase.)*

---

## 5. Admin KYC Verification Panel (`/admin/kyc`)

Keep protected by `requireAdminPermission('KYC')`.

### Per-Customer Card & In-Panel PDF Viewer
1. **In-Panel PDF Viewer** (Modal / Slide-over Drawer — **no need to leave `/admin/kyc`**):
   - Clicking **View PDF** calls `GET /api/kyc/documents/[id]/url` (2-minute private signed URL; logged in `KycDocumentAccessLog`).
   - Renders the PDF in a sandboxed `<iframe>` / `<object>` with an **Open in Tab** option.
2. **Per-Document Controls** (shows latest version of each document, with access to prior versions for history):
   - Displays document name, `version` badge (e.g., `v1`, `v2`), entered `documentNumber` (when present), file size, `reviewStatus`, and previous `reviewNote`.
   - Buttons: **`Flag`**, **`Approve`**, **`Reject`**.
   - **Review Note input** on each document:
     - **Required** when clicking **`Flag`** or **`Reject`** (so the retailer always knows what to fix).
     - **Optional** when clicking **`Approve`**.
   - Calls `PATCH /api/admin/kyc/[id]/documents/[docId]` → updates doc status, note, `reviewedById`, `reviewedAt`, and logs `KYC_DOC_REVIEWED` in `AdminAuditLog`.
3. **Overall Profile Decision (`Approve KYC` / `Reject KYC`)**:
   - **Strict server-enforced rule:** `PATCH /api/admin/kyc/[id]` **blocks `APPROVED` (`HTTP 400`)** unless the **latest version of EVERY mandatory document** is **`APPROVED`** (`PENDING`, `FLAGGED`, `REJECTED`, `INCOMPLETE`, or missing all block approval!).
   - Includes an overall **Admin Review Note** field.

---

## 6. Customer Email Notifications *(Later Phase)*

Deferred until after Version 1 is live and verified. When enabled, reuse [email.ts](file:///e:/Tradeio/src/server/infrastructure/email.ts) (`RESEND_API_KEY`, `EMAIL_FROM`) to send:
- **KYC Approved** notification (with optional admin note).
- **KYC Rejected** notification (with admin note + flagged/rejected document notes + link to `/account/kyc`).
- Optional **Document Flagged** email prompting the retailer to replace the specific PDF.

---

## 7. Upload Flow & API Route Map

### Multi-Step Retailer Upload Flow (One File Per Request)
1. **Select all:** Retailer selects a firm type, sees all required & optional documents, chooses all PDF files, and fills required document numbers.
2. **Client pre-check + Submit:** Client performs quick UX checks (PDF type, `<= 2 MB`, required fields), then on **Submit**:
3. **One request per file:** Calls `POST /api/account/kyc/documents` **once per file** (each validated strictly by Section 4 and saved with `uploadStatus = INCOMPLETE` and a unique `.pdf` storage key). If one file fails, the retailer can **retry just that file** without losing the others.
4. **Finalize call:** Once all mandatory uploads succeed, the client calls `POST /api/account/kyc/finalize`, which verifies every mandatory document has a valid `COMPLETE`-ready PDF in storage, marks those docs and the `KycProfile` as `uploadStatus = COMPLETE` and `status = UNDER_REVIEW`, and cleans up any unused/abandoned `INCOMPLETE` files.
5. **Rate limiting:** Apply server-side rate limiting on upload, finalize, and signed-URL endpoints (reusing `src/server/infrastructure/rate-limit.ts`).
6. **Targeted replacement rule:** Once submitted, retailers may **replace ONLY `FLAGGED` or `REJECTED` documents** (creating `version + 1`). `PENDING` and `APPROVED` documents are locked from overwrite.

### API Endpoints

#### `SUPER_ADMIN` Only (`requireSuperAdmin()` — logs every change to `AdminAuditLog`)
- `GET /api/admin/kyc/config` — list all firm types, document types, and mapping rules.
- `POST /api/admin/kyc/config/firm-types` — create firm type.
- `PATCH /api/admin/kyc/config/firm-types/[id]` — edit or soft-disable/re-enable (`isActive`).
- `POST /api/admin/kyc/config/document-types` — create document type (`requiresNumber`, `numberLabel`, `numberRegex`).
- `PATCH /api/admin/kyc/config/document-types/[id]` — edit or soft-disable/re-enable (`isActive`).
- `PUT /api/admin/kyc/config/rules` — set `isMandatory` / `isActive` per firm type.

#### Retailer (`requireAuthenticatedUser`)
- `GET /api/account/kyc/config` — active firm types + their active required/optional documents.
- `GET /api/account/kyc` — retailer's saved profile, firm type, latest document versions, and review notes.
- `POST /api/account/kyc/documents` — rate-limited single-PDF upload (`multipart/form-data`); strict server validation; rejects overwriting `PENDING`/`APPROVED` docs; creates `version + 1` when replacing `FLAGGED`/`REJECTED`.
- `POST /api/account/kyc/finalize` — verifies all active mandatory documents are uploaded, flips `uploadStatus` to `COMPLETE`, sets profile `status = UNDER_REVIEW`, deletes unused `INCOMPLETE` uploads.

#### Shared Private Viewer (`Owner` OR `ADMIN`/`SUPER_ADMIN` with `KYC` permission)
- `GET /api/kyc/documents/[id]/url` — rate-limited; writes `KycDocumentAccessLog`; returns 120-second presigned PDF URL (`Cache-Control: no-store`); never logs the signed URL.

#### Admin Review (`requireAdminPermission('KYC')`)
- `GET /api/admin/kyc` — list `RETAILER` profiles with `firmType` and latest document versions (filterable by `All`, `Being Reviewed`, `Approved`, `Rejected`).
- `PATCH /api/admin/kyc/[id]/documents/[docId]` — `FLAG` / `APPROVE` / `REJECT` individual document + note.
- `PATCH /api/admin/kyc/[id]` — approve/reject overall KYC (blocks `APPROVED` unless latest version of every mandatory document is `APPROVED`).

---

## 8. Version 1 Implementation Order & Legacy Profile Handling

### Version 1 Scope (Build Order)
1. **Schema & Migration:** Add `KycFirmType`, `KycDocumentType`, `KycFirmDocumentRule`, versioned `KycDocumentSubmission`, `KycDocumentAccessLog`, `KycDocumentStatus`, `KycUploadStatus`, and nullable `firmTypeId` / `uploadStatus` on `KycProfile`.
2. **Private Storage & Strict PDF Validator:** Private R2/S3 helper (`storage.ts`, PDF keys only, never log signed URLs) + strict server PDF validator (`kyc-validator.ts`).
3. **`SUPER_ADMIN` Config APIs & `/admin/kyc/config` UI:** CRUD, soft-disable/re-enable, mandatory/optional toggles, `AdminAuditLog` entries.
4. **Retailer Upload UI (`/account/kyc`) & Private Viewer:** Firm type selector, one-file-per-request upload with retry, finalize call, targeted replace for `FLAGGED`/`REJECTED` only, rate limits.
5. **Admin Verification Panel (`/admin/kyc`) & Tests:** In-panel PDF viewer, per-doc `Flag`/`Approve`/`Reject` + notes, strict approve guard, full Vitest suite.

### Legacy Existing Profiles
- **Old `APPROVED` profiles:** Kept completely untouched and remain `APPROVED` (never revoked by the new schema or config).
- **Old pending (`UNDER_REVIEW`) profiles (no uploaded PDFs yet):** Prompted on `/account/kyc` to select their firm type and upload the required PDF documents before an admin can approve them.

---

## 9. Required Tests

- **Permission tests:**
  - `RETAILER` and `ADMIN` workers (even with `KYC` permission) get **`403`** on `/api/admin/kyc/config/**` (`SUPER_ADMIN` only).
  - Retailer A gets **`403`** requesting a signed URL for Retailer B's document.
  - `ADMIN` worker **without** `KYC` permission gets **`403`** on signed URL and `/api/admin/kyc/**`.
  - Every successful signed-URL request creates a `KycDocumentAccessLog` row and never logs the URL itself.
- **Validation tests (all failures reject with `400`):**
  - Rejects files `> 2 MB`.
  - Rejects empty (`0`-byte) files.
  - Rejects non-PDF files (including renamed fake `.pdf` files without `%PDF-` magic bytes).
  - Rejects damaged/truncated PDFs (missing `%%EOF`) and password-protected PDFs (`/Encrypt`).
  - Rejects missing `documentNumber` when `requiresNumber = true`, and allows blank `documentNumber` when `requiresNumber = false`.
  - Rejects invalid `documentNumber` format (`numberRegex` mismatch).
- **Upload lifecycle & business-rule tests:**
  - `POST /api/account/kyc/finalize` rejects submission missing any active **mandatory** document (`400`).
  - Replacing a `FLAGGED` or `REJECTED` document creates `version + 1`; replacing a `PENDING` or `APPROVED` document is rejected (`403`/`409`).
  - Unused `INCOMPLETE` files are cleaned up on finalize/expiry.
  - Editing/disabling a firm type or document rule does **not** alter or revoke existing `APPROVED` profiles.
  - Every config change writes an `AdminAuditLog` entry.
  - **Overall `APPROVED` decision is blocked (`400`) when any mandatory document's latest version is `PENDING`, `FLAGGED`, `REJECTED`, `INCOMPLETE`, or missing.**

---

## 10. Needs Company Confirmation

Before seeding production rules or enabling automated retention cleanup, confirm with the business/legal team:
1. **Exact document list per firm type:** Which documents are mandatory vs. optional for Proprietorship, Partnership, LLP, and Private Limited (e.g., **director PAN**, **Udyam certificate**, **cancelled cheque**, GST Certificate, Certificate of Incorporation)?
2. **Aadhaar policy:** Whether Aadhaar should be requested at all, and if so, whether only masked Aadhaar PDFs are permitted under applicable Indian data-protection rules.
3. **Retention period:** Exact value for `KYC_RETENTION_DAYS` (how long approved, rejected, and superseded PDFs must be kept before scheduled deletion).
