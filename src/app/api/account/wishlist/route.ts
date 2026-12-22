import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

const wishlistItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  slug: z.string().optional(),
  title: z.string().optional(),
  brandName: z.string().optional(),
  imageUrl: z.string().optional(),
  demoPrice: z.number().finite().nullable().optional(),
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
  const rows = await prisma.wishlistItem.findMany({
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
  const parsed = wishlistItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'Invalid wishlist item.' },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const saved = await prisma.wishlistItem.upsert({
    where: {
      userId_productId: {
        userId: user.id,
        productId: parsed.data.productId,
      },
    },
    update: {
      variantId: parsed.data.variantId ?? null,
      slug: parsed.data.slug ?? null,
      title: parsed.data.title ?? null,
      brandName: parsed.data.brandName ?? null,
      imageUrl: parsed.data.imageUrl ?? null,
      demoPrice:
        typeof parsed.data.demoPrice === 'number' ? Math.round(parsed.data.demoPrice) : null,
    },
    create: {
      userId: user.id,
      productId: parsed.data.productId,
      variantId: parsed.data.variantId ?? null,
      slug: parsed.data.slug ?? null,
      title: parsed.data.title ?? null,
      brandName: parsed.data.brandName ?? null,
      imageUrl: parsed.data.imageUrl ?? null,
      demoPrice:
        typeof parsed.data.demoPrice === 'number' ? Math.round(parsed.data.demoPrice) : null,
    },
  });

  return NextResponse.json({ data: saved }, { status: 200 });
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
  const productId = request.nextUrl.searchParams.get('productId');

  if (clearAll) {
    await prisma.wishlistItem.deleteMany({ where: { userId: user.id } });
    return NextResponse.json({ status: 'cleared' }, { status: 200 });
  }

  if (!productId) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'productId query parameter is required.' },
      { status: 400 }
    );
  }

  await prisma.wishlistItem.deleteMany({ where: { userId: user.id, productId } });
  return NextResponse.json({ status: 'removed' }, { status: 200 });
}
