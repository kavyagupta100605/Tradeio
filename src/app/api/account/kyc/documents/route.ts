import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { checkRateLimit, recordRateLimitHit } from '@/server/infrastructure/rate-limit';
import {
  buildPrivatePdfKey,
  deletePrivatePdfObject,
  isKycStorageConfigured,
  putPrivatePdfObject,
} from '@/server/infrastructure/storage';
import { getSessionUserFromCookies } from '@/server/services/auth.service';
import {
  KYC_MAX_FILE_SIZE_BYTES,
  validateKycDocumentNumber,
  validateKycPdfBuffer,
} from '@/server/services/kyc-validator';

const UPLOAD_MAX_ATTEMPTS = 20;
const UPLOAD_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Authentication required.' }, { status: 401 });
  }

  const rateKey = `kyc-upload:${user.id}`;
  const limit = checkRateLimit(rateKey, UPLOAD_MAX_ATTEMPTS);
  if (!limit.allowed) {
    return NextResponse.json(
      { code: 'TOO_MANY_REQUESTS', message: 'Too many upload attempts. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }
  recordRateLimitHit(rateKey, UPLOAD_WINDOW_MS);

  if (!isKycStorageConfigured()) {
    return NextResponse.json(
      {
        code: 'STORAGE_NOT_CONFIGURED',
        message: 'Private KYC document storage is not configured on the server yet.',
      },
      { status: 503 }
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ code: 'INVALID_FORM_DATA', message: 'Expected multipart form data.' }, { status: 400 });
  }

  const firmTypeId = String(formData.get('firmTypeId') ?? '').trim();
  const documentTypeId = String(formData.get('documentTypeId') ?? '').trim();
  const rawNumber = formData.get('documentNumber');
  const file = formData.get('file');

  if (!firmTypeId || !documentTypeId || !(file instanceof File)) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'firmTypeId, documentTypeId, and a PDF file are required.' },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const [profile, rule] = await Promise.all([
    prisma.kycProfile.findUnique({ where: { userId: user.id } }),
    prisma.kycFirmDocumentRule.findFirst({
      where: {
        firmTypeId,
        documentTypeId,
        isActive: true,
        firmType: { isActive: true },
        documentType: { isActive: true },
      },
      include: { documentType: true },
    }),
  ]);

  if (!profile) {
    return NextResponse.json(
      { code: 'PROFILE_REQUIRED', message: 'Please save your business details before uploading documents.' },
      { status: 400 }
    );
  }
  if (!rule) {
    return NextResponse.json(
      { code: 'INVALID_DOCUMENT_RULE', message: 'This document is not active for the selected firm type.' },
      { status: 400 }
    );
  }

  // Targeted replacement rule: retailers can ONLY replace FLAGGED or REJECTED completed docs.
  const latestComplete = await prisma.kycDocumentSubmission.findFirst({
    where: {
      kycProfileId: profile.id,
      documentTypeId,
      uploadStatus: 'COMPLETE',
    },
    orderBy: { version: 'desc' },
  });

  if (
    latestComplete &&
    (latestComplete.reviewStatus === 'PENDING' || latestComplete.reviewStatus === 'APPROVED')
  ) {
    return NextResponse.json(
      {
        code: 'DOCUMENT_LOCKED',
        message: 'Only flagged or rejected documents can be replaced.',
      },
      { status: 409 }
    );
  }

  // Strict server-side number & PDF checks — EVERY failure rejects immediately (400).
  const numCheck = validateKycDocumentNumber(
    typeof rawNumber === 'string' ? rawNumber : null,
    rule.documentType
  );
  if (!numCheck.ok) {
    return NextResponse.json({ code: numCheck.code, message: numCheck.message }, { status: 400 });
  }

  // AUD-005: Check file.size BEFORE reading into memory with arrayBuffer()
  if (file.size === 0) {
    return NextResponse.json(
      { code: 'FILE_EMPTY', message: 'Uploaded PDF file is empty.' },
      { status: 400 }
    );
  }
  if (file.size > KYC_MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { code: 'FILE_TOO_LARGE', message: 'PDF file exceeds the maximum allowed size of 2 MB.' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const pdfCheck = validateKycPdfBuffer(buffer);
  if (!pdfCheck.ok) {
    return NextResponse.json({ code: pdfCheck.code, message: pdfCheck.message }, { status: 400 });
  }

  const latestAny = await prisma.kycDocumentSubmission.findFirst({
    where: { kycProfileId: profile.id, documentTypeId },
    orderBy: { version: 'desc' },
    select: { version: true },
  });
  const nextVersion = (latestAny?.version ?? 0) + 1;

  const storageKey = buildPrivatePdfKey({
    userId: user.id,
    kycProfileId: profile.id,
    documentTypeCode: rule.documentType.code,
    version: nextVersion,
  });

  const putResult = await putPrivatePdfObject(storageKey, buffer);
  if (!putResult.ok) {
    return NextResponse.json(
      { code: putResult.reason, message: 'Failed to store PDF securely. Please try again.' },
      { status: 502 }
    );
  }

  // AUD-006: Clean up stored PDF object if the database insert fails.
  try {
    const saved = await prisma.kycDocumentSubmission.create({
      data: {
        kycProfileId: profile.id,
        documentTypeId,
        version: nextVersion,
        docNameSnapshot: rule.documentType.name,
        wasMandatory: rule.isMandatory,
        documentNumber: numCheck.value,
        storageKey,
        originalName: file.name.slice(0, 160),
        mimeType: pdfCheck.mimeType,
        fileSizeBytes: pdfCheck.fileSizeBytes,
        uploadStatus: 'INCOMPLETE',
        reviewStatus: 'PENDING',
      },
      select: {
        id: true,
        documentTypeId: true,
        version: true,
        docNameSnapshot: true,
        wasMandatory: true,
        documentNumber: true,
        originalName: true,
        fileSizeBytes: true,
        uploadStatus: true,
        reviewStatus: true,
        uploadedAt: true,
      },
    });

    return NextResponse.json({ data: saved }, { status: 201 });
  } catch (err) {
    console.error('KYC document DB insert failed, cleaning up stored PDF:', err);
    await deletePrivatePdfObject(storageKey).catch((cleanupErr) => {
      console.error('Failed to delete orphaned KYC PDF object:', cleanupErr);
    });
    return NextResponse.json(
      {
        code: 'DOCUMENT_SAVE_FAILED',
        message: 'Unable to save document record. Please try again.',
      },
      { status: 500 }
    );
  }
}
