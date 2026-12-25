import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireSuperAdmin } from '@/server/services/auth.service';

const upsertRuleSchema = z.object({
  firmTypeId: z.string().min(1),
  documentTypeId: z.string().min(1),
  isMandatory: z.boolean(),
  isActive: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export async function PUT(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const guard = await requireSuperAdmin();
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = upsertRuleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid rule payload.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const prisma = getPrisma();
  const before = await prisma.kycFirmDocumentRule.findUnique({
    where: {
      firmTypeId_documentTypeId: {
        firmTypeId: d.firmTypeId,
        documentTypeId: d.documentTypeId,
      },
    },
  });

  const saved = await prisma.$transaction(async (tx) => {
    const rule = await tx.kycFirmDocumentRule.upsert({
      where: {
        firmTypeId_documentTypeId: {
          firmTypeId: d.firmTypeId,
          documentTypeId: d.documentTypeId,
        },
      },
      update: {
        isMandatory: d.isMandatory,
        isActive: d.isActive,
        sortOrder: d.sortOrder,
      },
      create: {
        firmTypeId: d.firmTypeId,
        documentTypeId: d.documentTypeId,
        isMandatory: d.isMandatory,
        isActive: d.isActive,
        sortOrder: d.sortOrder,
      },
    });
    await tx.adminAuditLog.create({
      data: {
        actorId: guard.user.id,
        action: 'KYC_RULE_UPDATED',
        beforeJson: before ? JSON.stringify(before) : null,
        afterJson: JSON.stringify(rule),
      },
    });
    return rule;
  });

  return NextResponse.json({ data: saved }, { status: 200 });
}
