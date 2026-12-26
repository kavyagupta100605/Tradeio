import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';
import { sellInquirySchema } from '@/server/validators/catalog.validator';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ data: [] }, { status: 200 });
  }
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const prisma = getPrisma();
  const rows = await prisma.sellInquiry.findMany({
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

  const body: unknown = await request.json().catch(() => null);
  const parsed = sellInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid inquiry.' },
      { status: 400 }
    );
  }

  // Attach userId when signed in so it appears under Selling History automatically.
  const user = await getSessionUserFromCookies();
  const d = parsed.data;
  const prisma = getPrisma();
  const saved = await prisma.sellInquiry.create({
    data: {
      userId: user?.id ?? null,
      category: d.category,
      brandAndModel: d.brandAndModel,
      estimatedQuantity: d.estimatedQuantity,
      condition: d.condition,
      contactName: d.contactName,
      contactEmail: d.contactEmail,
      notes: d.notes || null,
      status: 'SUBMITTED',
    },
  });

  return NextResponse.json({ data: saved }, { status: 201 });
}
