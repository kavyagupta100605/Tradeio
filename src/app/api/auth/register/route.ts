import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitHit,
} from '@/server/infrastructure/rate-limit';
import {
  buildSessionCookieOptions,
  createDbSession,
  getSessionCookieName,
  hashPassword,
} from '@/server/services/auth.service';
import { registerSchema } from '@/server/validators/auth.validator';

const REGISTER_MAX_ATTEMPTS = 10;
const REGISTER_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        code: 'DATABASE_NOT_CONFIGURED',
        message: 'DATABASE_URL is not configured yet. Add your PostgreSQL URL to .env.local.',
      },
      { status: 503 }
    );
  }

  try {
    const ip = getClientIp(request.headers);
    const rateLimitKey = `register:${ip}`;
    const limitCheck = checkRateLimit(rateLimitKey, REGISTER_MAX_ATTEMPTS);
    if (!limitCheck.allowed) {
      return NextResponse.json(
        {
          code: 'TOO_MANY_ATTEMPTS',
          message: 'Too many registration attempts. Please try again later.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(limitCheck.retryAfterSeconds) },
        }
      );
    }
    // Count EVERY registration attempt (including invalid & duplicate email attempts).
    recordRateLimitHit(rateLimitKey, REGISTER_WINDOW_MS);

    const body: unknown = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Please fix the registration errors.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) {
      return NextResponse.json(
        { code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email: parsed.data.email,
        passwordHash,
        displayName: parsed.data.displayName,
        businessName: parsed.data.businessName,
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        businessName: true,
        role: true,
      },
    });

    const { rawToken, expiresAt } = await createDbSession(user.id);
    const response = NextResponse.json(
      { data: { ...user, kycStatus: 'NOT_SUBMITTED' } },
      { status: 201 }
    );
    response.cookies.set(getSessionCookieName(), rawToken, buildSessionCookieOptions(expiresAt));
    return response;
  } catch {
    return NextResponse.json(
      { code: 'INTERNAL_ERROR', message: 'Unable to create account right now.' },
      { status: 500 }
    );
  }
}
