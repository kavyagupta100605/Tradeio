import type { AxiosInstance } from 'axios';
import { MARKETBRIDGE_API_CONTRACTS } from '@/lib/api/endpoints';
import { isAppError } from '@/lib/errors/app-error';
import type {
  ApiResponse,
  Brand,
  Category,
  CatalogQueryParams,
  InventoryRecord,
  PaginatedApiResponse,
  Product,
  StockValidationResult,
} from '@/types';
import type {
  BrandRepository,
  CategoryRepository,
  InventoryRepository,
  ProductRepository,
} from './interfaces';

/**
 * HTTP API Repository adapters implementing MarketBridge's repository interfaces.
 * Only used when a real backend API base URL is configured via environment variables.
 */
export class ApiProductRepository implements ProductRepository {
  constructor(private readonly http: AxiosInstance) {}

  async listProducts(params: CatalogQueryParams = {}): Promise<PaginatedApiResponse<Product>> {
    const response = await this.http.get<PaginatedApiResponse<Product>>(
      MARKETBRIDGE_API_CONTRACTS.products,
      { params }
    );
    return response.data;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    try {
      const response = await this.http.get<ApiResponse<Product>>(
        MARKETBRIDGE_API_CONTRACTS.productBySlug(slug)
      );
      return response.data.data;
    } catch (error) {
      if (isAppError(error) && error.code === 'NOT_FOUND') {
        return null;
      }
      throw error;
    }
  }
}

export class ApiInventoryRepository implements InventoryRepository {
  constructor(private readonly http: AxiosInstance) {}

  async getInventoryBySku(sku: string): Promise<InventoryRecord | null> {
    try {
      const response = await this.http.get<ApiResponse<InventoryRecord>>(
        MARKETBRIDGE_API_CONTRACTS.inventoryBySku(sku)
      );
      return response.data.data;
    } catch (error) {
      if (isAppError(error) && error.code === 'NOT_FOUND') {
        return null;
      }
      throw error;
    }
  }

  async validateStock(
    items: Array<{ variantId: string; sku: string; requestedQuantity: number }>
  ): Promise<StockValidationResult[]> {
    const response = await this.http.post<ApiResponse<StockValidationResult[]>>(
      MARKETBRIDGE_API_CONTRACTS.inventoryValidate,
      { items }
    );
    return response.data.data;
  }
}

export class ApiCategoryRepository implements CategoryRepository {
  constructor(private readonly http: AxiosInstance) {}

  async listCategories(): Promise<Category[]> {
    const response = await this.http.get<ApiResponse<Category[]>>(
      MARKETBRIDGE_API_CONTRACTS.categories
    );
    return response.data.data;
  }
}

export class ApiBrandRepository implements BrandRepository {
  constructor(private readonly http: AxiosInstance) {}

  async listBrands(): Promise<Brand[]> {
    const response = await this.http.get<ApiResponse<Brand[]>>(MARKETBRIDGE_API_CONTRACTS.brands);
    return response.data.data;
  }
}
