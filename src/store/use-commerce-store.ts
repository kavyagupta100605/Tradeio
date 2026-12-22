'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, StockAlertRequest, WishlistItem } from '@/types';

/**
 * Snapshot metadata attached locally for Phase 1 Cart / Wishlist rendering.
 * Never treated as authoritative pricing or stock for checkout.
 */
export interface EnrichedCartItem extends CartItem {
  slug?: string;
  title?: string;
  brandName?: string;
  imageUrl?: string;
  ram?: string;
  storage?: string;
  colorName?: string;
  moq?: number;
  maxDemoStock?: number;
  demoWholesalePrice?: number | null;
}

export interface EnrichedWishlistItem extends WishlistItem {
  slug?: string;
  title?: string;
  brandName?: string;
  imageUrl?: string;
  demoPrice?: number | null;
}

interface CartStoreState {
  items: EnrichedCartItem[];
  addItem: (item: Omit<EnrichedCartItem, 'addedAt'>) => void;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
}

/**
 * Local Cart Store (Zustand).
 * Allows guests to add items in Phase 1 while prices stay locked.
 * Checkout and payment remain disabled until real backend auth + inventory
 * re-validation are connected.
 */
export const useCartStore = create<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (newItem) =>
        set((state) => {
          const existing = state.items.find((i) => i.variantId === newItem.variantId);
          if (existing) {
            const nextQty = existing.quantity + newItem.quantity;
            const cappedQty =
              typeof newItem.maxDemoStock === 'number' && newItem.maxDemoStock > 0
                ? Math.min(nextQty, newItem.maxDemoStock)
                : nextQty;
            return {
              items: state.items.map((i) =>
                i.variantId === newItem.variantId ? { ...i, ...newItem, quantity: cappedQty } : i
              ),
            };
          }
          return {
            items: [...state.items, { ...newItem, addedAt: new Date().toISOString() }],
          };
        }),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),
      updateQuantity: (variantId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.variantId !== variantId)
              : state.items.map((i) => (i.variantId === variantId ? { ...i, quantity } : i)),
        })),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'marketbridge-cart',
    }
  )
);

interface WishlistStoreState {
  items: EnrichedWishlistItem[];
  toggleItem: (
    productId: string,
    variantId?: string | null,
    meta?: Pick<EnrichedWishlistItem, 'slug' | 'title' | 'brandName' | 'imageUrl' | 'demoPrice'>
  ) => void;
  removeItem: (productId: string) => void;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistStoreState>()(
  persist(
    (set) => ({
      items: [],
      toggleItem: (productId, variantId = null, meta) =>
        set((state) => {
          const exists = state.items.some((i) => i.productId === productId);
          if (exists) {
            return { items: state.items.filter((i) => i.productId !== productId) };
          }
          return {
            items: [
              ...state.items,
              {
                productId,
                variantId,
                notifyOnStock: false,
                addedAt: new Date().toISOString(),
                ...meta,
              },
            ],
          };
        }),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),
      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: 'marketbridge-wishlist',
    }
  )
);

interface StockAlertStoreState {
  alerts: StockAlertRequest[];
  subscribe: (alert: Omit<StockAlertRequest, 'createdAt'>) => void;
  unsubscribe: (variantId: string) => void;
  isSubscribed: (variantId: string) => boolean;
}

/**
 * Phase 1 simulated back-in-stock waitlist (`Notify Me`).
 * Persisted locally in the browser only.
 */
export const useStockAlertStore = create<StockAlertStoreState>()(
  persist(
    (set, get) => ({
      alerts: [],
      subscribe: (alert) =>
        set((state) => {
          if (state.alerts.some((a) => a.variantId === alert.variantId)) {
            return state;
          }
          return {
            alerts: [...state.alerts, { ...alert, createdAt: new Date().toISOString() }],
          };
        }),
      unsubscribe: (variantId) =>
        set((state) => ({
          alerts: state.alerts.filter((a) => a.variantId !== variantId),
        })),
      isSubscribed: (variantId) => get().alerts.some((a) => a.variantId === variantId),
    }),
    {
      name: 'marketbridge-stock-alerts',
    }
  )
);
