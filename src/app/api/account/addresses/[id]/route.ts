import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

export async function PATCH(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED' }, { status: 503 });
  }
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const { id } = await context.params;
  const prisma = getPrisma();
  const target = await prisma.address.findFirst({ where: { id, userId: user.id } });
  if (!target) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Address not found.' }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    return tx.address.update({ where: { id: target.id }, data: { isDefault: true } });
  });

  return NextResponse.json({ data: updated }, { status: 200 });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ code: 'DATABASE_NOT_CONFIGURED' }, { status: 503 });
  }
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Login required.' }, { status: 401 });
  }

  const { id } = await context.params;
  const prisma = getPrisma();
  const deleted = await prisma.address.deleteMany({ where: { id, userId: user.id } });
  if (deleted.count === 0) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Address not found.' }, { status: 404 });
  }
  return NextResponse.json({ status: 'deleted' }, { status: 200 });
}
