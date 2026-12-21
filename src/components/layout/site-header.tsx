'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  HelpCircle,
  MapPin,
  Search,
  ShoppingCart,
  User,
} from 'lucide-react';
import * as React from 'react';
import { BrandLogo } from '@/components/common/brand-logo';
import { MARKETPLACE_CATEGORIES, SITE_CONFIG } from '@/lib/config/site';
import { useAuthStore, useCartStore, usePreferencesStore, useWishlistStore } from '@/store';

export function SiteHeader() {
  const router = useRouter();
  const [query, setQuery] = React.useState('');
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const displayName = useAuthStore((state) => state.displayName);
  const cartCount = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + item.quantity, 0)
  );
  const wishlistCount = useWishlistStore((state) => state.items.length);
  const location = usePreferencesStore((state) => state.location);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : '/catalog');
  };

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* Top dark charcoal bar */}
      <div className="bg-brand-charcoal text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <BrandLogo inverted />

          <Link
            href="/account"
            className="hidden items-center gap-1.5 rounded-md px-2 py-1 text-xs text-gray-200 hover:bg-white/10 lg:flex"
          >
            <MapPin className="h-4 w-4 text-brand-primary" />
            <span className="leading-tight">
              <span className="block text-[10px] text-gray-400">Deliver to</span>
              <span className="font-medium text-white">
                {location ? `${location.city}, ${location.state}` : 'Select State/City'}
              </span>
            </span>
          </Link>

          <form
            onSubmit={handleSearch}
            className="order-3 flex w-full flex-1 md:order-none md:max-w-xl"
            role="search"
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product name, brand, or SKU"
              aria-label="Search marketplace inventory"
              className="h-10 w-full rounded-l-md bg-white px-3 text-sm text-foreground placeholder:text-foreground-subtle focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="inline-flex h-10 items-center justify-center rounded-r-md bg-brand-primary px-4 text-white hover:bg-brand-primary-hover"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-md bg-brand-primary px-3.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              {isAuthenticated ? (displayName ?? 'Retailer') : 'Login / Sign Up'}
            </Link>
          </div>
        </div>
      </div>

      {/* Secondary white category bar */}
      <div className="hidden border-b border-border bg-surface md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2">
          <nav aria-label="Primary categories" className="flex items-center gap-5 text-sm">
            {MARKETPLACE_CATEGORIES.map((category) => (
              <Link
                key={category.slug}
                href={category.slug === 'all' ? '/catalog' : `/catalog?category=${category.slug}`}
                className="font-medium text-foreground-muted transition-colors hover:text-brand-primary"
              >
                {category.name}
              </Link>
            ))}
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <Link
              href="/sell"
              className="rounded-md bg-brand-primary px-3 py-1 text-xs font-semibold text-white hover:bg-brand-primary-hover"
            >
              Sell to {SITE_CONFIG.name}
            </Link>
          </nav>

          <div className="flex items-center gap-4 text-xs font-medium text-foreground-muted">
            <Link href="/support" className="inline-flex items-center gap-1 hover:text-brand-primary">
              <HelpCircle className="h-4 w-4" />
              <span>Help</span>
            </Link>
            <Link
              href="/wishlist"
              className="inline-flex items-center gap-1 hover:text-brand-primary"
            >
              <Heart className="h-4 w-4" />
              <span>Wishlist ({wishlistCount})</span>
            </Link>
            <Link href="/cart" className="inline-flex items-center gap-1 hover:text-brand-primary">
              <ShoppingCart className="h-4 w-4" />
              <span>Cart ({cartCount})</span>
            </Link>
            <Link href="/account" className="inline-flex items-center gap-1 hover:text-brand-primary">
              <User className="h-4 w-4" />
              <span>Account</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
