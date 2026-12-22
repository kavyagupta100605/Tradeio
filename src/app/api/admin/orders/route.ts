import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminSession } from '@/server/services/auth.service';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' }, { status: 503 });
  }
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ code: 'FORBIDDEN', message: 'Admin access required.' }, { status: 403 });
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
