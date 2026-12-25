import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { checkRateLimit, recordRateLimitHit } from '@/server/infrastructure/rate-limit';
import { deletePrivatePdfObject } from '@/server/infrastructure/storage';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

const finalizeSchema = z.object({
  firmTypeId: z.string().min(1),
});

const FINALIZE_MAX_ATTEMPTS = 10;
const FINALIZE_WINDOW_MS = 15 * 60 * 1000;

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

  const rateKey = `kyc-finalize:${user.id}`;
  const limit = checkRateLimit(rateKey, FINALIZE_MAX_ATTEMPTS);
  if (!limit.allowed) {
    return NextResponse.json(
      { code: 'TOO_MANY_REQUESTS', message: 'Too many finalize attempts. Please wait.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }
  recordRateLimitHit(rateKey, FINALIZE_WINDOW_MS);

  const body: unknown = await request.json().catch(() => null);
  const parsed = finalizeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: 'VALIDATION_ERROR', message: 'firmTypeId is required.' }, { status: 400 });
  }

  const prisma = getPrisma();
  const [profile, mandatoryRules] = await Promise.all([
    prisma.kycProfile.findUnique({ where: { userId: user.id } }),
    prisma.kycFirmDocumentRule.findMany({
      where: {
        firmTypeId: parsed.data.firmTypeId,
        isActive: true,
        isMandatory: true,
        firmType: { isActive: true },
        documentType: { isActive: true },
      },
      include: { documentType: { select: { id: true, name: true } } },
    }),
  ]);

  if (!profile) {
    return NextResponse.json({ code: 'PROFILE_NOT_FOUND', message: 'KYC profile not found.' }, { status: 404 });
  }

  const allDocs = await prisma.kycDocumentSubmission.findMany({
    where: { kycProfileId: profile.id },
    orderBy: { version: 'desc' },
  });

  // Latest doc per documentTypeId
  const latestByDocType = new Map<string, (typeof allDocs)[number]>();
  const staleIncomplete: typeof allDocs = [];
  for (const doc of allDocs) {
    if (!latestByDocType.has(doc.documentTypeId)) {
      latestByDocType.set(doc.documentTypeId, doc);
    } else if (doc.uploadStatus === 'INCOMPLETE') {
      staleIncomplete.push(doc);
    }
  }

  // Every active mandatory document must have a latest valid doc (uploaded INCOMPLETE or already COMPLETE PENDING/APPROVED).
  const missingNames: string[] = [];
  for (const rule of mandatoryRules) {
    const latest = latestByDocType.get(rule.documentTypeId);
    const hasReadyFile =
      latest &&
      (latest.uploadStatus === 'INCOMPLETE' ||
        (latest.uploadStatus === 'COMPLETE' &&
          (latest.reviewStatus === 'PENDING' || latest.reviewStatus === 'APPROVED')));
    if (!hasReadyFile) {
      missingNames.push(rule.documentType.name);
    }
  }

  if (missingNames.length > 0) {
    return NextResponse.json(
      {
        code: 'MISSING_MANDATORY_DOCUMENTS',
        message: `Please upload all mandatory PDF documents before finalizing: ${missingNames.join(', ')}.`,
        missing: missingNames,
      },
      { status: 400 }
    );
  }

  const incompleteToCompleteIds = Array.from(latestByDocType.values())
    .filter((d) => d.uploadStatus === 'INCOMPLETE')
    .map((d) => d.id);
  const staleIds = staleIncomplete.map((d) => d.id);

  const updatedProfile = await prisma.$transaction(async (tx) => {
    if (incompleteToCompleteIds.length > 0) {
      await tx.kycDocumentSubmission.updateMany({
        where: { id: { in: incompleteToCompleteIds } },
        data: { uploadStatus: 'COMPLETE', reviewStatus: 'PENDING' },
      });
    }

    if (staleIds.length > 0) {
      await tx.kycDocumentSubmission.deleteMany({
        where: { id: { in: staleIds } },
      });
    }

    return tx.kycProfile.update({
      where: { id: profile.id },
      data: {
        firmTypeId: parsed.data.firmTypeId,
        uploadStatus: 'COMPLETE',
        status: 'UNDER_REVIEW',
        submittedAt: new Date(),
      },
    });
  });

  // Best-effort cleanup of replaced unused INCOMPLETE PDFs in private storage
  await Promise.allSettled(staleIncomplete.map((d) => deletePrivatePdfObject(d.storageKey)));

  return NextResponse.json({ data: updatedProfile }, { status: 200 });
}
