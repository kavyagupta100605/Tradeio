'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useAuthStore, useCartStore, useWishlistStore } from '@/store';

export function AdminSignOutButton({ variant = 'sidebar' }: { variant?: 'sidebar' | 'header' }) {
  const router = useRouter();
  const clearSessionUser = useAuthStore((state) => state.clearSessionUser);
  const setWishlistItems = useWishlistStore((state) => state.setItems);
  const setCartItems = useCartStore((state) => state.setItems);

  const handleSignOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    clearSessionUser();
    setWishlistItems([]);
    setCartItems([]);
    router.push('/admin/login');
    router.refresh();
  };

  if (variant === 'header') {
    return (
      <button
        type="button"
        onClick={handleSignOut}
        className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-status-danger transition-colors hover:border-status-danger/40 hover:bg-status-danger-soft/50"
      >
        <LogOut className="h-4 w-4" />
        <span>Sign Out</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-rose-300 hover:bg-white/10"
    >
      <LogOut className="h-4 w-4" />
      <span>Sign Out</span>
    </button>
  );
}
