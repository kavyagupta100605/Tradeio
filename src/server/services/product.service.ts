import type {
  AvailabilityStatus,
  CatalogQueryParams,
  DataProviderMode,
  DataSourceStatus,
  PaginatedApiResponse,
  Product,
  ProductVariant,
  StockValidationResult,
} from '@/types';
import type { ProductRepository } from '@/server/repositories';
import {
  filterSellableProducts,
  redactPricingForGuest,
  validateVariantQuantity,
} from './inventory.service';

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

export class ProductService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly dataProvider: DataProviderMode
  ) {}

  /** Variant availability calculation derived strictly from quantityAvailable. */
  calculateVariantAvailability(variant: ProductVariant): AvailabilityStatus {
    if (!Number.isInteger(variant.stockQuantity) || variant.stockQuantity < 0) {
      return 'unavailable';
    }
    if (variant.stockQuantity === 0) return 'out_of_stock';
    if (variant.stockQuantity <= 10) return 'low_stock';
    return 'in_stock';
  }

  /** Product availability derived across its independent variants. */
  calculateProductAvailability(product: Product): AvailabilityStatus {
    const statuses = product.variants.map((v) => this.calculateVariantAvailability(v));
    if (statuses.includes('in_stock')) return 'in_stock';
    if (statuses.includes('low_stock')) return 'low_stock';
    if (statuses.includes('out_of_stock')) return 'out_of_stock';
    return 'unavailable';
  }

  getVariantAvailableQuantity(variant: ProductVariant): number {
    return Math.max(0, Math.floor(variant.stockQuantity));
  }

  filterVariants(
    variants: ProductVariant[],
    criteria: { ram?: string; storage?: string; color?: string; onlyAvailable?: boolean }
  ): ProductVariant[] {
    return variants.filter((variant) => {
      if (criteria.ram && variant.ram?.toLowerCase() !== criteria.ram.toLowerCase()) {
        return false;
      }
      if (criteria.storage && variant.storage?.toLowerCase() !== criteria.storage.toLowerCase()) {
        return false;
      }
      if (criteria.color && variant.colorName.toLowerCase() !== criteria.color.toLowerCase()) {
        return false;
      }
      if (criteria.onlyAvailable && variant.stockQuantity <= 0) {
        return false;
      }
      return true;
    });
  }

  findVariantBySku(product: Product, sku: string): ProductVariant | null {
    const target = sku.trim().toLowerCase();
    return product.variants.find((v) => v.sku.toLowerCase() === target) ?? null;
  }

  validateMoqAndStock(variant: ProductVariant, requestedQuantity: number): StockValidationResult {
    return validateVariantQuantity(variant, requestedQuantity);
  }

  async getAvailableListings(
    params: CatalogQueryParams,
    isAuthorizedRetailer: boolean
  ): Promise<ProductListingResult> {
    const result = await this.productRepo.listProducts(params);

    if (this.dataProvider === 'demo') {
      return {
        ...result,
        data: result.data.map((product) => redactPricingForGuest(product, false)),
        sourceStatus: 'demo',
        dataProvider: 'demo',
      };
    }

    const sellable = filterSellableProducts(result.data).map((product) =>
      redactPricingForGuest(product, isAuthorizedRetailer)
    );

    return {
      ...result,
      data: sellable,
      sourceStatus: this.dataProvider === 'backend' ? 'configured' : 'unconfigured',
      dataProvider: this.dataProvider,
    };
  }

  async getProductDetail(
    slug: string,
    isAuthorizedRetailer: boolean
  ): Promise<{
    product: Product | null;
    sourceStatus: DataSourceStatus;
    dataProvider: DataProviderMode;
  }> {
    const product = await this.productRepo.getProductBySlug(slug);
    const shouldRedact = this.dataProvider === 'demo' ? false : isAuthorizedRetailer;

    return {
      product: product ? redactPricingForGuest(product, shouldRedact) : null,
      sourceStatus:
        this.dataProvider === 'demo'
          ? 'demo'
          : this.dataProvider === 'backend'
            ? 'configured'
            : 'unconfigured',
      dataProvider: this.dataProvider,
    };
  }
}
