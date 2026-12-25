import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import {
  getRawSessionTokenFromCookies,
  getSessionUserFromCookies,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from '@/server/services/auth.service';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  });

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json(
      { code: 'UNAUTHORIZED', message: 'Authentication required.' },
      { status: 401 }
    );
  }

  // Workers (role === 'ADMIN') cannot change their own password; Super Admin manages them.
  if (user.role === 'ADMIN') {
    return NextResponse.json(
      {
        code: 'FORBIDDEN',
        message: 'Worker passwords are managed by your Super Admin.',
      },
      { status: 403 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid password input.',
      },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, passwordHash: true },
  });

  if (!dbUser || !(await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash))) {
    return NextResponse.json(
      { code: 'INVALID_PASSWORD', message: 'Current password is incorrect.' },
      { status: 400 }
    );
  }

  const rawToken = await getRawSessionTokenFromCookies();
  const currentTokenHash = rawToken ? hashSessionToken(rawToken) : null;
  const newPasswordHash = await hashPassword(parsed.data.newPassword);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: dbUser.id },
      data: { passwordHash: newPasswordHash },
    });
    // Revoke all other sessions while keeping the current browser signed in.
    await tx.session.deleteMany({
      where: {
        userId: dbUser.id,
        ...(currentTokenHash ? { NOT: { tokenHash: currentTokenHash } } : {}),
      },
    });
  });

  return NextResponse.json({ message: 'Password updated successfully.' }, { status: 200 });
}
