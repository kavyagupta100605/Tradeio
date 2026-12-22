import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import {
  buildSessionCookieOptions,
  createDbSession,
  getSessionCookieName,
  hashPassword,
} from '@/server/services/auth.service';
import { registerSchema } from '@/server/validators/auth.validator';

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
