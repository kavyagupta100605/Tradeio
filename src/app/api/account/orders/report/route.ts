import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED' }, { status: 503 });
  }
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const prisma = getPrisma();
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  const header = ['Order Number', 'Date', 'Order Status', 'Payment Status', 'Items', 'Total (INR)', 'Shipping Address'];
  const rows = orders.map((order) => [
    order.orderNumber,
    order.createdAt.toISOString().slice(0, 10),
    order.status,
    order.paymentStatus,
    order.items.map((i) => `${i.sku} x${i.quantity}`).join('; '),
    order.totalAmount,
    order.shippingAddress,
  ]);

  const csv = [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="marketbridge-order-report.csv"',
      'Cache-Control': 'private, no-store',
    },
  });
}
