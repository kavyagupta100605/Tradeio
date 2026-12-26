import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';
import { buildPaginationMeta, parsePaginationParams } from '@/server/services/pagination';

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' }, { status: 503 });
  }
  const guard = await requireAdminPermission('ORDERS');
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const { page, pageSize, skip, take } = parsePaginationParams(request.nextUrl.searchParams);
  const prisma = getPrisma();
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      skip,
      take,
      include: {
        user: { select: { id: true, displayName: true, businessName: true, email: true } },
        items: true,
        statusEvents: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.order.count(),
  ]);

  return NextResponse.json(
    { data: orders, meta: buildPaginationMeta(total, page, pageSize) },
    { status: 200 }
  );
}
