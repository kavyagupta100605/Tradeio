'use client';

import * as React from 'react';
import { useAuthStore, useCartStore, useWishlistStore } from '@/store';
import type { KycStatus } from '@/types';
import { QueryProvider } from './query-provider';

interface MeResponse {
  data: {
    id: string;
    email: string;
    displayName: string;
    businessName: string;
    role: 'RETAILER' | 'ADMIN' | 'SUPER_ADMIN';
    kycStatus: 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  } | null;
  databaseConfigured: boolean;
}

function mapKycStatus(
  status: 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED'
): KycStatus {
  switch (status) {
    case 'APPROVED':
      return 'approved';
    case 'UNDER_REVIEW':
      return 'under_review';
    case 'REJECTED':
      return 'rejected';
    default:
      return 'not_submitted';
  }
}

function AuthSessionSync() {
  const userId = useAuthStore((state) => state.userId);
  const isDemoSession = useAuthStore((state) => state.isDemoSession);
  const setSessionUser = useAuthStore((state) => state.setSessionUser);
  const clearSessionUser = useAuthStore((state) => state.clearSessionUser);
  const setWishlistItems = useWishlistStore((state) => state.setItems);
  const setCartItems = useCartStore((state) => state.setItems);

  const loadCartFromDb = React.useCallback(async () => {
    const cartRes = await fetch('/api/account/cart', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!cartRes.ok) return;
    const cartPayload = (await cartRes.json()) as {
      data: Array<{
        productId: string;
        variantId: string;
        sku: string;
        quantity: number;
        slug: string | null;
        title: string | null;
        brandName: string | null;
        imageUrl: string | null;
        ram: string | null;
        storage: string | null;
        colorName: string | null;
        moq: number | null;
        maxDemoStock: number | null;
        demoWholesalePrice: number | null;
        createdAt: string;
      }>;
    };
    setCartItems(
      (cartPayload.data ?? []).map((row) => ({
        productId: row.productId,
        variantId: row.variantId,
        sku: row.sku,
        quantity: row.quantity,
        addedAt: row.createdAt,
        slug: row.slug ?? undefined,
        title: row.title ?? undefined,
        brandName: row.brandName ?? undefined,
        imageUrl: row.imageUrl ?? undefined,
        ram: row.ram ?? undefined,
        storage: row.storage ?? undefined,
        colorName: row.colorName ?? undefined,
        moq: row.moq ?? undefined,
        maxDemoStock: row.maxDemoStock ?? undefined,
        demoWholesalePrice: row.demoWholesalePrice,
      }))
    );
  }, [setCartItems]);

  const loadWishlistFromDb = React.useCallback(async () => {
    const wlRes = await fetch('/api/account/wishlist', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!wlRes.ok) return;
    const wlPayload = (await wlRes.json()) as {
      data: Array<{
        productId: string;
        variantId: string | null;
        slug: string | null;
        title: string | null;
        brandName: string | null;
        imageUrl: string | null;
        demoPrice: number | null;
        createdAt: string;
      }>;
    };
    setWishlistItems(
      (wlPayload.data ?? []).map((row) => ({
        productId: row.productId,
        variantId: row.variantId,
        notifyOnStock: false,
        addedAt: row.createdAt,
        slug: row.slug ?? undefined,
        title: row.title ?? undefined,
        brandName: row.brandName ?? undefined,
        imageUrl: row.imageUrl ?? undefined,
        demoPrice: row.demoPrice,
      }))
    );
  }, [setWishlistItems]);

  // Sync active server session on mount
  React.useEffect(() => {
    let active = true;

    fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<MeResponse>) : null))
      .then(async (payload) => {
        if (!active || !payload || !payload.databaseConfigured) return;

        if (payload.data) {
          setSessionUser({
            id: payload.data.id,
            email: payload.data.email,
            displayName: payload.data.displayName,
            businessName: payload.data.businessName,
            role: payload.data.role,
            kycStatus: mapKycStatus(payload.data.kycStatus),
          });
          await Promise.all([loadWishlistFromDb(), loadCartFromDb()]);
        } else if (!useAuthStore.getState().isDemoSession) {
          clearSessionUser();
          setWishlistItems([]);
          setCartItems([]);
        }
      })
      .catch(() => {
        // Keep current client state gracefully if transient network error occurs
      });

    return () => {
      active = false;
    };
  }, [setSessionUser, clearSessionUser, setWishlistItems, setCartItems, loadWishlistFromDb, loadCartFromDb]);

  // Re-fetch that specific user's DB wishlist and cart whenever the signed-in userId changes
  React.useEffect(() => {
    if (!userId || isDemoSession) return;
    loadWishlistFromDb().catch(() => {});
    loadCartFromDb().catch(() => {});
  }, [userId, isDemoSession, loadWishlistFromDb, loadCartFromDb]);

  return null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <AuthSessionSync />
      {children}
    </QueryProvider>
  );
}
