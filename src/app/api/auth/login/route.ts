import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitHit,
  resetRateLimit,
} from '@/server/infrastructure/rate-limit';
import {
  buildSessionCookieOptions,
  createDbSession,
  deleteDbSessionByRawToken,
  getSessionCookieName,
  verifyPassword,
} from '@/server/services/auth.service';
import { loginSchema } from '@/server/validators/auth.validator';

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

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
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Invalid email or password format.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const ip = getClientIp(request.headers);
    const rateLimitKey = `login:${ip}:${parsed.data.email}`;
    const limitCheck = checkRateLimit(rateLimitKey, LOGIN_MAX_ATTEMPTS);
    if (!limitCheck.allowed) {
      const waitMins = Math.max(1, Math.ceil(limitCheck.retryAfterSeconds / 60));
      return NextResponse.json(
        {
          code: 'TOO_MANY_ATTEMPTS',
          message: `Too many failed login attempts. Please try again in ${waitMins} minute(s).`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(limitCheck.retryAfterSeconds) },
        }
      );
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: { kycProfile: true },
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      recordRateLimitHit(rateLimitKey, LOGIN_WINDOW_MS);
      return NextResponse.json(
        { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { code: 'ACCOUNT_DISABLED', message: 'This account has been disabled. Contact a Super Admin.' },
        { status: 403 }
      );
    }

    resetRateLimit(rateLimitKey);

    // Clean up any previous session cookie in this browser so switching accounts
    // doesn't leave stale duplicate sessions behind.
    const existingRawToken = request.cookies.get(getSessionCookieName())?.value;
    if (existingRawToken) {
      await deleteDbSessionByRawToken(existingRawToken).catch(() => {});
    }

    const { rawToken, expiresAt } = await createDbSession(user.id);
    const response = NextResponse.json(
      {
        data: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          businessName: user.businessName,
          role: user.role,
          mustChangePassword: user.mustChangePassword,
          kycStatus: user.kycProfile?.status ?? 'NOT_SUBMITTED',
        },
      },
      { status: 200 }
    );
    response.cookies.set(getSessionCookieName(), rawToken, buildSessionCookieOptions(expiresAt));
    return response;
  } catch {
    return NextResponse.json(
      { code: 'INTERNAL_ERROR', message: 'Unable to sign in right now.' },
      { status: 500 }
    );
  }
}
