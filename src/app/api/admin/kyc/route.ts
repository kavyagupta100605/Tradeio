import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminSession } from '@/server/services/auth.service';

export async function GET(request: NextRequest) {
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

  const statusParam = request.nextUrl.searchParams.get('status')?.toUpperCase();
  const validStatuses = ['NOT_SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'];
  const where =
    statusParam && validStatuses.includes(statusParam)
      ? { status: statusParam as 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' }
      : undefined;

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
    },
    orderBy: { submittedAt: 'desc' },
  });

  return NextResponse.json({ data: rows }, { status: 200 });
}
