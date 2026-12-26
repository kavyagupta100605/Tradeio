import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { sendWorkerSetPasswordEmail } from '@/server/infrastructure/email';
import {
  hashPassword,
  hashSessionToken,
  requireSuperAdmin,
} from '@/server/services/auth.service';
import { ALL_ADMIN_PERMISSIONS, type AdminPermission } from '@/server/services/rbac';

const WORKER_SET_PASSWORD_TTL_MS = 24 * 60 * 60 * 1000;

const permissionEnum = z.enum(ALL_ADMIN_PERMISSIONS as [AdminPermission, ...AdminPermission[]]);

const createWorkerSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  permissions: z.array(permissionEnum).default([]),
});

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
  const [members, logs] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
      select: {
        id: true,
        email: true,
        displayName: true,
        businessName: true,
        role: true,
        permissions: true,
        mustChangePassword: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ role: 'desc' }, { createdAt: 'desc' }],
    }),
    prisma.adminAuditLog.findMany({
      take: 25,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return NextResponse.json({ data: { members, logs } }, { status: 200 });
}

export async function POST(request: NextRequest) {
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

  const body: unknown = await request.json().catch(() => null);
  const parsed = createWorkerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid worker details.',
      },
      { status: 400 }
    );
  }

  const uniquePermissions = Array.from(new Set(parsed.data.permissions));
  // Store an unusable random password hash until the worker sets their own password via single-use link.
  const unusablePasswordHash = await hashPassword(crypto.randomBytes(32).toString('hex'));
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + WORKER_SET_PASSWORD_TTL_MS);
  const prisma = getPrisma();

  try {
    const worker = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: parsed.data.email,
          displayName: parsed.data.displayName,
          businessName: 'MarketBridge Admin Team',
          passwordHash: unusablePasswordHash,
          role: 'ADMIN',
          permissions: uniquePermissions,
          mustChangePassword: false,
          isActive: true,
        },
        select: {
          id: true,
          email: true,
          displayName: true,
          businessName: true,
          role: true,
          permissions: true,
          mustChangePassword: true,
          isActive: true,
          createdAt: true,
        },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: created.id,
          tokenHash,
          expiresAt,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: guard.user.id,
          targetUserId: created.id,
          action: 'WORKER_CREATED',
          afterJson: JSON.stringify({
            email: created.email,
            permissions: uniquePermissions,
            isActive: true,
            setPasswordLinkIssued: true,
          }),
        },
      });

      return created;
    });

    const emailResult = await sendWorkerSetPasswordEmail({
      to: worker.email,
      displayName: worker.displayName,
      token: rawToken,
      isReset: false,
    });

    return NextResponse.json(
      {
        data: worker,
        emailSent: emailResult.sent,
        emailReason: emailResult.reason ?? null,
      },
      { status: 201 }
    );
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'P2002') {
      return NextResponse.json(
        { code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { code: 'INTERNAL_ERROR', message: 'Unable to create worker account.' },
      { status: 500 }
    );
  }
}
