import { beforeEach, describe, expect, it } from 'vitest';
import { useCartStore, useStockAlertStore, useWishlistStore } from '@/store';

describe('Commerce stores (Cart, Wishlist, Stock Alerts)', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    useWishlistStore.getState().clearWishlist();
    for (const alert of useStockAlertStore.getState().alerts) {
      useStockAlertStore.getState().unsubscribe(alert.variantId);
    }
  });

  it('adds, caps at max demo stock, updates, and removes cart items', () => {
    const store = useCartStore.getState();
    store.addItem({
      productId: 'p1',
      variantId: 'v1',
      sku: 'SKU-1',
      quantity: 2,
      moq: 2,
      maxDemoStock: 5,
      demoWholesalePrice: 10000,
    });
    expect(useCartStore.getState().items).toHaveLength(1);

    // Adding 10 more caps at maxDemoStock = 5
    useCartStore.getState().addItem({
      productId: 'p1',
      variantId: 'v1',
      sku: 'SKU-1',
      quantity: 10,
      moq: 2,
      maxDemoStock: 5,
      demoWholesalePrice: 10000,
    });
    expect(useCartStore.getState().items[0]?.quantity).toBe(5);

    useCartStore.getState().updateQuantity('v1', 3);
    expect(useCartStore.getState().items[0]?.quantity).toBe(3);

    useCartStore.getState().removeItem('v1');
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('toggles wishlist items cleanly', () => {
    useWishlistStore.getState().toggleItem('p1', 'v1', { title: 'Test Phone' });
    expect(useWishlistStore.getState().items).toHaveLength(1);

    useWishlistStore.getState().toggleItem('p1', 'v1');
    expect(useWishlistStore.getState().items).toHaveLength(0);
  });

  it('manages simulated Notify Me stock alert waitlist without duplicates', () => {
    useStockAlertStore.getState().subscribe({
      productId: 'p1',
      variantId: 'v-oos',
      sku: 'SKU-OOS',
    });
    useStockAlertStore.getState().subscribe({
      productId: 'p1',
      variantId: 'v-oos',
      sku: 'SKU-OOS',
    });
    expect(useStockAlertStore.getState().alerts).toHaveLength(1);
    expect(useStockAlertStore.getState().isSubscribed('v-oos')).toBe(true);

    useStockAlertStore.getState().unsubscribe('v-oos');
    expect(useStockAlertStore.getState().alerts).toHaveLength(0);
  });
});
