import type { AxiosInstance } from 'axios';
import { createApiClient } from '@/lib/api/client';
import type {
  AvailabilityStatus,
  CatalogQueryParams,
  PaginatedApiResponse,
  Product,
} from '@/types';
import type { ProductRepository } from './interfaces';

/**
 * Approved DummyJSON category mapping (strictly electronics categories only).
 * Unrelated DummyJSON categories (beauty, groceries, furniture, etc.) are excluded.
 */
export const DUMMYJSON_CATEGORY_MAP = {
  smartphones: { slug: 'smartphones', name: 'Smartphones' },
  laptops: { slug: 'laptops', name: 'Laptops' },
  tablets: { slug: 'tablets', name: 'Tablets' },
  'mobile-accessories': { slug: 'accessories', name: 'Accessories' },
} as const;

export type DummyJsonCategoryKey = keyof typeof DUMMYJSON_CATEGORY_MAP;

const ALLOWED_DUMMY_CATEGORIES = Object.keys(DUMMYJSON_CATEGORY_MAP) as DummyJsonCategoryKey[];

export function mapMarketBridgeCategoryToDummy(category?: string): DummyJsonCategoryKey | null {
  if (!category) return null;
  const normalized = category.trim().toLowerCase();
  if (normalized === 'all' || normalized === 'all-devices') return null;
  if (normalized === 'accessories' || normalized === 'mobile-accessories') {
    return 'mobile-accessories';
  }
  if (normalized === 'smartphones' || normalized === 'laptops' || normalized === 'tablets') {
    return normalized;
  }
  return null;
}

export interface DummyJsonProductPayload {
  id: number;
  title: string;
  description?: string;
  category: string;
  brand?: string;
  price?: number;
  discountPercentage?: number;
  rating?: number;
  stock?: number;
  thumbnail?: string;
  images?: string[];
  sku?: string;
}

interface DummyJsonListResponse {
  products: DummyJsonProductPayload[];
  total: number;
  skip: number;
  limit: number;
}

function mapDemoStockStatus(stock?: number): AvailabilityStatus {
  if (typeof stock !== 'number' || Number.isNaN(stock)) return 'unavailable';
  if (stock <= 0) return 'out_of_stock';
  if (stock <= 10) return 'low_stock';
  return 'in_stock';
}

function toSlugPart(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isAllowedDummyCategory(category: string): category is DummyJsonCategoryKey {
  return ALLOWED_DUMMY_CATEGORIES.includes(category.toLowerCase() as DummyJsonCategoryKey);
}

/**
 * Maps a raw DummyJSON product into MarketBridge's Product domain model.
 * - Does NOT invent RAM, storage, colors, variant SKUs, MOQ, or B2B wholesale prices.
 * - Uses explicit `demo-variant-{id}` identifier for the single wrapper variant.
 * - Leaves `variant.price` as `null` so demo prices are NEVER treated as B2B wholesale pricing.
 */
export function mapDummyJsonProductToDomain(raw: DummyJsonProductPayload): Product | null {
  const categoryKey = raw.category?.toLowerCase();
  if (!categoryKey || !isAllowedDummyCategory(categoryKey)) {
    return null;
  }

  const mappedCategory = DUMMYJSON_CATEGORY_MAP[categoryKey];
  const rawBrand = raw.brand?.trim();
  const brandName = rawBrand && rawBrand.length > 0 ? rawBrand : 'Unavailable';
  const brandSlug = brandName === 'Unavailable' ? 'unavailable' : toSlugPart(brandName);
  const demoStock = typeof raw.stock === 'number' && raw.stock >= 0 ? raw.stock : 0;
  const images =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images
      : raw.thumbnail
        ? [raw.thumbnail]
        : [];
  const demoPrice = typeof raw.price === 'number' && Number.isFinite(raw.price) ? raw.price : null;
  const demoDiscountPercent =
    typeof raw.discountPercentage === 'number' &&
      Number.isFinite(raw.discountPercentage) &&
      raw.discountPercentage > 0
      ? Math.round(raw.discountPercentage)
      : null;
  const demoSku = raw.sku?.trim() || null;

  return {
    id: `demo-${raw.id}`,
    slug: `demo-${raw.id}`,
    title: raw.title,
    tagline: mappedCategory.name,
    brandId: `demo-brand-${brandSlug}`,
    brandName,
    categoryId: `demo-cat-${mappedCategory.slug}`,
    categorySlug: mappedCategory.slug,
    badge: null,
    rating: typeof raw.rating === 'number' && Number.isFinite(raw.rating) ? raw.rating : 0,
    reviewCount: 0,
    overview: raw.description?.trim() || undefined,
    thumbnail: raw.thumbnail || images[0],
    images,
    isDemo: true,
    demoPrice,
    demoCurrency: 'USD',
    demoDiscountPercent,
    demoSku,
    specs: [],
    variants: [
      {
        id: `demo-variant-${raw.id}`,
        productId: `demo-${raw.id}`,
        sku: demoSku ?? `DEMO-UNAVAILABLE-${raw.id}`,
        ram: undefined,
        storage: undefined,
        colorName: 'Unavailable',
        colorHex: '',
        images,
        price: null,
        moq: 1,
        stockQuantity: demoStock,
        availabilityStatus: mapDemoStockStatus(raw.stock),
        isDemo: true,
      },
    ],
    relatedProductIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export function extractNumericDemoId(slugOrId: string): number | null {
  const cleaned = slugOrId.startsWith('demo-') ? slugOrId.slice(5) : slugOrId;
  if (!/^\d+$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function applyDemoFiltersAndSort(
  products: Product[],
  params: CatalogQueryParams
): Product[] {
  let result = [...products];

  if (params.q) {
    const q = params.q.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        (p.demoSku?.toLowerCase().includes(q) ?? false)
    );
  }

  if (params.category && params.category !== 'all' && params.category !== 'all-devices') {
    const mapped = mapMarketBridgeCategoryToDummy(params.category);
    if (mapped) {
      const targetSlug = DUMMYJSON_CATEGORY_MAP[mapped].slug;
      result = result.filter((p) => p.categorySlug === targetSlug);
    } else {
      return [];
    }
  }

  if (params.brand) {
    const brandQuery = params.brand.trim().toLowerCase();
    result = result.filter((p) => p.brandName.toLowerCase() === brandQuery);
  }

  if (typeof params.priceMin === 'number') {
    result = result.filter((p) => (p.demoPrice ?? -1) >= (params.priceMin as number));
  }

  if (typeof params.priceMax === 'number') {
    result = result.filter((p) => (p.demoPrice ?? Number.MAX_SAFE_INTEGER) <= (params.priceMax as number));
  }

  if (typeof params.rating === 'number' && params.rating > 0) {
    result = result.filter((p) => p.rating >= (params.rating as number));
  }

  if (params.availability && params.availability !== 'all') {
    result = result.filter(
      (p) => p.variants[0]?.availabilityStatus === params.availability
    );
  }

  switch (params.sort) {
    case 'price_asc':
      result.sort((a, b) => (a.demoPrice ?? Number.MAX_SAFE_INTEGER) - (b.demoPrice ?? Number.MAX_SAFE_INTEGER));
      break;
    case 'price_desc':
      result.sort((a, b) => (b.demoPrice ?? -1) - (a.demoPrice ?? -1));
      break;
    case 'rating_desc':
      result.sort((a, b) => b.rating - a.rating);
      break;
    case 'title_asc':
      result.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'title_desc':
      result.sort((a, b) => b.title.localeCompare(a.title));
      break;
    default:
      break;
  }

  return result;
}

/**
 * Temporary DemoProductRepository backed by DummyJSON (https://dummyjson.com).
 *
 * SECURITY & ISOLATION:
 * - Only activated when MARKETBRIDGE_DATA_PROVIDER=demo (rejected in production).
 * - Never used as a silent fallback when real backend mode fails.
 * - Keeps real B2B wholesale prices (`variant.price`) null.
 */
export class DemoProductRepository implements ProductRepository {
  private readonly http: AxiosInstance;

  constructor(http?: AxiosInstance) {
    this.http =
      http ??
      createApiClient({
        baseURL: 'https://dummyjson.com',
        timeoutMs: 10000,
      });
  }

  private async fetchCategory(categoryKey: DummyJsonCategoryKey): Promise<Product[]> {
    const response = await this.http.get<DummyJsonListResponse>(
      `/products/category/${encodeURIComponent(categoryKey)}`,
      { params: { limit: 100, skip: 0 } }
    );
    return (response.data.products ?? [])
      .map(mapDummyJsonProductToDomain)
      .filter((p): p is Product => p !== null);
  }

  async listProducts(params: CatalogQueryParams = {}): Promise<PaginatedApiResponse<Product>> {
    const page = params.page && params.page >= 1 ? params.page : 1;
    const pageSize = params.pageSize && params.pageSize >= 1 ? params.pageSize : 12;
    const skip = (page - 1) * pageSize;

    let pool: Product[];

    if (params.q && params.q.trim().length > 0) {
      const response = await this.http.get<DummyJsonListResponse>('/products/search', {
        params: { q: params.q.trim(), limit: 100, skip: 0 },
      });
      pool = (response.data.products ?? [])
        .map(mapDummyJsonProductToDomain)
        .filter((p): p is Product => p !== null);
    } else if (params.category && params.category !== 'all' && params.category !== 'all-devices') {
      const dummyCat = mapMarketBridgeCategoryToDummy(params.category);
      pool = dummyCat ? await this.fetchCategory(dummyCat) : [];
    } else {
      const batches = await Promise.all(ALLOWED_DUMMY_CATEGORIES.map((cat) => this.fetchCategory(cat)));
      pool = batches.flat();
    }

    const filtered = applyDemoFiltersAndSort(pool, params);
    const totalItems = filtered.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
    const pagedData = filtered.slice(skip, skip + pageSize);

    return {
      data: pagedData,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async listAvailableBrands(category?: string): Promise<string[]> {
    const dummyCat = mapMarketBridgeCategoryToDummy(category);
    const pool = dummyCat
      ? await this.fetchCategory(dummyCat)
      : (await Promise.all(ALLOWED_DUMMY_CATEGORIES.map((cat) => this.fetchCategory(cat)))).flat();

    const brands = new Set<string>();
    for (const product of pool) {
      if (product.brandName && product.brandName !== 'Unavailable') {
        brands.add(product.brandName);
      }
    }
    return Array.from(brands).sort((a, b) => a.localeCompare(b));
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    const numericId = extractNumericDemoId(slug);
    if (!numericId) return null;

    const response = await this.http.get<DummyJsonProductPayload>(`/products/${numericId}`);
    return mapDummyJsonProductToDomain(response.data);
  }
}
