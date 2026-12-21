'use client';

import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { EmptyState } from '@/components/ui';
import { useCartStore } from '@/store';

export default function CartPage() {
  const items = useCartStore((state) => state.items);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold text-foreground">Shopping Cart</h1>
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
        <p className="text-sm text-foreground-muted">
          {items.length} line item(s) saved locally. Stock &amp; MOQ validation connects with backend
          inventory.
        </p>
      )}
    </div>
  );
}
