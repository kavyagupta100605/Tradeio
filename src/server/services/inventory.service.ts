import type { Product, ProductVariant, StockValidationResult } from '@/types';

/**
 * Pure business logic for MarketBridge inventory rules.
 * Kept strictly in the Service layer—never inside React components.
 */

export function isVariantPurchasable(variant: ProductVariant): boolean {
  return (
    variant.stockQuantity > 0 &&
    (variant.availabilityStatus === 'in_stock' || variant.availabilityStatus === 'low_stock')
  );
}

/**
 * Filters out products that have zero sellable variants.
 * Rule: Only products with sellable inventory should appear in available listings.
 */
export function filterSellableProducts(products: Product[]): Product[] {
  return products.filter((product) => product.variants.some(isVariantPurchasable));
}

/**
 * Validates a requested purchase quantity against real backend stock and MOQ.
 */
export function validateVariantQuantity(
  variant: ProductVariant,
  requestedQuantity: number
): StockValidationResult {
  if (!isVariantPurchasable(variant)) {
    return {
      variantId: variant.id,
      sku: variant.sku,
      requestedQuantity,
      availableQuantity: variant.stockQuantity,
      moq: variant.moq,
      isValid: false,
      reason: 'out_of_stock',
    };
  }

  if (requestedQuantity < variant.moq) {
    return {
      variantId: variant.id,
      sku: variant.sku,
      requestedQuantity,
      availableQuantity: variant.stockQuantity,
      moq: variant.moq,
      isValid: false,
      reason: 'below_moq',
    };
  }

  if (requestedQuantity > variant.stockQuantity) {
    return {
      variantId: variant.id,
      sku: variant.sku,
      requestedQuantity,
      availableQuantity: variant.stockQuantity,
      moq: variant.moq,
      isValid: false,
      reason: 'insufficient_stock',
    };
  }

  return {
    variantId: variant.id,
    sku: variant.sku,
    requestedQuantity,
    availableQuantity: variant.stockQuantity,
    moq: variant.moq,
    isValid: true,
  };
}

/**
 * Strips restricted wholesale pricing from a product before returning to guest users.
 * Enforces: Guest users must not receive restricted retailer pricing.
 */
export function redactPricingForGuest(product: Product, isAuthorizedRetailer: boolean): Product {
  if (isAuthorizedRetailer) {
    return product;
  }
  return {
    ...product,
    variants: product.variants.map((variant) => ({
      ...variant,
      price: null,
    })),
  };
}
