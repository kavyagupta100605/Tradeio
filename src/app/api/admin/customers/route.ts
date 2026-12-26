import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';
import { buildPaginationMeta, parsePaginationParams } from '@/server/services/pagination';

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const guard = await requireAdminPermission('CUSTOMERS');
  if (!guard.ok) {
    return NextResponse.json(
      { code: guard.error, message: guard.message },
      { status: guard.status }
    );
  }

  const { page, pageSize, skip, take } = parsePaginationParams(request.nextUrl.searchParams);
  const prisma = getPrisma();
  const where = { role: 'RETAILER' as const };
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take,
      select: {
        id: true,
        displayName: true,
        businessName: true,
        email: true,
        role: true,
        createdAt: true,
        kycProfile: {
          select: {
            status: true,
            gstNumber: true,
          },
        },
        _count: {
          select: {
            wishlistItems: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  return NextResponse.json(
    { data: users, meta: buildPaginationMeta(total, page, pageSize) },
    { status: 200 }
  );
}
