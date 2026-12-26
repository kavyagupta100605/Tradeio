import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { resolveEmailRecipient } from '@/server/infrastructure/email';
import { KYC_MAX_FILE_SIZE_BYTES } from '@/server/services/kyc-validator';

const originalNodeEnv = process.env.NODE_ENV;
const originalTestRecipient = process.env.EMAIL_TEST_RECIPIENT;

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('@/server/infrastructure/prisma');
  vi.doUnmock('@/server/services/auth.service');
  vi.doUnmock('@/server/infrastructure/storage');
  (process.env as Record<string, string | undefined>).NODE_ENV = originalNodeEnv;
  if (originalTestRecipient === undefined) {
    delete process.env.EMAIL_TEST_RECIPIENT;
  } else {
    process.env.EMAIL_TEST_RECIPIENT = originalTestRecipient;
  }
});

describe('Stage 1 Security Checks', () => {
  it('ignores EMAIL_TEST_RECIPIENT when NODE_ENV is production', () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    process.env.EMAIL_TEST_RECIPIENT = 'dev-override@example.com';

    const result = resolveEmailRecipient('real@customer.com', 'Welcome');
    expect(result.to).toBe('real@customer.com');
    expect(result.subject).toBe('Welcome');
  });

  it('uses EMAIL_TEST_RECIPIENT outside production', () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'test';
    process.env.EMAIL_TEST_RECIPIENT = 'dev-override@example.com';

    const result = resolveEmailRecipient('real@customer.com', 'Welcome');
    expect(result.to).toBe('dev-override@example.com');
    expect(result.subject).toContain('real@customer.com');
  });

  it('AUD-003: rate-limits repeated invalid registration attempts', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({}),
    }));

    const { POST } = await import('@/app/api/auth/register/route');

    const ip = '198.51.100.77';
    let lastStatus = 0;
    for (let i = 0; i < 11; i++) {
      const req = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: { 'x-forwarded-for': ip, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email' }),
      });
      const res = await POST(req);
      lastStatus = res.status;
    }

    expect(lastStatus).toBe(429);
  });

  it('AUD-005: rejects oversized KYC PDF before calling file.arrayBuffer()', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({}),
    }));
    vi.doMock('@/server/infrastructure/storage', () => ({
      isKycStorageConfigured: () => true,
      putPrivatePdfObject: vi.fn(),
      buildPrivatePdfKey: vi.fn(),
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      getSessionUserFromCookies: vi.fn().mockResolvedValue({
        id: 'ret-1',
        email: 'ret@example.com',
        displayName: 'Retailer',
        businessName: 'Retailer Co',
        role: 'RETAILER',
        permissions: [],
        mustChangePassword: false,
        isActive: true,
        kycStatus: 'NOT_SUBMITTED',
      }),
    }));

    const { POST } = await import('@/app/api/account/kyc/documents/route');

    const arrayBufferSpy = vi.fn().mockResolvedValue(new ArrayBuffer(0));
    const oversizedFile = {
      size: KYC_MAX_FILE_SIZE_BYTES + 1,
      type: 'application/pdf',
      name: 'huge.pdf',
      arrayBuffer: arrayBufferSpy,
    };

    const mockFormData = {
      get: (key: string) => {
        if (key === 'documentTypeId') return 'doc-1';
        if (key === 'firmTypeId') return 'firm-1';
        if (key === 'file') return oversizedFile;
        return null;
      },
    };

    const req = {
      headers: new Headers({ 'x-forwarded-for': '203.0.113.99' }),
      formData: vi.fn().mockResolvedValue(mockFormData),
    } as unknown as NextRequest;

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(arrayBufferSpy).not.toHaveBeenCalled();
  });
});
