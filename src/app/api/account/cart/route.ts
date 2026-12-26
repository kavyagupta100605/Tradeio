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
  const [existing, dbVariant] = await Promise.all([
    prisma.cartItem.findUnique({
      where: { userId_variantId: { userId: user.id, variantId: d.variantId } },
    }),
    prisma.productVariant.findUnique({
      where: { sku: d.sku },
      select: { moq: true, stockQuantity: true },
    }),
  ]);

  const nextQty = existing ? existing.quantity + d.quantity : d.quantity;

  // AUD-009: Prefer authoritative DB MOQ/stock over client-supplied values; never persist client prices.
  const effectiveMoq = dbVariant ? dbVariant.moq : d.moq ?? 1;
  const effectiveStock = dbVariant ? dbVariant.stockQuantity : d.maxDemoStock ?? null;

  if (nextQty < effectiveMoq) {
    return NextResponse.json(
      {
        code: 'MOQ_NOT_MET',
        message: `Minimum order quantity for ${d.sku} is ${effectiveMoq}.`,
      },
      { status: 400 }
    );
  }
  if (effectiveStock !== null && effectiveStock <= 0) {
    return NextResponse.json(
      { code: 'OUT_OF_STOCK', message: `${d.sku} is currently out of stock.` },
      { status: 409 }
    );
  }
  if (effectiveStock !== null && nextQty > effectiveStock) {
    return NextResponse.json(
      {
        code: 'INSUFFICIENT_STOCK',
        message: `Only ${effectiveStock} units available for ${d.sku}.`,
      },
      { status: 409 }
    );
  }

  const saved = await prisma.cartItem.upsert({
    where: { userId_variantId: { userId: user.id, variantId: d.variantId } },
    update: {
      quantity: nextQty,
      sku: d.sku,
      slug: d.slug ?? null,
      title: d.title ?? null,
      brandName: d.brandName ?? null,
      imageUrl: d.imageUrl ?? null,
      ram: d.ram ?? null,
      storage: d.storage ?? null,
      colorName: d.colorName ?? null,
      moq: effectiveMoq,
      maxDemoStock: effectiveStock,
      demoWholesalePrice: null,
    },
    create: {
      userId: user.id,
      productId: d.productId,
      variantId: d.variantId,
      sku: d.sku,
      quantity: nextQty,
      slug: d.slug ?? null,
      title: d.title ?? null,
      brandName: d.brandName ?? null,
      imageUrl: d.imageUrl ?? null,
      ram: d.ram ?? null,
      storage: d.storage ?? null,
      colorName: d.colorName ?? null,
      moq: effectiveMoq,
      maxDemoStock: effectiveStock,
      demoWholesalePrice: null,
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

  const existing = await prisma.cartItem.findUnique({
    where: { userId_variantId: { userId: user.id, variantId: parsed.data.variantId } },
  });
  if (!existing) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Cart item not found.' }, { status: 404 });
  }

  const dbVariant = await prisma.productVariant.findUnique({
    where: { sku: existing.sku },
    select: { moq: true, stockQuantity: true },
  });
  const effectiveMoq = dbVariant ? dbVariant.moq : existing.moq ?? 1;
  const effectiveStock = dbVariant ? dbVariant.stockQuantity : existing.maxDemoStock ?? null;

  if (parsed.data.quantity < effectiveMoq) {
    return NextResponse.json(
      {
        code: 'MOQ_NOT_MET',
        message: `Minimum order quantity for ${existing.sku} is ${effectiveMoq}.`,
      },
      { status: 400 }
    );
  }
  if (effectiveStock !== null && effectiveStock <= 0) {
    return NextResponse.json(
      { code: 'OUT_OF_STOCK', message: `${existing.sku} is currently out of stock.` },
      { status: 409 }
    );
  }
  if (effectiveStock !== null && parsed.data.quantity > effectiveStock) {
    return NextResponse.json(
      {
        code: 'INSUFFICIENT_STOCK',
        message: `Only ${effectiveStock} units available for ${existing.sku}.`,
      },
      { status: 409 }
    );
  }

  await prisma.cartItem.updateMany({
    where: { userId: user.id, variantId: parsed.data.variantId },
    data: {
      quantity: parsed.data.quantity,
      moq: effectiveMoq,
      maxDemoStock: effectiveStock,
      demoWholesalePrice: null,
    },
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
