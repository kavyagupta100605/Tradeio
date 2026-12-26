import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const SUPER_ADMIN_USER = {
  id: 'super-1',
  email: 'super@marketbridge.test',
  displayName: 'Super Admin',
  businessName: 'MarketBridge',
  role: 'SUPER_ADMIN' as const,
  permissions: [],
  mustChangePassword: false,
  isActive: true,
  kycStatus: 'NOT_SUBMITTED' as const,
};

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('@/server/infrastructure/prisma');
  vi.doUnmock('@/server/services/auth.service');
});

async function loadPatchHandler(prismaMock: unknown) {
  vi.doMock('@/server/infrastructure/prisma', () => ({
    isDatabaseConfigured: () => true,
    getPrisma: () => prismaMock,
  }));
  vi.doMock('@/server/services/auth.service', () => ({
    requireSuperAdmin: vi.fn().mockResolvedValue({ ok: true, user: SUPER_ADMIN_USER }),
  }));
  const mod = await import('@/app/api/admin/team/[id]/route');
  return mod.PATCH;
}

describe('PATCH /api/admin/team/[id]', () => {
  it('rejects modifying self with 403', async () => {
    const PATCH = await loadPatchHandler({});
    const req = new NextRequest('http://localhost:3000/api/admin/team/super-1', {
      method: 'PATCH',
      body: JSON.stringify({ isActive: false }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'super-1' }) });
    expect(res.status).toBe(403);
  });

  it('rejects modifying another SUPER_ADMIN with 403', async () => {
    const PATCH = await loadPatchHandler({
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'super-2',
          role: 'SUPER_ADMIN',
          permissions: [],
          isActive: true,
        }),
      },
    });
    const req = new NextRequest('http://localhost:3000/api/admin/team/super-2', {
      method: 'PATCH',
      body: JSON.stringify({ isActive: false }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'super-2' }) });
    expect(res.status).toBe(403);
  });

  it('rejects modifying a RETAILER account with 403', async () => {
    const PATCH = await loadPatchHandler({
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'ret-1',
          role: 'RETAILER',
          permissions: [],
          isActive: true,
        }),
      },
    });
    const req = new NextRequest('http://localhost:3000/api/admin/team/ret-1', {
      method: 'PATCH',
      body: JSON.stringify({ permissions: ['KYC'] }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'ret-1' }) });
    expect(res.status).toBe(403);
  });

  it('disables an ADMIN worker, revokes active sessions via tx.session.deleteMany, and writes audit log', async () => {
    const txUserUpdate = vi.fn().mockResolvedValue({
      id: 'worker-1',
      email: 'worker@marketbridge.test',
      displayName: 'Worker One',
      businessName: 'MarketBridge Admin Team',
      role: 'ADMIN',
      permissions: ['KYC'],
      mustChangePassword: false,
      isActive: false,
      updatedAt: new Date(),
    });
    const txSessionDeleteMany = vi.fn().mockResolvedValue({ count: 2 });
    const txAuditCreate = vi.fn().mockResolvedValue({ id: 'log-1' });

    const prismaMock = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'worker-1',
          role: 'ADMIN',
          permissions: ['KYC'],
          isActive: true,
        }),
      },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          user: { update: txUserUpdate },
          session: { deleteMany: txSessionDeleteMany },
          adminAuditLog: { create: txAuditCreate },
        })
      ),
    };

    const PATCH = await loadPatchHandler(prismaMock);
    const req = new NextRequest('http://localhost:3000/api/admin/team/worker-1', {
      method: 'PATCH',
      body: JSON.stringify({ isActive: false }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'worker-1' }) });

    expect(res.status).toBe(200);
    expect(txUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'worker-1' },
        data: { isActive: false },
      })
    );
    expect(txSessionDeleteMany).toHaveBeenCalledWith({ where: { userId: 'worker-1' } });
    expect(txAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'super-1',
          targetUserId: 'worker-1',
          action: 'WORKER_DISABLED',
        }),
      })
    );
  });
});

describe('AUD-001: DELETE /api/admin/team/[id] removed', () => {
  it('does not export a DELETE handler', async () => {
    const mod = await import('@/app/api/admin/team/[id]/route');
    expect('DELETE' in mod).toBe(false);
  });
});

describe('AUD-002: single-use set-password links (no plaintext passwords)', () => {
  it('POST /api/admin/team creates reset token, logs WORKER_CREATED, and returns no plaintext password', async () => {
    const txUserCreate = vi.fn().mockResolvedValue({
      id: 'worker-new',
      email: 'new.worker@marketbridge.test',
      displayName: 'New Worker',
      businessName: 'MarketBridge Admin Team',
      role: 'ADMIN',
      permissions: ['KYC'],
      mustChangePassword: false,
      isActive: true,
      createdAt: new Date(),
    });
    const txTokenCreate = vi.fn().mockResolvedValue({ id: 'tok-1' });
    const txAuditCreate = vi.fn().mockResolvedValue({ id: 'log-1' });
    const sendEmailMock = vi.fn().mockResolvedValue({ sent: true });

    const prismaMock = {
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          user: { create: txUserCreate },
          passwordResetToken: { create: txTokenCreate },
          adminAuditLog: { create: txAuditCreate },
        })
      ),
    };

    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => prismaMock,
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireSuperAdmin: vi.fn().mockResolvedValue({ ok: true, user: SUPER_ADMIN_USER }),
      hashPassword: vi.fn().mockResolvedValue('hashed-unusable'),
      hashSessionToken: vi.fn().mockReturnValue('hashed-token'),
    }));
    vi.doMock('@/server/infrastructure/email', () => ({
      sendWorkerSetPasswordEmail: sendEmailMock,
    }));

    const { POST } = await import('@/app/api/admin/team/route');
    const req = new NextRequest('http://localhost:3000/api/admin/team', {
      method: 'POST',
      body: JSON.stringify({
        displayName: 'New Worker',
        email: 'new.worker@marketbridge.test',
        permissions: ['KYC'],
      }),
    });

    const res = await POST(req);
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(201);
    expect(body.generatedPassword).toBeUndefined();
    expect(body.emailSent).toBe(true);
    expect(txTokenCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'worker-new',
          tokenHash: 'hashed-token',
        }),
      })
    );
    expect(sendEmailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'new.worker@marketbridge.test',
        isReset: false,
      })
    );
  });

  it('PATCH /api/admin/team/[id] with sendSetPasswordLink revokes sessions, replaces unused tokens, and returns no password', async () => {
    const txUserUpdate = vi.fn().mockResolvedValue({
      id: 'worker-1',
      email: 'worker@marketbridge.test',
      displayName: 'Worker One',
      businessName: 'MarketBridge Admin Team',
      role: 'ADMIN',
      permissions: ['KYC'],
      mustChangePassword: false,
      isActive: true,
      updatedAt: new Date(),
    });
    const txTokenDeleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const txTokenCreate = vi.fn().mockResolvedValue({ id: 'tok-2' });
    const txSessionDeleteMany = vi.fn().mockResolvedValue({ count: 2 });
    const txAuditCreate = vi.fn().mockResolvedValue({ id: 'log-reset' });
    const sendEmailMock = vi.fn().mockResolvedValue({ sent: true });

    const prismaMock = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'worker-1',
          role: 'ADMIN',
          permissions: ['KYC'],
          isActive: true,
        }),
      },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          user: { update: txUserUpdate },
          passwordResetToken: { deleteMany: txTokenDeleteMany, create: txTokenCreate },
          session: { deleteMany: txSessionDeleteMany },
          adminAuditLog: { create: txAuditCreate },
        })
      ),
    };

    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => prismaMock,
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireSuperAdmin: vi.fn().mockResolvedValue({ ok: true, user: SUPER_ADMIN_USER }),
      hashSessionToken: vi.fn().mockReturnValue('hashed-reset-token'),
    }));
    vi.doMock('@/server/infrastructure/email', () => ({
      sendWorkerSetPasswordEmail: sendEmailMock,
    }));

    const { PATCH } = await import('@/app/api/admin/team/[id]/route');
    const req = new NextRequest('http://localhost:3000/api/admin/team/worker-1', {
      method: 'PATCH',
      body: JSON.stringify({ sendSetPasswordLink: true }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'worker-1' }) });
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(200);
    expect(body.generatedPassword).toBeUndefined();
    expect(txTokenDeleteMany).toHaveBeenCalledWith({
      where: { userId: 'worker-1', usedAt: null },
    });
    expect(txSessionDeleteMany).toHaveBeenCalledWith({ where: { userId: 'worker-1' } });
    expect(txAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'WORKER_PASSWORD_LINK_SENT' }),
      })
    );
  });
});
