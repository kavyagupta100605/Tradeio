import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { validateKycDocumentNumber } from '@/server/services/kyc-validator';

const ADMIN_USER = {
  id: 'admin-1',
  email: 'admin@marketbridge.test',
  displayName: 'Admin User',
  businessName: 'MarketBridge',
  role: 'SUPER_ADMIN' as const,
  permissions: ['KYC', 'ORDERS'],
  mustChangePassword: false,
  isActive: true,
  kycStatus: 'NOT_SUBMITTED' as const,
};

const RETAILER_USER = {
  id: 'ret-1',
  email: 'retailer@marketbridge.test',
  displayName: 'Retailer One',
  businessName: 'Retailer Co',
  role: 'RETAILER' as const,
  permissions: [],
  mustChangePassword: false,
  isActive: true,
  kycStatus: 'APPROVED' as const,
};

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('@/server/infrastructure/prisma');
  vi.doUnmock('@/server/infrastructure/storage');
  vi.doUnmock('@/server/services/auth.service');
});

describe('Stage 2: Correctness & Data Integrity', () => {
  it('AUD-018: rejects upload when stored document numberRegex is invalid', () => {
    const result = validateKycDocumentNumber('ABCDE1234F', {
      name: 'PAN Card',
      requiresNumber: true,
      numberLabel: 'PAN Number',
      numberRegex: '[unclosed-regex(',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('INVALID_NUMBER_PATTERN');
    }
  });

  it('AUD-006: deletes stored PDF object when database insert fails', async () => {
    const deleteSpy = vi.fn().mockResolvedValue({ ok: true });
    const putSpy = vi.fn().mockResolvedValue({ ok: true });

    const prismaMock = {
      kycProfile: { findUnique: vi.fn().mockResolvedValue({ id: 'prof-1', userId: 'ret-1' }) },
      kycFirmDocumentRule: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'rule-1',
          isMandatory: true,
          documentType: {
            id: 'doc-1',
            code: 'GST',
            name: 'GST Certificate',
            requiresNumber: false,
            numberLabel: null,
            numberRegex: null,
          },
        }),
      },
      kycDocumentSubmission: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockRejectedValue(new Error('DB write failure')),
      },
    };

    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => prismaMock,
    }));
    vi.doMock('@/server/infrastructure/storage', () => ({
      isKycStorageConfigured: () => true,
      buildPrivatePdfKey: () => 'kyc/ret-1/prof-1/GST-v1-test.pdf',
      putPrivatePdfObject: putSpy,
      deletePrivatePdfObject: deleteSpy,
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      getSessionUserFromCookies: vi.fn().mockResolvedValue(RETAILER_USER),
    }));

    const { POST } = await import('@/app/api/account/kyc/documents/route');

    const minimalPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n', 'ascii');
    const file = Object.assign(new File([minimalPdf], 'gst.pdf', { type: 'application/pdf' }), {
      arrayBuffer: vi
        .fn()
        .mockResolvedValue(
          minimalPdf.buffer.slice(minimalPdf.byteOffset, minimalPdf.byteOffset + minimalPdf.byteLength)
        ),
    });
    const formData = {
      get: (key: string) => {
        if (key === 'firmTypeId') return 'firm-1';
        if (key === 'documentTypeId') return 'doc-1';
        if (key === 'file') return file;
        return null;
      },
    };

    const req = {
      headers: new Headers(),
      formData: vi.fn().mockResolvedValue(formData),
    } as unknown as NextRequest;

    const res = await POST(req);
    expect(res.status).toBe(500);
    expect(putSpy).toHaveBeenCalledTimes(1);
    expect(deleteSpy).toHaveBeenCalledWith('kyc/ret-1/prof-1/GST-v1-test.pdf');
  });

  it('AUD-007: audit-logs KYC rejection and returns 500 on unexpected DB errors', async () => {
    const txUpdate = vi.fn().mockResolvedValue({
      id: 'kyc-1',
      userId: 'ret-1',
      status: 'REJECTED',
      reviewNotes: 'Blurry copy',
    });
    const txAuditCreate = vi.fn().mockResolvedValue({ id: 'audit-1' });

    const prismaMock = {
      kycProfile: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'kyc-1',
          userId: 'ret-1',
          status: 'PENDING',
          reviewNotes: null,
        }),
      },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          kycProfile: { update: txUpdate },
          adminAuditLog: { create: txAuditCreate },
        })
      ),
    };

    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => prismaMock,
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireAdminPermission: vi.fn().mockResolvedValue({ ok: true, user: ADMIN_USER }),
    }));

    const { PATCH } = await import('@/app/api/admin/kyc/[id]/route');
    const req = new NextRequest('http://localhost:3000/api/admin/kyc/kyc-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'REJECTED', reviewNotes: 'Blurry copy' }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'kyc-1' }) });

    expect(res.status).toBe(200);
    expect(txAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'admin-1',
          targetUserId: 'ret-1',
          action: 'KYC_REJECTED',
        }),
      })
    );

    // Unexpected DB error must return 500 (not 404).
    prismaMock.kycProfile.findUnique.mockRejectedValueOnce(new Error('Connection reset'));
    const req2 = new NextRequest('http://localhost:3000/api/admin/kyc/kyc-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'REJECTED' }),
    });
    const res2 = await PATCH(req2, { params: Promise.resolve({ id: 'kyc-1' }) });
    expect(res2.status).toBe(500);
  });

  it('AUD-014: rejects invalid order transition and audit-logs valid transition', async () => {
    const txOrderUpdate = vi.fn().mockResolvedValue({
      id: 'ord-1',
      status: 'CONFIRMED',
      items: [],
      statusEvents: [],
    });
    const txAuditCreate = vi.fn().mockResolvedValue({ id: 'audit-ord-1' });

    const prismaMock = {
      order: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({
            id: 'ord-1',
            userId: 'ret-1',
            orderNumber: 'MB-2026-0001',
            status: 'DELIVERED',
          })
          .mockResolvedValueOnce({
            id: 'ord-1',
            userId: 'ret-1',
            orderNumber: 'MB-2026-0001',
            status: 'PLACED',
          }),
      },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          order: { update: txOrderUpdate },
          adminAuditLog: { create: txAuditCreate },
        })
      ),
    };

    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => prismaMock,
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      requireAdminPermission: vi.fn().mockResolvedValue({ ok: true, user: ADMIN_USER }),
    }));

    const { PATCH } = await import('@/app/api/admin/orders/[id]/route');

    // Invalid: DELIVERED -> PLACED
    const badReq = new NextRequest('http://localhost:3000/api/admin/orders/ord-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'PLACED' }),
    });
    const badRes = await PATCH(badReq, { params: Promise.resolve({ id: 'ord-1' }) });
    expect(badRes.status).toBe(400);

    // Valid: PLACED -> CONFIRMED
    const okReq = new NextRequest('http://localhost:3000/api/admin/orders/ord-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CONFIRMED', note: 'Verified payment' }),
    });
    const okRes = await PATCH(okReq, { params: Promise.resolve({ id: 'ord-1' }) });
    expect(okRes.status).toBe(200);
    expect(txAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'admin-1',
          targetUserId: 'ret-1',
          action: 'ORDER_STATUS_UPDATED',
        }),
      })
    );
  });

  it('AUD-009: enforces DB MOQ and stock on cart POST and PATCH, ignoring client price', async () => {
    const upsertSpy = vi.fn().mockResolvedValue({ id: 'cart-1', quantity: 5 });
    const prismaMock = {
      cartItem: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 'cart-1', sku: 'SKU-1', quantity: 5, moq: 5, maxDemoStock: 10 }),
        upsert: upsertSpy,
        updateMany: vi.fn(),
      },
      productVariant: {
        findUnique: vi.fn().mockResolvedValue({ moq: 5, stockQuantity: 10 }),
      },
    };

    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => prismaMock,
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      getSessionUserFromCookies: vi.fn().mockResolvedValue(RETAILER_USER),
    }));

    const { POST, PATCH } = await import('@/app/api/account/cart/route');

    // Client tries qty 2 with fake moq: 1; DB MOQ is 5 -> 400.
    const belowMoqRes = await POST(
      new NextRequest('http://localhost:3000/api/account/cart', {
        method: 'POST',
        body: JSON.stringify({
          productId: 'prod-1',
          variantId: 'var-1',
          sku: 'SKU-1',
          quantity: 2,
          moq: 1,
          demoWholesalePrice: 1,
        }),
      })
    );
    expect(belowMoqRes.status).toBe(400);
    expect(upsertSpy).not.toHaveBeenCalled();

    // Valid qty 5 with spoofed price -> succeeds, demoWholesalePrice forced to null.
    const validRes = await POST(
      new NextRequest('http://localhost:3000/api/account/cart', {
        method: 'POST',
        body: JSON.stringify({
          productId: 'prod-1',
          variantId: 'var-1',
          sku: 'SKU-1',
          quantity: 5,
          demoWholesalePrice: 1,
        }),
      })
    );
    expect(validRes.status).toBe(200);
    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          moq: 5,
          maxDemoStock: 10,
          demoWholesalePrice: null,
        }),
      })
    );

    // PATCH qty 99 exceeds DB stock 10 -> 409.
    const overStockRes = await PATCH(
      new NextRequest('http://localhost:3000/api/account/cart', {
        method: 'PATCH',
        body: JSON.stringify({ variantId: 'var-1', quantity: 99 }),
      })
    );
    expect(overStockRes.status).toBe(409);
  });
});
