/**
 * MarketBridge Domain Models
 * Aligned with docs/data-model.md and docs/research/approved-decisions.md:
 * - Each sellable ProductVariant owns its own unique SKU and independent inventory.
 * - Price fields are optional/null for unauthorized or guest responses.
 * - No mock or invented stock quantities are generated here.
 */

export type LanguageCode = 'en' | 'hi' | 'mr' | 'te' | 'gu' | 'bn' | 'ta' | 'as';

export type AvailabilityStatus = 'in_stock' | 'low_stock' | 'out_of_stock' | 'unavailable';

export type ProductBadge = 'new' | 'trending' | 'best_seller' | null;

export type KycStatus = 'not_submitted' | 'under_review' | 'approved' | 'rejected';

export type UserRole = 'guest' | 'retailer' | 'admin';

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  imageUrl?: string;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  logoUrl?: string;
}

export interface InventoryRecord {
  variantId: string;
  sku: string;
  availableQuantity: number;
  reservedQuantity: number;
  availabilityStatus: AvailabilityStatus;
  moq: number;
  updatedAt: string;
}

export interface VariantPrice {
  currency: 'INR';
  wholesalePrice: number;
  mrp?: number;
  discountPercent?: number;
  taxInclusive: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  ram?: string;
  storage?: string;
  colorName: string;
  colorHex: string;
  images: string[];
  /** Authorized pricing from backend only; null/omitted for guest responses */
  price: VariantPrice | null;
  moq: number;
  stockQuantity: number;
  availabilityStatus: AvailabilityStatus;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  tagline?: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categorySlug: string;
  modelNumber?: string;
  badge: ProductBadge;
  rating: number;
  reviewCount: number;
  overview?: string;
  specs: ProductSpec[];
  variants: ProductVariant[];
  relatedProductIds: string[];
  updatedAt: string;
}

export interface DeliveryLocation {
  state: string;
  city: string;
  pincode?: string;
}

export interface Retailer {
  id: string;
  displayName: string;
  businessName: string;
  role: UserRole;
  isAuthenticated: boolean;
  kycStatus: KycStatus;
  gstNumberMasked?: string;
  preferredLanguage: LanguageCode;
  deliveryLocation: DeliveryLocation | null;
}

export interface CartItem {
  productId: string;
  variantId: string;
  sku: string;
  quantity: number;
  addedAt: string;
}

export interface Cart {
  items: CartItem[];
  updatedAt: string;
}

export interface WishlistItem {
  productId: string;
  variantId: string | null;
  notifyOnStock: boolean;
  addedAt: string;
}

export interface Wishlist {
  items: WishlistItem[];
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SellInquiry {
  id: string;
  category: string;
  brandAndModel: string;
  estimatedQuantity: number;
  condition: string;
  contactName: string;
  contactEmail: string;
  notes?: string;
  createdAt: string;
}

export interface StockAlertRequest {
  productId: string;
  variantId: string;
  sku: string;
  contactEmail?: string;
  createdAt: string;
}

export interface PolicySection {
  heading: string;
  body: string;
}

export interface PolicyDocument {
  slug: string;
  title: string;
  lastUpdated: string;
  sections: PolicySection[];
}
