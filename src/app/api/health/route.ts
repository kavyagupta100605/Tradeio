import { NextResponse } from 'next/server';
import { isServerApiConfigured } from '@/lib/env';

export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      app: 'MarketBridge',
      backendApiConfigured: isServerApiConfigured(),
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
