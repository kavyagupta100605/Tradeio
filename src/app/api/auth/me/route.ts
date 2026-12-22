import { NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { data: null, databaseConfigured: false },
      { status: 200 }
    );
  }

  const user = await getSessionUserFromCookies();
  return NextResponse.json(
    { data: user, databaseConfigured: true },
    { status: 200 }
  );
}
