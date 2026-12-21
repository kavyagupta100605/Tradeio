import type {
  Brand,
  Cart,
  Category,
  CatalogQueryParams,
  InventoryRecord,
  PaginatedApiResponse,
  Product,
  StockValidationResult,
  Wishlist,
} from '@/types';
import type {
  BrandRepository,
  CartRepository,
  CategoryRepository,
  InventoryRepository,
  ProductRepository,
  WishlistRepository,
} from './interfaces';

function emptyPagination(page = 1, pageSize = 12) {
  return {
    page,
    pageSize,
    totalItems: 0,
    totalPages: 0,
  };
}

/**
 * Explicitly named DEVELOPMENT-ONLY unconfigured repository adapters.
 *
 * Used strictly when no external backend API URL (API_SERVER_URL / NEXT_PUBLIC_API_BASE_URL)
 * is configured. They ALWAYS return empty inventory—never fake products or invented stock.
 */
export class UnconfiguredDevProductRepository implements ProductRepository {
  async listProducts(params: CatalogQueryParams = {}): Promise<PaginatedApiResponse<Product>> {
    return {
      data: [],
      pagination: emptyPagination(params.page ?? 1, params.pageSize ?? 12),
      timestamp: new Date().toISOString(),
    };
  }

  async getProductBySlug(): Promise<Product | null> {
    return null;
  }
}

export class UnconfiguredDevInventoryRepository implements InventoryRepository {
  async getInventoryBySku(): Promise<InventoryRecord | null> {
    return null;
  }

  async validateStock(
    items: Array<{ variantId: string; sku: string; requestedQuantity: number }>
  ): Promise<StockValidationResult[]> {
    return items.map((item) => ({
      variantId: item.variantId,
      sku: item.sku,
      requestedQuantity: item.requestedQuantity,
      availableQuantity: 0,
      moq: 1,
      isValid: false,
      reason: 'variant_not_found',
    }));
  }
}

export class UnconfiguredDevCategoryRepository implements CategoryRepository {
  async listCategories(): Promise<Category[]> {
    return [];
  }
}

export class UnconfiguredDevBrandRepository implements BrandRepository {
  async listBrands(): Promise<Brand[]> {
    return [];
  }
}

export class UnconfiguredDevCartRepository implements CartRepository {
  async getCart(): Promise<Cart> {
    return { items: [], updatedAt: new Date().toISOString() };
  }

  async saveCart(cart: Cart): Promise<Cart> {
    return cart;
  }
}

export class UnconfiguredDevWishlistRepository implements WishlistRepository {
  async getWishlist(): Promise<Wishlist> {
    return { items: [], updatedAt: new Date().toISOString() };
  }

  async saveWishlist(wishlist: Wishlist): Promise<Wishlist> {
    return wishlist;
  }
}
