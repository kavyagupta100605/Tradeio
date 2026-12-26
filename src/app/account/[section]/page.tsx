import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Download } from 'lucide-react';
import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';
import { Badge, Card, CardContent, CardHeader, EmptyState } from '@/components/ui';
import { formatInr } from '@/lib/utils/format';
import { getPrisma } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';
import { AddressesClient } from './addresses-client';
import { NotificationsClient } from './notifications-client';

export const dynamic = 'force-dynamic';

function AccountShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-10">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {children}
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}

export default async function AccountSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const user = await getSessionUserFromCookies();
  if (!user) {
    redirect('/login');
  }

  const { section } = await params;
  const prisma = getPrisma();

  // 1. Live My Orders & Tracking Timeline
  if (section === 'orders') {
    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      include: {
        items: true,
        statusEvents: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return (
      <AccountShell title="My Orders & Tracking">
        {orders.length === 0 ? (
          <EmptyState
            title="No orders placed yet"
            description="Your wholesale orders and live fulfillment status timeline will appear here."
            action={
              <Link
                href="/catalog"
                className="inline-flex h-10 items-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
              >
                Browse Catalog
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-bold text-foreground">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-foreground-muted">{order.shippingAddress}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{order.status}</Badge>
                    <Badge variant={order.paymentStatus === 'CAPTURED' ? 'success' : 'warning'}>
                      {order.paymentStatus}
                    </Badge>
                    <span className="text-sm font-bold text-foreground">
                      {formatInr(order.totalAmount)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <ul className="space-y-1 text-xs text-foreground-muted">
                    {order.items.map((item) => (
                      <li key={item.id}>
                        <strong className="text-foreground">{item.title}</strong> ({item.sku}) ×{' '}
                        {item.quantity} — {formatInr(item.unitPrice)}
                      </li>
                    ))}
                  </ul>
                  {order.statusEvents.length > 0 ? (
                    <div className="border-t border-border pt-3">
                      <p className="mb-1.5 text-xs font-semibold text-foreground">
                        Tracking Timeline
                      </p>
                      <ul className="space-y-1 text-xs text-foreground-muted">
                        {order.statusEvents.map((ev) => (
                          <li key={ev.id}>
                            <strong className="text-foreground">{ev.status}</strong>
                            {ev.note ? ` — ${ev.note}` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </AccountShell>
    );
  }

  // 2. Live Account Information
  if (section === 'profile') {
    return (
      <AccountShell title="Account Information">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Profile Details</h2>
            <Badge variant={user.kycStatus === 'APPROVED' ? 'success' : 'warning'}>
              {user.kycStatus === 'UNDER_REVIEW' ? 'KYC Being Reviewed' : user.kycStatus}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              <strong className="text-foreground">Full Name:</strong>{' '}
              <span className="text-foreground-muted">{user.displayName}</span>
            </p>
            <p>
              <strong className="text-foreground">Business Name:</strong>{' '}
              <span className="text-foreground-muted">{user.businessName}</span>
            </p>
            <p>
              <strong className="text-foreground">Email:</strong>{' '}
              <span className="text-foreground-muted">{user.email}</span>
            </p>
            <p>
              <strong className="text-foreground">Role:</strong>{' '}
              <span className="text-foreground-muted">{user.role}</span>
            </p>
          </CardContent>
        </Card>
      </AccountShell>
    );
  }

  // 3. Live Selling History (Neon DB SellInquiry)
  if (section === 'selling') {
    const inquiries = await prisma.sellInquiry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    return (
      <AccountShell title="Selling History">
        <div className="flex justify-end">
          <Link
            href="/sell"
            className="inline-flex h-9 items-center rounded-md bg-brand-primary px-4 text-xs font-medium text-white hover:bg-brand-primary-hover"
          >
            Submit New Sell Request
          </Link>
        </div>

        {inquiries.length === 0 ? (
          <EmptyState
            title="No sell inquiries yet"
            description="Requests submitted from Sell to MarketBridge while signed in appear here."
          />
        ) : (
          <div className="space-y-3">
            {inquiries.map((inq) => (
              <Card key={inq.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
                  <div>
                    <p className="font-semibold text-foreground">{inq.brandAndModel}</p>
                    <p className="text-xs text-foreground-muted">
                      {inq.category} • {inq.condition} • Qty: {inq.estimatedQuantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="info">{inq.status}</Badge>
                    <span className="text-xs text-foreground-subtle">
                      {inq.createdAt.toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </AccountShell>
    );
  }

  // 4. Live Order Reports + CSV Export
  if (section === 'reports') {
    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    const totalSpend = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const paidCount = orders.filter((o) => o.paymentStatus === 'CAPTURED').length;
    const pendingCount = orders.filter((o) => o.paymentStatus === 'PENDING').length;

    return (
      <AccountShell title="Order Reports">
        <div className="grid gap-4 sm:grid-cols-4">
          {[
            { label: 'Total Orders', value: String(orders.length) },
            { label: 'Total Value', value: formatInr(totalSpend) },
            { label: 'Paid Orders', value: String(paidCount) },
            { label: 'Pending Payment', value: String(pendingCount) },
          ].map((stat) => (
            <Card key={stat.label}>
              <CardContent className="py-4">
                <p className="text-xs text-foreground-muted">{stat.label}</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{stat.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Export Order Summary (CSV)</h2>
              <p className="text-xs text-foreground-muted">
                Download all your orders, statuses, SKUs, and totals for accounting.
              </p>
            </div>
            <a
              href="/api/account/orders/report"
              className="inline-flex h-9 items-center gap-2 rounded-md bg-brand-primary px-4 text-xs font-medium text-white hover:bg-brand-primary-hover"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CSV</span>
            </a>
          </CardContent>
        </Card>
      </AccountShell>
    );
  }

  // 5. Live Saved Addresses (Neon DB + Pincode auto-fill)
  if (section === 'addresses') {
    return (
      <AccountShell title="My Address">
        <AddressesClient />
      </AccountShell>
    );
  }

  // 6. Live Notification Preferences (Neon DB)
  if (section === 'notifications') {
    return (
      <AccountShell title="Notification Preferences">
        <NotificationsClient />
      </AccountShell>
    );
  }

  notFound();
}
