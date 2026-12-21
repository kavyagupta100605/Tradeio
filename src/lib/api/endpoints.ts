/**
 * Planned MarketBridge API endpoint CONTRACT paths.
 *
 * IMPORTANT:
 * - These are abstract MarketBridge contract paths for a future backend API.
 * - They are NOT real Trad.io endpoints and are NOT assumed to be live yet.
 * - When NEXT_PUBLIC_API_BASE_URL / API_SERVER_URL is empty, repositories run
 *   in their unconfigured development state and return empty inventory.
 */
export const MARKETBRIDGE_API_CONTRACTS = {
  products: '/v1/products',
  productBySlug: (slug: string) => `/v1/products/${encodeURIComponent(slug)}`,
  categories: '/v1/categories',
  brands: '/v1/brands',
  inventoryBySku: (sku: string) => `/v1/inventory/${encodeURIComponent(sku)}`,
  inventoryValidate: '/v1/inventory/validate',
  cart: '/v1/cart',
  wishlist: '/v1/wishlist',
  health: '/api/health',
} as const;
