import { NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { isKycStorageConfigured } from '@/server/infrastructure/storage';
import { isServerApiConfigured } from '@/lib/env';

/**
 * AUD-012: Readiness check verifying database connectivity, private KYC storage
 * configuration, and external API configuration without exposing secrets.
 */
export async function GET() {
  const dbConfigured = isDatabaseConfigured();
  const storageConfigured = isKycStorageConfigured();
  const apiConfigured = isServerApiConfigured();

  let database: 'ok' | 'not_configured' | 'error' = dbConfigured ? 'ok' : 'not_configured';

  if (dbConfigured) {
    try {
      await getPrisma().$queryRaw`SELECT 1`;
      database = 'ok';
    } catch (err) {
      console.error('Readiness DB probe failed:', err);
      database = 'error';
    }
  }

  const ready = database !== 'error';
  return NextResponse.json(
    {
      status: ready ? 'ready' : 'not_ready',
      checks: {
        database,
        kycStorage: storageConfigured ? 'configured' : 'not_configured',
        backendApi: apiConfigured ? 'configured' : 'not_configured',
      },
      timestamp: new Date().toISOString(),
    },
    { status: ready ? 200 : 503 }
  );
}
