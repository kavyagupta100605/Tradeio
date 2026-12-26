import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { sendPasswordResetEmail } from '@/server/infrastructure/email';
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitHit,
} from '@/server/infrastructure/rate-limit';
import { hashSessionToken } from '@/server/services/auth.service';

const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
});

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes
const GENERIC_MESSAGE =
  'If a retailer account exists for that email, a password reset link has been sent.';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid email.' },
      { status: 400 }
    );
  }

  const ip = getClientIp(request.headers);
  const rateKey = `forgot:${ip}:${parsed.data.email}`;
  const limit = checkRateLimit(rateKey, MAX_ATTEMPTS);
  if (!limit.allowed) {
    return NextResponse.json(
      { code: 'TOO_MANY_ATTEMPTS', message: 'Too many reset requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }
  recordRateLimitHit(rateKey, WINDOW_MS);

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, displayName: true, role: true, isActive: true },
  });

  // Never allow ADMIN workers to self-reset passwords — return generic 200 to avoid enumeration.
  if (!user || !user.isActive || user.role !== 'RETAILER') {
    return NextResponse.json({ message: GENERIC_MESSAGE }, { status: 200 });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TTL_MS);

  await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.deleteMany({
      where: { userId: user.id, usedAt: null },
    });
    await tx.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });
  });

  const emailResult = await sendPasswordResetEmail({
    to: user.email,
    displayName: user.displayName,
    resetToken: rawToken,
  });

  // AUD-026: Log delivery failures internally without revealing account existence to caller.
  if (!emailResult.sent) {
    console.error('Password reset email delivery failed:', emailResult.reason ?? 'UNKNOWN');
  }

  return NextResponse.json({ message: GENERIC_MESSAGE }, { status: 200 });
}
