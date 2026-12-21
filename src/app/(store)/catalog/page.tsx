import { InventoryUnconfiguredState } from '@/modules/products/components/inventory-unconfigured-state';
import { createServerRepositories } from '@/server/repositories';
import { ProductService } from '@/server/services/product.service';
import { catalogQuerySchema } from '@/server/validators/catalog.validator';

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const flatParams = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])
  );
  const parsed = catalogQuerySchema.safeParse(flatParams);
  const query = parsed.success ? parsed.data : { page: 1, pageSize: 12 };

  const repos = createServerRepositories();
  const service = new ProductService(repos.products, repos.isConfigured);
  const result = await service.getAvailableListings(query, false);

  const isAccessories = query.category?.toLowerCase() === 'accessories';

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold capitalize text-foreground">
          {query.category && query.category !== 'all' ? query.category : 'All Devices'}
        </h1>
        <p className="text-sm text-foreground-muted">
          {isAccessories
            ? 'Accessories view hides RAM/Storage filters and surfaces category-relevant filters.'
            : 'Filter parameters supported: category, q, brand, priceMin, priceMax, ram, storage, rating, availability.'}
        </p>
      </header>

      {result.data.length === 0 ? (
        <InventoryUnconfiguredState />
      ) : (
        <p className="text-sm text-foreground-muted">
          {result.pagination.totalItems} sellable products retrieved from backend inventory.
        </p>
      )}
    </div>
  );
}
