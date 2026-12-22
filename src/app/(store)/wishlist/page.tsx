'use client';

import Link from 'next/link';
import { Bell, Heart, Smartphone, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, EmptyState } from '@/components/ui';
import { useAuthStore, useStockAlertStore, useWishlistStore } from '@/store';

export default function WishlistPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const items = useWishlistStore((state) => state.items);
  const removeItem = useWishlistStore((state) => state.removeItem);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);
  const alerts = useStockAlertStore((state) => state.alerts);
  const unsubscribe = useStockAlertStore((state) => state.unsubscribe);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Wishlist</h1>
          <p className="text-sm text-foreground-muted">{items.length} saved device(s)</p>
        </div>
        {items.length > 0 ? (
          <Button variant="outline" size="sm" onClick={clearWishlist}>
            Clear Wishlist
          </Button>
        ) : null}
      </div>

      {!isAuthenticated ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
          <p className="text-foreground-muted">
            Wishlist items are stored locally in your browser during Phase 1. Sign in with the demo
            toggle to preview authenticated pricing.
          </p>
          <Link
            href="/login"
            className="inline-flex h-9 items-center rounded-md bg-brand-primary px-4 text-xs font-semibold text-white hover:bg-brand-primary-hover"
          >
            Demo Sign In
          </Link>
        </div>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="Your wishlist is empty"
          description="Save electronics SKUs here to revisit them later or manage simulated back-in-stock alerts."
          action={
            <Link
              href="/catalog"
              className="inline-flex h-10 items-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Explore Devices
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.productId} className="overflow-hidden">
              <CardContent className="space-y-3">
                <Link
                  href={item.slug ? `/product/${item.slug}` : '/catalog'}
                  className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md bg-surface-muted p-4"
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.title ?? item.productId}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Smartphone className="h-8 w-8 text-border-strong" />
                  )}
                </Link>

                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
                    {item.brandName ?? 'Device'}
                  </p>
                  <Link
                    href={item.slug ? `/product/${item.slug}` : '/catalog'}
                    className="block truncate text-sm font-semibold text-foreground hover:text-brand-primary"
                  >
                    {item.title ?? item.productId}
                  </Link>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <Link
                    href={item.slug ? `/product/${item.slug}` : '/catalog'}
                    className="text-xs font-medium text-brand-primary hover:underline"
                  >
                    View variants
                  </Link>
                  <button
                    type="button"
                    aria-label={`Remove ${item.title ?? item.productId} from wishlist`}
                    onClick={() => removeItem(item.productId)}
                    className="rounded-md p-1.5 text-foreground-subtle hover:bg-status-danger-soft hover:text-status-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Simulated Notify Me waitlist section */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-brand-primary" />
          <h2 className="text-lg font-semibold text-foreground">
            Back-in-Stock Alerts (Simulated)
          </h2>
        </div>

        {alerts.length === 0 ? (
          <p className="text-sm text-foreground-muted">
            No Notify Me alerts active yet. Open an out-of-stock variant on any product page to
            join the simulated waitlist.
          </p>
        ) : (
          <div className="space-y-2">
            {alerts.map((alert) => (
              <Card key={alert.variantId}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <Badge variant="warning">Waitlist (Demo)</Badge>
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {alert.sku}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => unsubscribe(alert.variantId)}
                  >
                    Remove Alert
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
