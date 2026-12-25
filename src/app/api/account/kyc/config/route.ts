import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ data: { firmTypes: [] } }, { status: 200 });
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Authentication required.' }, { status: 401 });
  }

  const prisma = getPrisma();
  const firmTypes = await prisma.kycFirmType.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    include: {
      documentRules: {
        where: { isActive: true, documentType: { isActive: true } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        include: {
          documentType: {
            select: {
              id: true,
              code: true,
              name: true,
              description: true,
              requiresNumber: true,
              numberLabel: true,
              numberRegex: true,
              numberPlaceholder: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ data: { firmTypes } }, { status: 200 });
}
