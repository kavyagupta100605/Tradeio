import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

const prefsSchema = z.object({
  emailOrderUpdates: z.boolean(),
  emailStockAlerts: z.boolean(),
  emailPromotions: z.boolean(),
  whatsappOrderAlerts: z.boolean(),
});

const DEFAULT_PREFS = {
  emailOrderUpdates: true,
  emailStockAlerts: true,
  emailPromotions: false,
  whatsappOrderAlerts: false,
};

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ data: DEFAULT_PREFS }, { status: 200 });
  }
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const prisma = getPrisma();
  const existing = await prisma.notificationPreference.findUnique({
    where: { userId: user.id },
  });
  return NextResponse.json({ data: existing ?? DEFAULT_PREFS }, { status: 200 });
}

export async function PATCH(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED' }, { status: 503 });
  }
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = prefsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: 'VALIDATION_ERROR', message: 'Invalid preferences.' }, { status: 400 });
  }

  const prisma = getPrisma();
  const saved = await prisma.notificationPreference.upsert({
    where: { userId: user.id },
    update: parsed.data,
    create: { userId: user.id, ...parsed.data },
  });
  return NextResponse.json({ data: saved }, { status: 200 });
}
