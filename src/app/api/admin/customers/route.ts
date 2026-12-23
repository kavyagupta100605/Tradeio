import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireAdminSession } from '@/server/services/auth.service';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json(
      { code: 'FORBIDDEN', message: 'Admin access required.' },
      { status: 403 }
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
