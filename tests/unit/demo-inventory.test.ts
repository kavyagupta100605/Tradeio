import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { resolveDataProviderMode } from '@/lib/env';
import {
  DEMO_PHONE_PRODUCTS,
  MarketBridgeDemoInventoryRepository,
  deriveAvailabilityStatus,
} from '@/modules/demo-inventory';
import { ProductService } from '@/server/services/product.service';

describe('MarketBridge 15-phone demo inventory dataset', () => {
  const repo = new MarketBridgeDemoInventoryRepository();
  const service = new ProductService(repo, 'demo');

  it('loads all 15 distinct mobile phone products across all 11 required brands', async () => {
    const res = await repo.listProducts({ page: 1, pageSize: 50 });
    expect(res.data).toHaveLength(15);
    expect(res.pagination.totalItems).toBe(15);

    const brands = new Set(res.data.map((p) => p.brandName));
    const requiredBrands = [
      'Apple',
      'Samsung',
      'OnePlus',
      'Google Pixel',
      'Xiaomi',
      'Redmi',
      'Vivo',
      'Oppo',
      'Motorola',
      'Nothing',
      'Realme',
    ];
    for (const brand of requiredBrands) {
      expect(brands.has(brand)).toBe(true);
    }
  });

  it('enforces unique SKUs across every single variant', () => {
    const skus = DEMO_PHONE_PRODUCTS.flatMap((p) => p.variants.map((v) => v.sku));
    expect(skus.length).toBeGreaterThanOrEqual(30);
    expect(new Set(skus).size).toBe(skus.length);
  });

  it('maintains independent variant stock, positive MOQ, and valid image files on disk', () => {
    for (const product of DEMO_PHONE_PRODUCTS) {
      expect(product.variants.length).toBeGreaterThanOrEqual(2);
      expect(product.variants.length).toBeLessThanOrEqual(4);

      for (const variant of product.variants) {
        expect(Number.isInteger(variant.stockQuantity)).toBe(true);
        expect(variant.stockQuantity).toBeGreaterThanOrEqual(0);
        expect(variant.moq).toBeGreaterThan(0);
        expect(variant.availabilityStatus).toBe(deriveAvailabilityStatus(variant.stockQuantity));
        // Real B2B wholesale price stays null in demo mode
        expect(variant.price).toBeNull();
        expect(typeof variant.demoWholesalePrice).toBe('number');
      }

      const imagePath = product.productImages?.[0]?.url;
      expect(imagePath).toBeTruthy();
      const absPath = path.join(process.cwd(), 'public', imagePath!.replace(/^\//, ''));
      expect(fs.existsSync(absPath)).toBe(true);
    }
  });

  it('supports search by model, brand, and SKU', async () => {
    const byModel = await repo.listProducts({ q: 'Pixel 9' });
    expect(byModel.data.some((p) => p.slug === 'google-pixel-9-pro')).toBe(true);

    const byBrand = await repo.listProducts({ q: 'Nothing' });
    expect(byBrand.data).toHaveLength(1);

    const bySku = await repo.listProducts({ q: 'MB-SAM-S24U-512-TB' });
    expect(bySku.data).toHaveLength(1);
    expect(bySku.data[0]?.slug).toBe('samsung-galaxy-s24-ultra');
  });

  it('supports brand, category, RAM, storage, and color filters', async () => {
    const samsung = await repo.listProducts({ brand: 'Samsung' });
    expect(samsung.data).toHaveLength(2);

    const smartphones = await repo.listProducts({ category: 'smartphones', pageSize: 20 });
    expect(smartphones.data).toHaveLength(15);
    expect(smartphones.pagination.totalItems).toBe(15);

    const ram16 = await repo.listProducts({ ram: '16 GB' });
    expect(ram16.data.length).toBeGreaterThanOrEqual(3);

    const storage512 = await repo.listProducts({ storage: '512 GB' });
    expect(storage512.data.length).toBeGreaterThanOrEqual(4);

    const bayColor = await repo.listProducts({ color: 'Bay' });
    expect(bayColor.data.map((p) => p.slug)).toEqual(['google-pixel-8a']);
  });

  it('supports pagination and sorting', async () => {
    const page1 = await repo.listProducts({ page: 1, pageSize: 5, sort: 'price_asc' });
    const page2 = await repo.listProducts({ page: 2, pageSize: 5, sort: 'price_asc' });
    expect(page1.data).toHaveLength(5);
    expect(page2.data).toHaveLength(5);
    expect(page1.pagination.totalPages).toBe(3);

    const cheapest = page1.data[0]!;
    const mostExpensive = (await repo.listProducts({ page: 1, pageSize: 1, sort: 'price_desc' })).data[0]!;
    expect((cheapest.demoPrice ?? 0) < (mostExpensive.demoPrice ?? 0)).toBe(true);
  });

  it('handles zero-stock variants and MOQ validation via ProductService', async () => {
    const ip16p = await repo.getProductBySlug('apple-iphone-16-pro');
    expect(ip16p).not.toBeNull();

    const zeroStock = service.findVariantBySku(ip16p!, 'MB-APL-IP16P-512-NT');
    expect(zeroStock).not.toBeNull();
    expect(zeroStock!.stockQuantity).toBe(0);
    expect(service.calculateVariantAvailability(zeroStock!)).toBe('out_of_stock');
    expect(service.validateMoqAndStock(zeroStock!, 2)).toMatchObject({
      isValid: false,
      reason: 'out_of_stock',
    });

    const inStock = service.findVariantBySku(ip16p!, 'MB-APL-IP16P-128-DT')!;
    expect(service.validateMoqAndStock(inStock, 1)).toMatchObject({
      isValid: false,
      reason: 'below_moq',
    });
    expect(service.validateMoqAndStock(inStock, 2)).toMatchObject({ isValid: true });
  });

  it('keeps unavailable specifications explicitly null rather than fabricated', async () => {
    const iphone16 = await repo.getProductBySlug('apple-iphone-16-pro');
    expect(iphone16?.detailedSpecs?.batteryCapacity).toBeNull();

    const pixel9 = await repo.getProductBySlug('google-pixel-9-pro');
    expect(pixel9?.detailedSpecs?.gpu).toBeNull();
  });

  it('returns null for missing products and rejects demo provider in production', async () => {
    expect(await repo.getProductBySlug('non-existent-phone')).toBeNull();
    expect(() => resolveDataProviderMode('demo', 'production')).toThrow(/forbidden in production/i);
  });
});
