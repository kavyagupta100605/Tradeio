import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('@/server/infrastructure/prisma');
  vi.doUnmock('@/server/services/auth.service');
});

describe('Configurable KYC config API permissions & audit logs', () => {
  it('blocks ADMIN worker (even with KYC permission) with 403 on GET /api/admin/kyc/config', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => {
        throw new Error('DB must not be queried for non-SUPER_ADMIN');
      },
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireSuperAdmin: vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        error: 'FORBIDDEN',
        message: 'Super Admin access required.',
      }),
    }));

    const { GET } = await import('@/app/api/admin/kyc/config/route');
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it('writes AdminAuditLog when SUPER_ADMIN updates a firm-document rule', async () => {
    const txRuleUpsert = vi.fn().mockResolvedValue({
      id: 'rule-1',
      firmTypeId: 'firm-1',
      documentTypeId: 'doc-1',
      isMandatory: true,
      isActive: true,
      sortOrder: 0,
    });
    const txAuditCreate = vi.fn().mockResolvedValue({ id: 'log-1' });

    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({
        kycFirmDocumentRule: { findUnique: vi.fn().mockResolvedValue(null) },
        $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
          cb({
            kycFirmDocumentRule: { upsert: txRuleUpsert },
            adminAuditLog: { create: txAuditCreate },
          })
        ),
      }),
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireSuperAdmin: vi.fn().mockResolvedValue({
        ok: true,
        user: {
          id: 'super-1',
          email: 'super@marketbridge.test',
          displayName: 'Super',
          businessName: 'MarketBridge',
          role: 'SUPER_ADMIN',
          permissions: [],
          mustChangePassword: false,
          isActive: true,
          kycStatus: 'NOT_SUBMITTED',
        },
      }),
    }));

    const { PUT } = await import('@/app/api/admin/kyc/config/rules/route');
    const req = new NextRequest('http://localhost:3000/api/admin/kyc/config/rules', {
      method: 'PUT',
      body: JSON.stringify({
        firmTypeId: 'firm-1',
        documentTypeId: 'doc-1',
        isMandatory: true,
        isActive: true,
      }),
    });
    const res = await PUT(req);

    expect(res.status).toBe(200);
    expect(txRuleUpsert).toHaveBeenCalledTimes(1);
    expect(txAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'super-1',
          action: 'KYC_RULE_UPDATED',
        }),
      })
    );
  });
});
