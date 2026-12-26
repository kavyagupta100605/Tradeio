import type { PrismaClient } from '@prisma/client';

/**
 * AUD-016: Removes expired sessions and expired/already-used password reset tokens.
 * Safe to invoke from a scheduled cron/maintenance task.
 */
export async function purgeExpiredAuthRecords(
  prisma: Pick<PrismaClient, 'session' | 'passwordResetToken'>,
  now: Date = new Date()
): Promise<{ deletedSessions: number; deletedResetTokens: number }> {
  const [sessionsResult, tokensResult] = await Promise.all([
    prisma.session.deleteMany({
      where: { expiresAt: { lt: now } },
    }),
    prisma.passwordResetToken.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }],
      },
    }),
  ]);

  return {
    deletedSessions: sessionsResult.count,
    deletedResetTokens: tokensResult.count,
  };
}
