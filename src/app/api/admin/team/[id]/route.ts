import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import {
  generateSecurePassword,
  sendWorkerCredentialsEmail,
} from '@/server/infrastructure/email';
import { hashPassword, requireSuperAdmin } from '@/server/services/auth.service';
import { ALL_ADMIN_PERMISSIONS, type AdminPermission } from '@/server/services/rbac';

const permissionEnum = z.enum(ALL_ADMIN_PERMISSIONS as [AdminPermission, ...AdminPermission[]]);

const updateWorkerSchema = z
  .object({
    permissions: z.array(permissionEnum).optional(),
    isActive: z.boolean().optional(),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128).optional(),
    generatePassword: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.permissions !== undefined ||
      data.isActive !== undefined ||
      data.newPassword !== undefined ||
      data.generatePassword === true,
    {
      message: 'Provide permissions, isActive, or a password reset.',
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
  const plainResetPassword = parsed.data.generatePassword
    ? generateSecurePassword(12)
    : parsed.data.newPassword;
  const nextPasswordHash = plainResetPassword
    ? await hashPassword(plainResetPassword)
    : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: target.id },
      data: {
        ...(nextPermissions !== undefined ? { permissions: nextPermissions } : {}),
        ...(nextIsActive !== undefined ? { isActive: nextIsActive } : {}),
        ...(nextPasswordHash !== undefined
          ? { passwordHash: nextPasswordHash, mustChangePassword: false }
          : {}),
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

    if (nextIsActive === false || nextPasswordHash !== undefined) {
      await tx.session.deleteMany({ where: { userId: target.id } });
    }

    const action =
      nextPasswordHash !== undefined
        ? 'WORKER_PASSWORD_RESET'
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
          ...(nextPasswordHash !== undefined ? { passwordReset: true } : {}),
        }),
      },
    });

    return user;
  });

  if (plainResetPassword) {
    const emailResult = await sendWorkerCredentialsEmail({
      to: updated.email,
      displayName: updated.displayName,
      password: plainResetPassword,
      isReset: true,
    });
    return NextResponse.json(
      {
        data: updated,
        generatedPassword: plainResetPassword,
        emailSent: emailResult.sent,
        emailReason: emailResult.reason ?? null,
      },
      { status: 200 }
    );
  }

  return NextResponse.json({ data: updated }, { status: 200 });
}

export async function DELETE(
  _request: NextRequest,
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
      { code: 'FORBIDDEN', message: 'You cannot delete your own account.' },
      { status: 403 }
    );
  }

  const prisma = getPrisma();
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, displayName: true, role: true, permissions: true, isActive: true },
  });

  if (!target) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Account not found.' }, { status: 404 });
  }

  if (target.role !== 'ADMIN') {
    return NextResponse.json(
      { code: 'FORBIDDEN', message: 'Team management can only delete ADMIN worker accounts.' },
      { status: 403 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.adminAuditLog.create({
      data: {
        actorId: guard.user.id,
        targetUserId: target.id,
        action: 'WORKER_DELETED',
        beforeJson: JSON.stringify({
          email: target.email,
          displayName: target.displayName,
          permissions: target.permissions,
          isActive: target.isActive,
        }),
        afterJson: JSON.stringify({ deleted: true }),
      },
    });
    await tx.session.deleteMany({ where: { userId: target.id } });
    await tx.user.delete({ where: { id: target.id } });
  });

  return NextResponse.json({ status: 'deleted' }, { status: 200 });
}
