import { describe, expect, it } from 'vitest';
import {
  filterSellableProducts,
  isVariantPurchasable,
  redactPricingForGuest,
  validateVariantQuantity,
} from '@/server/services/inventory.service';
import type { Product, ProductVariant } from '@/types';

const makeVariant = (overrides: Partial<ProductVariant> = {}): ProductVariant => ({
  id: 'var-1',
  productId: 'prod-1',
  sku: 'MB-TEST-SKU-001',
  ram: '8 GB',
  storage: '128 GB',
  colorName: 'Slate',
  colorHex: '#334155',
  images: [],
  price: {
    currency: 'INR',
    wholesalePrice: 20000,
    mrp: 25000,
    discountPercent: 20,
    taxInclusive: true,
  },
  moq: 2,
  stockQuantity: 10,
  availabilityStatus: 'in_stock',
  ...overrides,
});

const makeProduct = (variants: ProductVariant[]): Product => ({
  id: 'prod-1',
  slug: 'test-device',
  title: 'Test Device',
  brandId: 'brand-1',
  brandName: 'TestBrand',
  categoryId: 'cat-1',
  categorySlug: 'smartphones',
  badge: null,
  rating: 0,
  reviewCount: 0,
  specs: [],
  variants,
  relatedProductIds: [],
  updatedAt: '2026-12-21T00:00:00.000Z',
});

describe('inventory.service', () => {
  it('treats in-stock variant with positive stock as purchasable', () => {
    expect(isVariantPurchasable(makeVariant())).toBe(true);
  });

  it('treats out-of-stock or zero-stock variant as not purchasable', () => {
    expect(isVariantPurchasable(makeVariant({ stockQuantity: 0 }))).toBe(false);
    expect(isVariantPurchasable(makeVariant({ availabilityStatus: 'out_of_stock' }))).toBe(false);
  });

  it('filters out products with zero sellable variants', () => {
    const sellable = makeProduct([makeVariant()]);
    const outOfStock = {
      ...makeProduct([makeVariant({ stockQuantity: 0, availabilityStatus: 'out_of_stock' })]),
      id: 'prod-2',
    };
    expect(filterSellableProducts([sellable, outOfStock])).toHaveLength(1);
  });

  it('enforces MOQ and available stock validation', () => {
    const variant = makeVariant({ moq: 3, stockQuantity: 5 });
    expect(validateVariantQuantity(variant, 2)).toMatchObject({
      isValid: false,
      reason: 'below_moq',
    });
    expect(validateVariantQuantity(variant, 6)).toMatchObject({
      isValid: false,
      reason: 'insufficient_stock',
    });
    expect(validateVariantQuantity(variant, 4)).toMatchObject({ isValid: true });
  });

  it('redacts wholesale pricing and strips extra price/cost fields for guests', () => {
    const product = {
      ...makeProduct([
        {
          ...makeVariant(),
          ...({ costPrice: 12000, supplierPrice: 11000, demoWholesalePrice: 19999 } as Record<
            string,
            unknown
          >),
        } as ProductVariant,
      ]),
      ...({ costPrice: 12000, internalMargin: 35 } as Record<string, unknown>),
    } as Product;

    const guestProduct = redactPricingForGuest(product, false) as Product & Record<string, unknown>;
    const guestVariant = guestProduct.variants[0] as ProductVariant & Record<string, unknown>;
    const retailerProduct = redactPricingForGuest(product, true);

    expect(guestVariant.price).toBeNull();
    expect(guestVariant.costPrice).toBeUndefined();
    expect(guestVariant.supplierPrice).toBeUndefined();
    expect(guestVariant.demoWholesalePrice).toBeUndefined();
    expect(guestProduct.costPrice).toBeUndefined();
    expect(guestProduct.internalMargin).toBeUndefined();
    expect(retailerProduct.variants[0]?.price?.wholesalePrice).toBe(20000);
  });
});
