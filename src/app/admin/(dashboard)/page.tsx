import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  Clock,
  FileCheck2,
  Heart,
  Package,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { AdminAccessDenied } from '@/components/common/admin-access-denied';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import { getPrisma } from '@/server/infrastructure/prisma';
import {
  hasAdminPermission,
  requireAdminPermission,
  requireAdminSession,
} from '@/server/services/auth.service';
import { AdminSignOutButton } from './sign-out-button';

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
  const sessionUser = await requireAdminSession();
  if (!sessionUser) redirect('/admin/login');
  if (sessionUser.mustChangePassword) redirect('/admin/change-password');

  // Zero-permission worker screen: avoids any redirect loop and gives clear next steps.
  if (sessionUser.role === 'ADMIN' && sessionUser.permissions.length === 0) {
    return (
      <Card className="mx-auto mt-12 max-w-lg">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h1 className="text-xl font-bold text-foreground">No Modules Assigned Yet</h1>
          <p className="max-w-sm text-sm text-foreground-muted">
            Your worker account is active, but no admin modules have been assigned yet. Please
            contact your Super Admin to grant access.
          </p>
          <div className="mt-2 rounded-lg bg-brand-charcoal-deep px-2 py-1">
            <AdminSignOutButton />
          </div>
        </CardContent>
      </Card>
    );
  }

  const guard = await requireAdminPermission('DASHBOARD');
  if (!guard.ok) {
    if (guard.error === 'PASSWORD_CHANGE_REQUIRED') redirect('/admin/change-password');
    if (guard.status === 401) redirect('/admin/login');
    return <AdminAccessDenied moduleName="Dashboard" />;
  }

  const user = guard.user;
  const isSuperAdmin = user.role === 'SUPER_ADMIN';
  const canCustomers = hasAdminPermission(user, 'CUSTOMERS');
  const canKyc = hasAdminPermission(user, 'KYC');
  const canProducts = hasAdminPermission(user, 'PRODUCTS');
  const canOrders = hasAdminPermission(user, 'ORDERS');

  const prisma = getPrisma();

  // Only query tables belonging to modules this user is authorized to view.
  const [
    totalCustomers,
    totalWishlistItems,
    recentUsers,
    recentWishlists,
    pendingKyc,
    approvedKyc,
    rejectedKyc,
    totalKycRetailers,
    recentKyc,
    pendingKycList,
    totalProducts,
    totalOrders,
    recentOrders,
    activeSessions,
    activeWorkers,
  ] = await Promise.all([
    canCustomers ? prisma.user.count({ where: { role: 'RETAILER' } }) : Promise.resolve(0),
    canCustomers ? prisma.wishlistItem.count() : Promise.resolve(0),
    canCustomers
      ? prisma.user.findMany({
        where: { role: 'RETAILER' },
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, displayName: true, businessName: true, createdAt: true },
      })
      : Promise.resolve([]),
    canCustomers
      ? prisma.wishlistItem.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          productId: true,
          createdAt: true,
          user: { select: { displayName: true } },
        },
      })
      : Promise.resolve([]),
    canKyc
      ? prisma.kycProfile.count({ where: { status: 'UNDER_REVIEW', user: { role: 'RETAILER' } } })
      : Promise.resolve(0),
    canKyc
      ? prisma.kycProfile.count({ where: { status: 'APPROVED', user: { role: 'RETAILER' } } })
      : Promise.resolve(0),
    canKyc
      ? prisma.kycProfile.count({ where: { status: 'REJECTED', user: { role: 'RETAILER' } } })
      : Promise.resolve(0),
    canKyc ? prisma.user.count({ where: { role: 'RETAILER' } }) : Promise.resolve(0),
    canKyc
      ? prisma.kycProfile.findMany({
        where: { user: { role: 'RETAILER' } },
        take: 5,
        orderBy: { updatedAt: 'desc' },
        select: { id: true, businessName: true, status: true, updatedAt: true },
      })
      : Promise.resolve([]),
    canKyc
      ? prisma.kycProfile.findMany({
        take: 4,
        where: { status: 'UNDER_REVIEW', user: { role: 'RETAILER' } },
        orderBy: { submittedAt: 'asc' },
        select: { id: true, businessName: true, gstNumber: true, submittedAt: true },
      })
      : Promise.resolve([]),
    canProducts ? prisma.product.count() : Promise.resolve(0),
    canOrders ? prisma.order.count() : Promise.resolve(0),
    canOrders
      ? prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          createdAt: true,
          user: { select: { displayName: true } },
        },
      })
      : Promise.resolve([]),
    isSuperAdmin
      ? prisma.session
        .groupBy({
          by: ['userId'],
          where: {
            expiresAt: { gt: new Date() },
            user: { isActive: true },
          },
        })
        .then((rows) => rows.length)
      : Promise.resolve(0),
    isSuperAdmin
      ? prisma.user.count({ where: { role: 'ADMIN', isActive: true } })
      : Promise.resolve(0),
  ]);

  const notSubmittedKyc = Math.max(0, totalKycRetailers - pendingKyc - approvedKyc - rejectedKyc);

  const stats = [
    ...(canCustomers
      ? [
        {
          label: 'Total Retailers',
          value: totalCustomers,
          icon: Users,
          href: '/admin/customers',
          color: 'text-sky-600 bg-sky-100',
        },
      ]
      : []),
    ...(canKyc
      ? [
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
      ]
      : []),
    // ...(canCustomers
    //   ? [
    //       {
    //         label: 'Saved Wishlists',
    //         value: totalWishlistItems,
    //         icon: Heart,
    //         href: '/admin/customers',
    //         color: 'text-rose-600 bg-rose-100',
    //       },
    //     ]
    //   : []),
    ...(isSuperAdmin
      ? [
        {
          label: 'Active Workers',
          value: activeWorkers,
          icon: ShieldCheck,
          href: '/admin/team',
          color: 'text-orange-600 bg-orange-100',
        },
      ]
      : []),
  ];

  // SVG Donut math for KYC Breakdown (only rendered when canKyc is true)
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

  const barMetrics = [
    ...(canCustomers
      ? [{ label: 'Registered Retailers', value: totalCustomers, barClass: 'bg-sky-500' }]
      : []),
    ...(isSuperAdmin
      ? [{ label: 'Active Logged-In Users', value: activeSessions, barClass: 'bg-brand-primary' }]
      : []),
    ...(canCustomers
      ? [{ label: 'Saved Wishlists', value: totalWishlistItems, barClass: 'bg-rose-500' }]
      : []),
    ...(canProducts
      ? [{ label: 'DB Products', value: totalProducts, barClass: 'bg-indigo-500' }]
      : []),
    ...(canOrders
      ? [{ label: 'Orders Placed', value: totalOrders, barClass: 'bg-emerald-500' }]
      : []),
  ];
  const maxBarValue = Math.max(1, ...barMetrics.map((m) => m.value));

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
    // ...recentWishlists.map((w) => ({
    //   id: `wish-${w.id}`,
    //   type: 'WISHLIST' as const,
    //   title: `${w.user.displayName} saved ${w.title ?? w.productId}`,
    //   detail: 'Added to Wishlist',
    //   timestamp: w.createdAt,
    // })),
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

  const quickActions = [
    ...(canKyc ? [{ label: 'Review KYC', href: '/admin/kyc', icon: FileCheck2 }] : []),
    ...(canCustomers ? [{ label: 'Customers', href: '/admin/customers', icon: Users }] : []),
    ...(canProducts ? [{ label: 'Products', href: '/admin/products', icon: Package }] : []),
    ...(canOrders ? [{ label: 'Orders', href: '/admin/orders', icon: ShoppingBag }] : []),
    ...(isSuperAdmin ? [{ label: 'Team', href: '/admin/team', icon: ShieldCheck }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-sm text-foreground-muted">
            Live metrics scoped to your assigned permissions.
          </p>
        </div>
        <AdminSignOutButton variant="header" />
      </div>

      {/* KPI Cards */}
      {stats.length > 0 ? (
        <div
          className={`grid gap-4 sm:grid-cols-2 ${stats.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
            }`}
        >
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
      ) : null}

      {/* Charts Row */}
      {canKyc || barMetrics.length > 0 ? (
        <div className={`grid gap-6 ${canKyc && barMetrics.length > 0 ? 'lg:grid-cols-2' : ''}`}>
          {canKyc ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-foreground">KYC Verification Breakdown</h2>
                  <p className="text-xs text-foreground-muted">
                    Share of registered accounts by KYC status
                  </p>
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
                    <svg
                      viewBox="0 0 140 140"
                      className="h-full w-full -rotate-90"
                      role="img"
                      aria-label="KYC status breakdown donut chart"
                    >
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
                      <span className="text-2xl font-bold text-foreground">{totalKycRetailers}</span>
                      <span className="text-[11px] text-foreground-subtle">Retailers</span>
                    </div>
                  </div>

                  <div className="w-full flex-1 space-y-3">
                    {kycSegments.map((seg) => {
                      const pct =
                        totalKycRetailers > 0 ? Math.round((seg.value / totalKycRetailers) * 100) : 0;
                      return (
                        <div key={seg.label} className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 text-foreground-muted">
                            <span className={`h-2.5 w-2.5 rounded-full ${seg.dot}`} />
                            {seg.label}
                          </span>
                          <span className="font-semibold text-foreground">
                            {seg.value}{' '}
                            <span className="text-xs font-normal text-foreground-subtle">({pct}%)</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {barMetrics.length > 0 ? (
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold text-foreground">Platform Overview</h2>
                <p className="text-xs text-foreground-muted">
                  Live row counts for your authorized modules
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {barMetrics.map((metric) => {
                  const widthPct =
                    metric.value > 0 ? Math.max(8, Math.round((metric.value / maxBarValue) * 100)) : 0;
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
          ) : null}
        </div>
      ) : null}

      {/* Activity Logs & Pending Queue Row */}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Activity className="h-4 w-4 text-brand-primary" />
            <div>
              <h2 className="text-base font-semibold text-foreground">Recent Activity Logs</h2>
              <p className="text-xs text-foreground-muted">
                Filtered to your assigned module permissions
              </p>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {activityLogs.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-foreground-muted">
                No activity recorded yet for your modules.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {activityLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-start justify-between gap-3 px-5 py-3 text-sm"
                  >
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

        <div className="space-y-6">
          {canKyc ? (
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
                  <p className="text-xs text-foreground-muted">
                    All caught up — no pending KYC reviews.
                  </p>
                ) : (
                  pendingKycList.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.businessName}
                        </p>
                        <p className="font-mono text-[11px] text-foreground-subtle">
                          {item.gstNumber}
                        </p>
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
          ) : null}

          {quickActions.length > 0 ? (
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold text-foreground">Quick Actions</h2>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2.5">
                {quickActions.map(({ label, href, icon: Icon }) => (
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
          ) : null}
        </div>
      </div>
    </div>
  );
}
