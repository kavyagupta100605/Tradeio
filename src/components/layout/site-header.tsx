'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Globe, Heart, HelpCircle, KeyRound, LogOut, MapPin, Search, ShieldCheck, ShoppingCart, User } from 'lucide-react';
import * as React from 'react';
import { BrandLogo } from '@/components/common/brand-logo';
import { MARKETPLACE_CATEGORIES, SITE_CONFIG, SUPPORTED_LANGUAGES } from '@/lib/config/site';
import { getCategoryLabel, getUiDictionary } from '@/lib/i18n/translations';
import { isAdminRole } from '@/server/services/rbac';
import { useAuthStore, useCartStore, usePreferencesStore, useWishlistStore } from '@/store';
import type { LanguageCode } from '@/types';

export function SiteHeader() {
  const router = useRouter();
  const [query, setQuery] = React.useState('');
  const [accountOpen, setAccountOpen] = React.useState(false);
  const accountMenuRef = React.useRef<HTMLDivElement>(null);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const displayName = useAuthStore((state) => state.displayName);
  const role = useAuthStore((state) => state.role);
  const clearSessionUser = useAuthStore((state) => state.clearSessionUser);
  const setWishlistItems = useWishlistStore((state) => state.setItems);
  const setCartItems = useCartStore((state) => state.setItems);
  const cartCount = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + item.quantity, 0)
  );
  const wishlistCount = useWishlistStore((state) => state.items.length);
  const location = usePreferencesStore((state) => state.location);
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);

  const dict = getUiDictionary(language);

  React.useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  React.useEffect(() => {
    if (!accountOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountOpen]);

  const handleSignOut = async () => {
    setAccountOpen(false);
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    clearSessionUser();
    setWishlistItems([]);
    setCartItems([]);
    router.push('/login');
    router.refresh();
  };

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
              <span className="block text-[10px] text-gray-400">{dict.deliverTo}</span>
              <span className="font-medium text-white">
                {location ? `${location.city}, ${location.state}` : dict.selectLocation}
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
              placeholder={dict.searchPlaceholder}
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
            {/* Working live language switcher */}
            <label className="relative inline-flex h-9 items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-2.5 text-xs text-white hover:bg-white/15">
              <Globe className="h-3.5 w-3.5 shrink-0 text-brand-primary" aria-hidden="true" />
              <select
                aria-label="Select language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="cursor-pointer bg-transparent pr-1 text-xs font-medium text-white focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-brand-charcoal text-white">
                    {lang.label} - {lang.code.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>

            <Link
              href={isAuthenticated ? '/account' : '/login'}
              className="inline-flex h-9 max-w-[160px] items-center truncate rounded-md bg-brand-primary px-3.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              {isAuthenticated ? (displayName ?? dict.account) : dict.loginSignUp}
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
                {getCategoryLabel(category.slug, dict)}
              </Link>
            ))}
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <Link
              href="/sell"
              className="rounded-md bg-brand-primary px-3 py-1 text-xs font-semibold text-white hover:bg-brand-primary-hover"
            >
              {dict.sellTo} {SITE_CONFIG.name}
            </Link>
          </nav>

          <div className="flex items-center gap-4 text-xs font-medium text-foreground-muted">
            <Link href="/support" className="inline-flex items-center gap-1 hover:text-brand-primary">
              <HelpCircle className="h-4 w-4" />
              <span>{dict.help}</span>
            </Link>
            <Link
              href="/wishlist"
              className="inline-flex items-center gap-1 hover:text-brand-primary"
            >
              <Heart className="h-4 w-4" />
              <span>
                {dict.wishlist} ({wishlistCount})
              </span>
            </Link>
            <Link href="/cart" className="inline-flex items-center gap-1 hover:text-brand-primary">
              <ShoppingCart className="h-4 w-4" />
              <span>
                {dict.cart} ({cartCount})
              </span>
            </Link>
            {isAuthenticated ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1 transition-colors hover:text-brand-primary ${
                    accountOpen ? 'text-brand-primary' : ''
                  }`}
                >
                  <User className="h-4 w-4" />
                  <span>{dict.account}</span>
                </button>

                {accountOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-lg border border-border bg-surface py-1 text-sm shadow-dropdown"
                  >
                    <Link
                      href="/account"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-foreground hover:bg-surface-muted"
                    >
                      <User className="h-4 w-4 text-foreground-muted" />
                      <span>Dashboard</span>
                    </Link>
                    {isAdminRole(role) ? (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 font-medium text-brand-primary hover:bg-brand-primary-soft"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Admin Panel</span>
                      </Link>
                    ) : null}
                    <Link
                      href="/wishlist"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-foreground hover:bg-surface-muted"
                    >
                      <Heart className="h-4 w-4 text-foreground-muted" />
                      <span>{dict.wishlist}</span>
                    </Link>
                    {role !== 'ADMIN' ? (
                      <Link
                        href="/account/change-password"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-foreground hover:bg-surface-muted"
                      >
                        <KeyRound className="h-4 w-4 text-foreground-muted" />
                        <span>Change Password</span>
                      </Link>
                    ) : null}
                    <div className="my-1 border-t border-border" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-status-danger hover:bg-status-danger-soft/50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link href="/login" className="inline-flex items-center gap-1 hover:text-brand-primary">
                <User className="h-4 w-4" />
                <span>{dict.account}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
