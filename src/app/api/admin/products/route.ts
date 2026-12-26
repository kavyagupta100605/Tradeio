import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';
import { buildPaginationMeta, parsePaginationParams } from '@/server/services/pagination';
import { deriveDbStockStatus } from '@/server/services/stock-status';

const createProductSchema = z.object({
  title: z.string().trim().min(2).max(120),
  brandName: z.string().trim().min(1).max(80),
  categoryName: z.string().trim().min(1).max(80).default('Smartphones'),
  modelNumber: z.string().trim().max(80).optional(),
  description: z.string().trim().max(1000).optional(),
  sku: z.string().trim().min(2).max(60),
  ram: z.string().trim().max(30).optional(),
  storage: z.string().trim().max(30).optional(),
  colorName: z.string().trim().min(1).max(50).default('Standard'),
  stockQuantity: z.coerce.number().int().min(0),
  moq: z.coerce.number().int().min(1).default(1),
  wholesalePrice: z.coerce.number().int().min(1),
});

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' }, { status: 503 });
  }
  const guard = await requireAdminPermission('PRODUCTS');
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const { page, pageSize, skip, take } = parsePaginationParams(request.nextUrl.searchParams);
  const prisma = getPrisma();
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      skip,
      take,
      include: {
        brand: true,
        category: true,
        variants: { orderBy: { sku: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count(),
  ]);

  return NextResponse.json(
    { data: products, meta: buildPaginationMeta(total, page, pageSize) },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' }, { status: 503 });
  }
  const guard = await requireAdminPermission('PRODUCTS');
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'Invalid product details.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const prisma = getPrisma();
  const brandSlug = toSlug(d.brandName);
  const categorySlug = toSlug(d.categoryName);
  const productSlug = `${toSlug(d.brandName)}-${toSlug(d.title)}`;

  try {
    const brand = await prisma.brand.upsert({
      where: { slug: brandSlug },
      update: {},
      create: { slug: brandSlug, name: d.brandName },
    });

    const category = await prisma.category.upsert({
      where: { slug: categorySlug },
      update: {},
      create: { slug: categorySlug, name: d.categoryName },
    });

    const product = await prisma.product.create({
      data: {
        slug: productSlug,
        title: d.title,
        brandId: brand.id,
        categoryId: category.id,
        modelNumber: d.modelNumber || null,
        description: d.description || null,
        variants: {
          create: {
            sku: d.sku.toUpperCase(),
            ram: d.ram || null,
            storage: d.storage || null,
            colorName: d.colorName,
            stockQuantity: d.stockQuantity,
            moq: d.moq,
            wholesalePrice: d.wholesalePrice,
            availabilityStatus: deriveDbStockStatus(d.stockQuantity),
          },
        },
      },
      include: { brand: true, category: true, variants: true },
    });

    return NextResponse.json({ data: product }, { status: 201 });
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'P2002') {
      return NextResponse.json(
        { code: 'DUPLICATE', message: 'A product with that slug or SKU already exists.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Unable to create product.' }, { status: 500 });
  }
}
