/**
 * Standardized API contract types for MarketBridge.
 * NOTE: These define the expected response envelope shape between MarketBridge
 * and a future/external backend API. They do not imply any Tradio endpoints.
 */

export type DataProviderMode = 'demo' | 'unconfigured' | 'backend';

export type DataSourceStatus = 'configured' | 'unconfigured' | 'demo' | 'error';

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  timestamp: string;
}

export interface PaginatedApiResponse<T> {
  data: T[];
  pagination: PaginationMeta;
  timestamp: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  statusCode: number;
  details?: Record<string, string[]>;
}

/**
 * Approved catalogue query parameters per docs/research/approved-decisions.md
 */
export interface CatalogQueryParams {
  category?: string;
  q?: string;
  brand?: string;
  priceMin?: number;
  priceMax?: number;
  ram?: string;
  storage?: string;
  color?: string;
  rating?: number;
  availability?: 'in_stock' | 'low_stock' | 'out_of_stock' | 'all';
  sort?:
    | 'popular'
    | 'newest'
    | 'price_asc'
    | 'price_desc'
    | 'rating_desc'
    | 'title_asc'
    | 'title_desc';
  page?: number;
  pageSize?: number;
}

export interface StockValidationResult {
  variantId: string;
  sku: string;
  requestedQuantity: number;
  availableQuantity: number;
  moq: number;
  isValid: boolean;
  reason?: 'out_of_stock' | 'insufficient_stock' | 'below_moq' | 'variant_not_found';
}
