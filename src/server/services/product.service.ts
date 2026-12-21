import type { CatalogQueryParams, DataSourceStatus, PaginatedApiResponse, Product } from '@/types';
import type { ProductRepository } from '@/server/repositories';
import { filterSellableProducts, redactPricingForGuest } from './inventory.service';

export interface ProductListingResult extends PaginatedApiResponse<Product> {
  sourceStatus: DataSourceStatus;
}

export class ProductService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly isBackendConfigured: boolean
  ) {}

  async getAvailableListings(
    params: CatalogQueryParams,
    isAuthorizedRetailer: boolean
  ): Promise<ProductListingResult> {
    const result = await this.productRepo.listProducts(params);
    const sellable = filterSellableProducts(result.data).map((product) =>
      redactPricingForGuest(product, isAuthorizedRetailer)
    );

    return {
      ...result,
      data: sellable,
      sourceStatus: this.isBackendConfigured ? 'configured' : 'unconfigured',
    };
  }

  async getProductDetail(
    slug: string,
    isAuthorizedRetailer: boolean
  ): Promise<{ product: Product | null; sourceStatus: DataSourceStatus }> {
    const product = await this.productRepo.getProductBySlug(slug);
    return {
      product: product ? redactPricingForGuest(product, isAuthorizedRetailer) : null,
      sourceStatus: this.isBackendConfigured ? 'configured' : 'unconfigured',
    };
  }
}
