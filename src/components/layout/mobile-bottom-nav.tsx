'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, ShoppingCart, Tag, User } from 'lucide-react';
import { getUiDictionary } from '@/lib/i18n/translations';
import { cn } from '@/lib/utils/cn';
import { useCartStore, usePreferencesStore } from '@/store';

/**
 * Fixed mobile bottom navigation with EXACTLY 4 tabs:
 * Home, Sell, Cart, Account (per docs/research/approved-decisions.md).
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const cartCount = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + item.quantity, 0)
  );
  const language = usePreferencesStore((state) => state.language);
  const dict = getUiDictionary(language);

  const tabs = [
    { label: dict.home, href: '/', icon: Home },
    { label: dict.sell, href: '/sell', icon: Tag },
    { label: dict.cart, href: '/cart', icon: ShoppingCart },
    { label: dict.account, href: '/account', icon: User },
  ] as const;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface md:hidden"
    >
      <ul className="grid h-[var(--mobile-nav-height)] grid-cols-4">
        {tabs.map(({ label, href, icon: Icon }) => {
          const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  'relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                  isActive ? 'text-brand-primary' : 'text-foreground-muted'
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
                {href === '/cart' && cartCount > 0 ? (
                  <span className="absolute right-5 top-2 inline-flex min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-semibold text-white">
                    {cartCount}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
