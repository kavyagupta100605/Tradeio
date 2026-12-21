import type { CatalogQueryParams, DataSourceStatus, PaginatedApiResponse, Product } from '@/types';

export type { CatalogQueryParams, DataSourceStatus, PaginatedApiResponse, Product };

export interface ProductListingResult extends PaginatedApiResponse<Product> {
  sourceStatus: DataSourceStatus;
}
