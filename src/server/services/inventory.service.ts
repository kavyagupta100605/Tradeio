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

function sanitizeVariant(
  variant: ProductVariant,
  isAuthorizedRetailer: boolean,
  isDemoProduct: boolean
): ProductVariant {
  // Explicit allowlist — prevents unknown fields (e.g. costPrice, supplierPrice)
  // from ever leaking to browsers or guests.
  const base: ProductVariant = {
    id: variant.id,
    productId: variant.productId,
    sku: variant.sku,
    ram: variant.ram,
    storage: variant.storage,
    colorName: variant.colorName,
    colorHex: variant.colorHex,
    images: variant.images,
    price: isAuthorizedRetailer ? variant.price : null,
    moq: variant.moq,
    stockQuantity: variant.stockQuantity,
    availabilityStatus: variant.availabilityStatus,
    ...(variant.isDemo ? { isDemo: true } : {}),
  };

  if (isDemoProduct && variant.demoWholesalePrice !== undefined) {
    base.demoWholesalePrice = variant.demoWholesalePrice;
  }

  return base;
}

/**
 * Strips restricted wholesale pricing and any non-allowlisted fields (e.g. costPrice)
 * before returning products to guests or retailers.
 * Demo mode preview fields remain intact when product.isDemo === true.
 */
export function redactPricingForGuest(product: Product, isAuthorizedRetailer: boolean): Product {
  const isDemoProduct = Boolean(product.isDemo);

  const safeProduct: Product = {
    id: product.id,
    slug: product.slug,
    title: product.title,
    tagline: product.tagline,
    brandId: product.brandId,
    brandName: product.brandName,
    categoryId: product.categoryId,
    categorySlug: product.categorySlug,
    modelNumber: product.modelNumber,
    badge: product.badge,
    rating: product.rating,
    reviewCount: product.reviewCount,
    overview: product.overview,
    thumbnail: product.thumbnail,
    images: product.images,
    productImages: product.productImages,
    manufacturer: product.manufacturer,
    releaseYear: product.releaseYear,
    detailedSpecs: product.detailedSpecs,
    createdAt: product.createdAt,
    specs: product.specs,
    variants: product.variants.map((variant) =>
      sanitizeVariant(variant, isAuthorizedRetailer, isDemoProduct)
    ),
    relatedProductIds: product.relatedProductIds,
    updatedAt: product.updatedAt,
  };

  if (isDemoProduct) {
    safeProduct.isDemo = true;
    safeProduct.demoPrice = product.demoPrice ?? null;
    safeProduct.demoCurrency = product.demoCurrency;
    safeProduct.demoDiscountPercent = product.demoDiscountPercent ?? null;
    safeProduct.demoSku = product.demoSku ?? null;
  }

  return safeProduct;
}
