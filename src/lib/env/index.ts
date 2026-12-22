import { z } from 'zod';
import type { DataProviderMode } from '@/types';

const dataProviderSchema = z.enum(['demo', 'unconfigured', 'backend']);

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().optional().or(z.literal('')),
  NEXT_PUBLIC_API_BASE_URL: z.string().url().optional().or(z.literal('')),
  NEXT_PUBLIC_API_TIMEOUT_MS: z
    .string()
    .optional()
    .transform((val) => {
      if (!val) return 10000;
      const parsed = Number(val);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 10000;
    }),
});

const serverEnvSchema = publicEnvSchema.extend({
  API_SERVER_URL: z.string().url().optional().or(z.literal('')),
});

const parsedPublic = publicEnvSchema.safeParse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  NEXT_PUBLIC_API_TIMEOUT_MS: process.env.NEXT_PUBLIC_API_TIMEOUT_MS,
});

if (!parsedPublic.success) {
  console.warn(
    '[MarketBridge env] Invalid public environment variables:',
    parsedPublic.error.flatten().fieldErrors
  );
}

export const clientEnv = {
  appUrl: parsedPublic.success && parsedPublic.data.NEXT_PUBLIC_APP_URL
    ? parsedPublic.data.NEXT_PUBLIC_APP_URL
    : 'http://localhost:3000',
  apiBaseUrl: parsedPublic.success ? (parsedPublic.data.NEXT_PUBLIC_API_BASE_URL ?? '') : '',
  apiTimeoutMs: parsedPublic.success ? parsedPublic.data.NEXT_PUBLIC_API_TIMEOUT_MS : 10000,
};

/**
 * Returns whether an external backend API base URL is configured for the browser client.
 */
export function isClientApiConfigured(): boolean {
  return Boolean(clientEnv.apiBaseUrl && clientEnv.apiBaseUrl.trim().length > 0);
}

/**
 * Reads server-only environment configuration safely.
 * Call only inside Server Components, Route Handlers, or server repositories.
 */
export function getServerEnv() {
  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_API_TIMEOUT_MS: process.env.NEXT_PUBLIC_API_TIMEOUT_MS,
    API_SERVER_URL: process.env.API_SERVER_URL,
  });

  if (!parsed.success) {
    console.warn(
      '[MarketBridge env] Invalid server environment variables:',
      parsed.error.flatten().fieldErrors
    );
  }

  return {
    appUrl:
      parsed.success && parsed.data.NEXT_PUBLIC_APP_URL
        ? parsed.data.NEXT_PUBLIC_APP_URL
        : 'http://localhost:3000',
    apiServerUrl: parsed.success ? (parsed.data.API_SERVER_URL ?? '') : '',
    apiBaseUrl: parsed.success ? (parsed.data.NEXT_PUBLIC_API_BASE_URL ?? '') : '',
    apiTimeoutMs: parsed.success ? parsed.data.NEXT_PUBLIC_API_TIMEOUT_MS : 10000,
  };
}

export function isServerApiConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    (env.apiServerUrl && env.apiServerUrl.trim().length > 0) ||
      (env.apiBaseUrl && env.apiBaseUrl.trim().length > 0)
  );
}

/**
 * Resolves the active server-side data provider mode:
 * - demo: DummyJSON preview repository (STRICTLY FORBIDDEN in production)
 * - unconfigured: Empty inventory repository (default)
 * - backend: Real external backend API repository
 */
export function resolveDataProviderMode(
  rawProvider: string | undefined = process.env.MARKETBRIDGE_DATA_PROVIDER,
  nodeEnv: string | undefined = process.env.NODE_ENV
): DataProviderMode {
  const normalized = rawProvider?.trim().toLowerCase();

  if (!normalized) {
    return isServerApiConfigured() ? 'backend' : 'unconfigured';
  }

  const parsed = dataProviderSchema.safeParse(normalized);
  if (!parsed.success) {
    throw new Error(
      `Invalid MARKETBRIDGE_DATA_PROVIDER value "${rawProvider}". Expected "demo", "unconfigured", or "backend".`
    );
  }

  if (parsed.data === 'demo' && nodeEnv === 'production') {
    throw new Error(
      'SECURITY ERROR: MARKETBRIDGE_DATA_PROVIDER=demo is forbidden in production. Configure a real backend or use unconfigured mode.'
    );
  }

  return parsed.data;
}
