import type {
  Brand,
  CatalogQueryParams,
  Category,
  PaginatedApiResponse,
  Product,
  ProductVariant,
} from '@/types';
import type {
  BrandRepository,
  CategoryRepository,
  ProductRepository,
} from '@/server/repositories/interfaces';
import { DEMO_PHONE_PRODUCTS } from '../data/phones';

export interface CatalogFacets {
  brands: string[];
  categories: Array<{ slug: string; name: string }>;
  ramOptions: string[];
  storageOptions: string[];
  colors: string[];
}

export function getProductMinDemoPrice(product: Product): number {
  const variantPrices = product.variants
    .map((v) => v.demoWholesalePrice)
    .filter((p): p is number => typeof p === 'number' && Number.isFinite(p));
  if (variantPrices.length > 0) {
    return Math.min(...variantPrices);
  }
  return product.demoPrice ?? Number.MAX_SAFE_INTEGER;
}

export function getProductAvailabilityStatus(product: Product): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (product.variants.some((v) => v.availabilityStatus === 'in_stock')) {
    return 'in_stock';
  }
  if (product.variants.some((v) => v.availabilityStatus === 'low_stock')) {
    return 'low_stock';
  }
  return 'out_of_stock';
}

export function filterDemoInventory(
  products: Product[],
  params: CatalogQueryParams
): Product[] {
  let result = [...products];

  if (params.q && params.q.trim().length > 0) {
    const q = params.q.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        (p.modelNumber?.toLowerCase().includes(q) ?? false) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q))
    );
  }

  if (params.category && params.category !== 'all' && params.category !== 'all-devices') {
    const cat = params.category.trim().toLowerCase();
    result = result.filter((p) => p.categorySlug.toLowerCase() === cat);
  }

  if (params.brand) {
    const brand = params.brand.trim().toLowerCase();
    result = result.filter((p) => p.brandName.toLowerCase() === brand);
  }

  if (params.ram) {
    const ram = params.ram.trim().toLowerCase();
    result = result.filter((p) => p.variants.some((v) => v.ram?.toLowerCase() === ram));
  }

  if (params.storage) {
    const storage = params.storage.trim().toLowerCase();
    result = result.filter((p) => p.variants.some((v) => v.storage?.toLowerCase() === storage));
  }

  if (params.color) {
    const color = params.color.trim().toLowerCase();
    result = result.filter((p) => vMatchesColor(p.variants, color));
  }

  if (typeof params.priceMin === 'number') {
    result = result.filter((p) => getProductMinDemoPrice(p) >= (params.priceMin as number));
  }

  if (typeof params.priceMax === 'number') {
    result = result.filter((p) => getProductMinDemoPrice(p) <= (params.priceMax as number));
  }

  if (typeof params.rating === 'number' && params.rating > 0) {
    result = result.filter((p) => p.rating >= (params.rating as number));
  }

  if (params.availability && params.availability !== 'all') {
    result = result.filter((p) =>
      p.variants.some((v) => v.availabilityStatus === params.availability)
    );
  }

  switch (params.sort) {
    case 'price_asc':
      result.sort((a, b) => getProductMinDemoPrice(a) - getProductMinDemoPrice(b));
      break;
    case 'price_desc':
      result.sort((a, b) => getProductMinDemoPrice(b) - getProductMinDemoPrice(a));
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

function vMatchesColor(variants: ProductVariant[], colorLower: string): boolean {
  return variants.some((v) => v.colorName.toLowerCase() === colorLower);
}

export function extractDemoFacets(products: Product[]): CatalogFacets {
  const brands = new Set<string>();
  const categoriesMap = new Map<string, string>();
  const ramOptions = new Set<string>();
  const storageOptions = new Set<string>();
  const colors = new Set<string>();

  for (const product of products) {
    brands.add(product.brandName);
    categoriesMap.set(product.categorySlug, 'Smartphones');
    for (const variant of product.variants) {
      if (variant.ram) ramOptions.add(variant.ram);
      if (variant.storage) storageOptions.add(variant.storage);
      if (variant.colorName && variant.colorName !== 'Unavailable') {
        colors.add(variant.colorName);
      }
    }
  }

  const sortSize = (a: string, b: string) => parseInt(a, 10) - parseInt(b, 10);

  return {
    brands: Array.from(brands).sort((a, b) => a.localeCompare(b)),
    categories: Array.from(categoriesMap.entries()).map(([slug, name]) => ({ slug, name })),
    ramOptions: Array.from(ramOptions).sort(sortSize),
    storageOptions: Array.from(storageOptions).sort(sortSize),
    colors: Array.from(colors).sort((a, b) => a.localeCompare(b)),
  };
}

/**
 * Dedicated MarketBridge B2B Demo Inventory Repository (15 mobile phones).
 *
 * SECURITY:
 * - Strictly isolated behind MARKETBRIDGE_DATA_PROVIDER=demo.
 * - Production rejects demo mode via resolveDataProviderMode().
 * - Never used as a silent fallback when real backend fails.
 */
export class MarketBridgeDemoInventoryRepository
  implements ProductRepository, BrandRepository, CategoryRepository
{
  private readonly dataset: Product[];

  constructor(dataset: Product[] = DEMO_PHONE_PRODUCTS) {
    this.dataset = dataset;
  }

  async listProducts(params: CatalogQueryParams = {}): Promise<PaginatedApiResponse<Product>> {
    const page = params.page && params.page >= 1 ? params.page : 1;
    const pageSize = params.pageSize && params.pageSize >= 1 ? params.pageSize : 12;
    const skip = (page - 1) * pageSize;

    const filtered = filterDemoInventory(this.dataset, params);
    const totalItems = filtered.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);

    return {
      data: filtered.slice(skip, skip + pageSize),
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    const normalized = slug.trim().toLowerCase();
    return (
      this.dataset.find(
        (p) => p.slug.toLowerCase() === normalized || p.id.toLowerCase() === normalized
      ) ?? null
    );
  }

  async listVariantsBySlug(slug: string): Promise<ProductVariant[] | null> {
    const product = await this.getProductBySlug(slug);
    return product ? product.variants : null;
  }

  async findVariantBySku(sku: string): Promise<{ product: Product; variant: ProductVariant } | null> {
    const target = sku.trim().toLowerCase();
    for (const product of this.dataset) {
      const variant = product.variants.find((v) => v.sku.toLowerCase() === target);
      if (variant) {
        return { product, variant };
      }
    }
    return null;
  }

  async listBrands(): Promise<Brand[]> {
    const map = new Map<string, Brand>();
    for (const p of this.dataset) {
      if (!map.has(p.brandId)) {
        map.set(p.brandId, {
          id: p.brandId,
          slug: p.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          name: p.brandName,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async listCategories(): Promise<Category[]> {
    return [
      {
        id: 'cat-smartphones',
        slug: 'smartphones',
        name: 'Smartphones',
        description: 'Demo B2B mobile phone inventory across 11 brands.',
      },
    ];
  }

  getFacets(): CatalogFacets {
    return extractDemoFacets(this.dataset);
  }
}
