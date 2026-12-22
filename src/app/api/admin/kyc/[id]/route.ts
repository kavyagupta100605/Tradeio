import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminSession } from '@/server/services/auth.service';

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

  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json(
      { code: 'FORBIDDEN', message: 'Admin access required.' },
      { status: 403 }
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
    const updated = await prisma.kycProfile.update({
      where: { id },
      data: {
        status: parsed.data.status,
        reviewNotes: parsed.data.reviewNotes || null,
      },
    });
    return NextResponse.json({ data: updated }, { status: 200 });
  } catch {
    return NextResponse.json(
      { code: 'NOT_FOUND', message: 'KYC record not found.' },
      { status: 404 }
    );
  }
}
