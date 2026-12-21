'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, WishlistItem } from '@/types';

interface CartStoreState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'addedAt'>) => void;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
}

/**
 * Local Cart Store (Zustand).
 * Allows guests to collect items in Phase 1; prices remain locked and
 * real stock/MOQ validation happens against backend inventory when configured.
 */
export const useCartStore = create<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (newItem) =>
        set((state) => {
          const existing = state.items.find((i) => i.variantId === newItem.variantId);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.variantId === newItem.variantId
                  ? { ...i, quantity: i.quantity + newItem.quantity }
                  : i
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
  items: WishlistItem[];
  toggleItem: (productId: string, variantId?: string | null) => void;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistStoreState>()(
  persist(
    (set) => ({
      items: [],
      toggleItem: (productId, variantId = null) =>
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
              },
            ],
          };
        }),
      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: 'marketbridge-wishlist',
    }
  )
);
