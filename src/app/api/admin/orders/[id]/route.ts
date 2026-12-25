import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';

const updateOrderSchema = z.object({
  status: z.enum(['PLACED', 'CONFIRMED', 'PACKED', 'DISPATCHED', 'DELIVERED', 'CANCELLED']),
  note: z.string().trim().max(240).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' }, { status: 503 });
  }
  const guard = await requireAdminPermission('ORDERS');
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: 'VALIDATION_ERROR', message: 'Invalid order status.' }, { status: 400 });
  }

  const { id } = await context.params;
  const prisma = getPrisma();

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: parsed.data.status,
      statusEvents: {
        create: {
          status: parsed.data.status,
          note: parsed.data.note || null,
        },
      },
    },
    include: {
      items: true,
      statusEvents: { orderBy: { createdAt: 'desc' } },
    },
  });

  return NextResponse.json({ data: updated }, { status: 200 });
}
