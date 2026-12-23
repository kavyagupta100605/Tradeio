import { beforeEach, describe, expect, it } from 'vitest';
import {
  checkRateLimit,
  clearAllRateLimits,
  getClientIp,
  recordRateLimitHit,
  resetRateLimit,
} from '@/server/infrastructure/rate-limit';

describe('Auth rate limiter', () => {
  beforeEach(() => {
    clearAllRateLimits();
  });

  it('blocks requests after hitting max attempts within the window', () => {
    const key = 'login:1.2.3.4:test@example.com';
    const windowMs = 15 * 60 * 1000;
    const start = 1_000_000;

    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit(key, 5, start).allowed).toBe(true);
      recordRateLimitHit(key, windowMs, start);
    }

    const blocked = checkRateLimit(key, 5, start + 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Allowed again after window expires
    expect(checkRateLimit(key, 5, start + windowMs + 1).allowed).toBe(true);
  });

  it('clears failed count on reset (successful login)', () => {
    const key = 'login:1.2.3.4:user@example.com';
    for (let i = 0; i < 4; i++) {
      recordRateLimitHit(key, 60_000, 1000);
    }
    resetRateLimit(key);
    expect(checkRateLimit(key, 5, 1000).remaining).toBe(5);
  });

  it('extracts first IP safely from x-forwarded-for', () => {
    const headers = new Headers({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' });
    expect(getClientIp(headers)).toBe('203.0.113.10');
    expect(getClientIp(new Headers())).toBe('unknown');
  });
});
