import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';

const decisionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewNotes: z.string().trim().max(300).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const guard = await requireAdminPermission('KYC');
  if (!guard.ok) {
    return NextResponse.json(
      { code: guard.error, message: guard.message },
      { status: guard.status }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'Status must be APPROVED or REJECTED.' },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const prisma = getPrisma();

  try {
    if (parsed.data.status === 'APPROVED') {
      const profile = await prisma.kycProfile.findUnique({
        where: { id },
        include: {
          documents: {
            where: { uploadStatus: 'COMPLETE' },
            orderBy: { version: 'desc' },
          },
        },
      });
      if (!profile) {
        return NextResponse.json({ code: 'NOT_FOUND', message: 'KYC record not found.' }, { status: 404 });
      }

      const latestByDocType = new Map<string, (typeof profile.documents)[number]>();
      for (const doc of profile.documents) {
        if (!latestByDocType.has(doc.documentTypeId)) {
          latestByDocType.set(doc.documentTypeId, doc);
        }
      }

      // Check active mandatory rules if a firmType is assigned.
      const mandatoryRules = profile.firmTypeId
        ? await prisma.kycFirmDocumentRule.findMany({
            where: { firmTypeId: profile.firmTypeId, isActive: true, isMandatory: true },
            include: { documentType: { select: { id: true, name: true } } },
          })
        : [];

      const blocking: string[] = [];
      for (const rule of mandatoryRules) {
        const latest = latestByDocType.get(rule.documentTypeId);
        if (!latest || latest.reviewStatus !== 'APPROVED') {
          blocking.push(`${rule.documentType.name} (${latest?.reviewStatus ?? 'MISSING'})`);
        }
      }

      // Also block if any uploaded mandatory snapshot doc is not yet APPROVED.
      for (const latest of latestByDocType.values()) {
        if (latest.wasMandatory && latest.reviewStatus !== 'APPROVED') {
          const label = `${latest.docNameSnapshot} (${latest.reviewStatus})`;
          if (!blocking.includes(label)) blocking.push(label);
        }
      }

      if (blocking.length > 0) {
        return NextResponse.json(
          {
            code: 'MANDATORY_DOCUMENTS_NOT_APPROVED',
            message: `Cannot approve KYC until every mandatory document is APPROVED. Blocking: ${blocking.join(', ')}.`,
          },
          { status: 400 }
        );
      }
    }

    const existing = await prisma.kycProfile.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true, reviewNotes: true },
    });
    if (!existing) {
      return NextResponse.json({ code: 'NOT_FOUND', message: 'KYC record not found.' }, { status: 404 });
    }

    // AUD-007: Audit-log overall KYC decisions in the same transaction.
    const updated = await prisma.$transaction(async (tx) => {
      const profileUpdated = await tx.kycProfile.update({
        where: { id },
        data: {
          status: parsed.data.status,
          reviewNotes: parsed.data.reviewNotes || null,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: guard.user.id,
          targetUserId: existing.userId,
          action: parsed.data.status === 'APPROVED' ? 'KYC_APPROVED' : 'KYC_REJECTED',
          beforeJson: JSON.stringify({
            status: existing.status,
            reviewNotes: existing.reviewNotes,
          }),
          afterJson: JSON.stringify({
            status: profileUpdated.status,
            reviewNotes: profileUpdated.reviewNotes,
          }),
        },
      });

      return profileUpdated;
    });

    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'P2025') {
      return NextResponse.json(
        { code: 'NOT_FOUND', message: 'KYC record not found.' },
        { status: 404 }
      );
    }
    console.error('Admin KYC decision error:', error);
    return NextResponse.json(
      { code: 'INTERNAL_ERROR', message: 'Unable to update KYC status.' },
      { status: 500 }
    );
  }
}
