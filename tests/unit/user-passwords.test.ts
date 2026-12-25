import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('@/server/infrastructure/prisma');
  vi.doUnmock('@/server/infrastructure/email');
  vi.doUnmock('@/server/services/auth.service');
});

describe('User forgot / reset / change password security rules', () => {
  it('blocks ADMIN workers from using POST /api/account/change-password (403)', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => {
        throw new Error('DB must not be queried for blocked ADMIN worker');
      },
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      getSessionUserFromCookies: vi.fn().mockResolvedValue({
        id: 'worker-1',
        role: 'ADMIN',
        permissions: ['KYC'],
        mustChangePassword: false,
        isActive: true,
      }),
      getRawSessionTokenFromCookies: vi.fn(),
      hashPassword: vi.fn(),
      hashSessionToken: vi.fn(),
      verifyPassword: vi.fn(),
    }));

    const { POST } = await import('@/app/api/account/change-password/route');
    const req = new NextRequest('http://localhost:3000/api/account/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword: 'oldPassword1', newPassword: 'newPassword123' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it('returns generic 200 and does NOT send reset email for ADMIN worker accounts', async () => {
    const sendEmail = vi.fn();
    vi.doMock('@/server/infrastructure/email', () => ({
      sendPasswordResetEmail: sendEmail,
    }));
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'worker-1',
            email: 'worker@test.com',
            displayName: 'Worker',
            role: 'ADMIN',
            isActive: true,
          }),
        },
        $transaction: vi.fn(),
      }),
    }));

    const { POST } = await import('@/app/api/auth/forgot-password/route');
    const req = new NextRequest('http://localhost:3000/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: 'worker@test.com' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('rejects expired password reset tokens with 400', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({
        passwordResetToken: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'tok-1',
            tokenHash: 'abc',
            usedAt: null,
            expiresAt: new Date(Date.now() - 60_000),
            user: { id: 'ret-1', role: 'RETAILER', isActive: true },
          }),
        },
      }),
    }));

    const { POST } = await import('@/app/api/auth/reset-password/route');
    const req = new NextRequest('http://localhost:3000/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        token: 'a'.repeat(32),
        newPassword: 'StrongNewPassword123',
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
