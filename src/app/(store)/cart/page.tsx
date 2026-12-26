'use client';

import Link from 'next/link';
import { Lock, ShoppingCart, Smartphone, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, EmptyState } from '@/components/ui';
import { formatInr } from '@/lib/utils/format';
import { DemoDataBanner } from '@/modules/catalog/components/demo-data-banner';
import { useAuthStore, useCartStore } from '@/store';

export default function CartPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const demoSubtotal = items.reduce(
    (sum, item) => sum + (item.demoWholesalePrice ?? 0) * item.quantity,
    0
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Shopping Cart</h1>
          <p className="text-sm text-foreground-muted">
            {items.length} line item(s) • {totalUnits} total unit(s)
          </p>
        </div>
        {items.length > 0 ? (
          <Button variant="outline" size="sm" onClick={clearCart}>
            Clear Cart
          </Button>
        ) : null}
      </div>

      {items.length > 0 ? <DemoDataBanner /> : null}

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="h-6 w-6" />}
          title="Your cart is empty"
          description="Guests may add available items to their cart while prices stay locked. Sign in and backend inventory validation are required before checkout."
          action={
            <Link
              href="/catalog"
              className="inline-flex h-10 items-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Browse Catalog
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {items.map((item) => {
              const minQty = item.moq ?? 1;
              const maxQty = item.maxDemoStock;

              return (
                <Card key={item.variantId}>
                  <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <Link
                      href={item.slug ? `/product/${item.slug}` : '/catalog'}
                      className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-muted p-2"
                    >
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.title ?? item.sku}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Smartphone className="h-6 w-6 text-border-strong" />
                      )}
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
                        {item.brandName ?? 'Device'}
                      </p>
                      <Link
                        href={item.slug ? `/product/${item.slug}` : '/catalog'}
                        className="block truncate text-sm font-semibold text-foreground hover:text-brand-primary"
                      >
                        {item.title ?? item.sku}
                      </Link>
                      <p className="text-xs text-foreground-muted">
                        {[item.ram, item.storage, item.colorName].filter(Boolean).join(' • ')}
                      </p>
                      <p className="font-mono text-[11px] text-foreground-subtle">
                        SKU: {item.sku} • MOQ: {minQty}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                      {isAuthenticated ? (
                        <p className="text-sm font-bold text-foreground">
                          {typeof item.demoWholesalePrice === 'number'
                            ? formatInr(item.demoWholesalePrice * item.quantity)
                            : 'Unavailable'}
                        </p>
                      ) : (
                        <Badge variant="default" className="gap-1">
                          <Lock className="h-3 w-3 text-brand-primary" />
                          Price locked
                        </Badge>
                      )}

                      <div className="flex items-center gap-2">
                        <div className="inline-flex h-8 items-center rounded-md border border-border-strong bg-surface">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              updateQuantity(item.variantId, Math.max(minQty, item.quantity - 1))
                            }
                            className="h-full px-2.5 text-xs font-semibold hover:bg-surface-muted"
                          >
                            −
                          </button>
                          <span className="min-w-8 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() =>
                              updateQuantity(
                                item.variantId,
                                maxQty ? Math.min(maxQty, item.quantity + 1) : item.quantity + 1
                              )
                            }
                            className="h-full px-2.5 text-xs font-semibold hover:bg-surface-muted"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          aria-label={`Remove ${item.sku} from cart`}
                          onClick={() => removeItem(item.variantId)}
                          className="rounded-md p-1.5 text-foreground-subtle hover:bg-status-danger-soft hover:text-status-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="h-fit">
            <CardContent className="space-y-4">
              <h2 className="text-base font-semibold text-foreground">Summary (Demo Preview)</h2>

              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-foreground-muted">Total Units</dt>
                  <dd className="font-semibold text-foreground">{totalUnits}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <dt className="text-foreground-muted">Simulated Subtotal</dt>
                  <dd className="font-bold text-foreground">
                    {isAuthenticated ? formatInr(demoSubtotal) : 'Locked (Sign in)'}
                  </dd>
                </div>
              </dl>

              {!isAuthenticated ? (
                <Link
                  href="/login"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-primary-hover"
                >
                  Sign In to Checkout
                </Link>
              ) : (
                <Link
                  href="/checkout"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-primary-hover"
                >
                  Proceed to Checkout
                </Link>
              )}
              <p className="text-xs leading-relaxed text-foreground-subtle">
                Uses <strong>Razorpay Test Mode</strong> (no real money charged). Approved KYC and
                live DB inventory are verified on the server.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
