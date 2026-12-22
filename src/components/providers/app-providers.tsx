'use client';

import * as React from 'react';
import { useAuthStore, useWishlistStore } from '@/store';
import type { KycStatus } from '@/types';
import { QueryProvider } from './query-provider';

interface MeResponse {
  data: {
    id: string;
    email: string;
    displayName: string;
    businessName: string;
    role: 'RETAILER' | 'ADMIN';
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
          await loadWishlistFromDb();
        } else if (!useAuthStore.getState().isDemoSession) {
          clearSessionUser();
          setWishlistItems([]);
        }
      })
      .catch(() => {
        // Keep current client state gracefully if transient network error occurs
      });

    return () => {
      active = false;
    };
  }, [setSessionUser, clearSessionUser, setWishlistItems, loadWishlistFromDb]);

  // Re-fetch that specific user's DB wishlist whenever the signed-in userId changes
  React.useEffect(() => {
    if (!userId || isDemoSession) return;
    loadWishlistFromDb().catch(() => {});
  }, [userId, isDemoSession, loadWishlistFromDb]);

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
