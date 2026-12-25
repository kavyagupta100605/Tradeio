'use client';

import * as React from 'react';
import { Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, EmptyState, Input, LoadingState } from '@/components/ui';
import { formatInr } from '@/lib/utils/format';

interface VariantRow {
  id: string;
  sku: string;
  ram: string | null;
  storage: string | null;
  colorName: string;
  stockQuantity: number;
  moq: number;
  wholesalePrice: number;
  availabilityStatus: string;
}

interface ProductRow {
  id: string;
  slug: string;
  title: string;
  modelNumber: string | null;
  brand: { name: string };
  category: { name: string };
  variants: VariantRow[];
}

export default function AdminProductsPage() {
  const [products, setProducts] = React.useState<ProductRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const [form, setForm] = React.useState({
    title: '',
    brandName: '',
    categoryName: 'Smartphones',
    sku: '',
    ram: '8 GB',
    storage: '128 GB',
    colorName: 'Black',
    stockQuantity: '10',
    moq: '2',
    wholesalePrice: '25000',
  });

  const loadProducts = React.useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/admin/products', { credentials: 'include', cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as { data: ProductRow[] };
      setProducts(payload.data ?? []);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setSubmitting(false);

    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to add product.');
      return;
    }
    setForm((prev) => ({ ...prev, title: '', sku: '' }));
    await loadProducts();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    await loadProducts();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Products &amp; Inventory</h1>
        <p className="text-sm text-foreground-muted">
          Add and manage real PostgreSQL products, unique SKUs, stock quantities, MOQs, and wholesale pricing.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-foreground">Add New Product</h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              label="Brand"
              placeholder="Samsung"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              required
            />
            <Input
              label="Model Title"
              placeholder="Galaxy S25"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <Input
              label="Unique SKU"
              placeholder="MB-SAM-S25-128-BK"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              required
            />
            <Input
              label="Stock Qty"
              type="number"
              min={0}
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
              required
            />
            <Input
              label="Wholesale (₹)"
              type="number"
              min={1}
              value={form.wholesalePrice}
              onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
              required
            />
            <Input
              label="RAM"
              value={form.ram}
              onChange={(e) => setForm({ ...form, ram: e.target.value })}
            />
            <Input
              label="Storage"
              value={form.storage}
              onChange={(e) => setForm({ ...form, storage: e.target.value })}
            />
            <Input
              label="Color"
              value={form.colorName}
              onChange={(e) => setForm({ ...form, colorName: e.target.value })}
            />
            <Input
              label="MOQ"
              type="number"
              min={1}
              value={form.moq}
              onChange={(e) => setForm({ ...form, moq: e.target.value })}
            />
            <div className="flex items-end">
              <Button type="submit" fullWidth disabled={submitting}>
                {submitting ? 'Saving…' : 'Add Product'}
              </Button>
            </div>
          </form>
          {error ? <p className="mt-2 text-xs text-status-danger">{error}</p> : null}
        </CardContent>
      </Card>

      {loading ? (
        <LoadingState label="Loading PostgreSQL products…" />
      ) : products.length === 0 ? (
        <EmptyState
          title="No database products yet"
          description="Use the form above to add your first real product and SKU into Neon PostgreSQL."
        />
      ) : (
        <div className="space-y-3">
          {products.map((product) => (
            <Card key={product.id}>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase text-foreground-subtle">
                      {product.brand.name} • {product.category.name}
                    </p>
                    <h3 className="text-base font-semibold text-foreground">{product.title}</h3>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${product.title}`}
                    onClick={() => handleDelete(product.id)}
                    className="rounded-md p-2 text-foreground-subtle hover:bg-status-danger-soft hover:text-status-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {product.variants.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-md border border-border bg-surface-muted p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-foreground">{v.sku}</span>
                        <Badge
                          variant={
                            v.availabilityStatus === 'IN_STOCK'
                              ? 'success'
                              : v.availabilityStatus === 'LOW_STOCK'
                                ? 'warning'
                                : 'danger'
                          }
                        >
                          {v.availabilityStatus}
                        </Badge>
                      </div>
                      <p className="mt-1 text-foreground-muted">
                        {[v.ram, v.storage, v.colorName].filter(Boolean).join(' • ')}
                      </p>
                      <p className="mt-1 font-semibold text-foreground">
                        {formatInr(v.wholesalePrice)} · Qty: {v.stockQuantity} · MOQ: {v.moq}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
