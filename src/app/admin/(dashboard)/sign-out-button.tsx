'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useAuthStore, useWishlistStore } from '@/store';

export function AdminSignOutButton() {
  const router = useRouter();
  const clearSessionUser = useAuthStore((state) => state.clearSessionUser);
  const setWishlistItems = useWishlistStore((state) => state.setItems);

  const handleSignOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    clearSessionUser();
    setWishlistItems([]);
    router.push('/admin/login');
    router.refresh();
  };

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
