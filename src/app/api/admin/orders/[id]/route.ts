import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';

const ORDER_STATUSES = [
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'DISPATCHED',
  'DELIVERED',
  'CANCELLED',
] as const;

type OrderStatusValue = (typeof ORDER_STATUSES)[number];

// AUD-014: Only allow valid forward order lifecycle transitions.
const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatusValue, readonly OrderStatusValue[]> = {
  PLACED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PACKED', 'CANCELLED'],
  PACKED: ['DISPATCHED', 'CANCELLED'],
  DISPATCHED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const updateOrderSchema = z.object({
  status: z.enum(ORDER_STATUSES),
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

  const existing = await prisma.order.findUnique({
    where: { id },
    select: { id: true, userId: true, orderNumber: true, status: true },
  });
  if (!existing) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Order not found.' }, { status: 404 });
  }

  const currentStatus = existing.status as OrderStatusValue;
  const allowedNext = ALLOWED_ORDER_TRANSITIONS[currentStatus] ?? [];
  if (!allowedNext.includes(parsed.data.status)) {
    return NextResponse.json(
      {
        code: 'INVALID_STATUS_TRANSITION',
        message: `Cannot change order status from ${existing.status} to ${parsed.data.status}.`,
      },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.update({
      where: { id: existing.id },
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

    await tx.adminAuditLog.create({
      data: {
        actorId: guard.user.id,
        targetUserId: existing.userId,
        action: 'ORDER_STATUS_UPDATED',
        beforeJson: JSON.stringify({
          orderId: existing.id,
          orderNumber: existing.orderNumber,
          status: existing.status,
        }),
        afterJson: JSON.stringify({
          orderId: existing.id,
          orderNumber: existing.orderNumber,
          status: parsed.data.status,
          note: parsed.data.note || null,
        }),
      },
    });

    return order;
  });

  return NextResponse.json({ data: updated }, { status: 200 });
}
