import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireSuperAdmin } from '@/server/services/auth.service';

const createDocTypeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{2,40}$/, 'Code must be 2–40 chars (A–Z, 0–9, underscore).'),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(240).optional(),
  requiresNumber: z.boolean().default(true),
  numberLabel: z.string().trim().max(80).optional(),
  numberRegex: z.string().trim().max(200).optional(),
  numberPlaceholder: z.string().trim().max(80).optional(),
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
  const parsed = createDocTypeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid document type.' },
      { status: 400 }
    );
  }

  if (parsed.data.numberRegex) {
    try {
      new RegExp(parsed.data.numberRegex);
    } catch {
      return NextResponse.json(
        { code: 'INVALID_REGEX', message: 'Document number regex is invalid.' },
        { status: 400 }
      );
    }
  }

  const prisma = getPrisma();
  try {
    const created = await prisma.$transaction(async (tx) => {
      const docType = await tx.kycDocumentType.create({
        data: {
          code: parsed.data.code,
          name: parsed.data.name,
          description: parsed.data.description || null,
          requiresNumber: parsed.data.requiresNumber,
          numberLabel: parsed.data.numberLabel || null,
          numberRegex: parsed.data.numberRegex || null,
          numberPlaceholder: parsed.data.numberPlaceholder || null,
          isActive: true,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: guard.user.id,
          action: 'KYC_DOC_TYPE_CREATED',
          afterJson: JSON.stringify(docType),
        },
      });
      return docType;
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'P2002') {
      return NextResponse.json(
        { code: 'DUPLICATE_CODE', message: 'A document type with this code already exists.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Unable to create document type.' }, { status: 500 });
  }
}
