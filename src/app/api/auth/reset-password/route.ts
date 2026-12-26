import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitHit,
} from '@/server/infrastructure/rate-limit';
import { hashPassword, hashSessionToken } from '@/server/services/auth.service';

const resetSchema = z.object({
  token: z.string().trim().min(20, 'Invalid or missing reset token.'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request.headers);
  const rateKey = `reset:${ip}`;
  const limit = checkRateLimit(rateKey, MAX_ATTEMPTS);
  if (!limit.allowed) {
    return NextResponse.json(
      { code: 'TOO_MANY_ATTEMPTS', message: 'Too many reset attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }
  recordRateLimitHit(rateKey, WINDOW_MS);

  const body: unknown = await request.json().catch(() => null);
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid input.' },
      { status: 400 }
    );
  }

  const tokenHash = hashSessionToken(parsed.data.token);
  const prisma = getPrisma();
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, role: true, isActive: true } } },
  });

  if (
    !record ||
    record.usedAt !== null ||
    record.expiresAt.getTime() <= Date.now() ||
    !record.user.isActive ||
    (record.user.role !== 'RETAILER' && record.user.role !== 'ADMIN')
  ) {
    return NextResponse.json(
      { code: 'INVALID_TOKEN', message: 'This reset link is invalid or has expired.' },
      { status: 400 }
    );
  }

  const newPasswordHash = await hashPassword(parsed.data.newPassword);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: record.user.id },
      data: { passwordHash: newPasswordHash },
    });
    await tx.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });
    // Revoke all existing sessions so old devices must sign in with the new password.
    await tx.session.deleteMany({ where: { userId: record.user.id } });
  });

  return NextResponse.json({ message: 'Password reset successfully.' }, { status: 200 });
}
