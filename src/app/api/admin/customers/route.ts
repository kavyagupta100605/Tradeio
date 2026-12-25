import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminPermission } from '@/server/services/auth.service';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const guard = await requireAdminPermission('CUSTOMERS');
  if (!guard.ok) {
    return NextResponse.json(
      { code: guard.error, message: guard.message },
      { status: guard.status }
    );
  }

  const prisma = getPrisma();
  const users = await prisma.user.findMany({
    where: { role: 'RETAILER' },
    select: {
      id: true,
      displayName: true,
      businessName: true,
      email: true,
      role: true,
      createdAt: true,
      kycProfile: {
        select: {
          status: true,
          gstNumber: true,
        },
      },
      _count: {
        select: {
          wishlistItems: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ data: users }, { status: 200 });
}
