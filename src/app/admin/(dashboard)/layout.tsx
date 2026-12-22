import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FileCheck2, LayoutDashboard, Package, ShoppingBag, Store, Users } from 'lucide-react';
import { BrandLogo } from '@/components/common/brand-logo';
import { requireAdminSession } from '@/server/services/auth.service';
import { AdminSignOutButton } from './sign-out-button';

export const dynamic = 'force-dynamic';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, badge: null },
  { label: 'KYC Review', href: '/admin/kyc', icon: FileCheck2, badge: null },
  { label: 'Customers', href: '/admin/customers', icon: Users, badge: null },
  { label: 'Products', href: '/admin/products', icon: Package, badge: null },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag, badge: null },
] as const;

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminSession();
  if (!admin) {
    redirect('/admin/login');
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-muted md:flex-row">
      <aside className="flex w-full shrink-0 flex-col bg-brand-charcoal-deep text-gray-200 md:w-60">
        <div className="border-b border-white/10 px-5 py-4">
          <BrandLogo inverted />
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-brand-primary">
            Admin Panel
          </p>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin navigation">
          {NAV_ITEMS.map(({ label, href, icon: Icon, badge }) => (
            <Link
              key={href}
              href={badge ? '#' : href}
              aria-disabled={badge ? true : undefined}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                badge
                  ? 'cursor-not-allowed text-gray-500'
                  : 'text-gray-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </span>
              {badge ? (
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-gray-400">
                  {badge}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-gray-300 hover:bg-white/10 hover:text-white"
          >
            <Store className="h-4 w-4" />
            <span>Back to Storefront</span>
          </Link>
          <AdminSignOutButton />
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-8">{children}</main>
    </div>
  );
}
