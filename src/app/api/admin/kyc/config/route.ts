import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { requireSuperAdmin } from '@/server/services/auth.service';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const guard = await requireSuperAdmin();
  if (!guard.ok) {
    return NextResponse.json({ code: guard.error, message: guard.message }, { status: guard.status });
  }

  const prisma = getPrisma();
  const [firmTypes, documentTypes, rules] = await Promise.all([
    prisma.kycFirmType.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }),
    prisma.kycDocumentType.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.kycFirmDocumentRule.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }),
  ]);

  return NextResponse.json({ data: { firmTypes, documentTypes, rules } }, { status: 200 });
}
