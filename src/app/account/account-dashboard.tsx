'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Bell,
  Clock,
  FileBarChart2,
  FileText,
  Headphones,
  Heart,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { Button } from '@/components/ui';
import type { SessionUser } from '@/server/services/auth.service';
import { isAdminRole } from '@/server/services/rbac';
import { useAuthStore, useCartStore, useWishlistStore } from '@/store';

const ACCOUNT_MODULES = [
  {
    title: 'My Orders',
    description: 'Your recent and past orders, all in one place',
    href: '/account/orders',
    icon: Package,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
  },
  {
    title: 'Selling History',
    description: 'Track your sell requests and their status',
    href: '/account/selling',
    icon: Store,
    iconBg: 'bg-orange-100',
    iconColor: 'text-orange-600',
  },
  {
    title: 'My Wishlist',
    description: 'View and manage products saved in your wishlist',
    href: '/wishlist',
    icon: Heart,
    iconBg: 'bg-rose-100',
    iconColor: 'text-rose-500',
  },
  {
    title: 'Order Reports',
    description: 'Generate and export filtered order reports',
    href: '/account/reports',
    icon: FileBarChart2,
    iconBg: 'bg-sky-100',
    iconColor: 'text-sky-600',
  },
  {
    title: 'Account Information',
    description: 'Check your account information',
    href: '/account/profile',
    icon: ShieldCheck,
    iconBg: 'bg-red-100',
    iconColor: 'text-red-500',
  },
  {
    title: 'KYC Documents',
    description: 'View or update your verification documents',
    href: '/account/kyc',
    icon: FileText,
    iconBg: 'bg-purple-100',
    iconColor: 'text-purple-600',
  },
  {
    title: 'My Address',
    description: 'Manage your saved delivery locations',
    href: '/account/addresses',
    icon: MapPin,
    iconBg: 'bg-rose-100',
    iconColor: 'text-rose-600',
  },
  {
    title: 'Notification Preferences',
    description: 'Manage your communication preferences',
    href: '/account/notifications',
    icon: Bell,
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
  },
  {
    title: 'Help & Support',
    description: 'Get answers or contact the support team',
    href: '/support',
    icon: Headphones,
    iconBg: 'bg-violet-100',
    iconColor: 'text-violet-600',
  },
  {
    title: 'Policies',
    description: 'View all our policies and terms',
    href: '/policy/terms-of-use',
    icon: FileText,
    iconBg: 'bg-fuchsia-100',
    iconColor: 'text-fuchsia-600',
  },
] as const;

export function AccountDashboard({ user }: { user: SessionUser }) {
  const router = useRouter();
  const clearSessionUser = useAuthStore((state) => state.clearSessionUser);
  const setWishlistItems = useWishlistStore((state) => state.setItems);
  const setCartItems = useCartStore((state) => state.setItems);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    clearSessionUser();
    setWishlistItems([]);
    setCartItems([]);
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium text-foreground-subtle">Dashboard</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <div className="flex items-center gap-2">
            {isAdminRole(user.role) ? (
              <Link
                href="/admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand-primary px-3.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Panel</span>
              </Link>
            ) : null}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Helpful KYC reminder banner for retailers only (admins never need KYC) */}
      {user.role === 'RETAILER' && user.kycStatus !== 'APPROVED' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-center gap-2.5">
            {user.kycStatus === 'UNDER_REVIEW' ? (
              <Clock className="h-4 w-4 shrink-0 text-amber-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            )}
            <span>
              {user.kycStatus === 'UNDER_REVIEW'
                ? 'Your KYC is being reviewed. Wholesale checkout activates once approved.'
                : 'Complete KYC to enable verified wholesale pricing and purchases.'}
            </span>
          </div>
          <Link
            href="/account/kyc"
            className="inline-flex h-8 items-center rounded-md bg-brand-primary px-3.5 text-xs font-semibold text-white hover:bg-brand-primary-hover"
          >
            {user.kycStatus === 'UNDER_REVIEW' ? 'View KYC Status' : 'Complete KYC'}
          </Link>
        </div>
      ) : null}

      {/* 10-card My Account hub grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACCOUNT_MODULES.map(({ title, description, href, icon: Icon, iconBg, iconColor }) => (
          <Link
            key={title}
            href={href}
            className="group flex items-start gap-4 rounded-xl border border-border bg-surface p-5 shadow-card transition-all hover:border-brand-primary/50 hover:shadow-dropdown"
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg} ${iconColor}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <h2 className="text-sm font-semibold text-foreground group-hover:text-brand-primary">
                {title}
              </h2>
              <p className="text-xs leading-relaxed text-foreground-muted">{description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
