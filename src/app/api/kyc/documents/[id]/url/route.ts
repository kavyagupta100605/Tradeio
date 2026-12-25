import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { checkRateLimit, recordRateLimitHit } from '@/server/infrastructure/rate-limit';
import { createPresignedPdfGetUrl } from '@/server/infrastructure/storage';
import {
  getSessionUserFromCookies,
  hasAdminPermission,
  isAdminRole,
} from '@/server/services/auth.service';

const VIEW_MAX_ATTEMPTS = 60;
const VIEW_WINDOW_MS = 15 * 60 * 1000;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const rateKey = `kyc-view:${user.id}`;
  const limit = checkRateLimit(rateKey, VIEW_MAX_ATTEMPTS);
  if (!limit.allowed) {
    return NextResponse.json(
      { code: 'TOO_MANY_REQUESTS', message: 'Too many document view requests. Please wait.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }
  recordRateLimitHit(rateKey, VIEW_WINDOW_MS);

  const { id } = await context.params;
  const prisma = getPrisma();
  const doc = await prisma.kycDocumentSubmission.findUnique({
    where: { id },
    include: {
      kycProfile: { select: { userId: true } },
    },
  });

  if (!doc) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Document not found.' }, { status: 404 });
  }

  const isOwner = doc.kycProfile.userId === user.id;
  const isAuthorizedKycAdmin =
    isAdminRole(user.role) && !user.mustChangePassword && hasAdminPermission(user, 'KYC');

  if (!isOwner && !isAuthorizedKycAdmin) {
    return NextResponse.json(
      { code: 'FORBIDDEN', message: 'You are not authorized to view this document.' },
      { status: 403 }
    );
  }

  const signed = createPresignedPdfGetUrl(doc.storageKey, 120);
  if (!signed) {
    return NextResponse.json(
      { code: 'STORAGE_NOT_CONFIGURED', message: 'Private document storage is not configured.' },
      { status: 503 }
    );
  }

  // Record access log (NEVER log the signed URL itself!)
  await prisma.kycDocumentAccessLog.create({
    data: {
      documentId: doc.id,
      viewerUserId: user.id,
      viewerRole: user.role,
      action: 'VIEW_SIGNED_URL',
    },
  });

  return NextResponse.json(
    {
      data: {
        url: signed.url,
        mimeType: 'application/pdf',
        expiresInSeconds: signed.expiresInSeconds,
      },
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
