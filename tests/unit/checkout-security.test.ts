import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { calculateCheckoutTotals, rupeesToPaise } from '@/server/checkout/pricing-service';

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('@/server/infrastructure/prisma');
  vi.doUnmock('@/server/services/auth.service');
  vi.doUnmock('@/lib/env');
});

describe('Pricing service (integer paise)', () => {
  it('converts rupees to paise safely without floats', () => {
    expect(rupeesToPaise(1000)).toBe(100000);
    expect(() => rupeesToPaise(12.5)).toThrow();
    expect(() => rupeesToPaise(0)).toThrow();
  });

  it('computes deterministic checkout totals in paise', () => {
    const totals = calculateCheckoutTotals([
      { sku: 'SKU-1', title: 'Phone A', variantLabel: null, quantity: 2, unitPriceRupees: 1000 },
      { sku: 'SKU-2', title: 'Phone B', variantLabel: null, quantity: 1, unitPriceRupees: 500 },
    ]);
    expect(totals.subtotalInPaise).toBe(250000);
    expect(totals.totalInPaise).toBe(250000);
    expect(totals.totalRupees).toBe(2500);
    expect(totals.currency).toBe('INR');
  });
});

describe('Checkout initiate & webhook security guards', () => {
  it('rejects guest checkout with 401', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({}),
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      getSessionUserFromCookies: vi.fn().mockResolvedValue(null),
    }));

    const { POST } = await import('@/app/api/account/checkout/initiate/route');
    const req = new NextRequest('http://localhost:3000/api/account/checkout/initiate', {
      method: 'POST',
      body: JSON.stringify({
        shippingAddress: '123 Valid Street Address, Mumbai',
        idempotencyKey: 'idem-key-123456',
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('rejects unapproved KYC retailer with 403 KYC_NOT_APPROVED', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({}),
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      getSessionUserFromCookies: vi.fn().mockResolvedValue({
        id: 'ret-1',
        role: 'RETAILER',
        kycStatus: 'UNDER_REVIEW',
        isActive: true,
      }),
    }));

    const { POST } = await import('@/app/api/account/checkout/initiate/route');
    const req = new NextRequest('http://localhost:3000/api/account/checkout/initiate', {
      method: 'POST',
      body: JSON.stringify({
        shippingAddress: '123 Valid Street Address, Mumbai',
        idempotencyKey: 'idem-key-123456',
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { code?: string };
    expect(body.code).toBe('KYC_NOT_APPROVED');
  });

  it('rejects tampered client-supplied price field via strict schema (400)', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({}),
    }));
    vi.doMock('@/server/services/auth.service', () => ({
      getSessionUserFromCookies: vi.fn().mockResolvedValue({
        id: 'ret-1',
        role: 'RETAILER',
        kycStatus: 'APPROVED',
        isActive: true,
      }),
    }));

    const { POST } = await import('@/app/api/account/checkout/initiate/route');
    const req = new NextRequest('http://localhost:3000/api/account/checkout/initiate', {
      method: 'POST',
      body: JSON.stringify({
        shippingAddress: '123 Valid Street Address, Mumbai',
        idempotencyKey: 'idem-key-123456',
        totalAmount: 1,
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('rejects webhook with invalid signature (400)', async () => {
    vi.doMock('@/server/infrastructure/prisma', () => ({
      isDatabaseConfigured: () => true,
      getPrisma: () => ({}),
    }));
    vi.doMock('@/lib/env', () => ({
      isRazorpayTestConfigured: () => true,
      resolveRazorpayTestConfig: () => ({
        provider: 'razorpay',
        mode: 'test',
        keyId: 'rzp_test_key',
        keySecret: 'secret',
        webhookSecret: 'wh_secret',
      }),
    }));

    const { POST } = await import('@/app/api/webhooks/razorpay/route');
    const req = new NextRequest('http://localhost:3000/api/webhooks/razorpay', {
      method: 'POST',
      headers: { 'x-razorpay-signature': 'deadbeef' },
      body: JSON.stringify({ event: 'payment.captured' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
