import { describe, expect, it, vi } from 'vitest';
import {
  ALL_ADMIN_PERMISSIONS,
  evaluateAdminPermission,
  evaluatePasswordChangeSession,
  evaluateSuperAdmin,
  isAdminRole,
  type AdminGuardSubject,
} from '@/server/services/rbac';

const superAdmin: AdminGuardSubject = {
  role: 'SUPER_ADMIN',
  permissions: [],
  mustChangePassword: false,
  isActive: true,
};

const kycWorker: AdminGuardSubject = {
  role: 'ADMIN',
  permissions: ['KYC'],
  mustChangePassword: false,
  isActive: true,
};

const tempPasswordWorker: AdminGuardSubject = {
  role: 'ADMIN',
  permissions: ['DASHBOARD', 'KYC'],
  mustChangePassword: true,
  isActive: true,
};

const disabledAdmin: AdminGuardSubject = {
  role: 'ADMIN',
  permissions: ALL_ADMIN_PERMISSIONS,
  mustChangePassword: false,
  isActive: false,
};

const retailer: AdminGuardSubject = {
  role: 'RETAILER',
  permissions: [],
  mustChangePassword: false,
  isActive: true,
};

describe('Admin RBAC guards', () => {
  it('recognizes both ADMIN and SUPER_ADMIN as admin roles', () => {
    expect(isAdminRole('ADMIN')).toBe(true);
    expect(isAdminRole('SUPER_ADMIN')).toBe(true);
    expect(isAdminRole('RETAILER')).toBe(false);
    expect(isAdminRole(null)).toBe(false);
  });

  it('allows SUPER_ADMIN through every permission and super-admin check', () => {
    for (const permission of ALL_ADMIN_PERMISSIONS) {
      expect(evaluateAdminPermission(superAdmin, permission)).toEqual({ ok: true });
    }
    expect(evaluateSuperAdmin(superAdmin)).toEqual({ ok: true });
  });

  it('allows ADMIN worker only for assigned permissions and returns 403 otherwise', () => {
    expect(evaluateAdminPermission(kycWorker, 'KYC')).toEqual({ ok: true });

    const denied = evaluateAdminPermission(kycWorker, 'ORDERS');
    expect(denied).toMatchObject({ ok: false, status: 403, error: 'FORBIDDEN' });

    const deniedSuper = evaluateSuperAdmin(kycWorker);
    expect(deniedSuper).toMatchObject({ ok: false, status: 403, error: 'FORBIDDEN' });
  });

  it('blocks direct admin access while mustChangePassword is true but permits change-password session', () => {
    const blocked = evaluateAdminPermission(tempPasswordWorker, 'KYC');
    expect(blocked).toMatchObject({
      ok: false,
      status: 403,
      error: 'PASSWORD_CHANGE_REQUIRED',
    });

    const allowedChange = evaluatePasswordChangeSession(tempPasswordWorker);
    expect(allowedChange).toEqual({ ok: true });
  });

  it('rejects inactive admins and unauthenticated requests with 401', () => {
    expect(evaluateAdminPermission(disabledAdmin, 'KYC')).toMatchObject({
      ok: false,
      status: 401,
      error: 'UNAUTHORIZED',
    });
    expect(evaluateAdminPermission(null, 'KYC')).toMatchObject({
      ok: false,
      status: 401,
      error: 'UNAUTHORIZED',
    });
    expect(evaluatePasswordChangeSession(disabledAdmin)).toMatchObject({
      ok: false,
      status: 401,
      error: 'UNAUTHORIZED',
    });
  });

  it('rejects RETAILER accounts with 403 FORBIDDEN', () => {
    expect(evaluateAdminPermission(retailer, 'DASHBOARD')).toMatchObject({
      ok: false,
      status: 403,
      error: 'FORBIDDEN',
    });
    expect(evaluatePasswordChangeSession(retailer)).toMatchObject({
      ok: false,
      status: 403,
      error: 'FORBIDDEN',
    });
  });

  it('returns HTTP 403 when an ADMIN worker without KYC calls GET /api/admin/kyc directly', async () => {
    vi.resetModules();
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => {
        throw new Error('Database must not be queried when permission is denied');
      },
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireAdminPermission: vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        error: 'FORBIDDEN',
        message: 'Missing required permission: KYC.',
      }),
    }));

    const { NextRequest } = await import('next/server');
    const { GET } = await import('@/app/api/admin/kyc/route');
    const res = await GET(new NextRequest('http://localhost:3000/api/admin/kyc'));

    expect(res.status).toBe(403);
    const body = (await res.json()) as { code?: string };
    expect(body.code).toBe('FORBIDDEN');

    vi.doUnmock('@/server/infrastructure/prisma');
    vi.doUnmock('@/server/services/auth.service');
  });
});
