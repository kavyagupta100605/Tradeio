import Link from 'next/link';
import { Megaphone } from 'lucide-react';
import type { Product } from '@/types';

/**
 * Continuously scrolling horizontal ribbon listing real API-provided products
 * with their discount pills. Duplicates items once for a seamless CSS loop.
 * Renders nothing when no products are available (never invents products).
 */
export function DiscountTickerRibbon({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return null;
  }

  const loopItems = [...products, ...products];

  return (
    <div
      className="mb-marquee-container overflow-hidden rounded-xl border border-orange-200/80 bg-gradient-to-r from-[#fffaf5] via-white to-[#fffaf5] py-2.5 shadow-sm"
      aria-label="Featured discounted products ticker"
    >
      <div className="mb-marquee-track items-center gap-6 px-4">
        {loopItems.map((product, index) => (
          <Link
            key={`${product.id}-${index}`}
            href={`/product/${product.slug}`}
            className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-sm transition-colors hover:text-brand-primary"
          >
            <span className="inline-flex items-center gap-1 rounded bg-status-info-soft px-2 py-0.5 text-[11px] font-bold uppercase text-status-info">
              <Megaphone className="h-3 w-3" aria-hidden="true" />
              Sale
            </span>

            <span className="font-semibold text-foreground">{product.title}</span>

            {typeof product.demoPrice === 'number' ? (
              <span className="rounded bg-brand-primary-soft px-2 py-0.5 text-xs font-bold text-brand-primary-hover">
                {product.demoCurrency === 'INR'
                  ? `₹${product.demoPrice.toLocaleString('en-IN')}`
                  : `$${product.demoPrice.toFixed(2)}`}
              </span>
            ) : null}

            {typeof product.demoDiscountPercent === 'number' && product.demoDiscountPercent > 0 ? (
              <span className="rounded-full border border-orange-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                {product.demoDiscountPercent}% OFF{product.isDemo ? ' • Demo' : ''}
              </span>
            ) : (
              <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-foreground-muted capitalize">
                {product.categorySlug}
              </span>
            )}

            <span className="pl-2 text-gray-300" aria-hidden="true">
              •
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
