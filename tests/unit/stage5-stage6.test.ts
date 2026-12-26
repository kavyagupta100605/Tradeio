import { describe, expect, it, vi } from 'vitest';
import { getClientIp } from '@/server/infrastructure/rate-limit';
import { purgeExpiredAuthRecords } from '@/server/services/cleanup.service';
import { buildPaginationMeta, parsePaginationParams } from '@/server/services/pagination';
import { deriveDbStockStatus, LOW_STOCK_THRESHOLD } from '@/server/services/stock-status';

describe('Stage 5 & Stage 6 helpers', () => {
  it('AUD-011: prefers trusted platform IP headers before x-forwarded-for', () => {
    const cfHeaders = new Headers({
      'cf-connecting-ip': '203.0.113.5',
      'x-forwarded-for': '198.51.100.1, 10.0.0.1',
    });
    expect(getClientIp(cfHeaders)).toBe('203.0.113.5');

    const vercelHeaders = new Headers({
      'x-vercel-forwarded-for': '203.0.113.9, 10.0.0.2',
    });
    expect(getClientIp(vercelHeaders)).toBe('203.0.113.9');
  });

  it('AUD-016: purges expired sessions and expired/used reset tokens', async () => {
    const deleteSessions = vi.fn().mockResolvedValue({ count: 3 });
    const deleteTokens = vi.fn().mockResolvedValue({ count: 2 });
    const result = await purgeExpiredAuthRecords({
      session: { deleteMany: deleteSessions },
      passwordResetToken: { deleteMany: deleteTokens },
    } as never);

    expect(result).toEqual({ deletedSessions: 3, deletedResetTokens: 2 });
    expect(deleteSessions).toHaveBeenCalledTimes(1);
    expect(deleteTokens).toHaveBeenCalledTimes(1);
  });

  it('Stage 6 pagination bounds page and pageSize safely', () => {
    const parsed = parsePaginationParams(new URLSearchParams('page=2&pageSize=500'), 25, 100);
    expect(parsed).toEqual({ page: 2, pageSize: 100, skip: 100, take: 100 });
    expect(buildPaginationMeta(250, 2, 100)).toEqual({
      page: 2,
      pageSize: 100,
      total: 250,
      totalPages: 3,
    });
  });

  it('AUD-022: derives stock status from single shared threshold', () => {
    expect(deriveDbStockStatus(0)).toBe('OUT_OF_STOCK');
    expect(deriveDbStockStatus(LOW_STOCK_THRESHOLD)).toBe('LOW_STOCK');
    expect(deriveDbStockStatus(LOW_STOCK_THRESHOLD + 1)).toBe('IN_STOCK');
  });
});
