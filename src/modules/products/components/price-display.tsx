'use client';

import { Lock } from 'lucide-react';
import { formatInr } from '@/lib/utils/format';
import { useAuthStore } from '@/store';
import type { VariantPrice } from '@/types';

export interface PriceDisplayProps {
  price: VariantPrice | null;
}

/**
 * Shared PriceDisplay component enforcing consistent guest price locking.
 * - Guests NEVER see restricted wholesale prices (both blurred visually and
 *   redacted server-side by inventory.service.ts).
 * - When authenticated without an authorized backend price, shows a clear fallback.
 */
export function PriceDisplay({ price }: PriceDisplayProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated || !price) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 text-xs font-medium text-foreground-muted">
        <Lock className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
        <span>Sign in to see wholesale price</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className="text-lg font-bold text-foreground">{formatInr(price.wholesalePrice)}</span>
      {price.mrp && price.mrp > price.wholesalePrice ? (
        <span className="text-xs text-foreground-subtle line-through">
          {formatInr(price.mrp)}
        </span>
      ) : null}
      {price.discountPercent ? (
        <span className="text-xs font-semibold text-status-success">
          {price.discountPercent}% OFF
        </span>
      ) : null}
    </div>
  );
}
