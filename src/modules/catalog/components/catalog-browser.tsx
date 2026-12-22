'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Filter, RotateCcw, Search } from 'lucide-react';
import {
  Accordion,
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
} from '@/components/ui';
import { MARKETPLACE_CATEGORIES } from '@/lib/config/site';
import { InventoryUnconfiguredState } from '@/modules/products/components/inventory-unconfigured-state';
import { useProductsQuery } from '@/modules/products/hooks/use-products';
import type { CatalogQueryParams } from '@/types';
import { CatalogProductCard } from './catalog-product-card';
import { DemoDataBanner } from './demo-data-banner';

const SORT_OPTIONS = [
  { value: 'popular', label: 'Default Order' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating_desc', label: 'Highest Rated' },
  { value: 'title_asc', label: 'Title: A to Z' },
  { value: 'title_desc', label: 'Title: Z to A' },
];

const AVAILABILITY_OPTIONS = [
  { value: 'all', label: 'All Availability' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];

function parseQueryFromSearchParams(sp: URLSearchParams): CatalogQueryParams {
  const priceMinRaw = sp.get('priceMin');
  const priceMaxRaw = sp.get('priceMax');
  const pageRaw = sp.get('page');

  return {
    category: sp.get('category') || 'all',
    q: sp.get('q') || undefined,
    brand: sp.get('brand') || undefined,
    ram: sp.get('ram') || undefined,
    storage: sp.get('storage') || undefined,
    color: sp.get('color') || undefined,
    priceMin: priceMinRaw && Number.isFinite(Number(priceMinRaw)) ? Number(priceMinRaw) : undefined,
    priceMax: priceMaxRaw && Number.isFinite(Number(priceMaxRaw)) ? Number(priceMaxRaw) : undefined,
    availability: (sp.get('availability') as CatalogQueryParams['availability']) || 'all',
    sort: (sp.get('sort') as CatalogQueryParams['sort']) || 'popular',
    page: pageRaw && Number(pageRaw) >= 1 ? Number(pageRaw) : 1,
    pageSize: 12,
  };
}

export function CatalogBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = React.useMemo(() => parseQueryFromSearchParams(searchParams), [searchParams]);

  const [searchInput, setSearchInput] = React.useState(query.q ?? '');
  const [priceMinInput, setPriceMinInput] = React.useState(
    query.priceMin !== undefined ? String(query.priceMin) : ''
  );
  const [priceMaxInput, setPriceMaxInput] = React.useState(
    query.priceMax !== undefined ? String(query.priceMax) : ''
  );
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  React.useEffect(() => {
    setSearchInput(query.q ?? '');
    setPriceMinInput(query.priceMin !== undefined ? String(query.priceMin) : '');
    setPriceMaxInput(query.priceMax !== undefined ? String(query.priceMax) : '');
  }, [query.q, query.priceMin, query.priceMax]);

  const { data, isLoading, isError, error, refetch } = useProductsQuery(query);

  const updateParams = React.useCallback(
    (updates: Partial<CatalogQueryParams>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(updates)) {
        if (
          value === undefined ||
          value === '' ||
          value === null ||
          (key === 'category' && value === 'all') ||
          (key === 'availability' && value === 'all') ||
          (key === 'sort' && value === 'popular')
        ) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }

      if (resetPage) {
        next.delete('page');
      }

      const qs = next.toString();
      router.push(qs ? `/catalog?${qs}` : '/catalog');
    },
    [router, searchParams]
  );

  const clearAllFilters = () => {
    setSearchInput('');
    setPriceMinInput('');
    setPriceMaxInput('');
    router.push('/catalog');
    setDrawerOpen(false);
  };

  const applySearch = (event: React.FormEvent) => {
    event.preventDefault();
    updateParams({ q: searchInput.trim() || undefined });
  };

  const applyPriceRange = () => {
    const min = priceMinInput.trim() ? Number(priceMinInput) : undefined;
    const max = priceMaxInput.trim() ? Number(priceMaxInput) : undefined;
    updateParams({
      priceMin: min !== undefined && Number.isFinite(min) && min >= 0 ? min : undefined,
      priceMax: max !== undefined && Number.isFinite(max) && max >= 0 ? max : undefined,
    });
  };

  const facets = data?.facets;
  const brands = facets?.brands ?? data?.availableBrands ?? [];
  const ramOptions = facets?.ramOptions ?? [];
  const storageOptions = facets?.storageOptions ?? [];
  const colors = facets?.colors ?? [];
  const isDemo = data?.dataProvider === 'demo';
  const isUnconfigured = data?.dataProvider === 'unconfigured';

  const filterControls = (
    <div className="space-y-1">
      <div className="flex items-center justify-between pb-2">
        <span className="text-sm font-semibold text-foreground">Filters</span>
        <button
          type="button"
          onClick={clearAllFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:underline"
        >
          <RotateCcw className="h-3 w-3" />
          Clear all
        </button>
      </div>

      <Accordion title="Category" defaultOpen>
        <div className="flex flex-col gap-1.5">
          {MARKETPLACE_CATEGORIES.map((category) => {
            const active = (query.category ?? 'all') === category.slug;
            return (
              <button
                key={category.slug}
                type="button"
                onClick={() => {
                  updateParams({ category: category.slug, brand: undefined });
                  setDrawerOpen(false);
                }}
                className={`rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                  active
                    ? 'bg-brand-primary-soft font-semibold text-brand-primary-hover'
                    : 'text-foreground-muted hover:bg-surface-muted hover:text-foreground'
                }`}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      </Accordion>

      {brands.length > 0 ? (
        <Accordion title="Brand" defaultOpen>
          <Select
            aria-label="Filter by brand"
            value={query.brand ?? ''}
            onChange={(e) => {
              updateParams({ brand: e.target.value || undefined });
              setDrawerOpen(false);
            }}
            options={[
              { value: '', label: 'All Brands' },
              ...brands.map((brand) => ({ value: brand, label: brand })),
            ]}
          />
        </Accordion>
      ) : null}

      <Accordion title="Price Range (Demo INR)" defaultOpen>
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              min={0}
              aria-label="Minimum price"
              placeholder="Min"
              value={priceMinInput}
              onChange={(e) => setPriceMinInput(e.target.value)}
            />
            <Input
              type="number"
              min={0}
              aria-label="Maximum price"
              placeholder="Max"
              value={priceMaxInput}
              onChange={(e) => setPriceMaxInput(e.target.value)}
            />
          </div>
          <Button size="sm" variant="outline" fullWidth onClick={applyPriceRange}>
            Apply Price
          </Button>
        </div>
      </Accordion>

      {ramOptions.length > 0 ? (
        <Accordion title="RAM" defaultOpen>
          <Select
            aria-label="Filter by RAM"
            value={query.ram ?? ''}
            onChange={(e) => {
              updateParams({ ram: e.target.value || undefined });
              setDrawerOpen(false);
            }}
            options={[
              { value: '', label: 'Any RAM' },
              ...ramOptions.map((ram) => ({ value: ram, label: ram })),
            ]}
          />
        </Accordion>
      ) : null}

      {storageOptions.length > 0 ? (
        <Accordion title="Storage" defaultOpen>
          <Select
            aria-label="Filter by storage"
            value={query.storage ?? ''}
            onChange={(e) => {
              updateParams({ storage: e.target.value || undefined });
              setDrawerOpen(false);
            }}
            options={[
              { value: '', label: 'Any Storage' },
              ...storageOptions.map((storage) => ({ value: storage, label: storage })),
            ]}
          />
        </Accordion>
      ) : null}

      {colors.length > 0 ? (
        <Accordion title="Color" defaultOpen>
          <Select
            aria-label="Filter by color"
            value={query.color ?? ''}
            onChange={(e) => {
              updateParams({ color: e.target.value || undefined });
              setDrawerOpen(false);
            }}
            options={[
              { value: '', label: 'Any Color' },
              ...colors.map((color) => ({ value: color, label: color })),
            ]}
          />
        </Accordion>
      ) : null}

      <Accordion title="Availability (Demo Stock)" defaultOpen>
        <Select
          aria-label="Filter by availability"
          value={query.availability ?? 'all'}
          onChange={(e) => {
            updateParams({
              availability: e.target.value as CatalogQueryParams['availability'],
            });
            setDrawerOpen(false);
          }}
          options={AVAILABILITY_OPTIONS}
        />
      </Accordion>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      {isDemo ? <DemoDataBanner /> : null}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold capitalize text-foreground">
            {query.category && query.category !== 'all' ? query.category : 'All Devices'}
          </h1>
          <p className="text-sm text-foreground-muted">
            {data?.pagination
              ? `${data.pagination.totalItems} product(s) found`
              : 'Browse electronics inventory'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={applySearch} className="flex w-full sm:w-auto" role="search">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search model, brand, or SKU..."
              aria-label="Search catalog by model, brand, or SKU"
              className="h-10 w-full rounded-l-md border border-border-strong bg-surface px-3 text-sm focus:border-brand-primary focus:outline-none sm:w-60"
            />
            <button
              type="submit"
              aria-label="Apply search"
              className="inline-flex h-10 items-center justify-center rounded-r-md bg-brand-primary px-3 text-white hover:bg-brand-primary-hover"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <Select
            aria-label="Sort products"
            value={query.sort ?? 'popular'}
            onChange={(e) =>
              updateParams({ sort: e.target.value as CatalogQueryParams['sort'] })
            }
            options={SORT_OPTIONS}
            className="w-44"
          />

          <Button
            variant="outline"
            size="md"
            className="lg:hidden"
            onClick={() => setDrawerOpen(true)}
          >
            <Filter className="h-4 w-4" />
            <span>Filters</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden h-fit rounded-lg border border-border bg-surface p-4 shadow-card lg:block">
          {filterControls}
        </aside>

        <div className="space-y-6">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="space-y-3 rounded-lg border border-border bg-surface p-4">
                  <Skeleton className="aspect-[4/3] w-full" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-6 w-1/2" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              title="Unable to load catalog"
              description={
                error instanceof Error ? error.message : 'Something went wrong while fetching products.'
              }
              action={<Button onClick={() => refetch()}>Retry</Button>}
            />
          ) : isUnconfigured ? (
            <InventoryUnconfiguredState />
          ) : !data || data.data.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try adjusting your search query, brand, RAM, storage, color, price range, or availability filters."
              action={
                <Button variant="outline" onClick={clearAllFilters}>
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.data.map((product) => (
                  <CatalogProductCard key={product.id} product={product} />
                ))}
              </div>

              {data.pagination.totalPages > 1 ? (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={data.pagination.page <= 1}
                    onClick={() => updateParams({ page: data.pagination.page - 1 }, false)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-foreground-muted">
                    Page {data.pagination.page} of {data.pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={data.pagination.page >= data.pagination.totalPages}
                    onClick={() => updateParams({ page: data.pagination.page + 1 }, false)}
                  >
                    Next
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Filters">
        {filterControls}
      </Drawer>
    </div>
  );
}
