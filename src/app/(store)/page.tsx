import Link from 'next/link';
import { ShieldCheck, Truck, Warehouse } from 'lucide-react';
import { Card, CardContent, ErrorState } from '@/components/ui';
import { MARKETPLACE_CATEGORIES } from '@/lib/config/site';
import { toAppError } from '@/lib/errors/app-error';
import { CatalogProductCard, DemoDataBanner } from '@/modules/catalog';
import { DiscountTickerRibbon, PromoHeroBanner } from '@/modules/home';
import { InventoryUnconfiguredState } from '@/modules/products/components/inventory-unconfigured-state';
import { createServerRepositories } from '@/server/repositories';
import { ProductService } from '@/server/services/product.service';

// Inventory-driven homepage renders dynamically on each request rather than
// prerendering stale inventory (or failing build when .env.local uses demo mode).
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let listings: Awaited<ReturnType<ProductService['getAvailableListings']>> | null = null;
  let loadError: string | null = null;

  try {
    const repos = createServerRepositories();
    const productService = new ProductService(repos.products, repos.providerMode);
    listings = await productService.getAvailableListings({ page: 1, pageSize: 8 }, false);
  } catch (error) {
    loadError = toAppError(error).message;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      {/* Promotional hero banner + continuous scrolling discount ribbon */}
      <div className="space-y-3">
        <PromoHeroBanner />
        <DiscountTickerRibbon products={listings?.data ?? []} />
      </div>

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
          <h2 className="text-lg font-semibold text-foreground">
            {listings?.dataProvider === 'demo'
              ? 'Demo Electronics Preview'
              : 'Available Wholesale Inventory'}
          </h2>
          <Link href="/catalog" className="text-sm font-medium text-brand-primary hover:underline">
            View all
          </Link>
        </div>

        {listings?.dataProvider === 'demo' ? <DemoDataBanner /> : null}

        {loadError ? (
          <ErrorState
            title="Unable to load inventory right now"
            description={loadError}
            action={
              <Link
                href="/catalog"
                className="inline-flex h-10 items-center justify-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
              >
                Open Catalog &amp; Retry
              </Link>
            }
          />
        ) : !listings || listings.data.length === 0 ? (
          <InventoryUnconfiguredState />
        ) : listings.dataProvider === 'demo' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {listings.data.map((product) => (
              <CatalogProductCard key={product.id} product={product} />
            ))}
          </div>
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
