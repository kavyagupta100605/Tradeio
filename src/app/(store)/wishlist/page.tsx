'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { EmptyState } from '@/components/ui';
import { useWishlistStore } from '@/store';

export default function WishlistPage() {
  const items = useWishlistStore((state) => state.items);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold text-foreground">Wishlist</h1>
      {items.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="Your wishlist is empty"
          description="Save electronics SKUs here to revisit them later or subscribe to back-in-stock notifications."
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
        <p className="text-sm text-foreground-muted">{items.length} saved item(s).</p>
      )}
    </div>
  );
}
