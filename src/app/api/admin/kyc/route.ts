import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';

export async function GET(request: NextRequest) {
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

  const statusParam = request.nextUrl.searchParams.get('status')?.toUpperCase();
  const validStatuses = ['NOT_SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'];
  // Only retailer accounts require KYC verification — never show ADMIN profiles in this queue.
  const where = {
    user: { role: 'RETAILER' as const },
    ...(statusParam && validStatuses.includes(statusParam)
      ? { status: statusParam as 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' }
      : {}),
  };

  const prisma = getPrisma();
  const rows = await prisma.kycProfile.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          displayName: true,
          email: true,
        },
      },
      firmType: { select: { id: true, code: true, name: true } },
      documents: {
        where: { uploadStatus: 'COMPLETE' },
        orderBy: { version: 'desc' },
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
          reviewNote: true,
          uploadedAt: true,
        },
      },
    },
    orderBy: { submittedAt: 'desc' },
  });

  return NextResponse.json({ data: rows }, { status: 200 });
}
