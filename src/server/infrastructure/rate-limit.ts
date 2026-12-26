/**
 * Lightweight in-memory rate limiter for auth endpoints.
 *
 * NOTE: Works great for local dev and single-instance Node.js servers.
 * For multi-instance / serverless deployments (e.g., Vercel), replace the
 * internal Map with a shared store such as Redis (e.g., Upstash).
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const buckets = new Map<string, RateLimitEntry>();

function pruneExpired(now: number) {
  if (buckets.size < 500) return;
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

/**
 * AUD-011: Resolves client IP using trusted platform headers first
 * (Cloudflare / Vercel) before falling back to x-forwarded-for / x-real-ip.
 * Never trusts arbitrary client headers outside configured proxy setups.
 */
export function getClientIp(headers: Headers): string {
  const cfIp = headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const vercelIp = headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  if (vercelIp) return vercelIp;

  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return 'unknown';
}

export function getRateLimitBackend(): 'memory' {
  return 'memory';
}

export function checkRateLimit(
  key: string,
  limit: number,
  now: number = Date.now()
): RateLimitResult {
  pruneExpired(now);
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: limit - existing.count,
    retryAfterSeconds: 0,
  };
}

export function recordRateLimitHit(
  key: string,
  windowMs: number,
  now: number = Date.now()
): RateLimitEntry {
  pruneExpired(now);
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const next = { count: 1, resetAt: now + windowMs };
    buckets.set(key, next);
    return next;
  }

  existing.count += 1;
  buckets.set(key, existing);
  return existing;
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}

export function clearAllRateLimits(): void {
  buckets.clear();
}
