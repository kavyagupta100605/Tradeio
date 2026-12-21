import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { clientEnv, getServerEnv } from '@/lib/env';
import { AppError } from '@/lib/errors/app-error';
import type { ApiErrorPayload } from '@/types';

export interface ApiClientOptions {
  baseURL?: string;
  timeoutMs?: number;
  getAuthToken?: () => string | null | Promise<string | null>;
}

function mapAxiosError(error: AxiosError<ApiErrorPayload>): AppError {
  if (error.code === 'ECONNABORTED') {
    return new AppError({
      code: 'TIMEOUT',
      message: 'The request timed out. Please try again.',
      statusCode: 408,
    });
  }

  if (!error.response) {
    return new AppError({
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the MarketBridge backend API.',
      statusCode: 0,
    });
  }

  const { status, data } = error.response;
  const message = data?.message ?? error.message ?? 'Request failed.';

  if (status === 401) {
    return new AppError({ code: 'UNAUTHORIZED', message, statusCode: status });
  }
  if (status === 403) {
    return new AppError({ code: 'FORBIDDEN', message, statusCode: status });
  }
  if (status === 404) {
    return new AppError({ code: 'NOT_FOUND', message, statusCode: status });
  }
  if (status === 400 || status === 422) {
    return new AppError({
      code: 'VALIDATION_ERROR',
      message,
      statusCode: status,
      details: data?.details,
    });
  }

  return new AppError({
    code: 'UNKNOWN_ERROR',
    message,
    statusCode: status,
    details: data?.details,
  });
}

/**
 * Factory for a centralized, typed Axios HTTP client.
 * - Request interceptor attaches optional auth tokens safely.
 * - Response interceptor normalizes all errors into AppError instances.
 */
export function createApiClient(options: ApiClientOptions = {}): AxiosInstance {
  const instance = axios.create({
    baseURL: options.baseURL ?? clientEnv.apiBaseUrl,
    timeout: options.timeoutMs ?? clientEnv.apiTimeoutMs,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  instance.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
    if (options.getAuthToken) {
      const token = await options.getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiErrorPayload>) => Promise.reject(mapAxiosError(error))
  );

  return instance;
}

/**
 * Shared browser Axios client instance.
 */
export const apiClient = createApiClient();

/**
 * Creates a server-side Axios client using server-only environment configuration.
 */
export function createServerApiClient(getAuthToken?: ApiClientOptions['getAuthToken']) {
  const env = getServerEnv();
  return createApiClient({
    baseURL: env.apiServerUrl || env.apiBaseUrl,
    timeoutMs: env.apiTimeoutMs,
    getAuthToken,
  });
}
