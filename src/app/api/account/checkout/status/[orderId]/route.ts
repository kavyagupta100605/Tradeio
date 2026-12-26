import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHENTICATED', message: 'Login required.' }, { status: 401 });
  }

  const { orderId } = await context.params;
  const prisma = getPrisma();
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentStatus: true,
      totalInPaise: true,
      totalAmount: true,
      currency: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!order) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Order not found.' }, { status: 404 });
  }

  return NextResponse.json(
    { data: { ...order, mode: 'test' } },
    { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
  );
}
