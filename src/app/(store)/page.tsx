import Link from 'next/link';
import { ShieldCheck, Truck, Warehouse } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { MARKETPLACE_CATEGORIES, SITE_CONFIG } from '@/lib/config/site';
import { InventoryUnconfiguredState } from '@/modules/products/components/inventory-unconfigured-state';
import { createServerRepositories } from '@/server/repositories';
import { ProductService } from '@/server/services/product.service';

export default async function HomePage() {
  const repos = createServerRepositories();
  const productService = new ProductService(repos.products, repos.isConfigured);
  const listings = await productService.getAvailableListings({ page: 1, pageSize: 8 }, false);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8">
      {/* Hero foundation banner */}
      <section className="rounded-xl bg-brand-charcoal px-6 py-12 text-white md:px-10 md:py-16">
        <div className="max-w-2xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            {SITE_CONFIG.tagline}
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Inventory-driven B2B sourcing built for verified electronics retailers
          </h1>
          <p className="text-sm leading-relaxed text-gray-300 sm:text-base">
            Every listing, SKU, variant availability status, and wholesale price on MarketBridge
            originates strictly from connected backend inventory.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/catalog"
              className="inline-flex h-11 items-center rounded-md bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
            >
              Browse Catalog
            </Link>
            <Link
              href="/sell"
              className="inline-flex h-11 items-center rounded-md border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
            >
              Sell to {SITE_CONFIG.name}
            </Link>
          </div>
        </div>
      </section>

      {/* Categories row */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Shop by Category</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {MARKETPLACE_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              href={category.slug === 'all' ? '/catalog' : `/catalog?category=${category.slug}`}
              className="rounded-lg border border-border bg-surface px-4 py-4 text-center text-sm font-medium text-foreground shadow-card transition-colors hover:border-brand-primary hover:text-brand-primary"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Inventory-driven product section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Available Wholesale Inventory</h2>
          <Link href="/catalog" className="text-sm font-medium text-brand-primary hover:underline">
            View all
          </Link>
        </div>

        {listings.data.length === 0 ? (
          <InventoryUnconfiguredState />
        ) : (
          <p className="text-sm text-foreground-muted">
            Showing {listings.data.length} sellable items from backend inventory.
          </p>
        )}
      </section>

      {/* Trust pillars */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: Warehouse,
            title: 'Real Inventory Only',
            text: 'No static catalogs or invented stock counts. Availability is validated per SKU variant.',
          },
          {
            icon: ShieldCheck,
            title: 'Protected B2B Pricing',
            text: 'Guest users never receive restricted retailer pricing. Authorized pricing comes from the backend.',
          },
          {
            icon: Truck,
            title: 'Retailer-Ready Workflows',
            text: 'Built for Smartphones, Tablets, Laptops, and Accessories with MOQ validation support.',
          },
        ].map(({ icon: Icon, title, text }) => (
          <Card key={title}>
            <CardContent className="space-y-2">
              <Icon className="h-5 w-5 text-brand-primary" />
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <p className="text-sm text-foreground-muted">{text}</p>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
