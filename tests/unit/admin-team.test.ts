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

describe('DELETE /api/admin/team/[id]', () => {
  it('deletes an ADMIN worker, revokes sessions, and logs WORKER_DELETED', async () => {
    const txSessionDeleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const txUserDelete = vi.fn().mockResolvedValue({ id: 'worker-1' });
    const txAuditCreate = vi.fn().mockResolvedValue({ id: 'log-del-1' });

    const prismaMock = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'worker-1',
          email: 'worker@marketbridge.test',
          displayName: 'Worker One',
          role: 'ADMIN',
          permissions: ['KYC'],
          isActive: true,
        }),
      },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          session: { deleteMany: txSessionDeleteMany },
          user: { delete: txUserDelete },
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
    }));
    const { DELETE } = await import('@/app/api/admin/team/[id]/route');

    const req = new NextRequest('http://localhost:3000/api/admin/team/worker-1', {
      method: 'DELETE',
    });
    const res = await DELETE(req, { params: Promise.resolve({ id: 'worker-1' }) });

    expect(res.status).toBe(200);
    expect(txSessionDeleteMany).toHaveBeenCalledWith({ where: { userId: 'worker-1' } });
    expect(txUserDelete).toHaveBeenCalledWith({ where: { id: 'worker-1' } });
    expect(txAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'super-1',
          targetUserId: 'worker-1',
          action: 'WORKER_DELETED',
        }),
      })
    );
  });
});
