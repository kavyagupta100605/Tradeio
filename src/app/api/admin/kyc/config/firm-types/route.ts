import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireSuperAdmin } from '@/server/services/auth.service';

const createFirmTypeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{2,40}$/, 'Code must be 2–40 chars (A–Z, 0–9, underscore).'),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export async function POST(request: NextRequest) {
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
  const parsed = createFirmTypeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid firm type.' },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  try {
    const created = await prisma.$transaction(async (tx) => {
      const firmType = await tx.kycFirmType.create({
        data: {
          code: parsed.data.code,
          name: parsed.data.name,
          description: parsed.data.description || null,
          sortOrder: parsed.data.sortOrder,
          isActive: true,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: guard.user.id,
          action: 'KYC_FIRM_TYPE_CREATED',
          afterJson: JSON.stringify(firmType),
        },
      });
      return firmType;
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'P2002') {
      return NextResponse.json(
        { code: 'DUPLICATE_CODE', message: 'A firm type with this code already exists.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Unable to create firm type.' }, { status: 500 });
  }
}
