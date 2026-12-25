import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireSuperAdmin } from '@/server/services/auth.service';

const updateFirmTypeSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(240).nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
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

  const guard = await requireSuperAdmin();
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updateFirmTypeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid update payload.' },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const prisma = getPrisma();
  const before = await prisma.kycFirmType.findUnique({ where: { id } });
  if (!before) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Firm type not found.' }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const firmType = await tx.kycFirmType.update({
      where: { id },
      data: parsed.data,
    });
    await tx.adminAuditLog.create({
      data: {
        actorId: guard.user.id,
        action: 'KYC_FIRM_TYPE_UPDATED',
        beforeJson: JSON.stringify(before),
        afterJson: JSON.stringify(firmType),
      },
    });
    return firmType;
  });

  return NextResponse.json({ data: updated }, { status: 200 });
}
