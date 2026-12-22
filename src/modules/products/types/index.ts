import type {
  CatalogQueryParams,
  DataProviderMode,
  DataSourceStatus,
  PaginatedApiResponse,
  Product,
} from '@/types';

export type {
  CatalogQueryParams,
  DataProviderMode,
  DataSourceStatus,
  PaginatedApiResponse,
  Product,
};

export interface ProductListingResult extends PaginatedApiResponse<Product> {
  sourceStatus: DataSourceStatus;
  dataProvider: DataProviderMode;
  availableBrands?: string[];
  facets?: {
    brands: string[];
    categories: Array<{ slug: string; name: string }>;
    ramOptions: string[];
    storageOptions: string[];
    colors: string[];
  };
}
