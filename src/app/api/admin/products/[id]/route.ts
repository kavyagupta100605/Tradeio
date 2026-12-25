import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';

const updateVariantSchema = z.object({
  variantId: z.string().min(1),
  stockQuantity: z.coerce.number().int().min(0),
  moq: z.coerce.number().int().min(1),
  wholesalePrice: z.coerce.number().int().min(1),
});

export async function PATCH(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' }, { status: 503 });
  }
  const guard = await requireAdminPermission('PRODUCTS');
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updateVariantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: 'VALIDATION_ERROR', message: 'Invalid variant values.' }, { status: 400 });
  }

  const stock = parsed.data.stockQuantity;
  const availabilityStatus = stock <= 0 ? 'OUT_OF_STOCK' : stock <= 10 ? 'LOW_STOCK' : 'IN_STOCK';

  const prisma = getPrisma();
  const updated = await prisma.productVariant.update({
    where: { id: parsed.data.variantId },
    data: {
      stockQuantity: stock,
      moq: parsed.data.moq,
      wholesalePrice: parsed.data.wholesalePrice,
      availabilityStatus,
    },
  });

  return NextResponse.json({ data: updated }, { status: 200 });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' }, { status: 503 });
  }
  const guard = await requireAdminPermission('PRODUCTS');
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const { id } = await context.params;
  const prisma = getPrisma();
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ status: 'deleted' }, { status: 200 });
}
