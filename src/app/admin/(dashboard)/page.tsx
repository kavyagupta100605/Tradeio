import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Clock,
  FileCheck2,
  Heart,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import { getPrisma } from '@/server/infrastructure/prisma';

export const dynamic = 'force-dynamic';

type LogEntry = {
  id: string;
  type: 'USER' | 'KYC' | 'WISHLIST' | 'ORDER';
  title: string;
  detail: string;
  timestamp: Date;
};

const LOG_BADGE_VARIANT = {
  USER: 'info',
  KYC: 'warning',
  WISHLIST: 'danger',
  ORDER: 'success',
} as const;

function formatRelativeTime(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default async function AdminDashboardPage() {
  const prisma = getPrisma();

  const [
    totalCustomers,
    pendingKyc,
    approvedKyc,
    rejectedKyc,
    totalWishlistItems,
    totalProducts,
    totalOrders,
    activeSessions,
    recentUsers,
    recentKyc,
    recentWishlists,
    recentOrders,
    pendingKycList,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'RETAILER' } }),
    prisma.kycProfile.count({ where: { status: 'UNDER_REVIEW', user: { role: 'RETAILER' } } }),
    prisma.kycProfile.count({ where: { status: 'APPROVED', user: { role: 'RETAILER' } } }),
    prisma.kycProfile.count({ where: { status: 'REJECTED', user: { role: 'RETAILER' } } }),
    prisma.wishlistItem.count(),
    prisma.product.count(),
    prisma.order.count(),
    prisma.session.count({ where: { expiresAt: { gt: new Date() } } }),
    prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, displayName: true, businessName: true, createdAt: true },
    }),
    prisma.kycProfile.findMany({
      take: 5,
      orderBy: { updatedAt: 'desc' },
      select: { id: true, businessName: true, status: true, updatedAt: true },
    }),
    prisma.wishlistItem.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        productId: true,
        createdAt: true,
        user: { select: { displayName: true } },
      },
    }),
    prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        createdAt: true,
        user: { select: { displayName: true } },
      },
    }),
    prisma.kycProfile.findMany({
      take: 4,
      where: { status: 'UNDER_REVIEW', user: { role: 'RETAILER' } },
      orderBy: { submittedAt: 'asc' },
      select: {
        id: true,
        businessName: true,
        gstNumber: true,
        submittedAt: true,
      },
    }),
  ]);

  const notSubmittedKyc = Math.max(0, totalCustomers - pendingKyc - approvedKyc - rejectedKyc);

  const stats = [
    {
      label: 'Total Retailers',
      value: totalCustomers,
      icon: Users,
      href: '/admin/customers',
      color: 'text-sky-600 bg-sky-100',
    },
    {
      label: 'Pending KYC',
      value: pendingKyc,
      icon: Clock,
      href: '/admin/kyc',
      color: 'text-amber-600 bg-amber-100',
    },
    {
      label: 'Approved KYC',
      value: approvedKyc,
      icon: FileCheck2,
      href: '/admin/kyc',
      color: 'text-emerald-600 bg-emerald-100',
    },
    {
      label: 'Saved Wishlists',
      value: totalWishlistItems,
      icon: Heart,
      href: '/admin/customers',
      color: 'text-rose-600 bg-rose-100',
    },
  ];

  // SVG Donut math for KYC Breakdown
  const kycSegments = [
    { label: 'Approved', value: approvedKyc, color: '#10b981', dot: 'bg-emerald-500' },
    { label: 'Being Reviewed', value: pendingKyc, color: '#f59e0b', dot: 'bg-amber-500' },
    { label: 'Rejected', value: rejectedKyc, color: '#ef4444', dot: 'bg-red-500' },
    { label: 'Not Submitted', value: notSubmittedKyc, color: '#cbd5e1', dot: 'bg-slate-300' },
  ];
  const kycTotal = Math.max(1, kycSegments.reduce((sum, s) => sum + s.value, 0));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  // Marketplace Overview horizontal bar chart
  const barMetrics = [
    { label: 'Registered Users', value: totalCustomers, barClass: 'bg-sky-500' },
    { label: 'Active Sessions', value: activeSessions, barClass: 'bg-brand-primary' },
    { label: 'Saved Wishlists', value: totalWishlistItems, barClass: 'bg-rose-500' },
    { label: 'DB Products', value: totalProducts, barClass: 'bg-indigo-500' },
    { label: 'Orders Placed', value: totalOrders, barClass: 'bg-emerald-500' },
  ];
  const maxBarValue = Math.max(1, ...barMetrics.map((m) => m.value));

  // Combined live activity logs sorted newest first
  const activityLogs: LogEntry[] = [
    ...recentUsers.map((u) => ({
      id: `user-${u.id}`,
      type: 'USER' as const,
      title: `New user registered: ${u.displayName}`,
      detail: u.businessName,
      timestamp: u.createdAt,
    })),
    ...recentKyc.map((k) => ({
      id: `kyc-${k.id}`,
      type: 'KYC' as const,
      title: `KYC ${k.status === 'UNDER_REVIEW' ? 'submitted (Being Reviewed)' : k.status.toLowerCase()}`,
      detail: k.businessName,
      timestamp: k.updatedAt,
    })),
    ...recentWishlists.map((w) => ({
      id: `wish-${w.id}`,
      type: 'WISHLIST' as const,
      title: `${w.user.displayName} saved ${w.title ?? w.productId}`,
      detail: 'Added to Wishlist',
      timestamp: w.createdAt,
    })),
    ...recentOrders.map((o) => ({
      id: `order-${o.id}`,
      type: 'ORDER' as const,
      title: `Order ${o.orderNumber} — ${o.status}`,
      detail: `By ${o.user.displayName}`,
      timestamp: o.createdAt,
    })),
  ]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
        <p className="text-sm text-foreground-muted">Live metrics, charts, and activity logs from Neon PostgreSQL.</p>
      </div>

      {/* KPI Cards */}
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

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* KYC Status Donut Chart */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">KYC Verification Breakdown</h2>
              <p className="text-xs text-foreground-muted">Share of registered accounts by KYC status</p>
            </div>
            <Link
              href="/admin/kyc"
              className="text-xs font-medium text-brand-primary hover:underline"
            >
              Manage KYC
            </Link>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label="KYC status breakdown donut chart">
                  <circle cx="70" cy="70" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="16" />
                  {kycSegments.map((seg) => {
                    if (seg.value <= 0) return null;
                    const dashLength = (seg.value / kycTotal) * circumference;
                    const dashOffset = -cumulativeOffset;
                    cumulativeOffset += dashLength;
                    return (
                      <circle
                        key={seg.label}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={`${dashLength} ${circumference}`}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-foreground">{totalCustomers}</span>
                  <span className="text-[11px] text-foreground-subtle">Users</span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-3">
                {kycSegments.map((seg) => {
                  const pct = totalCustomers > 0 ? Math.round((seg.value / totalCustomers) * 100) : 0;
                  return (
                    <div key={seg.label} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-foreground-muted">
                        <span className={`h-2.5 w-2.5 rounded-full ${seg.dot}`} />
                        {seg.label}
                      </span>
                      <span className="font-semibold text-foreground">
                        {seg.value} <span className="text-xs font-normal text-foreground-subtle">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Marketplace Overview Bar Chart */}
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">Platform Overview</h2>
            <p className="text-xs text-foreground-muted">Live row counts across Neon PostgreSQL tables</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {barMetrics.map((metric) => {
              const widthPct = metric.value > 0 ? Math.max(8, Math.round((metric.value / maxBarValue) * 100)) : 0;
              return (
                <div key={metric.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground-muted">{metric.label}</span>
                    <span className="font-bold text-foreground">{metric.value}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full ${metric.barClass} transition-all`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Activity Logs & Pending Queue Row */}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Recent Activity Logs */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Activity className="h-4 w-4 text-brand-primary" />
            <div>
              <h2 className="text-base font-semibold text-foreground">Recent Activity Logs</h2>
              <p className="text-xs text-foreground-muted">Latest sign-ups, KYC updates, wishlists, and orders</p>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {activityLogs.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-foreground-muted">
                No activity recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {activityLogs.map((log) => (
                  <li key={log.id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Badge variant={LOG_BADGE_VARIANT[log.type]}>{log.type}</Badge>
                        <span className="truncate font-medium text-foreground">{log.title}</span>
                      </div>
                      <p className="truncate text-xs text-foreground-subtle">{log.detail}</p>
                    </div>
                    <span className="shrink-0 text-xs text-foreground-subtle">
                      {formatRelativeTime(log.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Pending KYC Queue + Quick Links */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Pending KYC Queue</h2>
              <Link
                href="/admin/kyc"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:underline"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingKycList.length === 0 ? (
                <p className="text-xs text-foreground-muted">All caught up — no pending KYC reviews.</p>
              ) : (
                pendingKycList.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{item.businessName}</p>
                      <p className="font-mono text-[11px] text-foreground-subtle">{item.gstNumber}</p>
                    </div>
                    <Link
                      href="/admin/kyc"
                      className="shrink-0 rounded-md bg-brand-primary px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-primary-hover"
                    >
                      Review
                    </Link>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-foreground">Quick Actions</h2>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Review KYC', href: '/admin/kyc', icon: FileCheck2 },
                { label: 'Customers', href: '/admin/customers', icon: Users },
                { label: 'Products', href: '/admin/products', icon: Package },
                { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
              ].map(({ label, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-brand-primary hover:bg-brand-primary-soft"
                >
                  <Icon className="h-4 w-4 text-brand-primary" />
                  <span>{label}</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
