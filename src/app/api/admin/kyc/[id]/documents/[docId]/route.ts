import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';

const reviewDocSchema = z
  .object({
    reviewStatus: z.enum(['APPROVED', 'FLAGGED', 'REJECTED']),
    reviewNote: z.string().trim().max(300).optional(),
  })
  .refine(
    (d) => d.reviewStatus === 'APPROVED' || (d.reviewNote && d.reviewNote.length > 0),
    { message: 'A review note is required when flagging or rejecting a document.', path: ['reviewNote'] }
  );

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; docId: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const guard = await requireAdminPermission('KYC');
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = reviewDocSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid review input.' },
      { status: 400 }
    );
  }

  const { id, docId } = await context.params;
  const prisma = getPrisma();
  const doc = await prisma.kycDocumentSubmission.findFirst({
    where: { id: docId, kycProfileId: id },
    select: { id: true, reviewStatus: true, reviewNote: true, documentTypeId: true, version: true },
  });

  if (!doc) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Document submission not found.' }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.kycDocumentSubmission.update({
      where: { id: doc.id },
      data: {
        reviewStatus: parsed.data.reviewStatus,
        reviewNote: parsed.data.reviewNote || null,
        reviewedById: guard.user.id,
        reviewedAt: new Date(),
      },
      select: {
        id: true,
        documentTypeId: true,
        version: true,
        reviewStatus: true,
        reviewNote: true,
        reviewedAt: true,
      },
    });
    await tx.adminAuditLog.create({
      data: {
        actorId: guard.user.id,
        action: 'KYC_DOC_REVIEWED',
        beforeJson: JSON.stringify({ reviewStatus: doc.reviewStatus, reviewNote: doc.reviewNote }),
        afterJson: JSON.stringify({
          documentId: doc.id,
          reviewStatus: saved.reviewStatus,
          reviewNote: saved.reviewNote,
        }),
      },
    });
    return saved;
  });

  return NextResponse.json({ data: updated }, { status: 200 });
}
