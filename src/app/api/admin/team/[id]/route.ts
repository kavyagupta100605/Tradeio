import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { sendWorkerSetPasswordEmail } from '@/server/infrastructure/email';
import { hashSessionToken, requireSuperAdmin } from '@/server/services/auth.service';
import { ALL_ADMIN_PERMISSIONS, type AdminPermission } from '@/server/services/rbac';

const WORKER_SET_PASSWORD_TTL_MS = 24 * 60 * 60 * 1000;

const permissionEnum = z.enum(ALL_ADMIN_PERMISSIONS as [AdminPermission, ...AdminPermission[]]);

const updateWorkerSchema = z
  .object({
    permissions: z.array(permissionEnum).optional(),
    isActive: z.boolean().optional(),
    sendSetPasswordLink: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.permissions !== undefined ||
      data.isActive !== undefined ||
      data.sendSetPasswordLink === true,
    {
      message: 'Provide permissions, isActive, or sendSetPasswordLink.',
    }
  );

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (id === guard.user.id) {
    return NextResponse.json(
      { code: 'FORBIDDEN', message: 'You cannot modify or disable your own account.' },
      { status: 403 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updateWorkerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid update payload.',
      },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, permissions: true, isActive: true },
  });

  if (!target) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Account not found.' }, { status: 404 });
  }

  // Strictly block modifying SUPER_ADMIN or RETAILER accounts through team management.
  if (target.role !== 'ADMIN') {
    return NextResponse.json(
      {
        code: 'FORBIDDEN',
        message: 'Team management can only modify ADMIN worker accounts.',
      },
      { status: 403 }
    );
  }

  const nextPermissions =
    parsed.data.permissions !== undefined
      ? Array.from(new Set(parsed.data.permissions))
      : undefined;
  const nextIsActive = parsed.data.isActive;
  const issueResetLink = parsed.data.sendSetPasswordLink === true;
  const rawToken = issueResetLink ? crypto.randomBytes(32).toString('hex') : null;
  const tokenHash = rawToken ? hashSessionToken(rawToken) : null;
  const expiresAt = issueResetLink ? new Date(Date.now() + WORKER_SET_PASSWORD_TTL_MS) : null;

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: target.id },
      data: {
        ...(nextPermissions !== undefined ? { permissions: nextPermissions } : {}),
        ...(nextIsActive !== undefined ? { isActive: nextIsActive } : {}),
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
        updatedAt: true,
      },
    });

    if (issueResetLink && tokenHash && expiresAt) {
      await tx.passwordResetToken.deleteMany({
        where: { userId: target.id, usedAt: null },
      });
      await tx.passwordResetToken.create({
        data: {
          userId: target.id,
          tokenHash,
          expiresAt,
        },
      });
    }

    if (nextIsActive === false || issueResetLink) {
      await tx.session.deleteMany({ where: { userId: target.id } });
    }

    const action = issueResetLink
      ? 'WORKER_PASSWORD_LINK_SENT'
      : nextIsActive === false
        ? 'WORKER_DISABLED'
        : nextIsActive === true
          ? 'WORKER_ENABLED'
          : 'PERMISSIONS_UPDATED';

    await tx.adminAuditLog.create({
      data: {
        actorId: guard.user.id,
        targetUserId: target.id,
        action,
        beforeJson: JSON.stringify({
          permissions: target.permissions,
          isActive: target.isActive,
        }),
        afterJson: JSON.stringify({
          permissions: user.permissions,
          isActive: user.isActive,
          ...(issueResetLink ? { setPasswordLinkIssued: true } : {}),
        }),
      },
    });

    return user;
  });

  if (issueResetLink && rawToken) {
    const emailResult = await sendWorkerSetPasswordEmail({
      to: updated.email,
      displayName: updated.displayName,
      token: rawToken,
      isReset: true,
    });
    return NextResponse.json(
      {
        data: updated,
        emailSent: emailResult.sent,
        emailReason: emailResult.reason ?? null,
      },
      { status: 200 }
    );
  }

  return NextResponse.json({ data: updated }, { status: 200 });
}
