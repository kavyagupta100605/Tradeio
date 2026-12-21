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

/**
 * Dependency-inverted Repository Interfaces for MarketBridge.
 * Services depend on these interfaces—never directly on Axios or a specific DB.
 */

export interface ProductRepository {
  listProducts(params?: CatalogQueryParams): Promise<PaginatedApiResponse<Product>>;
  getProductBySlug(slug: string): Promise<Product | null>;
}

export interface InventoryRepository {
  getInventoryBySku(sku: string): Promise<InventoryRecord | null>;
  validateStock(
    items: Array<{ variantId: string; sku: string; requestedQuantity: number }>
  ): Promise<StockValidationResult[]>;
}

export interface CategoryRepository {
  listCategories(): Promise<Category[]>;
}

export interface BrandRepository {
  listBrands(): Promise<Brand[]>;
}

export interface CartRepository {
  getCart(): Promise<Cart>;
  saveCart(cart: Cart): Promise<Cart>;
}

export interface WishlistRepository {
  getWishlist(): Promise<Wishlist>;
  saveWishlist(wishlist: Wishlist): Promise<Wishlist>;
}
