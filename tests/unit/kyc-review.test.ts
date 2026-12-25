import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const KYC_ADMIN = {
  id: 'admin-kyc',
  email: 'kyc@marketbridge.test',
  displayName: 'KYC Worker',
  businessName: 'MarketBridge',
  role: 'ADMIN' as const,
  permissions: ['KYC' as const],
  mustChangePassword: false,
  isActive: true,
  kycStatus: 'NOT_SUBMITTED' as const,
};

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('@/server/infrastructure/prisma');
  vi.doUnmock('@/server/services/auth.service');
});

describe('KYC review guards', () => {
  it('blocks overall APPROVED when a mandatory document is still PENDING', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({
        kycProfile: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'kyc-1',
            firmTypeId: 'firm-1',
            documents: [
              {
                id: 'doc-1',
                documentTypeId: 'dt-gst',
                version: 1,
                docNameSnapshot: 'GST Certificate',
                wasMandatory: true,
                reviewStatus: 'PENDING',
              },
            ],
          }),
          update: vi.fn(),
        },
        kycFirmDocumentRule: {
          findMany: vi.fn().mockResolvedValue([
            {
              documentTypeId: 'dt-gst',
              isMandatory: true,
              documentType: { id: 'dt-gst', name: 'GST Certificate' },
            },
          ]),
        },
      }),
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireAdminPermission: vi.fn().mockResolvedValue({ ok: true, user: KYC_ADMIN }),
    }));

    const { PATCH } = await import('@/app/api/admin/kyc/[id]/route');
    const req = new NextRequest('http://localhost:3000/api/admin/kyc/kyc-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'APPROVED' }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'kyc-1' }) });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { code?: string };
    expect(body.code).toBe('MANDATORY_DOCUMENTS_NOT_APPROVED');
  });

  it('requires a review note when flagging a document', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({}),
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireAdminPermission: vi.fn().mockResolvedValue({ ok: true, user: KYC_ADMIN }),
    }));

    const { PATCH } = await import('@/app/api/admin/kyc/[id]/documents/[docId]/route');
    const req = new NextRequest('http://localhost:3000/api/admin/kyc/kyc-1/documents/doc-1', {
      method: 'PATCH',
      body: JSON.stringify({ reviewStatus: 'FLAGGED', reviewNote: '' }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'kyc-1', docId: 'doc-1' }) });
    expect(res.status).toBe(400);
  });

  it('returns 403 when Retailer A requests signed URL for Retailer B document', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({
        kycDocumentSubmission: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'doc-b',
            storageKey: 'kyc/retailer-b/prof-b/GST-v1-123.pdf',
            kycProfile: { userId: 'retailer-b' },
          }),
        },
      }),
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      getSessionUserFromCookies: vi.fn().mockResolvedValue({
        id: 'retailer-a',
        role: 'RETAILER',
        permissions: [],
        mustChangePassword: false,
        isActive: true,
      }),
      isAdminRole: () => false,
      hasAdminPermission: () => false,
    }));

    const { GET } = await import('@/app/api/kyc/documents/[id]/url/route');
    const res = await GET(new NextRequest('http://localhost:3000/api/kyc/documents/doc-b/url'), {
      params: Promise.resolve({ id: 'doc-b' }),
    });
    expect(res.status).toBe(403);
  });
});
