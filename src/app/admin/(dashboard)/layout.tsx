import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FileCheck2, LayoutDashboard, Package, Settings2, ShieldCheck, ShoppingBag, Store, Users } from 'lucide-react';
import { BrandLogo } from '@/components/common/brand-logo';
import { hasAdminPermission, requireAdminSession } from '@/server/services/auth.service';
import type { AdminPermission } from '@/server/services/rbac';
import { AdminSignOutButton } from './sign-out-button';

export const dynamic = 'force-dynamic';

const NAV_ITEMS: Array<{
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission: AdminPermission;
}> = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, permission: 'DASHBOARD' },
  { label: 'KYC Review', href: '/admin/kyc', icon: FileCheck2, permission: 'KYC' },
  { label: 'Customers', href: '/admin/customers', icon: Users, permission: 'CUSTOMERS' },
  { label: 'Products', href: '/admin/products', icon: Package, permission: 'PRODUCTS' },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag, permission: 'ORDERS' },
];

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminSession();
  if (!admin) {
    redirect('/admin/login');
  }
  if (admin.role === 'SUPER_ADMIN' && admin.mustChangePassword) {
    redirect('/admin/change-password');
  }

  const visibleNavItems = NAV_ITEMS.filter((item) => hasAdminPermission(admin, item.permission));

  return (
    <div className="flex min-h-screen flex-col bg-surface-muted md:flex-row">
      <aside className="flex w-full shrink-0 flex-col bg-brand-charcoal-deep text-gray-200 md:w-60">
        <div className="border-b border-white/10 px-5 py-4">
          <BrandLogo inverted />
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-brand-primary">
            {admin.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin Panel'}
          </p>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin navigation">
          {visibleNavItems.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          ))}
          {admin.role === 'SUPER_ADMIN' ? (
            <>
              <Link
                href="/admin/kyc/config"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Settings2 className="h-4 w-4" />
                <span>KYC Config</span>
              </Link>
              <Link
                href="/admin/team"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-primary transition-colors hover:bg-white/10 hover:text-white"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Team</span>
              </Link>
            </>
          ) : null}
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
