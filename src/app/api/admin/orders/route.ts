import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' }, { status: 503 });
  }
  const guard = await requireAdminPermission('ORDERS');
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const prisma = getPrisma();
  const orders = await prisma.order.findMany({
    include: {
      user: { select: { id: true, displayName: true, businessName: true, email: true } },
      items: true,
      statusEvents: { orderBy: { createdAt: 'desc' } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ data: orders }, { status: 200 });
}
