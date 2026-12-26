import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Store'),
  recipientName: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number.'),
  addressLine: z.string().trim().min(5).max(240),
  landmark: z.string().trim().max(120).optional(),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian pincode.'),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  isDefault: z.boolean().optional(),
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
  const rows = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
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
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid address.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const prisma = getPrisma();
  const created = await prisma.$transaction(async (tx) => {
    const existingCount = await tx.address.count({ where: { userId: user.id } });
    const makeDefault = Boolean(d.isDefault) || existingCount === 0;
    if (makeDefault) {
      await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    }
    return tx.address.create({
      data: {
        userId: user.id,
        label: d.label,
        recipientName: d.recipientName,
        phone: d.phone,
        addressLine: d.addressLine,
        landmark: d.landmark || null,
        pincode: d.pincode,
        city: d.city,
        state: d.state,
        isDefault: makeDefault,
      },
    });
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
