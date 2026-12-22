import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ data: [] }, { status: 200 });
  }
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const prisma = getPrisma();
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: {
      items: true,
      statusEvents: { orderBy: { createdAt: 'desc' } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ data: orders }, { status: 200 });
}
