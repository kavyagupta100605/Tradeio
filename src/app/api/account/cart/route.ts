import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  sku: z.string().min(1),
  quantity: z.coerce.number().int().min(1),
  slug: z.string().optional(),
  title: z.string().optional(),
  brandName: z.string().optional(),
  imageUrl: z.string().optional(),
  ram: z.string().optional(),
  storage: z.string().optional(),
  colorName: z.string().optional(),
  moq: z.number().int().min(1).optional(),
  maxDemoStock: z.number().int().min(0).optional(),
  demoWholesalePrice: z.number().finite().nullable().optional(),
});

const updateQuantitySchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(0),
});

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ data: [] }, { status: 200 });
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const prisma = getPrisma();
  const rows = await prisma.cartItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ data: rows }, { status: 200 });
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = cartItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'Invalid cart item.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const prisma = getPrisma();
  const existing = await prisma.cartItem.findUnique({
    where: { userId_variantId: { userId: user.id, variantId: d.variantId } },
  });

  const nextQty = existing ? existing.quantity + d.quantity : d.quantity;
  const cappedQty =
    typeof d.maxDemoStock === 'number' && d.maxDemoStock > 0
      ? Math.min(nextQty, d.maxDemoStock)
      : nextQty;

  const saved = await prisma.cartItem.upsert({
    where: { userId_variantId: { userId: user.id, variantId: d.variantId } },
    update: {
      quantity: cappedQty,
      sku: d.sku,
      slug: d.slug ?? null,
      title: d.title ?? null,
      brandName: d.brandName ?? null,
      imageUrl: d.imageUrl ?? null,
      ram: d.ram ?? null,
      storage: d.storage ?? null,
      colorName: d.colorName ?? null,
      moq: d.moq ?? null,
      maxDemoStock: d.maxDemoStock ?? null,
      demoWholesalePrice:
        typeof d.demoWholesalePrice === 'number' ? Math.round(d.demoWholesalePrice) : null,
    },
    create: {
      userId: user.id,
      productId: d.productId,
      variantId: d.variantId,
      sku: d.sku,
      quantity: cappedQty,
      slug: d.slug ?? null,
      title: d.title ?? null,
      brandName: d.brandName ?? null,
      imageUrl: d.imageUrl ?? null,
      ram: d.ram ?? null,
      storage: d.storage ?? null,
      colorName: d.colorName ?? null,
      moq: d.moq ?? null,
      maxDemoStock: d.maxDemoStock ?? null,
      demoWholesalePrice:
        typeof d.demoWholesalePrice === 'number' ? Math.round(d.demoWholesalePrice) : null,
    },
  });

  return NextResponse.json({ data: saved }, { status: 200 });
}

export async function PATCH(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ status: 'ok' }, { status: 200 });
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updateQuantitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'Invalid cart quantity update.' },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  if (parsed.data.quantity <= 0) {
    await prisma.cartItem.deleteMany({
      where: { userId: user.id, variantId: parsed.data.variantId },
    });
    return NextResponse.json({ status: 'removed' }, { status: 200 });
  }

  await prisma.cartItem.updateMany({
    where: { userId: user.id, variantId: parsed.data.variantId },
    data: { quantity: parsed.data.quantity },
  });

  return NextResponse.json({ status: 'updated' }, { status: 200 });
}

export async function DELETE(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ status: 'ok' }, { status: 200 });
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const prisma = getPrisma();
  const clearAll = request.nextUrl.searchParams.get('clear') === '1';
  const variantId = request.nextUrl.searchParams.get('variantId');

  if (clearAll) {
    await prisma.cartItem.deleteMany({ where: { userId: user.id } });
    return NextResponse.json({ status: 'cleared' }, { status: 200 });
  }

  if (!variantId) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'variantId query parameter is required.' },
      { status: 400 }
    );
  }

  await prisma.cartItem.deleteMany({ where: { userId: user.id, variantId } });
  return NextResponse.json({ status: 'removed' }, { status: 200 });
}
