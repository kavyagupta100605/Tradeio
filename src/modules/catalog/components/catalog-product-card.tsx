'use client';

import * as React from 'react';
import Link from 'next/link';
import { Heart, Smartphone, Star } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { formatInr } from '@/lib/utils/format';
import { useWishlistStore } from '@/store';
import type { AvailabilityStatus, Product } from '@/types';

function getMinDemoPrice(product: Product): { amount: number | null; currency: string } {
  const variantPrices = product.variants
    .map((v) => v.demoWholesalePrice)
    .filter((p): p is number => typeof p === 'number' && Number.isFinite(p));
  if (variantPrices.length > 0) {
    return { amount: Math.min(...variantPrices), currency: product.demoCurrency ?? 'INR' };
  }
  return {
    amount: typeof product.demoPrice === 'number' ? product.demoPrice : null,
    currency: product.demoCurrency ?? 'INR',
  };
}

function getStockBadge(status?: AvailabilityStatus): {
  label: string;
  variant: 'success' | 'warning' | 'danger' | 'default';
} {
  switch (status) {
    case 'in_stock':
      return { label: 'In Stock (Demo)', variant: 'success' };
    case 'low_stock':
      return { label: 'Low Stock (Demo)', variant: 'warning' };
    case 'out_of_stock':
      return { label: 'Out of Stock (Demo)', variant: 'danger' };
    default:
      return { label: 'Unavailable', variant: 'default' };
  }
}

export function CatalogProductCard({ product }: { product: Product }) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const isWishlisted = useWishlistStore((state) =>
    state.items.some((item) => item.productId === product.id)
  );
  const primaryImage = product.productImages?.[0];
  const imageUrl = primaryImage?.url || product.thumbnail || product.images?.[0];
  const imageAlt = primaryImage?.alt || `${product.brandName} ${product.title}`;

  const availableVariants = product.variants.filter((v) => v.stockQuantity > 0).length;
  const derivedStatus: AvailabilityStatus = product.variants.some(
    (v) => v.availabilityStatus === 'in_stock'
  )
    ? 'in_stock'
    : product.variants.some((v) => v.availabilityStatus === 'low_stock')
      ? 'low_stock'
      : 'out_of_stock';
  const stockBadge = getStockBadge(derivedStatus);
  const minPrice = getMinDemoPrice(product);

  const highlightSpecs = product.specs.slice(0, 2);

  return (
    <Link href={`/product/${product.slug}`} className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden transition-shadow group-hover:shadow-dropdown">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
          {imageUrl && !imgFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={imageAlt}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-contain p-4 transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1.5 text-xs text-foreground-subtle">
              <Smartphone className="h-8 w-8 text-border-strong" aria-hidden="true" />
              <span>Image unavailable</span>
            </div>
          )}
          <div className="absolute left-3 top-3">
            <Badge variant={stockBadge.variant}>{stockBadge.label}</Badge>
          </div>
          <button
            type="button"
            aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              toggleWishlist(product.id, product.variants[0]?.id ?? null, {
                slug: product.slug,
                title: product.title,
                brandName: product.brandName,
                imageUrl,
                demoPrice: minPrice.amount,
              });
            }}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-foreground-muted shadow-sm transition-colors hover:text-brand-primary"
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-brand-primary text-brand-primary' : ''}`}
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
            <span className="truncate">{product.brandName}</span>
            <span className="shrink-0 capitalize">{product.categorySlug}</span>
          </div>

          <h3 className="line-clamp-2 text-sm font-semibold text-foreground group-hover:text-brand-primary">
            {product.title}
          </h3>

          {highlightSpecs.length > 0 ? (
            <p className="line-clamp-1 text-xs text-foreground-muted">
              {highlightSpecs.map((s) => s.value).join(' • ')}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-2 text-xs text-foreground-muted">
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {product.rating.toFixed(1)}
            </span>
            <span>
              {availableVariants} of {product.variants.length} variant(s) available
            </span>
          </div>

          <div className="mt-auto border-t border-border pt-3">
            {product.isDemo ? (
              <div>
                <span className="block text-[10px] font-medium uppercase tracking-wide text-status-warning">
                  Demo wholesale from (not real quote)
                </span>
                <span className="text-base font-bold text-foreground">
                  {minPrice.amount !== null
                    ? minPrice.currency === 'INR'
                      ? formatInr(minPrice.amount)
                      : `$${minPrice.amount.toFixed(2)}`
                    : 'Price unavailable'}
                </span>
              </div>
            ) : (
              <span className="text-xs text-foreground-muted">
                Sign in to see authorized wholesale price
              </span>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}
