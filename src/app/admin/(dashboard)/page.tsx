import Link from 'next/link';
import { Clock, FileCheck2, Heart, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { getPrisma } from '@/server/infrastructure/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const prisma = getPrisma();
  const [totalCustomers, pendingKyc, approvedKyc, totalWishlistItems] = await Promise.all([
    prisma.user.count(),
    prisma.kycProfile.count({ where: { status: 'UNDER_REVIEW' } }),
    prisma.kycProfile.count({ where: { status: 'APPROVED' } }),
    prisma.wishlistItem.count(),
  ]);

  const stats = [
    { label: 'Total Users', value: totalCustomers, icon: Users, href: '/admin/customers', color: 'text-sky-600 bg-sky-100' },
    { label: 'Pending KYC', value: pendingKyc, icon: Clock, href: '/admin/kyc', color: 'text-amber-600 bg-amber-100' },
    { label: 'Approved KYC', value: approvedKyc, icon: FileCheck2, href: '/admin/kyc', color: 'text-emerald-600 bg-emerald-100' },
    { label: 'Saved Wishlists', value: totalWishlistItems, icon: Heart, href: '/admin/customers', color: 'text-rose-600 bg-rose-100' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
        <p className="text-sm text-foreground-muted">Live metrics from Neon PostgreSQL.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href, color }) => (
          <Link key={label} href={href}>
            <Card className="transition-shadow hover:shadow-dropdown">
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-foreground-muted">{label}</p>
                  <p className="mt-1 text-3xl font-bold text-foreground">{value}</p>
                </div>
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                  <Icon className="h-5 w-5" />
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
