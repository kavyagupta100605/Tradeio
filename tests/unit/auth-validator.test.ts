import { describe, expect, it } from 'vitest';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from '@/server/services/auth.service';
import {
  isValidGstin,
  kycSubmissionSchema,
  loginSchema,
  registerSchema,
} from '@/server/validators/auth.validator';

describe('Phase 2 Auth & KYC validators and crypto helpers', () => {
  it('hashes and verifies passwords securely with bcrypt', async () => {
    const hash = await hashPassword('StrongPass123!');
    expect(hash).not.toBe('StrongPass123!');
    expect(await verifyPassword('StrongPass123!', hash)).toBe(true);
    expect(await verifyPassword('WrongPass!', hash)).toBe(false);
  });

  it('generates random session tokens and hashes them deterministically with SHA-256', () => {
    const tokenA = generateSessionToken();
    const tokenB = generateSessionToken();
    expect(tokenA).not.toBe(tokenB);
    expect(hashSessionToken(tokenA)).toBe(hashSessionToken(tokenA));
    expect(hashSessionToken(tokenA)).not.toBe(tokenA);
  });

  it('validates registration and login payloads', () => {
    expect(
      registerSchema.safeParse({
        email: 'OWNER@STORE.COM',
        password: 'password123',
        displayName: 'Amit',
        businessName: 'Amit Mobiles',
      }).success
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        email: 'bad-email',
        password: 'short',
        displayName: 'A',
        businessName: 'B',
      }).success
    ).toBe(false);

    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
  });

  it('validates 15-character Indian GSTIN format', () => {
    expect(isValidGstin('27AABCU9603R1ZM')).toBe(true);
    expect(isValidGstin('INVALID-GST')).toBe(false);

    expect(
      kycSubmissionSchema.safeParse({
        businessName: 'Metro Electronics LLP',
        gstNumber: '27aabcu9603r1zm',
        businessAddress: '12 MG Road, Pune, Maharashtra 411001',
      }).success
    ).toBe(true);
  });
});
