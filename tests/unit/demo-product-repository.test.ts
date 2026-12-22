import type { AxiosInstance } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { resolveDataProviderMode } from '@/lib/env';
import {
  DemoProductRepository,
  applyDemoFiltersAndSort,
  mapDummyJsonProductToDomain,
  mapMarketBridgeCategoryToDummy,
  type DummyJsonProductPayload,
} from '@/server/repositories/demo-product.repository';
import { ProductService } from '@/server/services/product.service';

const SAMPLE_DUMMY_PRODUCTS: DummyJsonProductPayload[] = [
  {
    id: 1,
    title: 'Sample Phone Alpha',
    description: 'Smartphone description',
    category: 'smartphones',
    brand: 'Acme',
    price: 499.99,
    rating: 4.5,
    stock: 25,
    thumbnail: 'https://cdn.dummyjson.com/1/thumb.jpg',
    images: ['https://cdn.dummyjson.com/1/1.jpg'],
    sku: 'DMY-PHN-001',
  },
  {
    id: 2,
    title: 'Sample Laptop Beta',
    description: 'Laptop description',
    category: 'laptops',
    brand: 'Zenith',
    price: 1299.0,
    rating: 4.8,
    stock: 5,
    thumbnail: 'https://cdn.dummyjson.com/2/thumb.jpg',
    images: ['https://cdn.dummyjson.com/2/1.jpg'],
  },
  {
    id: 3,
    title: 'Sample Charger Gamma',
    description: 'Accessory without brand',
    category: 'mobile-accessories',
    price: 29.5,
    rating: 3.9,
    stock: 0,
    thumbnail: 'https://cdn.dummyjson.com/3/thumb.jpg',
  },
  {
    id: 4,
    title: 'Unrelated Grocery Item',
    category: 'groceries',
    price: 5.0,
    rating: 4.0,
    stock: 100,
  },
];

function createMockAxios(getImpl: ReturnType<typeof vi.fn>): AxiosInstance {
  return { get: getImpl } as unknown as AxiosInstance;
}

describe('DummyJSON mapping & category rules', () => {
  it('maps allowed categories and rejects unrelated categories', () => {
    expect(mapMarketBridgeCategoryToDummy('smartphones')).toBe('smartphones');
    expect(mapMarketBridgeCategoryToDummy('laptops')).toBe('laptops');
    expect(mapMarketBridgeCategoryToDummy('tablets')).toBe('tablets');
    expect(mapMarketBridgeCategoryToDummy('accessories')).toBe('mobile-accessories');
    expect(mapMarketBridgeCategoryToDummy('groceries')).toBeNull();

    expect(mapDummyJsonProductToDomain(SAMPLE_DUMMY_PRODUCTS[3]!)).toBeNull();
  });

  it('maps DummyJSON product without inventing RAM, storage, colors, or B2B wholesale price', () => {
    const mapped = mapDummyJsonProductToDomain(SAMPLE_DUMMY_PRODUCTS[2]!);
    expect(mapped).not.toBeNull();
    expect(mapped?.id).toBe('demo-3');
    expect(mapped?.categorySlug).toBe('accessories');
    expect(mapped?.brandName).toBe('Unavailable');
    expect(mapped?.demoPrice).toBe(29.5);
    expect(mapped?.isDemo).toBe(true);

    const variant = mapped?.variants[0];
    expect(variant?.id).toBe('demo-variant-3');
    expect(variant?.isDemo).toBe(true);
    expect(variant?.ram).toBeUndefined();
    expect(variant?.storage).toBeUndefined();
    expect(variant?.colorName).toBe('Unavailable');
    expect(variant?.price).toBeNull();
    expect(variant?.availabilityStatus).toBe('out_of_stock');
  });
});

describe('DemoProductRepository', () => {
  it('supports search via /products/search?q= and excludes unrelated categories', async () => {
    const getMock = vi.fn().mockResolvedValue({
      data: { products: SAMPLE_DUMMY_PRODUCTS, total: 4, skip: 0, limit: 100 },
    });
    const repo = new DemoProductRepository(createMockAxios(getMock));

    const result = await repo.listProducts({ q: 'Sample', page: 1, pageSize: 12 });
    expect(getMock).toHaveBeenCalledWith('/products/search', {
      params: { q: 'Sample', limit: 100, skip: 0 },
    });
    // Grocery item excluded
    expect(result.data).toHaveLength(3);
  });

  it('supports pagination accurately', async () => {
    const getMock = vi.fn().mockResolvedValue({
      data: { products: SAMPLE_DUMMY_PRODUCTS.slice(0, 3), total: 3, skip: 0, limit: 100 },
    });
    const repo = new DemoProductRepository(createMockAxios(getMock));

    const page1 = await repo.listProducts({ category: 'smartphones', page: 1, pageSize: 2 });
    const page2 = await repo.listProducts({ category: 'smartphones', page: 2, pageSize: 2 });

    expect(page1.pagination).toMatchObject({ page: 1, pageSize: 2, totalItems: 1, totalPages: 1 });
    expect(page2.data).toHaveLength(0);
  });

  it('sorts by price, rating, and title', () => {
    const domainProducts = SAMPLE_DUMMY_PRODUCTS.map(mapDummyJsonProductToDomain).filter(
      (p): p is NonNullable<typeof p> => p !== null
    );

    const byPriceAsc = applyDemoFiltersAndSort(domainProducts, { sort: 'price_asc' });
    expect(byPriceAsc.map((p) => p.id)).toEqual(['demo-3', 'demo-1', 'demo-2']);

    const byPriceDesc = applyDemoFiltersAndSort(domainProducts, { sort: 'price_desc' });
    expect(byPriceDesc.map((p) => p.id)).toEqual(['demo-2', 'demo-1', 'demo-3']);

    const byRating = applyDemoFiltersAndSort(domainProducts, { sort: 'rating_desc' });
    expect(byRating[0]?.id).toBe('demo-2');

    const byTitleAsc = applyDemoFiltersAndSort(domainProducts, { sort: 'title_asc' });
    expect(byTitleAsc[0]?.title).toBe('Sample Charger Gamma');

    const byTitleDesc = applyDemoFiltersAndSort(domainProducts, { sort: 'title_desc' });
    expect(byTitleDesc[0]?.title).toBe('Sample Phone Alpha');
  });

  it('returns empty results when filters match nothing', async () => {
    const getMock = vi.fn().mockResolvedValue({
      data: { products: [], total: 0, skip: 0, limit: 100 },
    });
    const repo = new DemoProductRepository(createMockAxios(getMock));

    const result = await repo.listProducts({ q: 'nonexistent-xyz' });
    expect(result.data).toHaveLength(0);
    expect(result.pagination.totalItems).toBe(0);
    expect(result.pagination.totalPages).toBe(0);
  });

  it('propagates API failures without silently returning fake data', async () => {
    const getMock = vi.fn().mockRejectedValue(new Error('Network down'));
    const repo = new DemoProductRepository(createMockAxios(getMock));

    await expect(repo.listProducts({ category: 'smartphones' })).rejects.toThrow('Network down');
  });
});

describe('Demo vs. production provider separation', () => {
  it('rejects MARKETBRIDGE_DATA_PROVIDER=demo in production', () => {
    expect(() => resolveDataProviderMode('demo', 'production')).toThrow(/forbidden in production/i);
  });

  it('allows demo mode in development and defaults to unconfigured when unset', () => {
    expect(resolveDataProviderMode('demo', 'development')).toBe('demo');
    expect(resolveDataProviderMode('', 'development')).toBe('unconfigured');
    expect(resolveDataProviderMode('backend', 'production')).toBe('backend');
  });

  it('tags ProductService responses with active dataProvider and redacts wholesale price', async () => {
    const getMock = vi.fn().mockResolvedValue({
      data: { products: [SAMPLE_DUMMY_PRODUCTS[0]], total: 1, skip: 0, limit: 100 },
    });
    const repo = new DemoProductRepository(createMockAxios(getMock));
    const service = new ProductService(repo, 'demo');

    const result = await service.getAvailableListings({ category: 'smartphones' }, true);
    expect(result.dataProvider).toBe('demo');
    expect(result.sourceStatus).toBe('demo');
    expect(result.data[0]?.variants[0]?.price).toBeNull();
  });
});
